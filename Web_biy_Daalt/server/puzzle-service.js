import { randomUUID } from "node:crypto";
import { Chess, validateFen } from "chess.js";

const SQUARE = /^[a-h][1-8]$/;
const UCI = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/;
const VALID_DIFFICULTIES = new Set(["easy", "medium", "hard"]);

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function parseUci(move) {
  if (typeof move !== "string") return null;
  const match = move.match(UCI);
  return match ? { from: match[1], to: match[2], ...(match[3] ? { promotion: match[3] } : {}) } : null;
}

function moveToUci(move) {
  return `${move.from}${move.to}${move.promotion ?? ""}`;
}

function checkedPuzzle(input, ids) {
  if (!input || typeof input !== "object" || typeof input.id !== "string" || !/^[a-z0-9-]{1,64}$/.test(input.id)) {
    throw new Error("Puzzle has an invalid id.");
  }
  if (ids.has(input.id)) throw new Error(`Duplicate puzzle id: ${input.id}`);
  if (typeof input.fen !== "string" || !validateFen(input.fen).ok) throw new Error(`Invalid FEN for puzzle ${input.id}.`);
  if (!VALID_DIFFICULTIES.has(input.difficulty)) throw new Error(`Invalid difficulty for puzzle ${input.id}.`);
  if (!Array.isArray(input.solution) || input.solution.length < 1 || input.solution.length > 20) throw new Error(`Invalid solution for puzzle ${input.id}.`);

  const game = new Chess(input.fen);
  const playerColor = game.turn();
  if (input.sideToMove !== playerColor) throw new Error(`Side to move does not match FEN for puzzle ${input.id}.`);
  const solution = [];
  for (let index = 0; index < input.solution.length; index += 1) {
    const requested = parseUci(input.solution[index]);
    if (!requested) throw new Error(`Malformed UCI move in puzzle ${input.id}.`);
    const legalMoves = game.moves({ verbose: true });
    if (game.turn() !== playerColor) {
      if (legalMoves.length !== 1 || moveToUci(legalMoves[0]) !== input.solution[index]) {
        throw new Error(`Puzzle ${input.id} has an unforced opponent response.`);
      }
    }
    const legal = legalMoves.find((move) => moveToUci(move) === input.solution[index]);
    if (!legal) throw new Error(`Illegal solution move in puzzle ${input.id}.`);
    solution.push(input.solution[index]);
    game.move(requested);
    if (index < input.solution.length - 1 && game.isGameOver()) throw new Error(`Puzzle ${input.id} ends before its solution.`);
  }
  if (!game.isCheckmate()) throw new Error(`Puzzle ${input.id} does not end in checkmate.`);
  ids.add(input.id);

  return Object.freeze({
    id: input.id,
    title: String(input.title || "Шатрын бодлого").slice(0, 120),
    difficulty: input.difficulty,
    theme: String(input.theme || "Тактик").slice(0, 80),
    instruction: String(input.instruction || "Мат өгөх нүүдлийг ол.").slice(0, 240),
    fen: input.fen,
    playerColor,
    solution: Object.freeze(solution),
  });
}

export function validatePuzzleData(data) {
  if (!Array.isArray(data) || data.length === 0 || data.length > 1000) throw new Error("Puzzle data must contain 1 to 1000 entries.");
  const ids = new Set();
  return Object.freeze(data.map((puzzle) => checkedPuzzle(puzzle, ids)));
}

export class PuzzleService {
  constructor(puzzleData, { idFactory = randomUUID, now = Date.now, maxAttempts = 5000, ttlMs = 60 * 60 * 1000 } = {}) {
    this.puzzles = validatePuzzleData(puzzleData);
    this.byId = new Map(this.puzzles.map((puzzle) => [puzzle.id, puzzle]));
    this.idFactory = idFactory;
    this.now = now;
    this.maxAttempts = maxAttempts;
    this.ttlMs = ttlMs;
    this.nextIndex = 0;
    this.attempts = new Map();
  }

  #expireAttempts() {
    const cutoff = this.now() - this.ttlMs;
    for (const [id, attempt] of this.attempts) {
      if (attempt.touchedAt < cutoff) this.attempts.delete(id);
    }
    while (this.attempts.size >= this.maxAttempts) {
      this.attempts.delete(this.attempts.keys().next().value);
    }
  }

  #publicPuzzle(puzzle, attemptId) {
    return {
      puzzle: {
        id: puzzle.id,
        title: puzzle.title,
        difficulty: puzzle.difficulty,
        theme: puzzle.theme,
        instruction: puzzle.instruction,
        fen: puzzle.fen,
        sideToMove: puzzle.playerColor,
      },
      attemptId,
    };
  }

  nextPuzzle() {
    this.#expireAttempts();
    const puzzle = this.puzzles[this.nextIndex % this.puzzles.length];
    this.nextIndex += 1;
    const attemptId = this.idFactory();
    if (this.attempts.has(attemptId)) throw new Error("Attempt id collision.");
    this.attempts.set(attemptId, {
      puzzleId: puzzle.id,
      game: new Chess(puzzle.fen),
      solutionIndex: 0,
      completed: false,
      moveCount: 0,
      touchedAt: this.now(),
    });
    return this.#publicPuzzle(puzzle, attemptId);
  }

  getState(puzzleId, attemptId) {
    const { puzzle, attempt } = this.#getAttempt(puzzleId, attemptId);
    attempt.touchedAt = this.now();
    return {
      puzzleId: puzzle.id,
      attemptId,
      fen: attempt.game.fen(),
      sideToMove: attempt.game.turn(),
      completed: attempt.completed,
      moveCount: attempt.moveCount,
    };
  }

  submitMove(puzzleId, attemptId, input) {
    const { puzzle, attempt } = this.#getAttempt(puzzleId, attemptId);
    if (attempt.completed) throw new ApiError(409, "ATTEMPT_COMPLETE", "Энэ бодлого аль хэдийн шийдэгдсэн.");
    if (!input || typeof input !== "object" || Array.isArray(input)) throw new ApiError(400, "INVALID_REQUEST", "Нүүдлийн хүсэлт буруу байна.");
    if (typeof input.from !== "string" || !SQUARE.test(input.from) || typeof input.to !== "string" || !SQUARE.test(input.to)) {
      throw new ApiError(400, "INVALID_MOVE_FORMAT", "Эхлэх болон очих нүдийг зөв заана уу.");
    }
    if (input.promotion !== undefined && !["q", "r", "b", "n"].includes(input.promotion)) {
      throw new ApiError(400, "INVALID_PROMOTION", "Хүүг хатан, тэрэг, тэмээ эсвэл морь болгоно.");
    }
    if (attempt.game.turn() !== puzzle.playerColor) throw new ApiError(409, "OUT_OF_TURN", "Одоо таны нүүдэл биш байна.");
    const submitted = `${input.from}${input.to}${input.promotion ?? ""}`;
    const legalMove = attempt.game.moves({ verbose: true }).find((move) => moveToUci(move) === submitted);
    if (!legalMove) throw new ApiError(422, "ILLEGAL_MOVE", "Энэ нүүдэл шатрын дүрмээр боломжгүй.");

    const expected = puzzle.solution[attempt.solutionIndex];
    if (submitted !== expected) {
      attempt.touchedAt = this.now();
      return {
        puzzleId,
        correct: false,
        completed: false,
        fen: attempt.game.fen(),
        sideToMove: attempt.game.turn(),
        forcedReplies: [],
        message: "Энэ нүүдэл бодлогын шийдэлд хүргэхгүй. Өөр нүүдэл хай.",
      };
    }

    const move = attempt.game.move({ from: input.from, to: input.to, ...(input.promotion ? { promotion: input.promotion } : {}) });
    attempt.solutionIndex += 1;
    attempt.moveCount += 1;
    const forcedReplies = [];
    while (attempt.solutionIndex < puzzle.solution.length && attempt.game.turn() !== puzzle.playerColor) {
      const replyUci = puzzle.solution[attempt.solutionIndex];
      const reply = parseUci(replyUci);
      const replyMove = attempt.game.moves({ verbose: true }).find((candidate) => moveToUci(candidate) === replyUci);
      if (!replyMove) throw new Error(`Validated response is no longer legal in puzzle ${puzzle.id}.`);
      const playedReply = attempt.game.move(reply);
      attempt.solutionIndex += 1;
      attempt.moveCount += 1;
      forcedReplies.push({ from: playedReply.from, to: playedReply.to, ...(playedReply.promotion ? { promotion: playedReply.promotion } : {}), san: playedReply.san });
    }

    attempt.completed = attempt.solutionIndex === puzzle.solution.length && attempt.game.isCheckmate();
    if (attempt.solutionIndex === puzzle.solution.length && !attempt.completed) throw new Error(`Puzzle ${puzzle.id} reached an invalid terminal state.`);
    attempt.touchedAt = this.now();
    return {
      puzzleId,
      correct: true,
      completed: attempt.completed,
      fen: attempt.game.fen(),
      sideToMove: attempt.game.turn(),
      move: { from: move.from, to: move.to, ...(move.promotion ? { promotion: move.promotion } : {}), san: move.san },
      forcedReplies,
      message: attempt.completed ? "Зөв! Бодлого шийдэгдлээ." : "Зөв нүүдэл. Үргэлжлүүл.",
    };
  }

  reset(puzzleId, attemptId) {
    const { puzzle, attempt } = this.#getAttempt(puzzleId, attemptId);
    attempt.game = new Chess(puzzle.fen);
    attempt.solutionIndex = 0;
    attempt.completed = false;
    attempt.moveCount = 0;
    attempt.touchedAt = this.now();
    return this.getState(puzzleId, attemptId);
  }

  #getAttempt(puzzleId, attemptId) {
    if (typeof puzzleId !== "string" || !this.byId.has(puzzleId) || typeof attemptId !== "string") {
      throw new ApiError(404, "ATTEMPT_NOT_FOUND", "Бодлогын оролдлого олдсонгүй. Шинэ бодлого ачаална уу.");
    }
    const attempt = this.attempts.get(attemptId);
    if (attempt && attempt.touchedAt < this.now() - this.ttlMs) {
      this.attempts.delete(attemptId);
      throw new ApiError(404, "ATTEMPT_NOT_FOUND", "Бодлогын оролдлого олдсонгүй. Шинэ бодлого ачаална уу.");
    }
    if (!attempt || attempt.puzzleId !== puzzleId) throw new ApiError(404, "ATTEMPT_NOT_FOUND", "Бодлогын оролдлого олдсонгүй. Шинэ бодлого ачаална уу.");
    return { puzzle: this.byId.get(puzzleId), attempt };
  }
}

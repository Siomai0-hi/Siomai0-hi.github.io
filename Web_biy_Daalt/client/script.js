import { Chess } from "chess.js";
const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";
const SYMBOLS = {
  wk: "♔", wq: "♕", wr: "♖", wb: "♗", wn: "♘", wp: "♙",
  bk: "♚", bq: "♛", br: "♜", bb: "♝", bn: "♞", bp: "♟",
};
const PIECE_NAMES = { k: "хаан", q: "хатан", r: "тэрэг", b: "тэмээ", n: "морь", p: "хүү" };
const LEVELS = { easy: "ХЯЛБАР", medium: "ДУНД", hard: "ХҮНД" };
const $ = (id) => document.getElementById(id);
const state = {
  puzzle: null,
  attemptId: null,
  game: null,
  selection: null,
  lastMove: null,
  busy: false,
  completed: false,
  needsSync: false,
};

class RequestError extends Error {
  constructor(message, { status = 0, code = "NETWORK_ERROR" } = {}) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: { ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers },
    });
  } catch {
    throw new RequestError("Сервертэй холбогдож чадсангүй. Backend ажиллаж байгаа эсэхийг шалга.");
  }
  let body;
  try { body = await response.json(); } catch { throw new RequestError("Серверээс буруу хариу ирлээ.", { status: response.status }); }
  if (!response.ok) {
    throw new RequestError(body?.error?.message || "Хүсэлтийг гүйцэтгэж чадсангүй.", {
      status: response.status,
      code: body?.error?.code || "REQUEST_FAILED",
    });
  }
  return body;
}

function setConnection(status, label) {
  const node = $("connection-status");
  node.className = `connection-status ${status}`;
  node.querySelector("span").textContent = label;
}

function feedback(message, kind = "") {
  const node = $("feedback");
  node.textContent = message;
  node.className = `feedback ${kind}`.trim();
}

function publicError(error) {
  if (error instanceof RequestError) return error.message;
  return "Алдаа гарлаа. Дахин оролдоно уу.";
}

function colorName(color) { return color === "w" ? "Цагаан" : "Хар"; }

function canMove() {
  return Boolean(state.game && state.puzzle && !state.busy && !state.completed && !state.needsSync && state.game.turn() === state.puzzle.sideToMove);
}

function renderBoard() {
  const board = $("board");
  board.replaceChildren();
  if (!state.game || !state.puzzle) return;
  const whiteAtBottom = state.puzzle.sideToMove === "w";
  const ranks = whiteAtBottom ? [8, 7, 6, 5, 4, 3, 2, 1] : [1, 2, 3, 4, 5, 6, 7, 8];
  const files = whiteAtBottom ? ["a", "b", "c", "d", "e", "f", "g", "h"] : ["h", "g", "f", "e", "d", "c", "b", "a"];
  const legalMoves = state.selection && canMove() ? state.game.moves({ square: state.selection, verbose: true }) : [];
  const checkKing = state.game.isCheck() ? state.game.board().flatMap((row, rowIndex) => row.map((piece, fileIndex) => (
    piece?.type === "k" && piece.color === state.game.turn()
      ? `${String.fromCharCode(97 + fileIndex)}${8 - rowIndex}`
      : null
  ))).find(Boolean) : null;

  for (let visualRank = 0; visualRank < 8; visualRank += 1) {
    for (let visualFile = 0; visualFile < 8; visualFile += 1) {
      const file = files[visualFile];
      const rank = ranks[visualRank];
      const name = `${file}${rank}`;
      const piece = state.game.get(name);
      const destinations = legalMoves.filter((move) => move.to === name);
      const square = document.createElement("button");
      square.type = "button";
      square.className = `square ${(file.charCodeAt(0) - 97 + rank) % 2 === 0 ? "light" : "dark"}`;
      square.dataset.square = name;
      square.dataset.file = file;
      square.dataset.rank = String(rank);
      square.setAttribute("aria-label", `${name}, ${piece ? `${piece.color === "w" ? "Цагаан" : "Хар"} ${PIECE_NAMES[piece.type]}` : "хоосон нүд"}${destinations.length ? ", хууль ёсны очих нүд" : ""}`);
      square.disabled = !canMove();
      if (visualRank === 7) square.classList.add("file-label");
      if (visualFile === 0) square.classList.add("rank-label");
      if (name === state.selection) square.classList.add("selected");
      if (state.lastMove && (state.lastMove.from === name || state.lastMove.to === name)) square.classList.add("last-move");
      if (destinations.length) square.classList.add(piece ? "legal-capture" : "legal-target");
      if (name === checkKing) square.classList.add("check-square");
      if (piece) {
        square.classList.add(piece.color === "w" ? "white-piece" : "black-piece");
        const pieceNode = document.createElement("span");
        pieceNode.className = "piece";
        pieceNode.textContent = SYMBOLS[`${piece.color}${piece.type}`];
        pieceNode.setAttribute("aria-hidden", "true");
        square.append(pieceNode);
        square.draggable = canMove() && piece.color === state.puzzle.sideToMove;
        square.addEventListener("dragstart", (event) => {
          if (!canMove() || piece.color !== state.puzzle.sideToMove) { event.preventDefault(); return; }
          state.selection = name;
          event.dataTransfer?.setData("text/plain", name);
          if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
        });
      }
      square.addEventListener("click", () => handleSquareClick(name));
      square.addEventListener("dragover", (event) => { if (canMove()) event.preventDefault(); });
      square.addEventListener("drop", (event) => {
        event.preventDefault();
        const from = event.dataTransfer?.getData("text/plain") || state.selection;
        if (from && canMove()) submitBoardMove(from, name);
      });
      board.append(square);
    }
  }
  updateTurnLabels();
}

function updateTurnLabels() {
  if (!state.puzzle || !state.game) return;
  const userColor = state.puzzle.sideToMove;
  const opponentColor = userColor === "w" ? "b" : "w";
  $("player-label").textContent = colorName(userColor);
  $("opponent-label").textContent = colorName(opponentColor);
  $("player-piece").textContent = SYMBOLS[`${userColor}k`];
  $("opponent-piece").textContent = SYMBOLS[`${opponentColor}k`];
  const playerTurn = state.game.turn() === userColor && !state.completed;
  $("turn-label").textContent = state.completed ? "Бодлого шийдэгдсэн" : playerTurn ? "Таны ээлж" : `${colorName(state.game.turn())} нүүнэ`;
  $("turn-indicator").classList.toggle("waiting", !playerTurn || state.busy);
}

function handleSquareClick(name) {
  if (!canMove()) return;
  const piece = state.game.get(name);
  if (!state.selection) {
    if (piece?.color === state.puzzle.sideToMove) {
      state.selection = name;
      renderBoard();
    }
    return;
  }
  if (name === state.selection) {
    state.selection = null;
    renderBoard();
    return;
  }
  const candidates = state.game.moves({ square: state.selection, verbose: true }).filter((move) => move.to === name);
  if (!candidates.length) {
    if (piece?.color === state.puzzle.sideToMove) state.selection = name;
    else state.selection = null;
    renderBoard();
    return;
  }
  submitBoardMove(state.selection, name, candidates);
}

function submitBoardMove(from, to, availableMoves = state.game.moves({ square: from, verbose: true }).filter((move) => move.to === to)) {
  const promotions = availableMoves.filter((move) => move.promotion);
  if (promotions.length) {
    choosePromotion(state.puzzle.sideToMove, (promotion) => sendMove(from, to, promotion));
    return;
  }
  sendMove(from, to);
}

function choosePromotion(color, onChoose) {
  const dialog = $("promotion-dialog");
  const choices = $("promotion-options");
  const names = { q: "Хатан", r: "Тэрэг", b: "Тэмээ", n: "Морь" };
  choices.replaceChildren();
  for (const type of ["q", "r", "b", "n"]) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "promotion-choice";
    button.textContent = SYMBOLS[`${color}${type}`];
    button.setAttribute("aria-label", `${names[type]} болгох`);
    button.addEventListener("click", () => { dialog.close(); onChoose(type); });
    choices.append(button);
  }
  dialog.showModal();
}

$("promotion-cancel").addEventListener("click", () => $("promotion-dialog").close());

async function loadNextPuzzle() {
  if (state.busy) return;
  state.busy = true;
  feedback("Дараагийн бодлого ачаалж байна…", "loading");
  setConnection("", "Сервертэй холбогдож байна");
  renderBoard();
  updateButtons();
  try {
    const result = await request("/api/puzzles/next");
    const game = new Chess(result.puzzle.fen);
    if (game.turn() !== result.puzzle.sideToMove) throw new Error("Серверийн байрлал ба нүүх тал таарахгүй байна.");
    state.puzzle = result.puzzle;
    state.attemptId = result.attemptId;
    state.game = game;
    state.selection = null;
    state.lastMove = null;
    state.completed = false;
    state.needsSync = false;
    $("puzzle-title").textContent = result.puzzle.title;
    $("instruction").textContent = result.puzzle.instruction;
    $("theme").textContent = result.puzzle.theme;
    $("difficulty").textContent = LEVELS[result.puzzle.difficulty] || "БОДЛОГО";
    $("difficulty").className = `difficulty ${result.puzzle.difficulty}`;
    feedback("Нүүх дүрсээ сонгоод, очих нүдийг товш.");
    setConnection("ready", "Бодлого бэлэн");
  } catch (error) {
    setConnection("error", "Серверт холбогдсонгүй");
    feedback(publicError(error), "error");
    if (!state.puzzle) {
      $("puzzle-title").textContent = "Бодлого ачаалж чадсангүй";
      $("instruction").textContent = "Backend ажиллаж байгаа эсэхийг шалгаад дахин оролдоно уу.";
    }
  } finally {
    state.busy = false;
    renderBoard();
    updateButtons();
  }
}

function applyFen(fen) {
  const nextGame = new Chess(fen);
  state.game = nextGame;
  state.selection = null;
}

function syncBoard(snapshot) {
  if (snapshot.puzzleId !== state.puzzle.id || snapshot.attemptId !== state.attemptId) throw new Error("Сервер өөр бодлогын төлөв буцаалаа.");
  applyFen(snapshot.fen);
  state.completed = Boolean(snapshot.completed);
  if (state.completed) feedback("Бодлого шийдэгдлээ.", "success");
}

async function refreshAttempt() {
  if (!state.puzzle || !state.attemptId) return loadNextPuzzle();
  state.busy = true;
  updateButtons();
  setConnection("", "Төлөв шинэчилж байна");
  try {
    const snapshot = await request(`/api/puzzles/${encodeURIComponent(state.puzzle.id)}/state?attemptId=${encodeURIComponent(state.attemptId)}`);
    syncBoard(snapshot);
    state.needsSync = false;
    setConnection("ready", "Бодлого бэлэн");
  } catch (error) {
    state.needsSync = true;
    setConnection("error", "Төлөв шинэчлэгдсэнгүй");
    feedback(publicError(error), "error");
  } finally {
    state.busy = false;
    renderBoard();
    updateButtons();
  }
}

async function sendMove(from, to, promotion) {
  if (!canMove()) return;
  state.busy = true;
  state.selection = null;
  feedback("Нүүдлийг шалгаж байна…", "loading");
  setConnection("", "Нүүдэл шалгаж байна");
  renderBoard();
  updateButtons();
  try {
    const result = await request(`/api/puzzles/${encodeURIComponent(state.puzzle.id)}/move`, {
      method: "POST",
      body: JSON.stringify({ attemptId: state.attemptId, from, to, ...(promotion ? { promotion } : {}) }),
    });
    if (result.puzzleId !== state.puzzle.id) throw new Error("Сервер өөр бодлогын хариу буцаалаа.");
    if (!result.correct) {
      if (result.fen !== state.game.fen()) throw new Error("Сервер ба самбарын байрлал зөрлөө.");
      feedback(result.message, "error");
      setConnection("ready", "Нүүдэл шалгагдлаа");
      return;
    }
    applyFen(result.fen);
    state.lastMove = result.forcedReplies?.at(-1) || result.move;
    state.completed = Boolean(result.completed);
    if (state.completed) {
      feedback(result.message, "success");
      setConnection("ready", "Бодлого шийдэгдлээ");
    } else if (result.forcedReplies?.length) {
      const replies = result.forcedReplies.map((reply) => reply.san).join(", ");
      feedback(`Зөв. Өрсөлдөгчийн албадсан хариу: ${replies}. Үргэлжлүүл.`, "success");
      setConnection("ready", "Таны ээлж");
    } else {
      feedback(result.message, "success");
      setConnection("ready", "Таны ээлж");
    }
  } catch (error) {
    setConnection("error", "Холболтын төлөвийг шалгаж байна");
    feedback(publicError(error), "error");
    try {
      const snapshot = await request(`/api/puzzles/${encodeURIComponent(state.puzzle.id)}/state?attemptId=${encodeURIComponent(state.attemptId)}`);
      syncBoard(snapshot);
      state.needsSync = false;
      setConnection("ready", "Самбар шинэчлэгдлээ");
    } catch {
      state.needsSync = true;
      feedback("Серверийн төлөвтэй холбогдож чадсангүй. Холболтыг сэргээгээд үргэлжлүүлнэ үү.", "error");
      $("retry-button").hidden = false;
    }
  } finally {
    state.busy = false;
    renderBoard();
    updateButtons();
  }
}

async function resetPuzzle() {
  if (!state.puzzle || !state.attemptId || state.busy) return;
  state.busy = true;
  feedback("Бодлогыг сэргээж байна…", "loading");
  updateButtons();
  try {
    const snapshot = await request(`/api/puzzles/${encodeURIComponent(state.puzzle.id)}/reset`, {
      method: "POST",
      body: JSON.stringify({ attemptId: state.attemptId }),
    });
    syncBoard(snapshot);
    state.lastMove = null;
    state.needsSync = false;
    feedback("Эхний байрлал сэргээгдлээ. Нүүдлээ ол.");
    setConnection("ready", "Бодлого бэлэн");
  } catch (error) {
    feedback(publicError(error), "error");
    setConnection("error", "Сэргээж чадсангүй");
    try {
      const snapshot = await request(`/api/puzzles/${encodeURIComponent(state.puzzle.id)}/state?attemptId=${encodeURIComponent(state.attemptId)}`);
      syncBoard(snapshot);
      state.needsSync = false;
    } catch { state.needsSync = true; $("retry-button").hidden = false; }
  } finally {
    state.busy = false;
    renderBoard();
    updateButtons();
  }
}

function updateButtons() {
  $("reset-button").disabled = !state.puzzle || state.busy;
  $("next-button").disabled = state.busy;
  $("retry-button").hidden = !state.needsSync && Boolean(state.puzzle);
  if (!state.puzzle && !state.busy) $("retry-button").hidden = false;
}

$("reset-button").addEventListener("click", resetPuzzle);
$("next-button").addEventListener("click", loadNextPuzzle);
$("retry-button").addEventListener("click", refreshAttempt);

loadNextPuzzle();

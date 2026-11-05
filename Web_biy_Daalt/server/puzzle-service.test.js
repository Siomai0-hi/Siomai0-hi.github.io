import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { Chess } from "chess.js";
import { ApiError, PuzzleService, validatePuzzleData } from "./puzzle-service.js";

const dataUrl = new URL("./data/puzzles.json", import.meta.url);
const puzzles = JSON.parse(readFileSync(fileURLToPath(dataUrl), "utf8"));
const toUci = (move) => `${move.from}${move.to}${move.promotion ?? ""}`;

function createService() {
  let nextAttempt = 0;
  return new PuzzleService(puzzles, { idFactory: () => `test-attempt-${++nextAttempt}` });
}

test("seed dataset contains legal, verified puzzle lines", () => {
  const validated = validatePuzzleData(puzzles);
  assert.equal(validated.length, 7);
  assert.equal(validated.find((puzzle) => puzzle.id === "mate-07").solution.length, 3);
});

test("seed side-to-move field must match the FEN", () => {
  const inconsistent = puzzles.map((puzzle) => ({ ...puzzle }));
  inconsistent[0].sideToMove = "b";
  assert.throws(() => validatePuzzleData(inconsistent), /Side to move does not match FEN/);
});

test("a legal but incorrect move is rejected without changing server position", () => {
  const service = createService();
  const { puzzle, attemptId } = service.nextPuzzle();
  const initialFen = puzzle.fen;
  const legalWrongMove = new Chess(initialFen).moves({ verbose: true })
    .find((move) => toUci(move) !== "d1h5");
  assert.ok(legalWrongMove, "fixture should have a legal alternative");

  const result = service.submitMove(puzzle.id, attemptId, {
    from: legalWrongMove.from,
    to: legalWrongMove.to,
    ...(legalWrongMove.promotion ? { promotion: legalWrongMove.promotion } : {}),
  });

  assert.equal(result.correct, false);
  assert.equal(result.fen, initialFen);
  assert.equal(service.getState(puzzle.id, attemptId).fen, initialFen);
});

test("correct move completes a mate-in-one puzzle and solution stays private", () => {
  const service = createService();
  const { puzzle, attemptId } = service.nextPuzzle();
  const result = service.submitMove(puzzle.id, attemptId, { from: "d1", to: "h5" });

  assert.equal(result.correct, true);
  assert.equal(result.completed, true);
  assert.equal(new Chess(result.fen).isCheckmate(), true);
  assert.equal("solution" in puzzle, false);
  assert.equal("solution" in result, false);
  assert.equal("solution" in service.getState(puzzle.id, attemptId), false);
  assert.throws(
    () => service.submitMove(puzzle.id, attemptId, { from: "d1", to: "h5" }),
    (error) => error instanceof ApiError && error.status === 409,
  );
});

test("multi-move solution applies the forced reply and then completes", () => {
  const service = createService();
  let current;
  for (let index = 0; index < 7; index += 1) current = service.nextPuzzle();
  const { puzzle, attemptId } = current;
  assert.equal(puzzle.id, "mate-07");
  assert.equal(puzzle.sideToMove, "b");

  const first = service.submitMove(puzzle.id, attemptId, { from: "h3", to: "h1" });
  assert.equal(first.correct, true);
  assert.equal(first.completed, false);
  assert.deepEqual(first.forcedReplies.map((move) => move.san), ["Kg2"]);
  assert.equal(first.sideToMove, "b");
  assert.equal(service.getState(puzzle.id, attemptId).moveCount, 2);

  const last = service.submitMove(puzzle.id, attemptId, { from: "e3", to: "f3" });
  assert.equal(last.correct, true);
  assert.equal(last.completed, true);
  assert.equal(new Chess(last.fen).isCheckmate(), true);
});

test("reset restores a started multi-move attempt", () => {
  const service = createService();
  let current;
  for (let index = 0; index < 7; index += 1) current = service.nextPuzzle();
  const before = current.puzzle.fen;
  service.submitMove(current.puzzle.id, current.attemptId, { from: "h3", to: "h1" });

  const reset = service.reset(current.puzzle.id, current.attemptId);
  assert.equal(reset.fen, before);
  assert.equal(reset.sideToMove, "b");
  assert.equal(reset.completed, false);
  assert.equal(reset.moveCount, 0);
});

test("illegal moves and unknown attempts return safe client errors", () => {
  const service = createService();
  const { puzzle, attemptId } = service.nextPuzzle();
  assert.throws(
    () => service.submitMove(puzzle.id, attemptId, { from: "e2", to: "e5" }),
    (error) => error instanceof ApiError && error.status === 422,
  );
  assert.throws(
    () => service.getState(puzzle.id, "missing-attempt"),
    (error) => error instanceof ApiError && error.status === 404,
  );
});

test("inactive attempts expire when their state is requested", () => {
  let now = 10_000;
  const service = new PuzzleService(puzzles, {
    idFactory: () => "expiring-attempt",
    now: () => now,
    ttlMs: 100,
  });
  const { puzzle, attemptId } = service.nextPuzzle();
  now += 101;
  assert.throws(
    () => service.getState(puzzle.id, attemptId),
    (error) => error instanceof ApiError && error.status === 404,
  );
});

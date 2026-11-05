import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { Chess } from "chess.js";
import { createPuzzleApiServer } from "./api.js";
import { PuzzleService } from "./puzzle-service.js";

const puzzleUrl = new URL("./data/puzzles.json", import.meta.url);
const puzzles = JSON.parse(readFileSync(fileURLToPath(puzzleUrl), "utf8"));

async function startApi(t) {
  let attemptNumber = 0;
  const service = new PuzzleService(puzzles, { idFactory: () => `api-attempt-${++attemptNumber}` });
  const server = createPuzzleApiServer(service, { allowedOrigins: ["http://localhost:5173"] });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const address = server.address();
  return { service, baseUrl: `http://127.0.0.1:${address.port}` };
}

async function json(response) {
  return response.json();
}

test("HTTP API returns a solution-free puzzle and validates moves", async (t) => {
  const { baseUrl } = await startApi(t);
  const response = await fetch(`${baseUrl}/api/puzzles/next`);
  const data = await json(response);
  assert.equal(response.status, 200);
  assert.equal(data.puzzle.id, "mate-01");
  assert.equal(data.puzzle.sideToMove, "w");
  assert.equal("solution" in data.puzzle, false);
  assert.equal(JSON.stringify(data).includes("d1h5"), false);

  const wrong = new Chess(data.puzzle.fen).moves({ verbose: true }).find((move) => `${move.from}${move.to}` !== "d1h5");
  const wrongResponse = await fetch(`${baseUrl}/api/puzzles/${data.puzzle.id}/move`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ attemptId: data.attemptId, from: wrong.from, to: wrong.to }),
  });
  const wrongData = await json(wrongResponse);
  assert.equal(wrongData.correct, false);
  assert.equal(wrongData.fen, data.puzzle.fen);

  const correctResponse = await fetch(`${baseUrl}/api/puzzles/${data.puzzle.id}/move`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ attemptId: data.attemptId, from: "d1", to: "h5" }),
  });
  const solved = await json(correctResponse);
  assert.equal(solved.completed, true);
  assert.equal(new Chess(solved.fen).isCheckmate(), true);
  assert.equal("solution" in solved, false);

  const afterCompletion = await fetch(`${baseUrl}/api/puzzles/${data.puzzle.id}/move`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ attemptId: data.attemptId, from: "d1", to: "h5" }),
  });
  assert.equal(afterCompletion.status, 409);
});

test("HTTP API supports forced replies, state recovery, and reset", async (t) => {
  const { baseUrl } = await startApi(t);
  let data;
  for (let index = 0; index < 7; index += 1) {
    data = await json(await fetch(`${baseUrl}/api/puzzles/next`));
  }
  assert.equal(data.puzzle.id, "mate-07");

  const first = await json(await fetch(`${baseUrl}/api/puzzles/mate-07/move`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ attemptId: data.attemptId, from: "h3", to: "h1" }),
  }));
  assert.deepEqual(first.forcedReplies.map((move) => move.san), ["Kg2"]);
  assert.equal(first.completed, false);

  const state = await json(await fetch(`${baseUrl}/api/puzzles/mate-07/state?attemptId=${data.attemptId}`));
  assert.equal(state.fen, first.fen);
  assert.equal("solution" in state, false);

  const resetResponse = await fetch(`${baseUrl}/api/puzzles/mate-07/reset`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ attemptId: data.attemptId }),
  });
  const reset = await json(resetResponse);
  assert.equal(reset.fen, data.puzzle.fen);
  assert.equal(reset.moveCount, 0);

  const last = await json(await fetch(`${baseUrl}/api/puzzles/mate-07/move`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ attemptId: data.attemptId, from: "h3", to: "h1" }),
  }));
  const solved = await json(await fetch(`${baseUrl}/api/puzzles/mate-07/move`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ attemptId: data.attemptId, from: "e3", to: "f3" }),
  }));
  assert.equal(last.completed, false);
  assert.equal(solved.completed, true);
  assert.equal(new Chess(solved.fen).isCheckmate(), true);
});

test("HTTP API reports malformed, illegal, missing, and disallowed requests", async (t) => {
  const { baseUrl } = await startApi(t);
  const next = await json(await fetch(`${baseUrl}/api/puzzles/next`));

  const missing = await fetch(`${baseUrl}/api/unknown`);
  assert.equal(missing.status, 404);
  const noAttempt = await fetch(`${baseUrl}/api/puzzles/mate-01/state?attemptId=missing`);
  assert.equal(noAttempt.status, 404);
  const wrongType = await fetch(`${baseUrl}/api/puzzles/mate-01/move`, { method: "POST", body: "{}" });
  assert.equal(wrongType.status, 415);
  const malformed = await fetch(`${baseUrl}/api/puzzles/mate-01/move`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{",
  });
  assert.equal(malformed.status, 400);
  const badMove = await fetch(`${baseUrl}/api/puzzles/mate-01/move`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ attemptId: next.attemptId, from: "e2", to: "e5" }),
  });
  assert.equal(badMove.status, 422);
  const disallowedOrigin = await fetch(`${baseUrl}/api/puzzles/next`, { headers: { Origin: "https://unknown.example" } });
  assert.equal(disallowedOrigin.status, 403);
});

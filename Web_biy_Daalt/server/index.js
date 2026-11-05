import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { PuzzleService } from "./puzzle-service.js";
import { createPuzzleApiServer } from "./api.js";

const directory = dirname(fileURLToPath(import.meta.url));
const puzzleData = JSON.parse(await readFile(resolve(directory, "data/puzzles.json"), "utf8"));
const service = new PuzzleService(puzzleData);
const port = Number(process.env.PUZZLE_API_PORT ?? 3001);
const host = process.env.PUZZLE_API_HOST ?? "127.0.0.1";
const defaultOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
];
const allowedOrigins = (process.env.PUZZLE_ALLOWED_ORIGINS ?? defaultOrigins.join(","))
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PUZZLE_API_PORT must be a valid TCP port.");

const server = createPuzzleApiServer(service, { allowedOrigins });
server.listen(port, host, () => console.log(`Puzzle API listening on http://${host}:${port}`));
server.on("error", (error) => {
  console.error("Could not start Puzzle API:", error.message);
  process.exitCode = 1;
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => process.exit(0)));
}

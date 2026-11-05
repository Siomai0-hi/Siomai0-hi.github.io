import { createServer } from "node:http";
import { ApiError } from "./puzzle-service.js";

const MAX_BODY_BYTES = 8192;

function sendJson(response, status, body) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  response.end(JSON.stringify(body));
}

function readJson(request) {
  if (!request.headers["content-type"]?.toLowerCase().startsWith("application/json")) {
    throw new ApiError(415, "UNSUPPORTED_MEDIA_TYPE", "Хүсэлтийг JSON хэлбэрээр илгээнэ үү.");
  }
  return new Promise((resolveBody, reject) => {
    const chunks = [];
    let bytes = 0;
    let settled = false;
    request.on("data", (chunk) => {
      if (settled) return;
      bytes += chunk.length;
      if (bytes > MAX_BODY_BYTES) {
        settled = true;
        reject(new ApiError(413, "REQUEST_TOO_LARGE", "Хүсэлтийн хэмжээ хэтэрсэн."));
        request.resume();
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => {
      if (settled) return;
      settled = true;
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
        if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Object required");
        resolveBody(body);
      } catch {
        reject(new ApiError(400, "INVALID_JSON", "JSON хүсэлтийн бүтэц буруу байна."));
      }
    });
    request.on("error", (error) => {
      if (!settled) { settled = true; reject(error); }
    });
  });
}

function setCors(request, response, allowedOrigins) {
  const origin = request.headers.origin;
  if (!origin) return;
  if (!allowedOrigins.has(origin)) throw new ApiError(403, "ORIGIN_NOT_ALLOWED", "Энэ эх сурвалжаас API ашиглах боломжгүй.");
  response.setHeader("Access-Control-Allow-Origin", origin);
  response.setHeader("Vary", "Origin");
  response.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type");
  response.setHeader("Access-Control-Max-Age", "600");
}

export function createPuzzleApiServer(service, { allowedOrigins = [] } = {}) {
  const origins = allowedOrigins instanceof Set ? allowedOrigins : new Set(allowedOrigins);

  async function handle(request, response) {
    try {
      setCors(request, response, origins);
      if (request.method === "OPTIONS") {
        response.writeHead(204);
        response.end();
        return;
      }
      const url = new URL(request.url, "http://localhost");
      if (request.method === "GET" && url.pathname === "/api/health") {
        sendJson(response, 200, { status: "ok", puzzleCount: service.puzzles.length });
        return;
      }
      if (request.method === "GET" && url.pathname === "/api/puzzles/next") {
        sendJson(response, 200, service.nextPuzzle());
        return;
      }
      const stateMatch = url.pathname.match(/^\/api\/puzzles\/([a-z0-9-]{1,64})\/state$/);
      if (request.method === "GET" && stateMatch) {
        sendJson(response, 200, service.getState(stateMatch[1], url.searchParams.get("attemptId")));
        return;
      }
      const moveMatch = url.pathname.match(/^\/api\/puzzles\/([a-z0-9-]{1,64})\/move$/);
      if (request.method === "POST" && moveMatch) {
        const body = await readJson(request);
        sendJson(response, 200, service.submitMove(moveMatch[1], body.attemptId, body));
        return;
      }
      const resetMatch = url.pathname.match(/^\/api\/puzzles\/([a-z0-9-]{1,64})\/reset$/);
      if (request.method === "POST" && resetMatch) {
        const body = await readJson(request);
        sendJson(response, 200, service.reset(resetMatch[1], body.attemptId));
        return;
      }
      sendJson(response, 404, { error: { code: "NOT_FOUND", message: "API route олдсонгүй." } });
    } catch (error) {
      if (error instanceof ApiError) {
        sendJson(response, error.status, { error: { code: error.code, message: error.message } });
        return;
      }
      console.error("Puzzle API failure:", error);
      sendJson(response, 500, { error: { code: "INTERNAL_ERROR", message: "Серверийн алдаа гарлаа. Дахин оролдоно уу." } });
    }
  }

  return createServer(handle);
}

import { retry, withTimeout } from "./async.js";
import { mockApi } from "./mockApi.js";

export async function checkOne(number, {
  api = mockApi, timeout = 1500, retries = 0, delay = 0, signal
} = {}) {
  if (signal?.aborted) return { number, status: "aborted" };
  if (typeof number !== "string" || !/^[0-9]{6}$/.test(number) || number.length !== 6) {
    return { number, status: "invalid" };
  }
  try {
    const data = await retry(
      () => withTimeout(innerSignal => api(number, innerSignal), timeout, signal),
      { retries, delay, signal }
    );
    return { number, status: "ok", winner: data.winner };
  } catch (error) {
    if (signal?.aborted || error?.name === "AbortError") return { number, status: "aborted" };
    if (error?.name === "TimeoutError") return { number, status: "timeout" };
    return { number, status: "error" };
  }
}

export async function mapLimit(items, limit, fn) {
  if (!Number.isSafeInteger(limit) || limit < 1) throw new RangeError("limit ≥ 1");
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next++;
      results[index] = await fn(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

export function checkMany(numbers, limit, options = {}) {
  return mapLimit(numbers, limit, number => checkOne(number, options));
}

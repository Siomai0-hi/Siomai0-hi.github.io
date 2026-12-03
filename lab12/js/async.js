const abortError = () => new DOMException("Хүсэлт цуцлагдлаа.", "AbortError");

export function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(abortError());
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", abort);
      resolve();
    }, ms);
    function abort() {
      clearTimeout(timer);
      reject(abortError());
    }
    signal?.addEventListener("abort", abort, { once: true });
  });
}

// Ажил тусдаа signal авна. Гаднаас цуцлах, хугацаа дуусахад таймер ба хүсэлтийг цэвэрлэнэ.
export async function withTimeout(task, ms, signal) {
  if (signal?.aborted) throw abortError();
  const controller = new AbortController();
  const abort = () => controller.abort(abortError());
  const timer = setTimeout(() => {
    controller.abort(new DOMException("Хүлээлгийн хугацаа дууслаа.", "TimeoutError"));
  }, ms);
  signal?.addEventListener("abort", abort, { once: true });
  let onAbort;
  const interrupted = new Promise((_, reject) => {
    onAbort = () => reject(controller.signal.reason);
    controller.signal.addEventListener("abort", onAbort, { once: true });
  });
  try {
    return await Promise.race([interrupted, task(controller.signal)]);
  } finally {
    clearTimeout(timer);
    controller.signal.removeEventListener("abort", onAbort);
    signal?.removeEventListener("abort", abort);
  }
}

export async function retry(task, { retries = 0, delay = 0, signal } = {}) {
  if (!Number.isSafeInteger(retries) || retries < 0) throw new RangeError("retries ≥ 0");
  for (let attempt = 0; ; attempt++) {
    if (signal?.aborted) throw abortError();
    try {
      return await task(attempt);
    } catch (error) {
      if (signal?.aborted) throw abortError();
      if (error?.name === "AbortError" || attempt >= retries) throw error;
      await sleep(delay, signal);
    }
  }
}

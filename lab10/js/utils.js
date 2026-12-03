export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
export const average = (...nums) => nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
export const greet = (name = "Зочин") => `Сайн байна уу, ${name}!`;
export const makeCounter = (start = 0) => () => ++start;
export const applyN = (fn, n, x) => {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError("n ≥ 0");
  let result = x;
  for (let i = 0; i < n; i++) result = fn(result);
  return result;
};
export const compose = (f, g) => x => f(g(x));

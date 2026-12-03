// Тоолох бодлогууд сөрөг бус бүхэл тоо авна.
function isSafeInteger(n) {
  return typeof n === "number" && n % 1 === 0 && n >= -9007199254740991 && n <= 9007199254740991;
}

function requireNatural(n) {
  if (!isSafeInteger(n) || n < 0) throw new RangeError("Сөрөг бус бүхэл тоо оруулна уу.");
}

export function sumTo(n) {
  requireNatural(n);
  let total = 0;
  for (let i = 1; i <= n; i++) total += i;
  return total;
}

export function factorial(n) {
  requireNatural(n);
  let product = 1;
  for (let i = 2; i <= n; i++) product *= i;
  return product;
}

export function isPrime(n) {
  if (!isSafeInteger(n) || n < 2) return false;
  for (let divisor = 2; divisor * divisor <= n; divisor++) {
    if (n % divisor === 0) return false;
  }
  return true;
}

export function fizzBuzz(n) {
  requireNatural(n);
  const result = [];
  for (let i = 1; i <= n; i++) {
    let word = "";
    if (i % 3 === 0) word += "Fizz";
    if (i % 5 === 0) word += "Buzz";
    result[i - 1] = word || i;
  }
  return result;
}

export function countVowels(text) {
  let count = 0;
  for (const ch of text) {
    for (const vowel of "aeiouAEIOUаэиоуөүыяеёюАЭИОУӨҮЫЯЕЁЮ") {
      if (ch === vowel) { count++; break; }
    }
  }
  return count;
}

export function isPalindrome(text) {
  const upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZАБВГДЕЁЖЗИЙКЛМНОӨПРСТУҮФХЦЧШЩЪЫЬЭЮЯ";
  const lower = "abcdefghijklmnopqrstuvwxyzабвгдеёжзийклмноөпрстуүфхцчшщъыьэюя";
  const letters = [];
  for (let ch of text) {
    let skip = false;
    for (const separator of " \t\r\n.,!?-:;«»") {
      if (ch === separator) { skip = true; break; }
    }
    if (skip) continue;
    for (let i = 0; i < upper.length; i++) {
      if (ch === upper[i]) { ch = lower[i]; break; }
    }
    letters[letters.length] = ch;
  }
  for (let i = 0; i < letters.length / 2; i++) {
    if (letters[i] !== letters[letters.length - 1 - i]) return false;
  }
  return true;
}

export function maxOf(numbers) {
  let largest = numbers[0];
  for (const n of numbers) if (n > largest) largest = n;
  return largest;
}

export function digitSum(n) {
  if (!isSafeInteger(n)) throw new RangeError("Бүхэл тоо оруулна уу.");
  if (n < 0) n = -n;
  let sum = 0;
  while (n > 0) {
    const digit = n % 10;
    sum += digit;
    n = (n - digit) / 10;
  }
  return sum;
}

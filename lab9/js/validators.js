// Unicode-ийн бүх аравтын цифрийг танина.
const digit = /\p{Decimal_Number}/u;
const space = /\s/;

export function validateName(value) {
  const name = value.trim();
  const length = [...name].length;
  if (digit.test(name)) return false;
  return length >= 2 && length <= 50;
}

export function validateEmail(value) {
  if (space.test(value)) return false;
  return /^[^@]+@[^@.]+(\.[^@.]+)+$/.test(value);
}

export function validatePassword(value) {
  const characters = [...value];
  if (characters.length < 8 || space.test(value)) return false;
  if (!digit.test(value)) return false;

  const letters = value.replace(/\P{Letter}/gu, "");
  return /\p{Script=Latin}|\p{Script=Cyrillic}/u.test(letters);
}

export function validateMessage(value) {
  const message = value.trim();
  const length = [...message].length;
  return length >= 10 && length <= 500;
}

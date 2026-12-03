export function validateName(value) {
  const name = value.trim();
  const length = [...name].length;
  return length >= 2 && length <= 50 && !/\p{Nd}/u.test(name);
}

export function validateEmail(value) {
  return !/\s/.test(value) && /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(value);
}

export function validatePassword(value) {
  return [...value].length >= 8 && !/\s/.test(value)
    && /(?=\p{L})[\p{Script=Latin}\p{Script=Cyrillic}]/u.test(value) && /\p{Nd}/u.test(value);
}

export function validateMessage(value) {
  const length = [...value.trim()].length;
  return length >= 10 && length <= 500;
}

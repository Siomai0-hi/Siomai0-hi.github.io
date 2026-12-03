import { validateName, validateEmail, validatePassword, validateMessage } from "./validators.js";
import { sumTo, factorial, isPrime, fizzBuzz, countVowels, isPalindrome, maxOf, digitSum } from "./algorithms.js";

const samples = ["42", 42, true, null, undefined, "", 0.1 + 0.2];
console.table(samples.map(value => ({
  value, type: typeof value, number: Number(value), boolean: Boolean(value), string: String(value)
})));
console.log("0.1 + 0.2 =", 0.1 + 0.2, "0.3-тай тэнцүү эсэх", 0.1 + 0.2 === 0.3);
console.table({
  sumTo: sumTo(5), factorial: factorial(5), isPrime: isPrime(17), fizzBuzz: fizzBuzz(15).join(", "),
  countVowels: countVowels("Өглөө"), isPalindrome: isPalindrome("хөх"), maxOf: maxOf([-4, -1]), digitSum: digitSum(2026)
});

const rules = {
  name: [validateName, "Нэр 2–50 тэмдэгттэй, тоогүй байна."],
  email: [validateEmail, "Нэр@домэйн.өргөтгөл хэлбэрээр, зайгүй бичнэ үү."],
  password: [validatePassword, "Дор хаяж 8 тэмдэгт, латин эсвэл кирилл үсэг, тоо оруулна уу. Зай авч болохгүй."],
  message: [validateMessage, "Санал хүсэлтээ 10–500 тэмдэгтээр бичнэ үү."]
};

const form = document.querySelector("form");
const status = document.querySelector("#status");
function check(input) {
  const [validate, message] = rules[input.name];
  const valid = validate(input.value);
  document.getElementById(input.name + "-error").textContent = valid ? "" : message;
  input.setAttribute("aria-invalid", String(!valid));
  return valid;
}

form.addEventListener("input", ({ target }) => {
  status.textContent = "";
  if (target.getAttribute("aria-invalid") === "true") check(target);
});
form.addEventListener("submit", event => {
  event.preventDefault();
  const invalid = Object.keys(rules).map(name => form.elements[name]).filter(input => !check(input));
  status.textContent = invalid.length ? "Тэмдэглэсэн талбаруудыг засна уу." : "Санал хүсэлт бүх шалгуурыг хангалаа.";
  invalid[0]?.focus();
});

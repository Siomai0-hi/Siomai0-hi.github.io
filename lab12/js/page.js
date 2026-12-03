import { checkMany } from "./checks.js";

const messages = {
  invalid: "Буруу дугаар", timeout: "Хугацаа дууссан", error: "Серверийн алдаа", aborted: "Цуцлагдсан"
};

export function setBusy(form, busy) {
  form.setAttribute("aria-busy", String(busy));
  for (const input of form.querySelectorAll("textarea, input, #submit")) input.disabled = busy;
  form.querySelector("#cancel").disabled = !busy;
}

export function showResult(list, result) {
  const row = document.createElement("li");
  const label = result.status === "ok" ? (result.winner ? "Хожсон" : "Хожоогүй") : messages[result.status];
  row.textContent = result.number + " — " + label;
  list.append(row);
}

export function bindForm(root, check = checkMany) {
  const form = root.querySelector("form");
  const input = form.querySelector("#numbers");
  const cancel = form.querySelector("#cancel");
  const status = root.querySelector("#status");
  const results = root.querySelector("#results");
  let active;
  async function onSubmit(event) {
    event.preventDefault();
    if (active) return;
    const numbers = input.value.split(/[\s,]+/).filter(Boolean);
    if (!numbers.length) {
      results.replaceChildren();
      status.textContent = "Дор хаяж нэг дугаар оруулна уу.";
      input.focus();
      return;
    }
    active = new AbortController();
    const limit = form.querySelector("#limit").valueAsNumber;
    setBusy(form, true);
    cancel.focus();
    results.replaceChildren();
    status.textContent = `${numbers.length} дугаар шалгаж байна…`;
    try {
      const rows = await check(numbers, limit, { signal: active.signal });
      for (const row of rows) showResult(results, row);
      status.textContent = active.signal.aborted ? "Шалгалтыг цуцаллаа." : `${rows.length} дугаарын шалгалт дууслаа.`;
    } catch {
      status.textContent = "Шалгах явцад алдаа гарлаа.";
    } finally {
      active = null;
      const restore = document.activeElement === cancel;
      setBusy(form, false);
      if (restore) form.querySelector("#submit").focus();
    }
  }
  form.addEventListener("submit", onSubmit);
  cancel.addEventListener("click", () => active?.abort());
  return onSubmit;
}

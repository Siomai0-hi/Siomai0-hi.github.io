import { bindForm } from "./page.js";
import { checkMany } from "./checks.js";
import { MOCK_DELAY } from "./mockApi.js";

bindForm(document);
const button = document.querySelector("#benchmark");
const table = document.querySelector("table");
const body = table.querySelector("tbody");
const state = document.querySelector("#bench-status");
button.addEventListener("click", async () => {
  button.disabled = true;
  table.hidden = true;
  body.replaceChildren();
  const numbers = ["000001", "000002", "000003", "000004", "000005"];
  try {
    for (const limit of [1, 3, 5]) {
      state.textContent = `Зэрэг шалгах хүсэлт: ${limit}. Хэмжиж байна…`;
      const start = performance.now();
      await checkMany(numbers, limit);
      const measured = Math.round(performance.now() - start);
      const ideal = Math.ceil(numbers.length / limit) * MOCK_DELAY;
      const row = body.insertRow();
      for (const value of [limit, ideal + " мс", measured + " мс"]) row.insertCell().textContent = value;
      table.hidden = false;
    }
    state.textContent = "Онолын хугацаа нь хүсэлтийн ээлжийн тоог 200 мс-ээр үржүүлсэн утга. Хөтчийн таймер болон хүсэлт боловсруулах хугацаа хэмжилтэд нөлөөлнө.";
  } finally {
    button.disabled = false;
  }
});

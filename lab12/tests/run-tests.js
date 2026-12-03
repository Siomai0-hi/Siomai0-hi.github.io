import { sleep, withTimeout, retry } from "../js/async.js";
import { checkOne, mapLimit, checkMany } from "../js/checks.js";
import { bindForm, setBusy, showResult } from "../js/page.js";

const cases = [];
const test = (name, run) => cases.push({ name, run });
function equal(actual, expected) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`Хүлээсэн ${JSON.stringify(expected)}, ирсэн ${JSON.stringify(actual)}`);
  }
}
async function rejects(action, name) {
  try { await action(); }
  catch (error) { equal(error.name, name); return; }
  throw new Error(name + " хүлээсэн");
}
const ticket = "000003";
const win = async () => ({ winner: true });
const fail = () => { throw new Error("offline"); };
const stopped = () => AbortSignal.abort();

// 1. sleep, withTimeout, retry — 12
test("sleep асинхрон дуусна", async () => {
  const trace = [];
  const wait = sleep(1).then(() => trace.push("end"));
  trace.push("start");
  await wait;
  equal(trace, ["start", "end"]);
});
test("sleep өмнө цуцлагдсан", () => rejects(() => sleep(50, stopped()), "AbortError"));
test("sleep явцад цуцлах", async () => {
  const c = new AbortController();
  const wait = sleep(500, c.signal);
  c.abort();
  await rejects(() => wait, "AbortError");
});
test("withTimeout үр дүн дамжуулах", async () => equal(await withTimeout(() => 7, 100), 7));
test("withTimeout ажлын алдаа", () => rejects(() => withTimeout(fail, 100), "Error"));
test("withTimeout хугацаа дуусахад ажлын signal цуцлагдана", async () => {
  let signal;
  await rejects(() => withTimeout(s => { signal = s; return sleep(300, s); }, 2), "TimeoutError");
  equal(signal.aborted, true);
});
test("withTimeout гаднаас цуцлах", async () => {
  const c = new AbortController();
  const wait = withTimeout(s => sleep(200, s), 300, c.signal);
  c.abort();
  await rejects(() => wait, "AbortError");
});
test("retry эхний амжилт", async () => equal(await retry(i => i, { retries: 2 }), 0));
test("retry хоёр дахь оролдлого", async () => {
  equal(await retry(i => i === 0 ? fail() : i, { retries: 1 }), 1);
});
test("retry зөв тоогоор дуусах", async () => {
  let attempts = 0;
  await rejects(() => retry(() => { attempts++; fail(); }, { retries: 2 }), "Error");
  equal(attempts, 3);
});
test("retry AbortError дээр зогсох", async () => {
  let attempts = 0;
  await rejects(() => retry(() => {
    attempts++;
    throw new DOMException("stop", "AbortError");
  }, { retries: 1 }), "AbortError");
  equal(attempts, 1);
});
test("retry завсарлагааны үед цуцлах", async () => {
  const c = new AbortController();
  let attempts = 0;
  const wait = retry(() => { attempts++; fail(); }, { retries: 2, delay: 100, signal: c.signal });
  setTimeout(() => c.abort(), 1);
  await rejects(() => wait, "AbortError");
  equal(attempts, 1);
});

// 2. checkOne — 12
test("эхний тэгүүд хадгалагдах", async () => {
  equal(await checkOne(ticket, { api: number => ({ winner: number === ticket }) }),
    { number: ticket, status: "ok", winner: true });
});
test("хожоогүй дугаар", async () => equal((await checkOne(ticket, { api: () => ({ winner: false }) })).winner, false));
for (const [name, value] of [["хоосон", ""], ["богино", "12345"], ["урт", "1234567"], ["үсэгтэй", "abc123"]]) {
  test(name + " дугаарт API дуудагдахгүй", async () => {
    let calls = 0;
    equal((await checkOne(value, { api: () => { calls++; return win(); } })).status, "invalid");
    equal(calls, 0);
  });
}
test("checkOne timeout", async () => equal((await checkOne(ticket, { api: (_, s) => sleep(200, s), timeout: 1 })).status, "timeout"));
test("checkOne серверийн алдаа", async () => equal((await checkOne(ticket, { api: fail })).status, "error"));
test("checkOne өмнө цуцлагдсан", async () => equal((await checkOne(ticket, { signal: stopped() })).status, "aborted"));
test("checkOne явцад цуцлагдсан", async () => {
  const c = new AbortController();
  const wait = checkOne(ticket, { signal: c.signal });
  c.abort();
  equal((await wait).status, "aborted");
});
test("checkOne түр алдаа арилна", async () => {
  let attempts = 0;
  const result = await checkOne(ticket, { api: () => ++attempts === 1 ? fail() : win(), retries: 1 });
  equal([attempts, result.status], [2, "ok"]);
});
test("checkOne бүх оролдлого дуусна", async () => {
  let attempts = 0;
  const result = await checkOne(ticket, { api: () => { attempts++; fail(); }, retries: 2 });
  equal([attempts, result.status], [3, "error"]);
});

// 3. mapLimit, checkMany — 16
test("mapLimit хоосон", async () => equal(await mapLimit([], 3, fail), []));
test("mapLimit дараалсан", async () => {
  const log = [];
  await mapLimit([1, 2, 3], 1, async n => { log.push(n); await sleep(1); log.push(-n); });
  equal(log, [1, -1, 2, -2, 3, -3]);
});
test("mapLimit зэрэг 3", async () => {
  let active = 0, peak = 0;
  await mapLimit([1, 2, 3, 4, 5, 6], 3, async () => {
    peak = Math.max(peak, ++active);
    await sleep(3);
    active--;
  });
  equal(peak, 3);
});
test("mapLimit limit > урт", async () => equal(await mapLimit([1, 2], 7, n => n + 1), [2, 3]));
test("mapLimit дуусах дарааллаас үл хамаарна", async () => {
  equal(await mapLimit([15, 0, 1], 3, async n => { await sleep(n); return n; }), [15, 0, 1]);
});
test("mapLimit индекс дамжуулна", async () => equal(await mapLimit(["а", "б"], 1, (_, i) => i), [0, 1]));
test("mapLimit тэг хязгаар", () => rejects(() => mapLimit([1], 0, win), "RangeError"));
test("mapLimit бутархай хязгаар", () => rejects(() => mapLimit([], 1.5, win), "RangeError"));
test("mapLimit алдаа дамжуулна", () => rejects(() => mapLimit([1], 1, fail), "Error"));
test("checkMany хоосон", async () => equal(await checkMany([], 1), []));
test("checkMany холимог оролт", async () => {
  equal((await checkMany(["x", ticket], 2, { api: win })).map(r => r.status), ["invalid", "ok"]);
});
test("checkMany давхардсан дугаар", async () => {
  equal((await checkMany([ticket, ticket], 2, { api: win })).map(r => r.number), [ticket, ticket]);
});
test("checkMany серверийн алдаа бусдад нөлөөлөхгүй", async () => {
  const rows = await checkMany([ticket, "000001"], 1, { api: n => n === ticket ? fail() : win() });
  equal(rows.map(r => r.status), ["error", "ok"]);
});
test("checkMany урьдчилан цуцлах", async () => {
  equal((await checkMany([ticket, ticket], 1, { signal: stopped() })).map(r => r.status), ["aborted", "aborted"]);
});
test("checkMany дараалалд буй хүсэлт эхлэхгүй", async () => {
  let calls = 0;
  const c = new AbortController();
  const wait = checkMany([ticket, ticket, ticket], 1, {
    signal: c.signal, api: (_, s) => { calls++; return sleep(100, s); }
  });
  c.abort();
  equal((await wait).map(r => r.status), ["aborted", "aborted", "aborted"]);
  equal(calls, 1);
});
test("checkMany хугацаа дууссаны дараа үргэлжлэх", async () => {
  const rows = await checkMany([ticket, "000001"], 1, { timeout: 2, api: (n, s) => n === ticket ? sleep(200, s) : win() });
  equal(rows.map(r => r.status), ["timeout", "ok"]);
});

// 4. Хуудасны бодит HTML дээрх 5 DOM тест.
if (typeof document !== "undefined") {
  const html = await (await fetch("../index.html")).text();
  const template = new DOMParser().parseFromString(html, "text/html").querySelector(".split");
  const fixture = () => document.importNode(template, true);
  test("setBusy оруулах хэсэг, товчнуудыг түгжинэ", () => {
    const form = fixture().querySelector("form");
    setBusy(form, true);
    equal([...form.querySelectorAll("textarea,input,button")].map(el => el.disabled), [true, true, true, false]);
  });
  test("setBusy товчнуудыг сэргээнэ", () => {
    const form = fixture().querySelector("form");
    setBusy(form, true);
    setBusy(form, false);
    equal([...form.querySelectorAll("textarea,input,button")].map(el => el.disabled), [false, false, false, true]);
  });
  test("showResult хэрэглэгчийн тэмдэгтүүдийг текстээр харуулна", () => {
    const list = fixture().querySelector("#results");
    showResult(list, { number: "<b>123</b>", status: "invalid" });
    equal(list.textContent, "<b>123</b> — Буруу дугаар");
    equal(list.querySelector("b"), null);
  });
  test("onSubmit дугааруудыг задалж үр дүнг үзүүлнэ", async () => {
    const root = fixture();
    root.querySelector("textarea").value = "000001, 000003\n000005";
    const submit = bindForm(root, (numbers, limit) => {
      equal(limit, 3);
      return checkMany(numbers, limit, { api: win });
    });
    await submit(new Event("submit", { cancelable: true }));
    equal(root.querySelectorAll("li").length, 3);
    equal(root.querySelector("li").textContent, "000001 — Хожсон");
  });
  test("цуцлах товч явж буй шалгалтыг зогсооно", async () => {
    const root = fixture();
    const submit = bindForm(root);
    const wait = submit(new Event("submit", { cancelable: true }));
    root.querySelector("#cancel").click();
    await wait;
    equal(root.querySelector("#status").textContent, "Шалгалтыг цуцаллаа.");
    equal(root.querySelector("#submit").disabled, false);
    equal([...root.querySelectorAll("li")].every(row => row.textContent.endsWith("Цуцлагдсан")), true);
  });
}

let passed = 0;
for (const { name, run } of cases) {
  let message;
  try {
    await run();
    passed++;
    message = "✓ " + name;
  } catch (error) {
    message = "✗ " + name + " · " + error.message;
    console.error(message);
  }
  if (typeof document !== "undefined") {
    const row = document.createElement("li");
    row.textContent = message;
    document.querySelector("#tests").append(row);
  }
}
const summary = `${passed}/${cases.length} тест тэнцсэн.`;
if (typeof document !== "undefined") document.querySelector("#summary").textContent = summary;
else {
  console.log(summary);
  if (passed !== cases.length) process.exitCode = 1;
}

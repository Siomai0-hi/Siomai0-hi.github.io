import { sleep } from "./async.js";

// Тогтмол хариу нь ижил дугаарыг өөр горимоор харьцуулах боломж өгнө.
export const MOCK_DELAY = 200;
export async function mockApi(number, signal) {
  await sleep(MOCK_DELAY, signal);
  return { winner: Number(number) % 3 === 0 };
}

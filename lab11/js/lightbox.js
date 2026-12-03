import { wrapIndex } from "./tabs.js";

export const stepIndex = (index, delta, length) => wrapIndex(index + delta, length);
export const captionText = (photo, index, length) =>
  `${index + 1} / ${length} · ${photo.title} · ${photo.place}`;

export function bindLightbox(dialog) {
  const image = dialog.querySelector("img");
  const caption = dialog.querySelector("#caption");
  let list = [];
  let index = 0;
  let opener;

  function show(delta) {
    index = stepIndex(index, delta, list.length);
    const photo = list[index];
    image.src = photo.src;
    image.alt = photo.title;
    caption.textContent = captionText(photo, index, list.length);
  }
  dialog.querySelector("#prev").addEventListener("click", () => show(-1));
  dialog.querySelector("#next").addEventListener("click", () => show(1));
  dialog.querySelector("#close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    show(event.key === "ArrowLeft" ? -1 : 1);
  });
  dialog.addEventListener("close", () => opener?.focus());

  return (photos, id, button) => {
    list = photos;
    index = list.findIndex(photo => photo.id === id);
    if (index < 0) return;
    opener = button;
    show(0);
    dialog.showModal();
  };
}

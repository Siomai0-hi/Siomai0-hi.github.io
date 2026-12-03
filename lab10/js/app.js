import { photos } from "./photos.js";
import { validateName } from "../../lab9/js/validators.js";
import { FeaturedAlbum } from "./album.js";
import { places, filterByPlace, newestFirst, searchPhotos } from "./photoTools.js";
import { renderCards } from "./cards.js";

const album = new FeaturedAlbum(photos);
const query = document.querySelector("#query");
const place = document.querySelector("#place");
const order = document.querySelector("#order");
const cards = document.querySelector("#cards");
const status = document.querySelector("#status");
const form = document.querySelector("form");

function updatePlaces() {
  const selection = place.value;
  place.replaceChildren(new Option("Бүх газар", ""), ...places(album.photos).map(p => new Option(p, p)));
  place.value = selection;
}

export function currentList() {
  const source = order.value === "featured" ? album.featured : album.photos;
  const filtered = searchPhotos(filterByPlace(source, place.value), query.value);
  return order.value === "recent" ? newestFirst(filtered) : filtered;
}

function render() {
  const list = currentList();
  renderCards(cards, list);
  status.textContent = list.length ? `${list.length} зураг` : "Тохирох зураг олдсонгүй.";
}

cards.addEventListener("click", event => {
  const button = event.target.closest("[data-like]");
  if (!button) return;
  album.like(Number(button.dataset.like));
  render();
  cards.querySelector(`[data-like="${button.dataset.like}"]`)?.focus();
});
query.addEventListener("input", render);
place.addEventListener("change", render);
order.addEventListener("change", render);
form.addEventListener("input", ({ target }) => target.setCustomValidity(""));
form.addEventListener("submit", async event => {
  event.preventDefault();
  const submit = form.querySelector("button");
  if (submit.disabled) return;
  const { title, place: location, date, image } = form.elements;
  for (const field of [title, location]) {
    field.setCustomValidity(validateName(field.value) ? "" : "2–50 тэмдэгтээр, тоогүй бичнэ үү.");
  }
  if (!form.reportValidity()) return;
  const file = image.files[0];
  const src = URL.createObjectURL(file);
  for (const field of form.elements) field.disabled = true;
  try {
    const preview = new Image();
    preview.src = src;
    await preview.decode();
  } catch {
    URL.revokeObjectURL(src);
    image.setCustomValidity("Энэ файлыг зураг болгон нээж чадсангүй. Өөр зураг сонгоно уу.");
  } finally {
    for (const field of form.elements) field.disabled = false;
  }
  if (!form.reportValidity()) return;
  const added = album.add({ title: title.value.trim(), place: location.value.trim(), date: date.value, src });
  form.reset();
  query.value = place.value = "";
  order.value = "all";
  updatePlaces();
  render();
  document.querySelector("details").open = false;
  cards.querySelector(`[data-like="${added.id}"]`).focus();
  status.textContent = `«${added.title}» цомогт нэмэгдлээ.`;
});
updatePlaces();
render();

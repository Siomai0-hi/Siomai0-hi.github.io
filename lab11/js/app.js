import { photos } from "../../lab-shared/photos.js";
import { searchPhotos } from "../../lab10/js/photoTools.js";
import { bindTabs, filterByTab } from "./tabs.js";
import { bindLightbox } from "./lightbox.js";
import { createCounter, toggleInSet } from "./likes.js";
import { debounce, showEcho } from "./echo.js";

const cards = document.querySelector("#cards");
const query = document.querySelector("#query");
const echo = document.querySelector("#echo");
const likedTab = document.querySelector("#liked");
const openPhoto = bindLightbox(document.querySelector("dialog"));
const changeCount = createCounter();
let liked = new Set();
let tab = "all";
let visible = [];

function makeCard(photo, index) {
  const article = document.createElement("article");
  article.className = "card";
  const open = document.createElement("button");
  open.className = "photo-open";
  open.dataset.open = photo.id;
  open.setAttribute("aria-label", photo.title + " зургийг томруулах");
  const image = document.createElement("img");
  image.loading = index === 0 ? "eager" : "lazy";
  image.fetchPriority = index === 0 ? "high" : "auto";
  image.src = photo.src;
  image.alt = photo.title;
  open.append(image);

  const body = document.createElement("div");
  body.className = "card-body";
  const title = document.createElement("h2");
  title.textContent = photo.title;
  const info = document.createElement("p");
  info.className = "meta";
  info.textContent = photo.place + " · " + photo.date;
  const like = document.createElement("button");
  like.className = "secondary";
  like.dataset.like = photo.id;
  like.setAttribute("aria-pressed", String(liked.has(photo.id)));
  like.setAttribute("aria-label", photo.title + " · Таалагдлаа");
  like.textContent = liked.has(photo.id) ? "♥ Таалагдсан" : "♡ Таалагдлаа";
  body.append(title, info, like);
  article.append(open, body);
  return article;
}

let renderedQuery;
function render() {
  renderedQuery = query.value;
  visible = searchPhotos(filterByTab(photos, tab, liked), query.value);
  cards.replaceChildren(...visible.map(makeCard));
  showEcho(echo, query.value.trim(), visible.length);
}

bindTabs(document.querySelector("[role=tablist]"), document.querySelector("#gallery"), id => {
  tab = id;
  render();
});
function updateSearch() {
  if (renderedQuery !== query.value) render();
}
query.addEventListener("input", debounce(updateSearch));
query.addEventListener("change", updateSearch);
cards.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.open) {
    openPhoto(visible, Number(button.dataset.open), button);
    return;
  }
  const id = Number(button.dataset.like);
  const position = visible.findIndex(p => p.id === id);
  liked = toggleInSet(liked, id);
  likedTab.textContent = `Таалагдсан (${changeCount(liked.has(id) ? 1 : -1)})`;
  render();
  const next = visible[Math.min(position, visible.length - 1)];
  const focus = next ? cards.querySelector(`[data-like="${next.id}"]`) : likedTab;
  focus.focus();
});
render();

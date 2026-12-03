export function makeCard(photo) {
  const card = document.createElement("article");
  card.className = "card";
  if (photo.src) {
    const img = document.createElement("img");
    img.src = photo.src;
    img.alt = photo.title;
    card.append(img);
  }
  const body = document.createElement("div");
  body.className = "card-body";
  const title = document.createElement("h2");
  title.textContent = photo.title;
  const info = document.createElement("p");
  info.className = "meta";
  info.textContent = [photo.place, photo.date].join(" · ");
  const button = document.createElement("button");
  button.className = "secondary";
  button.dataset.like = photo.id;
  button.textContent = "Таалагдлаа · " + photo.likes;
  button.setAttribute("aria-label", photo.title + ", " + button.textContent);
  body.append(title, info, button);
  card.append(body);
  return card;
}

export function renderCards(container, photos) {
  container.replaceChildren(...photos.map(makeCard));
}

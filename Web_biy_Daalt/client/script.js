const products = [
  { id: "daily", name: "AQUA Daily", size: "500 мл · 12 ширхэг", detail: "Өдөр тутмын хэрэглээнд", price: 18000, className: "" },
  { id: "family", name: "AQUA Family", size: "1.5 л · 6 ширхэг", detail: "Гэр бүлд тохиромжтой", price: 24000, className: "blue", popular: true },
  { id: "office", name: "AQUA Office", size: "5 л · 2 ширхэг", detail: "Оффисын хэрэглээнд", price: 28000, className: "cream" },
  { id: "pure", name: "AQUA Pure", size: "19 л · 1 сав", detail: "Диспенсерт зориулсан", price: 32000, className: "pink" },
];

const state = { cart: {} };
const $ = (selector) => document.querySelector(selector);
const money = (value) => `₮${value.toLocaleString("mn-MN")}`;

function bottleMarkup(className = "") {
  return `<div class="bottle product-bottle ${className}"><div class="bottle-cap"></div><div class="bottle-neck"></div><div class="bottle-body"><span>AQUA</span><small>spring water</small><i>✦</i></div></div>`;
}

function renderProducts() {
  $("#product-grid").innerHTML = products.map((product) => `<article class="product-card ${product.popular ? "popular" : ""}">
    <div class="product-art ${product.className}">${bottleMarkup()}</div>
    <h3>${product.name}</h3><p class="product-detail">${product.size}<br />${product.detail}</p>
    <div class="price-row"><strong>${money(product.price)}</strong><button class="add-product" type="button" data-add="${product.id}" aria-label="${product.name} сагсанд нэмэх">+</button></div>
  </article>`).join("");
  document.querySelectorAll("[data-add]").forEach((button) => button.addEventListener("click", () => addToCart(button.dataset.add)));
}

function addToCart(id) {
  state.cart[id] = (state.cart[id] || 0) + 1;
  renderCart();
  openCart();
  toast("Сагсанд нэмэгдлээ");
}

function changeQuantity(id, amount) {
  state.cart[id] = (state.cart[id] || 0) + amount;
  if (state.cart[id] <= 0) delete state.cart[id];
  renderCart();
}

function renderCart() {
  const entries = Object.entries(state.cart);
  const quantity = entries.reduce((sum, [, count]) => sum + count, 0);
  const total = entries.reduce((sum, [id, count]) => sum + products.find((product) => product.id === id).price * count, 0);
  $("#cart-count").textContent = quantity;
  $("#cart-total").textContent = money(total);
  $("#checkout-open").disabled = entries.length === 0;
  $("#cart-items").innerHTML = entries.length ? entries.map(([id, count]) => {
    const product = products.find((item) => item.id === id);
    return `<div class="cart-item"><div class="cart-thumb">${bottleMarkup()}</div><div><h3>${product.name}</h3><p>${product.size}</p><div class="qty-control"><button type="button" data-minus="${id}" aria-label="Хасах">−</button><span>${count}</span><button type="button" data-plus="${id}" aria-label="Нэмэх">+</button></div></div><strong>${money(product.price * count)}</strong></div>`;
  }).join("") : `<div class="empty-cart"><span>◌</span><strong>Сагс хоосон байна</strong><small>Өөрт тохирох усаа сонгоорой.</small></div>`;
  document.querySelectorAll("[data-minus]").forEach((button) => button.addEventListener("click", () => changeQuantity(button.dataset.minus, -1)));
  document.querySelectorAll("[data-plus]").forEach((button) => button.addEventListener("click", () => changeQuantity(button.dataset.plus, 1)));
}

function openCart() {
  $("#cart-drawer").classList.add("open");
  $("#overlay").classList.add("open");
  $("#cart-drawer").setAttribute("aria-hidden", "false");
}

function closeCart() {
  $("#cart-drawer").classList.remove("open");
  $("#overlay").classList.remove("open");
  $("#cart-drawer").setAttribute("aria-hidden", "true");
}

function toast(message) {
  let node = $(".toast");
  if (!node) {
    node = document.createElement("div");
    node.className = "toast";
    document.body.append(node);
  }
  node.textContent = message;
  node.classList.add("visible");
  window.clearTimeout(node.timeout);
  node.timeout = window.setTimeout(() => node.classList.remove("visible"), 2200);
}

$("#cart-open").addEventListener("click", openCart);
$("#cart-close").addEventListener("click", closeCart);
$("#overlay").addEventListener("click", closeCart);
$("#checkout-open").addEventListener("click", () => {
  closeCart();
  $("#checkout-dialog").showModal();
});
$("#checkout-close").addEventListener("click", () => $("#checkout-dialog").close());
$("#checkout-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const orderNumber = `AQ-${Math.floor(1000 + Math.random() * 9000)}`;
  $("#checkout-content").innerHTML = `<div class="success-state"><div>✓</div><p class="eyebrow">ЗАХИАЛГА АМЖИЛТТАЙ</p><h2>Баярлалаа!</h2><p>Таны <strong>${orderNumber}</strong> дугаартай захиалгыг хүлээж авлаа. Хүргэлтийн ажилтан удахгүй холбогдоно.</p><button class="button button-dark full-button" id="success-close" type="button">Боллоо</button></div>`;
  state.cart = {};
  renderCart();
  $("#success-close").addEventListener("click", () => $("#checkout-dialog").close());
});

renderProducts();
renderCart();

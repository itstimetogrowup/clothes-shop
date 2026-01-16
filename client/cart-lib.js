const CART_KEY = "cart_v2";

function getCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    const items = raw ? JSON.parse(raw) : [];
    return Array.isArray(items) ? items : [];
  } catch {
    return [];
  }
}

function saveCart(items) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
}

function normalizeSize(size) {
  const s = String(size || "M").toUpperCase();
  return ["S", "M", "L"].includes(s) ? s : "M";
}

function normalizeColor(color) {
  const c = String(color || "black").toLowerCase();
  return c === "white" ? "white" : "black";
}

function itemKey(productId, size, color) {
  return `${productId}__${normalizeSize(size)}__${normalizeColor(color)}`;
}

function cartCount() {
  return getCart().reduce((sum, it) => sum + (Number(it.qty) || 0), 0);
}

function cartTotal() {
  return getCart().reduce((sum, it) => sum + (Number(it.price) || 0) * (Number(it.qty) || 0), 0);
}

// addToCart(product, qty, {size, color})
function addToCart(product, qty = 1, options = {}) {
  // tương thích: nếu truyền nhầm (product, options)
  if (typeof qty === "object" && qty !== null) {
    options = qty;
    qty = 1;
  }

  const size = normalizeSize(options.size);
  const color = normalizeColor(options.color);

  const productId = product.product_id ?? product.id;
  if (productId == null) return;

  const cart = getCart();
  const key = itemKey(productId, size, color);

  const found = cart.find((x) => x.key === key);
  if (found) {
    found.qty = (Number(found.qty) || 0) + (Number(qty) || 1);
  } else {
    cart.push({
      key,
      product_id: Number(productId),
      name: product.name,
      price: Number(product.price) || 0,
      image: product.image,
      qty: Number(qty) || 1,
      size,
      color,
    });
  }

  saveCart(cart);
}

function removeFromCartByKey(key) {
  const cart = getCart().filter((x) => x.key !== key);
  saveCart(cart);
}

function setQtyByKey(key, qty) {
  const q = Number(qty) || 1;
  const cart = getCart();
  const it = cart.find((x) => x.key === key);
  if (!it) return;
  it.qty = q <= 0 ? 1 : q;
  saveCart(cart);
}

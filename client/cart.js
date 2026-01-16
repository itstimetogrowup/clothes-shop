// client/cart.js

function formatMoney(v) {
  return (Number(v) || 0).toLocaleString() + "đ";
}

function normSize(s) {
  const x = String(s || "M").toUpperCase();
  return ["S", "M", "L"].includes(x) ? x : "M";
}

function normColor(c) {
  const x = String(c || "black").toLowerCase();
  return x === "white" ? "white" : "black";
}

// Nếu trước đó giỏ hàng cũ chưa có key/size/color thì tự "nâng cấp" để không lỗi
function migrateCartIfNeeded() {
  const cart = getCart();
  if (!Array.isArray(cart) || cart.length === 0) return cart;

  let need = false;
  for (const it of cart) {
    if (!it || !it.key) {
      need = true;
      break;
    }
  }
  if (!need) return cart;

  const newCart = cart.map((it) => {
    const product_id = Number(it.product_id ?? it.id);
    const size = normSize(it.size);
    const color = normColor(it.color);
    const key = `${product_id}__${size}__${color}`;

    return {
      key,
      product_id,
      name: it.name,
      price: Number(it.price) || 0,
      image: it.image,
      qty: Number(it.qty) || 1,
      size,
      color,
    };
  });

  // cart-lib.js mới có saveCart()
  if (typeof saveCart === "function") saveCart(newCart);
  return newCart;
}

function renderCart() {
  const list = document.getElementById("list");
  const totalEl = document.getElementById("total");
  const cc = document.getElementById("cartCount");

  const cart = migrateCartIfNeeded();
  if (cc) cc.textContent = cartCount();

  if (!cart || cart.length === 0) {
    list.innerHTML = `<div class="card"><div class="p">Giỏ hàng trống. <a href="/">Mua sắm</a></div></div>`;
    totalEl.textContent = "0đ";
    return;
  }

  list.innerHTML = cart
    .map((it) => {
      const sizeText = normSize(it.size);
      const colorText = normColor(it.color) === "white" ? "Trắng" : "Đen";

      return `
      <div class="card" style="margin-bottom:10px">
        <div class="p" style="display:flex;justify-content:space-between;align-items:center;gap:10px">
          <div style="display:flex;align-items:center;gap:10px">
            <img src="${it.image}" style="width:64px;height:64px;object-fit:cover;border-radius:10px;border:1px solid #eee">
            <div>
              <div class="name">${it.name}</div>
              <div class="meta">${formatMoney(it.price)}</div>
              <div class="meta" style="color:#666;font-size:13px;margin-top:2px">
                Size: ${sizeText} • Màu: ${colorText}
              </div>
            </div>
          </div>

          <div style="display:flex;align-items:center;gap:8px">
            <button data-dec="${it.key}">-</button>
            <b>${it.qty}</b>
            <button data-inc="${it.key}">+</button>
            <button data-del="${it.key}">Xóa</button>
          </div>
        </div>
      </div>
    `;
    })
    .join("");

  totalEl.textContent = formatMoney(cartTotal());

  // Gắn sự kiện tăng
  list.querySelectorAll("[data-inc]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.inc;
      const cur = getCart().find((x) => x.key === key);
      if (!cur) return;
      setQtyByKey(key, (Number(cur.qty) || 1) + 1);
      renderCart();
    });
  });

  // Gắn sự kiện giảm
  list.querySelectorAll("[data-dec]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.dec;
      const cur = getCart().find((x) => x.key === key);
      if (!cur) return;

      const nextQty = (Number(cur.qty) || 1) - 1;
      if (nextQty <= 0) removeFromCartByKey(key);
      else setQtyByKey(key, nextQty);

      renderCart();
    });
  });

  // Gắn sự kiện xóa
  list.querySelectorAll("[data-del]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.del;
      removeFromCartByKey(key);
      renderCart();
    });
  });
}

renderCart();

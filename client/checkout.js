// client/checkout.js
// - Hiển thị tổng tiền + số lượng giỏ hàng
// - Validate SĐT đúng 10 chữ số (frontend)
// - Chống double submit (không tạo 2 đơn)
// - Gửi items có size + color lên server

let isPlacing = false;

function formatMoney(v) {
  return (Number(v) || 0).toLocaleString() + "đ";
}

function normalizePhone(p) {
  return String(p || "").replace(/\D/g, "");
}

function updateHeaderCartCount() {
  const cc = document.getElementById("cartCount");
  if (cc && typeof cartCount === "function") cc.textContent = cartCount();
}

function renderSummary() {
  updateHeaderCartCount();

  const items = getCart();
  const totalEl = document.getElementById("total");
  if (totalEl) totalEl.textContent = formatMoney(cartTotal());

  const listEl = document.getElementById("items");
  if (!listEl) return;

  if (!items.length) {
    listEl.innerHTML = `<div class="status">Giỏ hàng trống. <a href="/">Quay lại mua sắm</a></div>`;
    return;
  }

  // danh sách tóm tắt đơn hàng trên trang thanh toán (nếu trang bạn có div#items)
  listEl.innerHTML = items
    .map(
      (it) => `
      <div class="card" style="display:flex;gap:12px;align-items:center;padding:12px;margin-bottom:10px">
        <img src="${it.image}" alt="${it.name}" style="width:64px;height:64px;object-fit:cover;border-radius:10px;border:1px solid #eee">
        <div style="flex:1">
          <div style="font-weight:700">${it.name}</div>
          <div style="color:#666;font-size:13px;margin-top:2px">
            Size: ${it.size || "M"} • Màu: ${it.color === "white" ? "Trắng" : "Đen"} • SL: ${it.qty}
          </div>
        </div>
        <div style="font-weight:700">${formatMoney((Number(it.price)||0) * (Number(it.qty)||0))}</div>
      </div>
    `
    )
    .join("");
}

async function placeOrder() {
  const btn = document.getElementById("btnOrder");
  const msg = document.getElementById("msg");

  if (isPlacing) return;
  isPlacing = true;
  if (btn) btn.disabled = true;
  if (msg) msg.textContent = "";

  try {
    const cart = getCart();
    if (!cart.length) {
      alert("Giỏ hàng trống!");
      window.location.href = "/cart.html";
      return;
    }

    const customer_name = document.getElementById("name")?.value.trim();
    const phoneClean = normalizePhone(document.getElementById("phone")?.value);
    const address = document.getElementById("address")?.value.trim();

    if (!customer_name || !phoneClean || !address) {
      alert("Bạn nhập đủ Họ tên / SĐT / Địa chỉ nhé.");
      return;
    }

    if (!/^\d{10}$/.test(phoneClean)) {
      alert("Số điện thoại không hợp lệ (phải đúng 10 chữ số).");
      return;
    }

    // items có size + color
    const items = cart.map((it) => ({
      product_id: it.product_id,
      name: it.name,
      price: it.price,
      qty: it.qty,
      size: it.size,
      color: it.color,
    }));

    const total = cartTotal();

    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customer_name,
        phone: phoneClean,
        address,
        items,
        total,
      }),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      const m = data.message || "Đặt hàng thất bại";
      if (msg) msg.textContent = "Lỗi: " + m;
      else alert(m);
      return;
    }

    // thành công: clear cart
    localStorage.removeItem("cart_v2"); // theo cart-lib.js mới
    localStorage.removeItem("cart");    // phòng trường hợp còn cart cũ
    renderSummary();

    if (msg) {
      msg.style.color = "#2c7a2c";
      msg.innerHTML = `Đặt hàng thành công! Mã đơn: <b>${data.order_id}</b>`;
    } else {
      alert("Đặt hàng thành công! Mã đơn: " + data.order_id);
    }
  } catch (err) {
    console.error(err);
    if (msg) msg.textContent = "Lỗi khi đặt hàng. Mở F12 → Console để xem.";
  } finally {
    isPlacing = false;
    if (btn) btn.disabled = false;
    updateHeaderCartCount();
  }
}

// Gán handler 1 lần (tránh bị load script 2 lần)
const btnOrder = document.getElementById("btnOrder");
if (btnOrder) btnOrder.onclick = placeOrder;

renderSummary();

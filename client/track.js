function statusText(s) {
  if (s === "new") return "Mới";
  if (s === "shipping") return "Đang giao";
  if (s === "done") return "Hoàn thành";
  if (s === "cancel") return "Hủy";
  return "Mới";
}

function normSize(s) {
  const x = String(s || "M").toUpperCase();
  return ["S", "M", "L"].includes(x) ? x : "M";
}

function normColor(c) {
  const x = String(c || "black").toLowerCase();
  return x === "white" ? "white" : "black";
}

async function findOrder() {
  const msg = document.getElementById("msg");
  const result = document.getElementById("result");
  const idRaw = document.getElementById("orderId").value.trim();

  msg.textContent = "";
  result.innerHTML = "";

  // Mã đơn 6 chữ số (string). Không ép Number.
  const id = idRaw.replace(/\s+/g, "");
  if (!/^\d{6}$/.test(id)) {
    msg.textContent = "Mã đơn phải đúng 6 chữ số (ví dụ: 123456).";
    return;
  }

  msg.textContent = "Đang tra cứu...";

  try {
    const res = await fetch(`/api/orders/${encodeURIComponent(id)}`);

    if (res.status === 404) {
      msg.textContent = "Không tìm thấy đơn hàng với mã này.";
      return;
    }
    if (!res.ok) {
      msg.textContent = `Lỗi tra cứu (HTTP ${res.status}).`;
      return;
    }

    const o = await res.json();
    msg.textContent = "";

    const itemsHtml = (o.items || [])
      .map((it) => {
        const sizeText = normSize(it.size);
        const colorText = normColor(it.color) === "white" ? "Trắng" : "Đen";
        const lineTotal = (Number(it.price) || 0) * (Number(it.qty) || 0);

        return `<li>${it.name} (${sizeText}, ${colorText}) × ${it.qty} — ${lineTotal.toLocaleString()}đ</li>`;
      })
      .join("");

    const orderCode = o.order_id || o.id || id;

    result.innerHTML = `
      <div class="card">
        <div class="p">
          <div style="display:flex;justify-content:space-between;gap:10px;align-items:center">
            <b>Đơn #${orderCode}</b>
            <span class="meta">${o.created_at ? new Date(o.created_at).toLocaleString() : ""}</span>
          </div>

          <div style="margin-top:8px">
            <div><b>Trạng thái:</b> ${statusText(o.status || "new")}</div>
            <div><b>Khách:</b> ${o.customer_name || ""}</div>
            <div><b>SĐT:</b> ${o.phone || ""}</div>
            <div><b>Địa chỉ:</b> ${o.address || ""}</div>
          </div>

          <div style="margin-top:10px">
            <b>Sản phẩm:</b>
            <ul style="margin:6px 0 0 18px">${itemsHtml}</ul>
          </div>

          <div style="margin-top:10px;display:flex;justify-content:space-between">
            <b>Tổng:</b>
            <b>${Number(o.total || 0).toLocaleString()}đ</b>
          </div>
        </div>
      </div>
    `;
  } catch (err) {
    msg.textContent = "Không gọi được API. Mở F12 → Console để xem lỗi.";
    console.error(err);
  }
}

document.getElementById("btnFind").addEventListener("click", findOrder);

// Enter để tra cứu
document.getElementById("orderId").addEventListener("keydown", (e) => {
  if (e.key === "Enter") findOrder();
});

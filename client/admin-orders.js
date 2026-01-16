// client/admin-orders.js

function statusLabel(s) {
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

async function updateStatus(orderKey, status) {
  const res = await fetch(`/api/orders/${encodeURIComponent(orderKey)}/status`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    alert("Lỗi: " + (data.message || "Không cập nhật được"));
    return false;
  }
  return true;
}

async function loadOrders() {
  const status = document.getElementById("status");
  const ordersEl = document.getElementById("orders");
  const filterEl = document.getElementById("filter");

  status.textContent = "Đang tải đơn hàng...";
  ordersEl.innerHTML = "";

  try {
    const res = await fetch("/api/orders");
    if (!res.ok) {
      status.textContent = `Lỗi tải /api/orders (HTTP ${res.status}).`;
      return;
    }

    let orders = await res.json();
    if (!Array.isArray(orders)) orders = [];

    // map đơn cũ chưa có status
    orders = orders.map((o) => ({ ...o, status: o.status || "new" }));

    const filter = filterEl ? filterEl.value : "all";
    if (filter !== "all") {
      orders = orders.filter((o) => (o.status || "new") === filter);
    }

    if (orders.length === 0) {
      status.textContent = "Chưa có đơn hàng nào (hoặc không có đơn theo bộ lọc).";
      return;
    }

    status.textContent = `Có ${orders.length} đơn`;

    ordersEl.innerHTML = orders
      .slice()
      .reverse()
      .map((o) => {
        const orderKey = o.order_id || o.id; // mã đơn 6 số ưu tiên

        const itemsHtml = (o.items || [])
          .map((it) => {
            const sizeText = normSize(it.size);
            const colorText = normColor(it.color) === "white" ? "Trắng" : "Đen";
            const lineTotal = (Number(it.price) || 0) * (Number(it.qty) || 0);

            return `<li>${it.name} (${sizeText}, ${colorText}) × ${it.qty} — ${lineTotal.toLocaleString()}đ</li>`;
          })
          .join("");

        return `
        <div class="card" style="margin-bottom:12px">
          <div class="p">
            <div style="display:flex;justify-content:space-between;gap:10px;align-items:center">
              <h3>Đơn #${orderKey}</h3>
              <span class="meta">${o.created_at ? new Date(o.created_at).toLocaleString() : ""}</span>
            </div>

            <div style="margin-top:6px">
              <div><b>Khách:</b> ${o.customer_name || ""}</div>
              <div><b>SĐT:</b> ${o.phone || ""}</div>
              <div><b>Địa chỉ:</b> ${o.address || ""}</div>
            </div>

            <div style="margin-top:8px">
              <b>Sản phẩm:</b>
              <ul style="margin:6px 0 0 18px">${itemsHtml}</ul>
            </div>

            <div style="margin-top:8px;display:flex;justify-content:space-between;align-items:center">
              <div>
                <b>Tổng:</b> <b>${Number(o.total || 0).toLocaleString()}đ</b>
              </div>

              <div style="display:flex;gap:8px;align-items:center">
                <span class="meta">Trạng thái:</span>
                <select data-status="${orderKey}" style="padding:8px;border:1px solid #ddd;border-radius:8px;background:#fff">
                  <option value="new" ${o.status === "new" ? "selected" : ""}>Mới</option>
                  <option value="shipping" ${o.status === "shipping" ? "selected" : ""}>Đang giao</option>
                  <option value="done" ${o.status === "done" ? "selected" : ""}>Hoàn thành</option>
                  <option value="cancel" ${o.status === "cancel" ? "selected" : ""}>Hủy</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      `;
      })
      .join("");

    // gắn event đổi trạng thái
    ordersEl.querySelectorAll("[data-status]").forEach((sel) => {
      sel.addEventListener("change", async () => {
        const orderKey = sel.dataset.status; // dùng order_id (6 số) hoặc fallback id
        const newStatus = sel.value;
        const ok = await updateStatus(orderKey, newStatus);
        if (!ok) return;
        await loadOrders();
      });
    });
  } catch (err) {
    status.textContent = "Không gọi được API /api/orders. Mở F12 → Console để xem lỗi.";
    console.error(err);
  }
}

// event filter
const filterEl = document.getElementById("filter");
if (filterEl) {
  filterEl.addEventListener("change", loadOrders);
}

loadOrders();

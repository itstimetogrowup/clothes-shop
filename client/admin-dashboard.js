// client/admin-dashboard.js

(function () {
  function fmtMoney(v) {
    return (Number(v) || 0).toLocaleString("vi-VN") + "đ";
  }

  function normStatus(s) {
    const x = String(s || "new").trim().toLowerCase();
    if (x === "shipping" || x === "dang giao" || x === "đang giao") return "shipping";
    if (x === "done" || x === "hoan thanh" || x === "hoàn thành" || x === "completed") return "done";
    if (x === "cancel" || x === "huy" || x === "huỷ" || x === "canceled" || x === "cancelled") return "cancel";
    if (x === "new" || x === "moi" || x === "mới") return "new";
    return "new";
  }

  function pick(obj, keys, fallback) {
    for (const k of keys) {
      if (obj && obj[k] != null) return obj[k];
    }
    return fallback;
  }

  function setTextByIds(idList, text) {
    for (const id of idList) {
      const el = document.getElementById(id);
      if (el) {
        el.textContent = String(text);
        return true;
      }
    }
    return false;
  }

  function setStatusLine(text) {
    const el = document.getElementById("status");
    if (el) el.textContent = text;
  }

  function renderTop(list) {
    const box =
      document.getElementById("topProducts") ||
      document.getElementById("top_products") ||
      document.getElementById("topList") ||
      document.getElementById("top");

    if (!box) return;

    if (!Array.isArray(list) || list.length === 0) {
      box.innerHTML = `<div class="p meta">Chưa có dữ liệu bán hàng (chưa có đơn).</div>`;
      return;
    }

    box.innerHTML = list
      .map((p, idx) => {
        const pid = p.product_id ?? p.id ?? p.productId ?? "";
        const name = p.name || "";
        const qty = Number(p.qty) || 0;
        const rev = Number(p.revenue) || 0;

        return `
          <div style="display:flex;justify-content:space-between;align-items:flex-start;padding:12px 10px;border-top:${idx===0?"0":"1px solid #eee"}">
            <div style="font-weight:700">${name} <span class="meta">(#${pid})</span></div>
            <div style="text-align:right">
              <div style="font-weight:700">${qty} sp</div>
              <div class="meta">${fmtMoney(rev)}</div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  async function fetchJSON(url, opts) {
    const res = await fetch(url, opts);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw { status: res.status, data };
    return data;
  }

  function computeFromOrders(orders) {
    const total_orders = orders.length;
    const count_new = orders.filter((o) => normStatus(o.status) === "new").length;
    const count_shipping = orders.filter((o) => normStatus(o.status) === "shipping").length;
    const count_done = orders.filter((o) => normStatus(o.status) === "done").length;
    const count_cancel = orders.filter((o) => normStatus(o.status) === "cancel").length;

    const revenue_done = orders
      .filter((o) => normStatus(o.status) === "done")
      .reduce((sum, o) => sum + (Number(o.total) || 0), 0);

    const agg = new Map();
    for (const o of orders) {
      if (normStatus(o.status) === "cancel") continue;
      const items = Array.isArray(o.items) ? o.items : [];
      for (const it of items) {
        const pid = Number(it.product_id);
        if (!agg.has(pid)) {
          agg.set(pid, {
            product_id: pid,
            id: pid,
            productId: pid,
            name: it.name || `#${pid}`,
            qty: 0,
            revenue: 0,
          });
        }
        const a = agg.get(pid);
        a.qty += Number(it.qty) || 0;
        a.revenue += (Number(it.price) || 0) * (Number(it.qty) || 0);
      }
    }

    const top_products = Array.from(agg.values()).sort((a, b) => b.qty - a.qty).slice(0, 10);

    return { total_orders, count_new, count_shipping, count_done, count_cancel, revenue_done, top_products };
  }

  async function load() {
    setStatusLine("Đang tải thống kê...");

    let total_orders = 0;
    let count_new = 0;
    let count_shipping = 0;
    let count_done = 0;
    let count_cancel = 0;
    let revenue_done = 0;
    let top_products = [];

    // 1) thử /api/stats
    try {
      const stats = await fetchJSON("/api/stats");

      total_orders = Number(pick(stats, ["total_orders", "totalOrders", "total"], 0));
      count_new = Number(pick(stats, ["count_new", "newCount", "newOrders"], 0));
      count_shipping = Number(pick(stats, ["count_shipping", "shippingCount", "shippingOrders"], 0));
      count_done = Number(pick(stats, ["count_done", "doneCount", "doneOrders", "completedCount"], 0));
      count_cancel = Number(pick(stats, ["count_cancel", "cancelCount", "cancelOrders"], 0));
      revenue_done = Number(pick(stats, ["revenue_done", "revenueDone", "revenue"], 0));
      top_products = pick(stats, ["top_products", "topProducts"], []);
    } catch (e) {
      // bỏ qua, tính từ orders ở dưới
    }

    // 2) nếu bất thường hoặc stats fail: tính từ /api/orders
    const sumStatus = count_new + count_shipping + count_done + count_cancel;
    if (total_orders === 0 || (total_orders > 0 && sumStatus === 0)) {
      try {
        const orders = await fetchJSON("/api/orders");
        const computed = computeFromOrders(Array.isArray(orders) ? orders : []);
        total_orders = computed.total_orders;
        count_new = computed.count_new;
        count_shipping = computed.count_shipping;
        count_done = computed.count_done;
        count_cancel = computed.count_cancel;
        revenue_done = computed.revenue_done;
        top_products = computed.top_products;
      } catch (e) {
        setStatusLine("Không tải được dữ liệu. Mở F12 → Network/Console để xem lỗi.");
        return;
      }
    }

    // set các ô (tên id bạn đang dùng trước đây thường là mấy cái này)
    setTextByIds(["totalOrders", "total_orders", "statTotalOrders", "total"], total_orders);
    setTextByIds(["revenue", "revenue_done", "revenueDone", "statRevenue"], fmtMoney(revenue_done));
    setTextByIds(["newCount", "count_new", "statNew", "newOrders"], count_new);
    setTextByIds(["shippingCount", "count_shipping", "statShipping", "shippingOrders"], count_shipping);
    setTextByIds(["doneCount", "count_done", "statDone", "doneOrders"], count_done);
    setTextByIds(["cancelCount", "count_cancel", "statCancel", "cancelOrders"], count_cancel);

    renderTop(top_products);
    setStatusLine("Đã tải thống kê.");
  }

  load();
})();

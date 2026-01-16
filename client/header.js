(async function () {
  const el = document.getElementById("appHeader");
  if (!el) return;

  const page = window.PAGE || {};
  const title = page.title || "Shop";
  const hint = page.hint || "";
  const mode = page.mode || "shop"; // "shop" | "admin"

  let me = null;
  try {
    const r = await fetch("/api/auth/me");
    if (r.ok) me = (await r.json()).user;
  } catch {}

  const isAdmin = me?.role === "admin";
  const cart = (typeof cartCount === "function") ? cartCount() : 0;

  let navHtml = "";
  if (mode === "admin") {
    // nếu không phải admin mà vào trang admin, server đã redirect; đoạn này chỉ để UI
    navHtml = `
      <a href="/admin-dashboard.html">Dashboard</a>
      <a href="/admin.html">Sản phẩm</a>
      <a href="/admin-orders.html">Đơn hàng</a>
      <a href="/">Về shop</a>
    `;
  } else {
    navHtml = `
      <a href="/">Sản phẩm</a>
      <a href="/cart.html">Giỏ hàng (<span id="cartCount">${cart}</span>)</a>
      <a href="/track.html">Tra cứu đơn</a>
      ${isAdmin ? `<a href="/admin-dashboard.html">Admin</a>` : ``}
    `;
  }

  const userHtml = me
    ? `<span style="color:#fff;opacity:.95">${me.username}</span>
       <button id="btnLogout" class="btn" style="margin-left:10px">Đăng xuất</button>`
    : ``;

  el.className = "header";
  el.innerHTML = `
    <div class="headerRow">
      <div>
        <div class="headerTitle">${title}</div>
        <div class="hint">${hint}</div>
      </div>
      <div style="display:flex;align-items:center;gap:12px">
        <nav class="nav">${navHtml}</nav>
        ${userHtml}
      </div>
    </div>
  `;

  if (mode !== "admin" && typeof cartCount === "function") {
    const cc = document.getElementById("cartCount");
    if (cc) cc.textContent = cartCount();
  }

  const btnLogout = document.getElementById("btnLogout");
  if (btnLogout) {
    btnLogout.addEventListener("click", async () => {
      await fetch("/api/auth/logout", { method: "POST" });
      window.location.href = "/login.html";
    });
  }
})();

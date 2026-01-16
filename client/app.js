async function loadProducts() {
  const statusEl = document.getElementById("status");
  const grid = document.getElementById("grid");

  const q = document.getElementById("searchInput").value.trim();
  const category = document.getElementById("categorySelect").value;

  // Tạo URL gọi API (cùng domain nên dùng /api/products)
  const url = new URL("/api/products", window.location.origin);
  if (q) url.searchParams.set("q", q);
  if (category) url.searchParams.set("category", category);

  statusEl.textContent = "Đang tải sản phẩm...";
  grid.innerHTML = "";

  try {
    const res = await fetch(url);
    const products = await res.json();

    if (!Array.isArray(products)) {
      statusEl.textContent = "Lỗi: API trả về không đúng dạng mảng.";
      console.log("API response:", products);
      return;
    }

    if (products.length === 0) {
      statusEl.textContent = "Không có sản phẩm phù hợp.";
      return;
    }

    statusEl.textContent = `Tìm thấy ${products.length} sản phẩm`;

    grid.innerHTML = products.map(p => `
  <a class="card" href="/product.html?id=${p.id}" style="text-decoration:none;color:inherit">
    <img src="${p.image}" alt="${p.name}">
    <div class="p">
      <div class="name">${p.name}</div>
      <div class="price">${Number(p.price).toLocaleString()}đ</div>
      <div class="meta">Danh mục: ${p.category}</div>
    </div>
  </a>
`).join("");

  } catch (err) {
    statusEl.textContent = "Không gọi được API. Mở F12 → Console để xem lỗi.";
    console.error(err);
  }
}

document.getElementById("btnSearch").addEventListener("click", loadProducts);
loadProducts();

// cập nhật số lượng giỏ hàng
if (document.getElementById("cartCount")) {
  document.getElementById("cartCount").textContent = cartCount();
}

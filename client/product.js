function formatMoney(v) {
  return (Number(v) || 0).toLocaleString() + "đ";
}

function updateCartCount() {
  const cc = document.getElementById("cartCount");
  if (cc) cc.textContent = cartCount();
}

async function loadProduct() {
  const status = document.getElementById("status");
  const detail = document.getElementById("detail");

  const id = new URLSearchParams(location.search).get("id");
  if (!id) {
    status.textContent = "Thiếu id sản phẩm";
    return;
  }

  try {
    const res = await fetch(`/api/products/${id}`);
    if (!res.ok) {
      status.textContent = "Không tải được sản phẩm";
      return;
    }

    const p = await res.json();
    status.style.display = "none";

    detail.innerHTML = `
      <div class="card">
        <img src="${p.image}" alt="${p.name}">
        <div class="p">
          <h3 style="margin:0 0 6px 0">${p.name}</h3>
          <div style="font-weight:700;margin-bottom:6px">${formatMoney(p.price)}</div>
          <div style="color:#666;font-size:13px;margin-bottom:6px">Danh mục: ${p.category || ""}</div>
          <div style="margin-bottom:10px">${p.description || ""}</div>

          <div class="product-options">
            <div class="opt">
              <span>Size</span>
              <select id="sizeSelect">
                <option value="S">S</option>
                <option value="M" selected>M</option>
                <option value="L">L</option>
              </select>
            </div>

            <div class="opt">
              <span>Màu</span>
              <div class="color-pills">
                <label class="color-pill">
                  <input type="radio" name="color" value="black" checked>
                  <span class="color-dot black"></span>
                  <span>Đen</span>
                </label>
                <label class="color-pill">
                  <input type="radio" name="color" value="white">
                  <span class="color-dot white"></span>
                  <span>Trắng</span>
                </label>
              </div>
            </div>
          </div>

          <button id="btnAdd" class="btn-primary">Thêm vào giỏ</button>

          <div id="msg" style="margin-top:10px;color:#2c7a2c;min-height:18px"></div>
        </div>
      </div>
    `;

    document.getElementById("btnAdd").onclick = () => {
      const size = document.getElementById("sizeSelect").value;
      const color = document.querySelector('input[name="color"]:checked').value;

      addToCart(p, 1, { size, color });
      updateCartCount();

      const msg = document.getElementById("msg");
      msg.textContent = `Đã thêm: size ${size}, màu ${color === "black" ? "Đen" : "Trắng"}`;
    };

    updateCartCount();
  } catch (e) {
    console.error(e);
    status.textContent = "Lỗi khi tải sản phẩm (mở F12 → Console để xem)";
  }
}

loadProduct();

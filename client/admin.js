let products = [];

async function fetchProducts() {
  const res = await fetch("/api/products");
  products = await res.json();
}

function renderList() {
  const list = document.getElementById("list");

  if (!Array.isArray(products) || products.length === 0) {
    list.innerHTML = "Chưa có sản phẩm.";
    return;
  }

  list.innerHTML = products.map(p => `
    <div class="card" style="border:1px solid #eee;margin-bottom:10px">
      <div class="p" style="display:flex;justify-content:space-between;gap:10px;align-items:center">
        <div style="display:flex;gap:10px;align-items:center">
          <img src="${p.image}" style="width:54px;height:54px;object-fit:cover;border-radius:10px;border:1px solid #eee" />
          <div>
            <div><b>${p.name}</b> (${p.category})</div>
            <div>${Number(p.price).toLocaleString()}đ</div>
          </div>
        </div>
        <div style="display:flex;gap:8px">
          <button data-edit="${p.id}">Sửa</button>
          <button data-del="${p.id}">Xóa</button>
        </div>
      </div>
    </div>
  `).join("");

  list.querySelectorAll("[data-edit]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.edit);
      const p = products.find(x => x.id === id);
      fillForm(p);
    });
  });

  list.querySelectorAll("[data-del]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const id = Number(btn.dataset.del);
      if (!confirm("Xóa sản phẩm này?")) return;

      const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) return showMsg("Lỗi: " + (data.message || "Không xóa được"));

      await refresh();
      showMsg("Đã xóa!");
    });
  });
}

function fillForm(p) {
  document.getElementById("formTitle").textContent = "Sửa sản phẩm (ID: " + p.id + ")";
  document.getElementById("pid").value = p.id;
  document.getElementById("name").value = p.name;
  document.getElementById("price").value = p.price;
  document.getElementById("image").value = p.image;
  document.getElementById("description").value = p.description;
  document.getElementById("category").value = p.category;
}

function clearForm() {
  document.getElementById("formTitle").textContent = "Thêm sản phẩm";
  document.getElementById("pid").value = "";
  document.getElementById("name").value = "";
  document.getElementById("price").value = "";
  document.getElementById("image").value = "";
  document.getElementById("description").value = "";
  document.getElementById("category").value = "Áo";
}

function showMsg(text) {
  document.getElementById("msg").textContent = text;
}

async function save() {
  const id = document.getElementById("pid").value;
  const payload = {
    name: document.getElementById("name").value.trim(),
    price: Number(document.getElementById("price").value),
    image: document.getElementById("image").value.trim(),
    description: document.getElementById("description").value.trim(),
    category: document.getElementById("category").value
  };

  if (!payload.name || !payload.image || !payload.description) {
    showMsg("Nhập đủ Tên / Link ảnh / Mô tả nhé.");
    return;
  }

  if (!Number.isFinite(payload.price) || payload.price <= 0) {
    showMsg("Giá phải là số > 0.");
    return;
  }

  // Create
  if (!id) {
    const res = await fetch("/api/products", {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) return showMsg("Lỗi: " + (data.message || "Không tạo được"));

    await refresh();
    clearForm();
    showMsg("Đã thêm! ID: " + data.id);
    return;
  }

  // Update
  const res = await fetch(`/api/products/${id}`, {
    method: "PUT",
    headers: {"Content-Type":"application/json"},
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) return showMsg("Lỗi: " + (data.message || "Không sửa được"));

  await refresh();
  clearForm();
  showMsg("Đã cập nhật!");
}

async function refresh() {
  await fetchProducts();
  renderList();
}

document.getElementById("btnSave").addEventListener("click", save);
document.getElementById("btnCancel").addEventListener("click", () => {
  clearForm();
  showMsg("");
});

refresh();
clearForm();

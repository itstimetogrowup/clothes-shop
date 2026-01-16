// server/index.js
// Default admin account (auto tạo nếu chưa có):
// username: admin
// password: admin123

const express = require("express");
const session = require("express-session");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

// bcryptjs là tuỳ chọn: nếu có thì dùng bcrypt, không có thì fallback sha256
let bcrypt = null;
try {
  bcrypt = require("bcryptjs");
} catch (_) {
  bcrypt = null;
}

const app = express();
const PORT = 3000;

const CLIENT_DIR = path.join(__dirname, "..", "client");
const DB_FILE = path.join(__dirname, "data.json");

// -------------------- Helpers: DB --------------------
function nowISO() {
  return new Date().toISOString();
}

function sha256(text) {
  return crypto.createHash("sha256").update(String(text)).digest("hex");
}

function readDB() {
  if (!fs.existsSync(DB_FILE)) {
    const init = { products: [], orders: [], users: [] };
    fs.writeFileSync(DB_FILE, JSON.stringify(init, null, 2), "utf8");
  }

  let raw = "";
  try {
    raw = fs.readFileSync(DB_FILE, "utf8");
  } catch {
    raw = "";
  }

  try {
    const db = raw ? JSON.parse(raw) : {};
    db.products = Array.isArray(db.products) ? db.products : [];
    db.orders = Array.isArray(db.orders) ? db.orders : [];
    db.users = Array.isArray(db.users) ? db.users : [];
    ensureAdmin(db);
    return db;
  } catch (err) {
    // data.json hỏng -> backup và tạo mới
    try {
      const backup = path.join(__dirname, `data.bad.${Date.now()}.json`);
      fs.writeFileSync(backup, raw || "", "utf8");
    } catch (_) {}

    const init = { products: [], orders: [], users: [] };
    ensureAdmin(init);
    fs.writeFileSync(DB_FILE, JSON.stringify(init, null, 2), "utf8");
    return init;
  }
}

function writeDB(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
}

function ensureAdmin(db) {
  const hasAdmin = (db.users || []).some((u) => u && u.role === "admin");
  if (hasAdmin) return;

  const adminUser = {
    id: Date.now(),
    username: "admin",
    phone: "0000000000",
    role: "admin",
    pass_hash: bcrypt ? bcrypt.hashSync("admin123", 10) : sha256("admin123"),
    created_at: nowISO(),
  };

  db.users = Array.isArray(db.users) ? db.users : [];
  db.users.push(adminUser);
}

// -------------------- Middleware --------------------
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: "shop-qao-secret-change-me",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
    },
  })
);

function isLoggedIn(req) {
  return !!req.session.user;
}

function requireLogin(req, res, next) {
  if (isLoggedIn(req)) return next();

  // API -> trả 401
  if (req.path.startsWith("/api/")) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  // Trang HTML -> redirect login
  return res.redirect("/login.html");
}

function requireAdmin(req, res, next) {
  if (req.session.user?.role === "admin") return next();
  return res.status(403).json({ message: "Forbidden" });
}

function requireAdminPage(req, res, next) {
  if (req.session.user?.role === "admin") return next();
  return res.redirect("/");
}

// public assets/pages (không cần login)
function isPublicPath(p) {
  if (
    p === "/login.html" ||
    p === "/register.html" ||
    p === "/styles.css" ||
    p === "/favicon.ico"
  )
    return true;

  // JS/CSS/ảnh phục vụ login/register
  if (/\.(css|js|png|jpg|jpeg|webp|svg|ico|map)$/i.test(p)) return true;

  // Auth APIs
  if (
    p === "/api/health" ||
    p === "/api/auth/me" ||
    p === "/api/auth/login" ||
    p === "/api/auth/register" ||
    p === "/api/auth/logout"
  )
    return true;

  return false;
}

// chặn truy cập admin html nếu không phải admin (đặt trước static)
app.get(
  ["/admin.html", "/admin-orders.html", "/admin-dashboard.html"],
  requireLogin,
  requireAdminPage,
  (req, res) => {
    res.sendFile(path.join(CLIENT_DIR, req.path.slice(1)));
  }
);

// Guard login cho mọi thứ trừ public
app.use((req, res, next) => {
  if (isPublicPath(req.path)) return next();
  return requireLogin(req, res, next);
});

// Serve client static
app.use(express.static(CLIENT_DIR, { index: false }));

// Trang chủ
app.get("/", (req, res) => {
  res.sendFile(path.join(CLIENT_DIR, "index.html"));
});

// -------------------- Auth APIs --------------------
app.get("/api/auth/me", (req, res) => {
  if (!req.session.user) return res.json({ ok: true, user: null });
  return res.json({ ok: true, user: req.session.user });
});

app.post("/api/auth/register", (req, res) => {
  try {
    const { username, password, phone } = req.body || {};
    const u = String(username || "").trim();
    const p = String(password || "");
    const phoneClean = String(phone || "").replace(/\D/g, "");

    if (!u || !p) {
      return res.status(400).json({ message: "Thiếu username hoặc password" });
    }
    if (!/^\d{10}$/.test(phoneClean)) {
      return res.status(400).json({ message: "Số điện thoại phải đúng 10 chữ số" });
    }

    const db = readDB();
    const exists = db.users.some((x) => x.username === u);
    if (exists) return res.status(400).json({ message: "Username đã tồn tại" });

    const pass_hash = bcrypt ? bcrypt.hashSync(p, 10) : sha256(p);

    const user = {
      id: Date.now(),
      username: u,
      phone: phoneClean,
      role: "customer",
      pass_hash,
      created_at: nowISO(),
    };

    db.users.push(user);
    writeDB(db);

    // auto login
    req.session.user = { id: user.id, username: user.username, role: user.role };
    return res.json({ ok: true, user: req.session.user });
  } catch (err) {
    console.error("POST /api/auth/register error:", err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

app.post("/api/auth/login", (req, res) => {
  try {
    const { username, password } = req.body || {};
    const u = String(username || "").trim();
    const p = String(password || "");

    const db = readDB();
    const user = db.users.find((x) => x.username === u);
    if (!user) return res.status(400).json({ message: "Sai username/password" });

    let ok = false;
    if (bcrypt && String(user.pass_hash || "").startsWith("$2")) {
      ok = bcrypt.compareSync(p, user.pass_hash);
    } else {
      ok = sha256(p) === user.pass_hash;
    }

    if (!ok) return res.status(400).json({ message: "Sai username/password" });

    req.session.user = { id: user.id, username: user.username, role: user.role };
    return res.json({ ok: true, user: req.session.user });
  } catch (err) {
    console.error("POST /api/auth/login error:", err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

app.post("/api/auth/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ ok: true });
  });
});

// -------------------- Health --------------------
app.get("/api/health", (req, res) => {
  res.json({ ok: true, message: "Server is running" });
});

// -------------------- Products APIs --------------------
app.get("/api/products", (req, res) => {
  const db = readDB();
  res.json(db.products);
});

app.get("/api/products/:id", (req, res) => {
  const db = readDB();
  const id = Number(req.params.id);
  const p = db.products.find((x) => Number(x.id) === id);
  if (!p) return res.status(404).json({ message: "Not found" });
  res.json(p);
});

app.post("/api/products", requireAdmin, (req, res) => {
  try {
    const db = readDB();
    const { name, price, image, description, category } = req.body || {};

    const n = String(name || "").trim();
    const img = String(image || "").trim();
    const desc = String(description || "").trim();
    const cat = String(category || "").trim();
    const pr = Number(price);

    if (!n || !img || !Number.isFinite(pr)) {
      return res.status(400).json({ message: "Thiếu name/image/price" });
    }

    const maxId = db.products.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0);
    const product = {
      id: maxId + 1,
      name: n,
      price: pr,
      image: img,
      description: desc,
      category: cat,
    };

    db.products.push(product);
    writeDB(db);
    res.json({ ok: true, product });
  } catch (err) {
    console.error("POST /api/products error:", err);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

app.put("/api/products/:id", requireAdmin, (req, res) => {
  try {
    const db = readDB();
    const id = Number(req.params.id);
    const idx = db.products.findIndex((x) => Number(x.id) === id);
    if (idx < 0) return res.status(404).json({ message: "Not found" });

    const cur = db.products[idx];
    const body = req.body || {};

    const next = {
      ...cur,
      name: body.name != null ? String(body.name).trim() : cur.name,
      price: body.price != null ? Number(body.price) : cur.price,
      image: body.image != null ? String(body.image).trim() : cur.image,
      description: body.description != null ? String(body.description).trim() : cur.description,
      category: body.category != null ? String(body.category).trim() : cur.category,
    };

    if (!next.name || !next.image || !Number.isFinite(Number(next.price))) {
      return res.status(400).json({ message: "Dữ liệu không hợp lệ" });
    }

    db.products[idx] = next;
    writeDB(db);
    res.json({ ok: true, product: next });
  } catch (err) {
    console.error("PUT /api/products/:id error:", err);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

app.delete("/api/products/:id", requireAdmin, (req, res) => {
  try {
    const db = readDB();
    const id = Number(req.params.id);
    db.products = db.products.filter((x) => Number(x.id) !== id);
    writeDB(db);
    res.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/products/:id error:", err);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

// -------------------- Orders APIs --------------------
function generateUniqueOrderId(existingOrders) {
  const used = new Set(
    (existingOrders || []).map((o) => String(o.order_id || o.id || ""))
  );

  for (let i = 0; i < 50; i++) {
    const code = String(crypto.randomInt(100000, 1000000)); // 6 digits
    if (!used.has(code)) return code;
  }

  // fallback hiếm
  return String(Date.now()).slice(-6);
}

// khách đặt hàng
app.post("/api/orders", (req, res) => {
  try {
    const body = req.body || {};
    const customer_name = String(body.customer_name || "").trim();
    const address = String(body.address || "").trim();
    const phoneClean = String(body.phone || "").replace(/\D/g, "");
    const items = body.items;
    const totalFromClient = Number(body.total) || 0;

    if (!customer_name || !address) {
      return res.status(400).json({ message: "Thiếu họ tên hoặc địa chỉ" });
    }
    if (!/^\d{10}$/.test(phoneClean)) {
      return res.status(400).json({ message: "Số điện thoại phải đúng 10 chữ số" });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Giỏ hàng trống hoặc items không hợp lệ" });
    }

    const safeItems = items.map((it) => {
      const size = String(it.size || "M").toUpperCase();
      const color = String(it.color || "black").toLowerCase();

      return {
        product_id: Number(it.product_id),
        name: String(it.name || ""),
        price: Number(it.price) || 0,
        qty: Number(it.qty) || 1,
        size: ["S", "M", "L"].includes(size) ? size : "M",
        color: color === "white" ? "white" : "black",
      };
    });

    const computedTotal = safeItems.reduce((sum, it) => sum + it.price * it.qty, 0);
    const total = totalFromClient > 0 ? totalFromClient : computedTotal;

    const db = readDB();
    db.orders = Array.isArray(db.orders) ? db.orders : [];

    const order_id = generateUniqueOrderId(db.orders);

    const order = {
      order_id,
      customer_name,
      phone: phoneClean,
      address,
      items: safeItems, // lưu size + color
      total,
      status: "new",
      created_at: nowISO(),
      created_by: req.session.user?.username || null,
    };

    db.orders.push(order);
    writeDB(db);

    return res.json({ ok: true, order_id });
  } catch (err) {
    console.error("POST /api/orders error:", err);
    return res.status(500).json({ message: "Internal Server Error" });
  }
});

// khách tra cứu theo mã đơn
app.get("/api/orders/:id", (req, res) => {
  const db = readDB();
  const code = String(req.params.id || "");
  const order =
    db.orders.find((o) => String(o.order_id) === code) ||
    db.orders.find((o) => String(o.id) === code);

  if (!order) return res.status(404).json({ message: "Not found" });
  res.json(order);
});

// admin xem tất cả đơn
app.get("/api/orders", requireAdmin, (req, res) => {
  const db = readDB();
  res.json(db.orders);
});

// admin đổi trạng thái đơn
app.put("/api/orders/:id/status", requireAdmin, (req, res) => {
  try {
    const db = readDB();
    const code = String(req.params.id || "");
    const status = String(req.body?.status || "").toLowerCase();

    const allowed = new Set(["new", "shipping", "done", "cancel"]);
    if (!allowed.has(status)) return res.status(400).json({ message: "Status không hợp lệ" });

    const idx = db.orders.findIndex((o) => String(o.order_id || o.id) === code);
    if (idx < 0) return res.status(404).json({ message: "Not found" });

    db.orders[idx].status = status;
    db.orders[idx].updated_at = nowISO();
    writeDB(db);

    res.json({ ok: true, order: db.orders[idx] });
  } catch (err) {
    console.error("PUT /api/orders/:id/status error:", err);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

// -------------------- Stats + Reset Demo (admin) --------------------
app.get("/api/stats", requireAdmin, (req, res) => {
  const db = readDB();
  const orders = Array.isArray(db.orders) ? db.orders : [];

  function normStatus(s) {
    const x = String(s || "new").trim().toLowerCase();
    if (x === "shipping" || x === "dang giao" || x === "đang giao") return "shipping";
    if (x === "done" || x === "hoan thanh" || x === "hoàn thành" || x === "completed") return "done";
    if (x === "cancel" || x === "huy" || x === "huỷ" || x === "canceled" || x === "cancelled") return "cancel";
    if (x === "new" || x === "moi" || x === "mới") return "new";
    return "new";
  }

  const total_orders = orders.length;

  const count_new = orders.filter((o) => normStatus(o.status) === "new").length;
  const count_shipping = orders.filter((o) => normStatus(o.status) === "shipping").length;
  const count_done = orders.filter((o) => normStatus(o.status) === "done").length;
  const count_cancel = orders.filter((o) => normStatus(o.status) === "cancel").length;

  const revenue_done = orders
    .filter((o) => normStatus(o.status) === "done")
    .reduce((sum, o) => sum + (Number(o.total) || 0), 0);

  // Top sản phẩm: tính theo tất cả đơn không bị hủy
  const agg = new Map(); // product_id -> {product_id,id,productId,name,qty,revenue}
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

  const top_products = Array.from(agg.values())
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 10);

  res.json({
    ok: true,

    // snake_case
    total_orders,
    revenue_done,
    count_new,
    count_shipping,
    count_done,
    count_cancel,
    top_products,

    // camelCase (để dashboard cũ đọc được)
    totalOrders: total_orders,
    revenue: revenue_done,
    revenueDone: revenue_done,
    newCount: count_new,
    shippingCount: count_shipping,
    doneCount: count_done,
    cancelCount: count_cancel,
    topProducts: top_products,

    // thêm vài alias hay gặp
    total: total_orders,
    newOrders: count_new,
    shippingOrders: count_shipping,
    doneOrders: count_done,
    cancelOrders: count_cancel,
  });
});



app.post("/api/reset-demo", requireAdmin, (req, res) => {
  try {
    const db = readDB();
    db.orders = [];
    writeDB(db);
    res.json({ ok: true });
  } catch (err) {
    console.error("POST /api/reset-demo error:", err);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

// -------------------- 404 --------------------
app.use((req, res) => {
  res.status(404).send("Not Found");
});

// -------------------- Start --------------------
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");

const DB_PATH = path.join(__dirname, "data.json");

const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "admin123";   // bạn đổi được
const ADMIN_PHONE = "0123456789";    // đủ 10 số

const db = JSON.parse(fs.readFileSync(DB_PATH, "utf-8"));
db.users = db.users || [];

if (db.users.some(u => u.username === ADMIN_USERNAME)) {
  console.log("Admin đã tồn tại:", ADMIN_USERNAME);
  process.exit(0);
}

const newId = (db.users.at(-1)?.id || 0) + 1;

db.users.push({
  id: newId,
  username: ADMIN_USERNAME,
  password_hash: bcrypt.hashSync(ADMIN_PASSWORD, 10),
  phone: ADMIN_PHONE,
  role: "admin"
});

fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
console.log("Tạo admin xong:");
console.log("username:", ADMIN_USERNAME);
console.log("password:", ADMIN_PASSWORD);

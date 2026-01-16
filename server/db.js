const fs = require("fs");
const path = require("path");

const DB_PATH = path.join(__dirname, "data.json");

function readDB() {
  const raw = fs.readFileSync(DB_PATH, "utf-8");
  return JSON.parse(raw);
}

function writeDB(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}

module.exports = { readDB, writeDB };

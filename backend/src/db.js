const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const dataDir = path.join(__dirname, '..', 'data');
const dbPath = path.join(dataDir, 'smart-dining.db');

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(dbPath);

const baseTables = `
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    student_no TEXT UNIQUE NOT NULL,
    email TEXT,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'student',
    department TEXT,
    balance REAL NOT NULL DEFAULT 0,
    avatar TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS dining_halls (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    location TEXT NOT NULL,
    capacity INTEGER NOT NULL DEFAULT 200,
    open_hours TEXT NOT NULL DEFAULT '07:00-22:00',
    tags TEXT
  );

  CREATE TABLE IF NOT EXISTS menu_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    hall_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    price REAL NOT NULL,
    calories INTEGER,
    category TEXT,
    is_available INTEGER NOT NULL DEFAULT 1,
    daily_limit INTEGER,
    tags TEXT,
    image TEXT,
    FOREIGN KEY (hall_id) REFERENCES dining_halls(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS daily_menu_schedule (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    hall_id INTEGER NOT NULL,
    menu_item_id INTEGER NOT NULL,
    date TEXT NOT NULL,
    meal_type TEXT NOT NULL DEFAULT 'lunch',
    is_available INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (hall_id) REFERENCES dining_halls(id) ON DELETE CASCADE,
    FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE CASCADE,
    UNIQUE(hall_id, menu_item_id, date, meal_type)
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    hall_id INTEGER NOT NULL,
    total REAL NOT NULL,
    dine_type TEXT NOT NULL DEFAULT 'dine_in',
    packing_fee REAL NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'submitted',
    pickup_time TEXT,
    pickup_no INTEGER,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    FOREIGN KEY (hall_id) REFERENCES dining_halls(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    menu_item_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    price REAL NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    menu_item_id INTEGER NOT NULL,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    is_anonymous INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE CASCADE
  );
`;

function initializeDatabase() {
  db.exec(baseTables);
  try {
    db.exec('ALTER TABLE orders ADD COLUMN pickup_no INTEGER');
  } catch (_) {}
  try {
    db.exec('ALTER TABLE menu_items ADD COLUMN image TEXT');
  } catch (_) {}
  try {
    db.exec('ALTER TABLE students ADD COLUMN department TEXT');
  } catch (_) {}
  try {
    db.exec("ALTER TABLE orders ADD COLUMN dine_type TEXT NOT NULL DEFAULT 'dine_in'");
  } catch (_) {}
  try {
    db.exec('ALTER TABLE orders ADD COLUMN packing_fee REAL NOT NULL DEFAULT 0');
  } catch (_) {}
}

module.exports = {
  db,
  initializeDatabase,
};



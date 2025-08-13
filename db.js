// import Database from "better-sqlite3";

// const db = new Database("database.db", { verbose: console.log });

// db.prepare(`
//   CREATE TABLE IF NOT EXISTS expenses (
//     id INTEGER PRIMARY KEY AUTOINCREMENT,
//     date TEXT NOT NULL,
//     category TEXT NOT NULL,
//     description TEXT,
//     amount REAL NOT NULL
//   )
// `).run();

// export function InitializeDatabase() {
//   db.pragma("journal_mode = WAL;");
//   db.pragma("busy_timeout = 5000;");
//   db.pragma("synchronous = NORMAL;");
//   db.pragma("cache_size = 1000000000;");
//   db.pragma("foreign_keys = true;");
//   db.pragma("temp_store = memory;");

//   const exampleUsers = [
//     { name: "Peter" },
//     { name: "Jori" },
//     { name: "Joris" },
//     { name: "Mike" },
//   ];
//   const existing = db.prepare("SELECT COUNT(*) AS count FROM users").get();
//   if (existing.count === 0) {
//     const insertUser = db.prepare("INSERT INTO users (name) VALUES (?)");
//     exampleUsers.forEach((user) => {
//       insertUser.run(user.name);
//     });
//   }
// }


import bcrypt from 'bcrypt';
import Database from 'better-sqlite3';

const db = new Database('database.db', { verbose: console.log });

export async function InitializeDatabase() {

    db.exec(`
    CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    email TEXT UNIQUE,
    password TEXT
  );
  
  CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    date TEXT,
    category TEXT,
    description TEXT,
    amount REAL,
    receipt TEXT,
    expiration_date TEXT,
    remind Boolean DEFAULT 0,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS budgets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    category TEXT,
    budget_limit REAL,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS shared_access (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    expense_id INTEGER,
    shared_with_user_id INTEGER,
    rights TEXT CHECK(rights IN ('read', 'edit')),
    FOREIGN KEY(expense_id) REFERENCES expenses(id),
    FOREIGN KEY(shared_with_user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS warranties (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    expense_id INTEGER,
    expiration_date TEXT,
    warranty_file TEXT,
    FOREIGN KEY(expense_id) REFERENCES expenses(id)
  );

  CREATE TABLE IF NOT EXISTS push_subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    endpoint TEXT UNIQUE,
    keys TEXT,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );
  `);
}

export function getAllExpenses(user_id) {
  return db.prepare(
    `SELECT * FROM expenses WHERE user_id = ? ORDER BY date DESC`,
  ).all(user_id);
}

export async function addExpense(user_id, date, category, description, amount, receipt, expiration_date, remind) {
  return db.prepare(
    `INSERT INTO expenses (user_id, date, category, description, amount, receipt, expiration_date, remind)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(user_id, date, category, description, amount, receipt, expiration_date, remind ? 1 : 0);
}


export function updateExpense(id, user_id, date, category, description, amount, receipt, expiration_date, remind) {
  console.log("Updating expense:", { id, user_id, date, category, description, amount, receipt, expiration_date, remind });
  db.prepare(
    `UPDATE expenses
     SET date = ?, category = ?, description = ?, amount = ?, receipt = ?, expiration_date = ?, remind = ?
     WHERE id = ? AND user_id = ?`
  ).run(date, category, description, amount, receipt, expiration_date, remind ? 1 : 0, id, user_id);
  console.log("Expense updated:", { id, user_id, date, category, description, amount, receipt, expiration_date, remind });
}

export function deleteExpense(id, user_id) {
  return db.prepare(
    `DELETE FROM expenses WHERE id = ? AND user_id = ?`,
  ).run(id, user_id);
}

export function getDB() {
  return db;
}

export async function registerUser(username, email, password) {
  const hash = await bcrypt.hash(password, 12);
  db.prepare(
    `INSERT INTO users (username, email, password) VALUES (?, ?, ?)`,
  ).run(username, email, hash);
}

export function getUserByUsername(username) {
  return db.prepare(`SELECT * FROM users WHERE username = ?`).get(username);
}

export function getUserById(id) {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id);
}

export async function loginUser(username, password) {
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!user) return null;
  const match = await bcrypt.compare(password, user.password);
  if (!match) return null;
  return user;
}

export async function registerUserWithEmail(username, password, email) {
  const hash = await bcrypt.hash(password, 12);
  db.prepare('INSERT INTO users (username, password, email) VALUES (?, ?, ?)')
    .run(username, hash, email);
}

export function getExpensesForUser(user_id) {
  return db.prepare('SELECT * FROM expenses WHERE user_id = ? ORDER BY date DESC').all(user_id);
}

export function setBudget(user_id, category, limit) {
  const existing = db.prepare(`SELECT * FROM budgets WHERE user_id = ? AND category = ?`)
    .get(user_id, category);

  if (existing) {
    db.prepare(`UPDATE budgets SET budget_limit = ? WHERE user_id = ? AND category = ?`)
      .run(limit, user_id, category);
  } else {
    db.prepare(`INSERT INTO budgets (user_id, category, budget_limit) VALUES (?, ?, ?)`)
      .run(user_id, category, limit);
  }
}

export function getBudgets(user_id) {
  return db.prepare(`SELECT * FROM budgets WHERE user_id = ?`).all(user_id);
}

export function checkBudget(user_id, category) {
  const budget = db.prepare(`SELECT budget_limit FROM budgets WHERE user_id = ? AND category = ?`)
    .get(user_id, category);

  if (!budget) return { status: "no-budget" };

  const spent = db.prepare(`SELECT SUM(amount) AS total FROM expenses WHERE user_id = ? AND category = ?`)
    .get(user_id, category);

  const totalSpent = spent.total || 0;
  const remaining = budget.budget_limit - totalSpent;

  if (remaining <= 0) {
    return { status: "over-budget", remaining: 0 };
  } else if (remaining <= budget.budget_limit * 0.1) {
    return { status: "almost-over", remaining };
  } else {
    return { status: "ok", remaining };
  }
}

export function getExpensesSummaryByCategory(user_id) {
  return db.prepare(`
    SELECT category, SUM(amount) as total
    FROM expenses
    WHERE user_id = ?
    GROUP BY category
  `).all(user_id);
}

export function getExpensesSummaryByMonth(user_id) {
  return db.prepare(`
    SELECT 
      strftime('%Y-%m', date) as month,
      SUM(amount) as total
    FROM expenses
    WHERE user_id = ?
    GROUP BY month
    ORDER BY month ASC
  `).all(user_id);
}

export function getExpensesGroupedByCategory(user_id, startDate, endDate, categories) {
  let query = `
    SELECT category, SUM(amount) as total
    FROM expenses
    WHERE user_id = ?
  `;
  const params = [user_id];

  if (startDate) {
    query += ` AND date >= ?`;
    params.push(startDate);
  }
  if (endDate) {
    query += ` AND date <= ?`;
    params.push(endDate);
  }
  if (categories && categories.length) {
    const placeholders = categories.map(() => '?').join(',');
    query += ` AND category IN (${placeholders})`;
    params.push(...categories);
  }

  query += ` GROUP BY category ORDER BY total DESC`;
  return db.prepare(query).all(...params);
}

export function savePushSubscription(user_id, subscription) {
  db.prepare(
    `INSERT OR REPLACE INTO push_subscriptions (user_id, endpoint, keys) VALUES (?, ?, ?)`
  ).run(user_id, subscription.endpoint, JSON.stringify(subscription.keys));
}

export function getSubscriptionForUser(user_id) {
  const sub = db.prepare(
    `SELECT endpoint, keys FROM push_subscriptions WHERE user_id = ?`
  ).get(user_id);
  const test = db.prepare(
    `SELECT * FROM push_subscriptions WHERE user_id = ?`
  ).all(user_id);
  console.log("getSubscriptionForUser", test);
  if (!sub) return null;
  return {
    endpoint: sub.endpoint,
    keys: JSON.parse(sub.keys)
  };
}
export function removeSubscriptionFromDB(user_id) {
  db.prepare(
    `DELETE FROM push_subscriptions WHERE user_id = ?`
  ).run(user_id);
}

export async function changeUserPassword(user_id, newPassword) {
  const hash = await bcrypt.hash(newPassword, 12);
  db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hash, user_id);
  console.log("Wachtwoord gewijzigd voor gebruiker:", user_id);
}

export function deleteUser(user_id) {
  db.prepare('DELETE FROM users WHERE id = ?').run(user_id);
}

export function deleteUserAndData(user_id) {
  db.prepare('DELETE FROM expenses WHERE user_id = ?').run(user_id);
  db.prepare('DELETE FROM budgets WHERE user_id = ?').run(user_id);
  db.prepare('DELETE FROM push_subscriptions WHERE user_id = ?').run(user_id);
  db.prepare('DELETE FROM users WHERE id = ?').run(user_id);
}

export function getExpenses(user_id, search = "") {
  let query = 'SELECT * FROM expenses WHERE user_id = ?';
  const params = [user_id];

  if (search) {
    query += ' AND (category LIKE ? OR description LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  query += ' ORDER BY date DESC';

  return getDB().prepare(query).all(...params);
}

export function increaseBudget(id, user_id, extra) {
  getDB().prepare(
    'UPDATE budgets SET budget_limit = budget_limit + ? WHERE id = ? AND user_id = ?'
  ).run(extra, id, user_id);
}

export function deleteBudget(id, user_id) {
  getDB().prepare(
    'DELETE FROM budgets WHERE id = ? AND user_id = ?'
  ).run(id, user_id);
}

export function shareExpense(expense_id, shared_with_user_id, rights) {
  getDB().prepare(
    'INSERT INTO shared_access (expense_id, shared_with_user_id, rights) VALUES (?, ?, ?)'
  ).run(expense_id, shared_with_user_id, rights);
}

export function getUserByEmailOrName(emailOrName) {
  return db.prepare(`
    SELECT * FROM users
    WHERE email = ? OR username = ?
  `).get(emailOrName, emailOrName);
}

export function getSharedExpenses(user_id) {
  return getDB().prepare(
    `SELECT e.*, sa.rights
     FROM shared_access sa
     JOIN expenses e ON e.id = sa.expense_id
     WHERE sa.shared_with_user_id = ?`
  ).all(user_id);
}
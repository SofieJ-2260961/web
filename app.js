import express from "express";
import session from "express-session";
import multer from "multer";
import path from "path";
import fs from "fs";
import cron from "node-cron";
import webpush from "web-push";
import { fileURLToPath } from "url";
import {
  InitializeDatabase,
  addExpense,
  getAllExpenses,
  updateExpense,
  deleteExpense,
  registerUser,
  getUserByUsername,
  loginUser,
  registerUserWithEmail,
  getExpensesForUser,
  getUserById,
  setBudget,
  getBudgets,
  checkBudget,
  getExpensesSummaryByCategory,
  getExpensesSummaryByMonth,
  getExpensesGroupedByCategory,
  savePushSubscription,
  getSubscriptionForUser,
  removeSubscriptionFromDB,
  changeUserPassword,
  deleteUser,
  deleteUserAndData,
  getExpenses,
  increaseBudget,
  deleteBudget,
  shareExpense,
  getUserByEmailOrName,
  getDB
} from "./db.js";
import { addDays, format } from 'date-fns';

// ES Modules dirname fix
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 8080;

// VAPID keys - voor productie gebruik je bij voorkeur process.env!
const VAPID_PUBLIC = "BCFgTKWzOW442QQg8wBEgMZKM2_tqX3ae2LKGUM0QzRVCmtZXTEN_Sk1cj3mUU2kD4kApaUrb0ADQQaGBOCnSpI";
const VAPID_PRIVATE = "IzGw9gfwjq4PIzs0HqzyFeNrUvwo_JTG0L7aPmhYueU";


webpush.setVapidDetails(
  "mailto:sjt04.joosten@gmail.com",
  VAPID_PUBLIC,
  VAPID_PRIVATE
);

// Zorg dat uploads map bestaat
const uploadDir = path.join(__dirname, "public", "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer storage voor uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  }
});
const upload = multer({ storage });

// Express middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(path.join(__dirname, "public", "uploads")));

app.use(
  session({
    secret: "secretkey",
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 60 * 60 * 1000 }
  })
);

// Middleware voor debug logging
app.use((req, res, next) => {
  console.log(
    `Request URL: ${req.url} @ ${new Date().toLocaleString("nl-BE")}`
  );
  next();
});

// Middleware: check of je ingelogd bent
function requireLogin(req, res, next) {
  if (!req.session.user_id) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
}
app.post('/uitgaven/:id', requireLogin, upload.single('receipt'), async(req, res) => {
  console.log("POST /uitgaven/:id", req.params.id);
  const { date, category, description, amount, expiration_date, remind } = req.body;
  const receipt = req.file ? req.file.filename : req.body.old_receipt;
  await updateExpense(
    req.params.id,
    req.session.user_id,
    date,
    category,
    description,
    parseFloat(amount),
    receipt,
    expiration_date,
    remind === "on" ? 1 : 0
  );
  res.json({ message: 'Uitgave aangepast' });
});

// Set EJS view engine
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));




// ROUTES

app.get('/uitgaven', requireLogin, (req, res) => {
  const { category } = req.query;
  let query = 'SELECT * FROM expenses WHERE user_id = ?';
  const params = [req.session.user_id];
  if (category) {
    query += ' AND category = ?';
    params.push(category);
  }
  query += ' ORDER BY date DESC';
  const expenses = getDB().prepare(query).all(...params);
  res.json(expenses);
});

app.post('/uitgaven/:id/share', requireLogin, express.json(), async (req, res) => {
  const { shareWith, shareRights } = req.body;
  const user = getUserByEmailOrName(shareWith);
  if (!user) return res.status(404).json({ error: "Gebruiker niet gevonden" });
  shareExpense(req.params.id, user.id, shareRights);
  res.json({ message: "Uitgave gedeeld" });
});

app.get('/uitgaven/gedeeld', requireLogin, (req, res) => {
  res.json(getSharedExpenses(req.session.user_id));
});

app.get('/uitgaven/gedeeld', requireLogin, (req, res) => {
  res.json(getSharedExpenses(req.session.user_id));
});

app.post('/uitgaven', requireLogin, upload.single('receipt'), async (req, res) => {
  const { date, category, description, amount, expiration_date, remind } = req.body;
  const file = req.file ? req.file.filename : null;
  const remindValue = req.body.remind === "on" ? 1 : 0;
  try {
    await addExpense(
      req.session.user_id,
      date,
      category,
      description,
      parseFloat(amount),
      file,
      expiration_date,
      remindValue
    );
    res.status(201).json({ message: 'Uitgave toegevoegd', receipt: file });
  } catch (err) {
    console.error('Fout bij toevoegen uitgave:', err);
    res.status(500).json({ error: 'Kon uitgave niet toevoegen' });
  }
});


app.delete("/uitgaven/:id", requireLogin, (req, res) => {
  deleteExpense(req.params.id, req.session.user_id);
  res.status(204).send();
});

app.post('/register', async (req, res) => {
  const { username, password, email } = req.body;
  const existing = getUserByUsername(username);
  if (existing) return res.status(400).json({ error: 'Gebruiker bestaat al' });
  
  await registerUserWithEmail(username, password, email);
  res.json({ message: 'Geregistreerd' });
});

app.post('/login', async (req, res) => {
  const { username, password } = req.body;
  const user = await loginUser(username, password);

  if (!user) {
    return res.status(401).json({ error: 'Foute login' });
  }

  req.session.user_id = user.id;
  res.json({ message: 'Ingelogd' });
});

app.post('/logout', (req, res) => {
  req.session.destroy();
  res.json({ message: 'Uitgelogd' });
});

app.get('/me', requireLogin, async (req, res) => {
  const user = getUserById(req.session.user_id);
  res.json(user);
});

app.post('/upload/:expenseId', requireLogin, upload.single('receipt'), (req, res) => {
  const expenseId = req.params.expenseId;
  const file = req.file;

  getDB().prepare('UPDATE expenses SET receipt = ? WHERE id = ? AND user_id = ?')
    .run(file.filename, expenseId, req.session.user_id);

  res.json({ message: 'Bonnetje geüpload', file: file.filename });
});

// Budget
app.post('/budget', requireLogin, (req, res) => {
  const { category, limit } = req.body;
  setBudget(req.session.user_id, category, limit);
  res.json({ message: 'Budget ingesteld' });
});

// Budgets ophalen
app.get('/budget', requireLogin, (req, res) => {
  const budgets = getBudgets(req.session.user_id);
  res.json(budgets);
});

app.get('/api/expenses-per-category', requireLogin, (req, res) => {
  const expenses = getExpensesGroupedByCategory(req.session.user_id);
  res.json(expenses);
});

// Budget verhogen
app.post('/budget/:id/increase', requireLogin, async (req, res) => {
  const { extra } = req.body;
  increaseBudget(req.params.id, req.session.user_id, extra);
  res.json({ message: "Budget verhoogd" });
});

// Budget verwijderen
app.delete('/budget/:id', requireLogin, async (req, res) => {
  deleteBudget(req.params.id, req.session.user_id);
  res.json({ message: "Budget verwijderd" });
});

app.get('/api/budgets', requireLogin, (req, res) => {
  const budgets = getBudgets(req.session.user_id);
  res.json(budgets);
  console.log("Budgets:", budgets);
});

app.get('/api/expenses/summary', requireLogin, (req, res) => {
  const summary = getExpensesSummaryByCategory(req.session.user_id);
  res.json(summary);
});

app.get('/api/expenses/summary-month', requireLogin, (req, res) => {
  const summary = getExpensesSummaryByMonth(req.session.user_id);
  res.json(summary);
});

app.get('/analytics/category', requireLogin, (req, res) => {
  const { startDate, endDate, categories, includeBudget } = req.query;
  const selectedCategories = categories ? categories.split(',') : null;
  const expenses = getExpensesGroupedByCategory(req.session.user_id, startDate, endDate, selectedCategories);

  if (includeBudget === 'true') {
    const budgets = getBudgets(req.session.user_id);
    res.json({ expenses, budgets });
  } else {
    res.json({ expenses });
  }
});

app.post('/api/change-password', requireLogin, async (req, res) => {
  const { newPassword } = req.body;
  await changeUserPassword(req.session.user_id, newPassword);
  res.json({ message: "Wachtwoord gewijzigd" });
});

app.post('/api/delete-account', requireLogin, (req, res) => {
  deleteUserAndData(req.session.user_id);
  req.session.destroy();
  res.json({ message: "Account verwijderd" });
});

// PUSH SUBSCRIPTIONS

// Opslaan van push subscription
app.post('/api/subscribe', requireLogin, (req, res) => {
  savePushSubscription(req.session.user_id, req.body.subscription);
  res.status(201).json({ message: "Subscribed" });
});

// test push notification
app.post('/api/push/test', requireLogin, async (req, res) => {
  const subscription = getSubscriptionForUser(req.session.user_id);
  if (!subscription) {
    return res.status(404).json({ error: "Geen push subscription gevonden" });
  }
  try {
    await webpush.sendNotification(subscription, JSON.stringify({
      title: "Testnotificatie",
      body: "Dit is een test van je push notificaties!"
    })).catch(err => {
      if (err.statusCode === 410 || err.statusCode === 404) {
        console.log("Subscription verlopen, verwijderen en opnieuw aanmaken...");
        // Oude verwijderen
        removeSubscriptionFromDB(req.session.user_id);
        // Optioneel: client laten weten dat hij moet resubscriben
      } else {
        throw err;
      }
    });
    res.json({ message: "Push verstuurd" });
  } catch (err) {
    res.status(500).json({ error: "Push notificatie mislukt", details: err.toString() });
  }
});

cron.schedule('0 8 * * *', async () => {
  const db = getDB();
  // Datum van morgen
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().slice(0, 10);

  // Zoek uitgaven met expiration_date == morgen én remind == 1
  const rows = db.prepare(`
    SELECT e.*, u.username
    FROM expenses e
    JOIN users u ON e.user_id = u.id
    WHERE e.expiration_date = ? AND e.remind = 1
  `).all(tomorrowStr);

  for (const expense of rows) {
    const subscription = getSubscriptionForUser(expense.user_id);
    if (!subscription) continue;

    try {
      await webpush.sendNotification(subscription, JSON.stringify({
        title: "Herinnering: uitgave/garantie vervalt morgen",
        body: `Je uitgave "${expense.description || expense.category}" vervalt op ${expense.expiration_date}.`
      })).catch(err => {
        if (err.statusCode === 410 || err.statusCode === 404) {
          // subscription ongeldig, verwijder hem uit de DB
          removeSubscriptionFromDB(expense.user_id);
        }
      });
      console.log(`Push verstuurd naar user ${expense.user_id}`);
    } catch (err) {
      console.error('Push notificatie mislukt:', err);
    }
  }
});

// Middleware for error handling
app.use((error, request, response, next) => {
  console.error(error.stack);
  response.status(500).send("Something broke!");
});

// Start de database en de server
InitializeDatabase().then(() => {
  console.log('Database ready');
  app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
  });
}).catch((err) => {
  console.error('Database-initialisatie mislukt:', err);
});

// Middleware for unknown routes (moet als laatste)
app.use((request, response, next) => {
  response.status(404).send("Sorry can't find that!");
});

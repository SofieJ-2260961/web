const VAPID_PUBLIC = "BCFgTKWzOW442QQg8wBEgMZKM2_tqX3ae2LKGUM0QzRVCmtZXTEN_Sk1cj3mUU2kD4kApaUrb0ADQQaGBOCnSpI";

function updateEditRemindVisibility(dateInput, ExpirationDateInput, remindContainer) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let isFutureExpense = false;
  let hasFutureExpirationDate = false;

  if (dateInput.value) {
    const expenseDate = new Date(dateInput.value);
    if (!isNaN(expenseDate)) {
      isFutureExpense = expenseDate > today;
    }
  }

  if (ExpirationDateInput.value) {
    const ExpirationDateDate = new Date(ExpirationDateInput.value);
    if (!isNaN(ExpirationDateDate)) {
      hasFutureExpirationDate = ExpirationDateDate > today;
    }
  }

  remindContainer.style.display = (isFutureExpense || hasFutureExpirationDate) ? "block" : "none";
}

function updateRemindVisibility(dateInput, ExpirationDateInput, remindContainer) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let isFutureExpense = false;
  let hasFutureExpirationDate = false;

  if (dateInput.value) {
    const expenseDate = new Date(dateInput.value);
    if (!isNaN(expenseDate)) {
      isFutureExpense = expenseDate > today;
    }
  }

  if (ExpirationDateInput.value) {
    const ExpirationDateDate = new Date(ExpirationDateInput.value);
    if (!isNaN(ExpirationDateDate)) {
      hasFutureExpirationDate = ExpirationDateDate > today;
    }
  }

  remindContainer.style.display = (isFutureExpense || hasFutureExpirationDate) ? "block" : "none";
}

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  return Uint8Array.from([...rawData].map(char => char.charCodeAt(0)));
}

async function ensurePushSubscription(reg) {
  let subscription = await reg.pushManager.getSubscription();

  if (!subscription) {
    console.log("Current subscription:", subscription);
    subscription = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC)
    });

  }
  await fetch("/api/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ subscription })
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  const res = await fetch("/me", { credentials: "include" });
  if (!res.ok) {
    window.location.href = "login.html";
    return;
  }

  // Service worker + push registratie
  if ("serviceWorker" in navigator && "PushManager" in window) {
    navigator.serviceWorker.register("/js/serviceWorker.js").then(async reg => {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") return;

      await ensurePushSubscription(reg);

      navigator.serviceWorker.addEventListener("message", event => {
        if (event.data === "resubscribe") {
          ensurePushSubscription(reg);
        }
      });
    });
  }

  const form = document.getElementById("expense-form");
  const list = document.getElementById("expenses-list");
  const dateInput = form.querySelector('input[name="date"]');
  const expirationDateInput = document.getElementById("expiration_date");
  const remindContainer = document.getElementById("remind-container");

  dateInput.addEventListener("change", () =>
    updateRemindVisibility(dateInput, expirationDateInput, remindContainer)
  );
  expirationDateInput.addEventListener("change", () =>
    updateRemindVisibility(dateInput, expirationDateInput, remindContainer)
  );
  updateRemindVisibility(dateInput, expirationDateInput, remindContainer);

  async function loadExpenses(search = "") {
    const params = new URLSearchParams();
    if (search) params.append("search", search);

    const res = await fetch(`/uitgaven?${params.toString()}`, { credentials: "include" });
    if (!res.ok) {
      console.error("Fout bij ophalen uitgaven");
      return;
    }
    const expenses = await res.json();
    list.innerHTML = "";

    expenses.forEach(e => {
      const amount = Number(e.amount) || 0;
      const card = document.createElement("div");
      card.className = "card mb-2 shadow-sm expense-card";

      card.innerHTML = `
      <div class="card-body">
        <div class="d-flex justify-content-between align-items-start">
          <div>
            <h5 class="card-title mb-1">${e.category} — <small class="text-muted">${e.date}</small></h5>
            <h6 class="card-subtitle mb-2 text-success">€${amount.toFixed(2)}</h6>
            <p class="card-text">${e.description || ""}</p>
            ${e.receipt ? `<a href="/uploads/${e.receipt}" target="_blank" class="card-link">Bekijk bonnetje</a>` : ""}
          </div>
          <div class="expense-actions ms-3 d-flex flex-row align-items-center gap-2">
            <button class="btn btn-sm btn-outline-primary" data-action="edit" data-id="${e.id}" title="Aanpassen">
              <i class="bi bi-pencil"></i>
            </button>
            <button class="btn btn-sm btn-outline-secondary" data-action="share" data-id="${e.id}" title="Delen">
              <i class="bi bi-share"></i>
            </button>
            <button class="btn btn-sm btn-outline-danger" data-action="delete" data-id="${e.id}" title="Verwijderen">
              <i class="bi bi-trash"></i>
            </button>
          </div>
        </div>
      </div>
    `;

      // Eventlisteners toevoegen op de juiste buttons binnen deze card
      card.querySelector('button[data-action="delete"]').addEventListener("click", async () => {
        await fetch(`/uitgaven/${e.id}`, { method: "DELETE", credentials: "include" });
        loadExpenses(); // herlaad na verwijderen
      });

      card.querySelector('button[data-action="edit"]').addEventListener("click", () => {
        document.getElementById("edit-expense-id").value = e.id;
        document.getElementById("edit-date").value = e.date || "";
        document.getElementById("edit-category").value = e.category || "";
        document.getElementById("edit-amount").value = e.amount || "";
        document.getElementById("edit-description").value = e.description || "";
        document.getElementById("edit-old-receipt").value = e.receipt || "";
        document.getElementById("edit-expiration_date").value = e.expiration_date || "";
        document.getElementById("edit-remind").checked = !!e.remind;

        const editDateInput = document.getElementById("edit-date");
        const editExpirationDateInput = document.getElementById("edit-expiration_date");
        const editRemindContainer = document.getElementById("edit-remind-container");
        updateEditRemindVisibility(editDateInput, editExpirationDateInput, editRemindContainer);

        editDateInput.onchange = () => updateEditRemindVisibility(editDateInput, editExpirationDateInput, editRemindContainer);
        editExpirationDateInput.onchange = () => updateEditRemindVisibility(editDateInput, editExpirationDateInput, editRemindContainer);

        const modal = new bootstrap.Modal(document.getElementById('editExpenseModal'));
        modal.show();
      });

      // Deel uitgave
      card.querySelector('button[data-action="share"]').addEventListener("click", () => {
        document.getElementById("share-expense-id").value = e.id;
        document.getElementById("share-with").value = "";
        document.getElementById("share-rights").value = "read";
        const modal = new bootstrap.Modal(document.getElementById('shareExpenseModal'));
        modal.show();
      });

      list.appendChild(card);  // Voeg card toe aan lijst
    });
  }

  async function loadSharedExpenses() {
    const res = await fetch("/uitgaven/gedeeld", { credentials: "include" });
    if (!res.ok) {
      console.error("Fout bij ophalen gedeelde uitgaven");
      return;
    }
    const expenses = await res.json();
    const list = document.getElementById("shared-expenses-list");
    list.innerHTML = "";

    expenses.forEach(e => {
      const amount = Number(e.amount) || 0;
      const card = document.createElement("div");
      card.className = "card mb-2 shadow-sm expense-card";
      card.innerHTML = `
        <div class="card-body">
          <div class="d-flex justify-content-between align-items-start">
            <div>
              <h5 class="card-title mb-1">${e.category} — <small class="text-muted">${e.date}</small></h5>
              <h6 class="card-subtitle mb-2 text-success">€${amount.toFixed(2)}</h6>
              <p class="card-text">${e.description || ""}</p>
              ${e.receipt ? `<a href="/uploads/${e.receipt}" target="_blank" class="card-link">Bekijk bonnetje</a>` : ""}
              <div class="small text-muted">Rechten: ${e.rights === "edit" ? "Bewerken toegestaan" : "Alleen bekijken"}</div>
            </div>
          </div>
        </div>
      `;
      list.appendChild(card);
    });
  }


  form.addEventListener("submit", async e => {
    e.preventDefault();
    const formData = new FormData(form);
    await fetch("/uitgaven", {
      method: "POST",
      body: formData,
      credentials: "include"
    });
    form.reset();
    updateRemindVisibility(dateInput, expirationDateInput, remindContainer);
    loadExpenses();
  });

  loadExpenses();

  const searchInput = document.getElementById("expenses-search");
  searchInput.addEventListener("input", () => {
    loadExpenses(searchInput.value);
  });

  // Afhandelen delen
  document.getElementById("share-expense-form").addEventListener("submit", async function(e) {
    e.preventDefault();
    const expenseId = document.getElementById("share-expense-id").value;
    const shareWith = document.getElementById("share-with").value;
    const shareRights = document.getElementById("share-rights").value;
    await fetch(`/uitgaven/${expenseId}/share`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ shareWith, shareRights })
    });
    bootstrap.Modal.getInstance(document.getElementById('shareExpenseModal')).hide();
    alert("Uitgave gedeeld!");
  });

  // Aanpassen: Formulier in de modal afhandelen
  document.getElementById("edit-expense-form").addEventListener("submit", async function (e) {
    e.preventDefault();
    const formData = new FormData(this);
    const expenseId = formData.get("expense_id");
    console.log("Aanpassen uitgave ID:", expenseId);
    await fetch(`/uitgaven/${expenseId}`, {
      method: "POST",
      body: formData,
      credentials: "include"
    });
    bootstrap.Modal.getInstance(document.getElementById('editExpenseModal')).hide();
    loadExpenses();
  });

  // PDF download
  document.getElementById("download-pdf-btn").addEventListener("click", () => {
    const cards = document.querySelectorAll("#expenses-list .expense-card");
    let html = `
      <html>
        <head>
          <title>Uitgaven PDF</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 2em; }
            h2 { margin-bottom: 1em; }
            .expense-row {
              display: flex;
              justify-content: space-between;
              align-items: center;
              border-bottom: 1px solid #ddd;
              padding: 0.7em 0;
            }
            .expense-info { max-width: 70%; }
            .expense-amount {
              font-weight: bold;
              color: #198754;
              min-width: 80px;
              text-align: right;
              font-size: 1.1em;
            }
            .expense-date { color: #888; font-size: 0.95em; }
            .expense-category { font-weight: bold; }
            .expense-description { margin-top: 0.2em; }
            .expense-receipt { font-size: 0.9em; color: #0d6efd; }
          </style>
        </head>
        <body>
          <h2>Uitgaven overzicht</h2>
    `;

    cards.forEach(card => {
      const category = card.querySelector(".card-title")?.textContent.split("—")[0].trim() || "";
      const date = card.querySelector(".card-title")?.textContent.split("—")[1]?.replace(/[\(\)]/g, "").trim() || "";
      const amount = card.querySelector(".card-subtitle")?.textContent || "";
      const description = card.querySelector(".card-text")?.textContent || "";
      const receiptLink = card.querySelector(".card-link")?.href || "";
      html += `
        <div class="expense-row">
          <div class="expense-info">
            <span class="expense-category">${category}</span>
            <span class="expense-date">(${date})</span>
            ${description ? `<div class="expense-description">${description}</div>` : ""}
            ${receiptLink ? `<div class="expense-receipt">Bonnetje: ${receiptLink}</div>` : ""}
          </div>
          <div class="expense-amount">${amount}</div>
        </div>
      `;
    });

    html += `
        </body>
      </html>
    `;

    const win = window.open("", "PrintUitgaven");
    win.document.write(html);
    win.document.close();
    win.focus();
    win.print();
  });


  // Test push notification
  const pushTestBtn = document.getElementById("pushTestBtn");
  if (pushTestBtn) {
    pushTestBtn.addEventListener("click", async () => {
      const res = await fetch("/api/push/test", {
        method: "POST",
        credentials: "include"
      });
      if (res.ok) {
        alert("Testnotificatie verstuurd!");
      } else {
        alert("Push notificatie mislukt.");
      }
    });
  }


  // Bonnetjes upload
  document.querySelectorAll(".receipt-upload").forEach(input => {
    input.addEventListener("change", async () => {
      const expenseId = input.dataset.id;
      const formData = new FormData();
      formData.append("receipt", input.files[0]);

      const res = await fetch(`/upload/${expenseId}`, {
        method: "POST",
        body: formData,
        credentials: "include"
      });

      const data = await res.json();
      alert(data.message);
    });
  });

  document.getElementById("my-expenses-tab").addEventListener("shown.bs.tab", () => {
    loadExpenses();
  });
  document.getElementById("shared-expenses-tab").addEventListener("shown.bs.tab", () => {
    loadSharedExpenses();
  });
});

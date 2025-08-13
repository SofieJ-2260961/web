document.addEventListener("DOMContentLoaded", async () => {
  const res = await fetch('/me', { credentials: 'include' });
  if (!res.ok) {
    window.location.href = 'login.html';
    return;
  }

  const budgetForm = document.getElementById("budget-form");
  const budgetList = document.getElementById("budget-list");

  // Budget ophalen
  async function loadBudgets() {
    const res = await fetch("/api/budgets", { method: "GET", credentials: "include" });
    if (!res.ok) return;
    const budgets = await res.json();

    // Haal uitgaven per categorie op
    const resExpenses = await fetch("/api/expenses-per-category", { method: "GET", credentials: "include" });
    if (!resExpenses.ok) return;
    const expensesArray = await resExpenses.json();
    const expensesPerCategory = {};
    expensesArray.forEach(e => {
      expensesPerCategory[e.category] = e.total;
    });

    const tbody = document.getElementById("budget-list");
    tbody.innerHTML = "";
    budgets.forEach(budget => {
      const spent = expensesPerCategory[budget.category] || 0;
      const tr = document.createElement("tr");
      const left = (budget.budget_limit - spent).toFixed(2);
      tr.innerHTML = `
        <td>${budget.category}</td>
        <td>€${Number(budget.budget_limit).toFixed(2)}</td>
        <td>€${left}</td>
        <td>
          <button class="btn btn-link btn-lg me-2" title="Verhogen" data-action="increase" data-id="${budget.id}">
            <i class="bi bi-plus-circle" style="font-size:1.5rem;"></i>
          </button>
          <button class="btn btn-link btn-lg" title="Verwijderen" data-action="delete" data-id="${budget.id}">
            <i class="bi bi-trash" style="font-size:1.5rem;"></i>
          </button>
        </td>
      `;
      tbody.appendChild(tr);

      // Verhogen
      tr.querySelector('button[data-action="increase"]').addEventListener("click", () => {
        document.getElementById("increase-budget-id").value = budget.id;
        document.getElementById("increase-amount").value = "";
        const modal = new bootstrap.Modal(document.getElementById('increaseBudgetModal'));
        modal.show();
      });

      // Verwijderen
      tr.querySelector('button[data-action="delete"]').addEventListener("click", async () => {
        if (confirm("Weet je zeker dat je dit budget wilt verwijderen?")) {
          await fetch(`/budget/${budget.id}`, {
            method: "DELETE",
            credentials: "include"
          });
          loadBudgets();
        }
      });
    });
  }

  document.getElementById("increase-budget-form").addEventListener("submit", async function (e) {
    e.preventDefault();
    const budgetId = document.getElementById("increase-budget-id").value;
    const extraAmount = parseFloat(document.getElementById("increase-amount").value);
    if (!isNaN(extraAmount) && extraAmount > 0) {
      await fetch(`/budget/${budgetId}/increase`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ extra: extraAmount })
      });
      bootstrap.Modal.getInstance(document.getElementById('increaseBudgetModal')).hide();
      loadBudgets();
    }
  });

  // Nieuw budget
  budgetForm.addEventListener("submit", async e => {
    e.preventDefault();
    const category = document.getElementById("category").value;
    const limit = parseFloat(document.getElementById("limit").value);

    const res = await fetch("/budget", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: 'include',
      body: JSON.stringify({ category, limit })
    });

    if (res.ok) {
      budgetForm.reset();
      loadBudgets();
    } else {
      alert("Fout bij instellen budget");
    }
  });

  loadBudgets();
});
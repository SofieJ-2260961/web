// document.addEventListener("DOMContentLoaded", async () => {
//   const r = await fetch('/me', { credentials: 'include' });
//   if (!r.ok) {
//     window.location.href = 'login.html';
//     return;
//   }
//   // Overzicht
//   const resExpenses = await fetch("/uitgaven");
//   const expenses = await resExpenses.json();

//   const total = expenses.reduce((sum, e) => sum + e.amount, 0);
//   const count = expenses.length;
//   const avg = total / (count || 1);

//   const categoryTotals = {};
//   expenses.forEach(e => {
//     categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
//   });

//   const topCategory = Object.entries(categoryTotals)
//     .sort((a, b) => b[1] - a[1])[0]?.[0] || "-";

//   document.getElementById("kpiTotal").textContent = `€ ${total.toFixed(2)}`;
//   document.getElementById("kpiCount").textContent = count;
//   document.getElementById("kpiTopCategory").textContent = topCategory;

//   // cirkeldiagram
//   const res = await fetch('/api/expenses/summary');
//   const summary = await res.json();

//   const categories = summary.map(item => item.category);
//   const totals = summary.map(item => item.total);

//   const ctx = document.getElementById('expensesChart').getContext('2d');

//   const chart = new Chart(ctx, {
//     type: 'pie',
//     data: {
//       labels: categories,
//       datasets: [{
//         label: 'Uitgaven per categorie',
//         data: totals,
//         backgroundColor: [
//           '#FF6384',
//           '#36A2EB',
//           '#FFCE56',
//           '#4BC0C0',
//           '#9966FF',
//           '#FF9F40'
//         ]
//       }]
//     },
//     options: {
//       responsive: true,
//       onClick: async (evt, activeEls) => {
//         if (activeEls.length > 0) {
//           const index = activeEls[0].index;
//           const clickedCategory = categories[index];
//           showCategoryDetails(clickedCategory);
//         }
//       }
//     }
//   });

//   async function showCategoryDetails(category) {
//     const res = await fetch(`/uitgaven?category=${encodeURIComponent(category)}`);
//     const data = await res.json();
//     const list = document.getElementById('categoryDetails');
//     list.innerHTML = `<h3>${category}</h3>`;
//     data.forEach(exp => {
//       const li = document.createElement('li');
//       li.textContent = `${exp.date} – €${exp.amount.toFixed(2)} – ${exp.description || ''}`;
//       list.appendChild(li);
//     });
//   }


//   // staafdiagram
//   const resMonth = await fetch('/api/expenses/summary-month');
//   const monthSummary = await resMonth.json();

//   const months = monthSummary.map(item => item.month);
//   const totalsMonth = monthSummary.map(item => item.total);

//   const ctxMonth = document.getElementById('monthlyChart').getContext('2d');

//   new Chart(ctxMonth, {
//     type: 'bar',
//     data: {
//       labels: months,
//       datasets: [{
//         label: 'Uitgaven per maand (€)',
//         data: totalsMonth,
//         backgroundColor: '#36A2EB'
//       }]
//     },
//     options: {
//       responsive: true,
//       plugins: {
//         tooltip: {
//           callbacks: {
//             label: ctx => `€${ctx.parsed.y.toFixed(2)}`
//           }
//         }
//       },
//       scales: {
//         y: {
//           beginAtZero: true
//         }
//       }
//     }
//   });
// });
document.addEventListener("DOMContentLoaded", async () => {
  // Controleer login
  const r = await fetch('/me', { credentials: 'include' });
  if (!r.ok) {
    window.location.href = 'login.html';
    return;
  }

  // ====== KPI's ======
  const resExpenses = await fetch("/uitgaven");
  const expenses = await resExpenses.json();

  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  const count = expenses.length;
  const categoryTotals = {};
  expenses.forEach(e => {
    categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
  });
  const topCategory = Object.entries(categoryTotals)
    .sort((a, b) => b[1] - a[1])[0]?.[0] || "-";

  document.getElementById("kpiTotal").textContent = `€ ${total.toFixed(2)}`;
  document.getElementById("kpiCount").textContent = count;
  document.getElementById("kpiTopCategory").textContent = topCategory;

  // ====== Cirkeldiagram (per categorie) ======
  const res = await fetch('/api/expenses/summary');
  const summary = await res.json();
  const categories = summary.map(item => item.category);
  const totals = summary.map(item => item.total);

  const ctx = document.getElementById('expensesChart').getContext('2d');
  const pieChart = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: categories,
      datasets: [{
        label: 'Uitgaven per categorie',
        data: totals,
        backgroundColor: [
          '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40'
        ]
      }]
    },
    options: {
      responsive: true,
      onClick: async (evt, activeEls) => {
        if (activeEls.length > 0) {
          const index = activeEls[0].index;
          const clickedCategory = categories[index];
          showCategoryDetails(clickedCategory);
        }
      }
    }
  });

  async function showCategoryDetails(category) {
    const res = await fetch(`/uitgaven?category=${encodeURIComponent(category)}`);
    const data = await res.json();
    const list = document.getElementById('categoryDetails');
    list.innerHTML = `<h3>${category}</h3>`;
    data.forEach(exp => {
      const li = document.createElement('li');
      li.textContent = `${exp.date} – €${exp.amount.toFixed(2)} – ${exp.description || ''}`;
      list.appendChild(li);
    });
  }

  // ====== Staafdiagram (per maand) ======
  const resMonth = await fetch('/api/expenses/summary-month');
  const monthSummary = await resMonth.json();
  const months = monthSummary.map(item => item.month);
  const totalsMonth = monthSummary.map(item => item.total);

  const ctxMonth = document.getElementById('monthlyChart').getContext('2d');
  new Chart(ctxMonth, {
    type: 'bar',
    data: {
      labels: months,
      datasets: [{
        label: 'Uitgaven per maand (€)',
        data: totalsMonth,
        backgroundColor: '#36A2EB'
      }]
    },
    options: {
      responsive: true,
      plugins: {
        tooltip: {
          callbacks: {
            label: ctx => `€${ctx.parsed.y.toFixed(2)}`
          }
        }
      },
      scales: { y: { beginAtZero: true } }
    }
  });

  // ====== Interactieve categorie/budgetgrafiek ======
  let categoryChart;
  async function loadCategoriesForFilter() {
    const allCategories = [...new Set(expenses.map(e => e.category))];
    const select = document.getElementById('categoryFilter');
    allCategories.forEach(cat => {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = cat;
      select.appendChild(opt);
    });
  }

  async function updateCategoryChart() {
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    const selectedCats = Array.from(document.getElementById('categoryFilter').selectedOptions).map(o => o.value);
    const showBudget = document.getElementById('showBudget').checked;

    const params = new URLSearchParams({
      startDate,
      endDate,
      categories: selectedCats.join(','),
      includeBudget: showBudget
    });

    const res = await fetch(`/analytics/category?${params.toString()}`);
    const { expenses: expData, budgets } = await res.json();

    const labels = expData.map(e => e.category);
    const amounts = expData.map(e => e.total);

    const datasets = [{
      label: 'Uitgaven',
      data: amounts,
      backgroundColor: 'rgba(75, 192, 192, 0.6)'
    }];

    if (showBudget && budgets) {
      const budgetMap = Object.fromEntries(budgets.map(b => [b.category, b.budget_limit]));
      datasets.push({
        label: 'Budget',
        data: labels.map(cat => budgetMap[cat] || 0),
        backgroundColor: 'rgba(255, 99, 132, 0.4)'
      });
    }

    if (categoryChart) categoryChart.destroy();
    categoryChart = new Chart(document.getElementById('categoryChart'), {
      type: 'bar',
      data: { labels, datasets },
      options: { responsive: true }
    });
  }

  document.getElementById('applyFilters').addEventListener('click', updateCategoryChart);

  // Init filters + grafiek
  loadCategoriesForFilter();
  updateCategoryChart();
});

document.addEventListener("DOMContentLoaded", async () => {
  const sidebarContainer = document.getElementById("sidebar-container");
  if (sidebarContainer) {
    try {
      const res = await fetch("/sidebar.html");
      const html = await res.text();
      sidebarContainer.innerHTML = html;
    } catch (err) {
      console.error("Sidebar kon niet geladen worden:", err);
    }
  }

  const res = await fetch('/me', { credentials: 'include' });
  if (!res.ok) {
    window.location.href = 'login.html';
  }

  document.getElementById('logoutBtn')?.addEventListener('click', async () => {
    await fetch('/logout', { method: 'POST' });
    window.location.href = 'login.html';
  });
});

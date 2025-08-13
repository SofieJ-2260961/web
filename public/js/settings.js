document.addEventListener("DOMContentLoaded", () => {
  // Laad huidige notificatie-instelling (optioneel)
  // Je kunt hier eventueel een fetch doen naar een endpoint dat de voorkeur ophaalt

  // Wachtwoord wijzigen
  document.getElementById("settings-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const newPassword = document.getElementById("new-password").value;

    // Wachtwoord wijzigen
    if (newPassword) {
      const res = await fetch("/api/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ newPassword })
      });
      if (res.ok) {
        alert("Wachtwoord gewijzigd!");
      } else {
        alert("Wachtwoord wijzigen mislukt.");
      }
    }
  });

  // Account verwijderen
  document.getElementById("delete-account-btn").addEventListener("click", async () => {
    if (confirm("Weet je zeker dat je je account wilt verwijderen? Dit kan niet ongedaan worden gemaakt!")) {
      const res = await fetch("/api/delete-account", {
        method: "POST",
        credentials: "include"
      });
      if (res.ok) {
        alert("Account verwijderd.");
        window.location.href = "login.html";
      } else {
        alert("Account verwijderen mislukt.");
      }
    }
  });
});

// Helper voor VAPID
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}
const VAPID_PUBLIC = "BCFgTKWzOW442QQg8wBEgMZKM2_tqX3ae2LKGUM0QzRVCmtZXTEN_Sk1cj3mUU2kD4kApaUrb0ADQQaGBOCnSpI";
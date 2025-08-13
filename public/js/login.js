console.log("Login script geladen");

document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;

  try {
    const res = await fetch('/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    const data = await res.json();

    if (!res.ok) {
      alert("Fout bij inloggen: " + (data.error || data.message || "onbekende fout"));
    } else {
      alert("Succesvol ingelogd!");
      window.location.href = 'index.html';
    }
  } catch (err) {
    alert("Netwerkfout: " + err.message);
  }
});

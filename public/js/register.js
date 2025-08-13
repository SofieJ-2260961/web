console.log("Login/register script geladen");

document.getElementById('registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;
  const email = document.getElementById('email').value;

  try {
    const res = await fetch('/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, email })
    });

    const data = await res.json();

    if (!res.ok) {
      alert("Fout bij registratie: " + (data.error || data.message || "onbekende fout"));
    } else {
      alert("Registratie gelukt!");
      window.location.href = 'login.html';
    }
  } catch (err) {
    alert("Netwerkfout: " + err.message);
  }
});

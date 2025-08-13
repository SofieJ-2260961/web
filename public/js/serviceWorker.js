self.addEventListener('push', event => {
  let title = 'Notificatie';
  let body = '';

  if (event.data) {
    try {
      const data = event.data.json();
      title = data.title || title;
      body = data.body || '';
    } catch {
      body = event.data.text(); // Fallback voor DevTools
    }
  }

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
    })
  );
});

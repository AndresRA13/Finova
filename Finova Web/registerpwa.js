// Registro de Service Worker y Manejo PWA para Zenly
let deferredPrompt = null;

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js', { scope: './' })
      .then((registration) => {
        console.log('[PWA Zenly] Service Worker registrado exitosamente con scope:', registration.scope);
        registration.update();
      })
      .catch((error) => {
        console.error('[PWA Zenly] Falló el registro del Service Worker:', error);
      });
  });
}

// Capturar el evento de instalación nativa
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  console.log('[PWA Zenly] Evento beforeinstallprompt capturado. La app es instalable.');
  showInstallPrompts();
});

window.addEventListener('appinstalled', () => {
  console.log('[PWA Zenly] ¡La aplicación Zenly fue instalada con éxito!');
  deferredPrompt = null;
  hideInstallPrompts();
  if (typeof Swal !== 'undefined') {
    Swal.fire({
      title: '¡App Instalada!',
      text: 'Zenly ya está instalada en tu dispositivo.',
      icon: 'success',
      timer: 2000,
      showConfirmButton: false
    });
  }
});

// Función pública global para activar la instalación desde la UI
window.installPWA = async function () {
  if (!deferredPrompt) {
    if (typeof Swal !== 'undefined') {
      Swal.fire({
        title: 'Instalación PWA',
        text: 'Para instalar Zenly en tu dispositivo, presiona los tres puntos del menú del navegador y selecciona "Agregar a la pantalla de inicio" o "Instalar aplicación".',
        icon: 'info',
        confirmButtonText: 'Entendido'
      });
    } else {
      alert('Para instalar Zenly, selecciona "Agregar a la pantalla de inicio" desde el menú de tu navegador.');
    }
    return;
  }

  deferredPrompt.prompt();
  const { outcome } = await deferredPrompt.userChoice;
  console.log(`[PWA Zenly] Respuesta del usuario a la instalación: ${outcome}`);
  if (outcome === 'accepted') {
    deferredPrompt = null;
    hideInstallPrompts();
  }
};

function showInstallPrompts() {
  const installBtns = document.querySelectorAll('.pwa-install-btn');
  installBtns.forEach(btn => {
    btn.style.display = 'inline-flex';
  });
}

function hideInstallPrompts() {
  const installBtns = document.querySelectorAll('.pwa-install-btn');
  installBtns.forEach(btn => {
    btn.style.display = 'none';
  });
}

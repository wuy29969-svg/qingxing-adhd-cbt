(() => {
  const installButton = document.getElementById('installApp');
  const dialog = document.getElementById('installDialog');
  const nativeInstall = document.getElementById('nativeInstall');
  const standalone = !!navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  let installPrompt = null;
  if(standalone) installButton.hidden = true;
  addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installPrompt = event;
    nativeInstall.hidden = false;
  });
  addEventListener('appinstalled', () => {
    installPrompt = null;
    nativeInstall.hidden = true;
    installButton.hidden = true;
    if(dialog.open) dialog.close();
  });
  installButton.addEventListener('click', () => {
    nativeInstall.hidden = !installPrompt;
    dialog.showModal();
  });
  nativeInstall.addEventListener('click', async () => {
    if(!installPrompt) return;
    const prompt = installPrompt;
    installPrompt = null;
    nativeInstall.hidden = true;
    try {
      await prompt.prompt();
      const result = await prompt.userChoice;
      if (result.outcome === 'accepted') dialog.close();
    } catch(e) {}
  });
  // Installed web app and Safari's normal tab can have separate local storage.
  // A manual transfer is available. Nothing is uploaded by installation.
  if ('serviceWorker' in navigator && window.self === window.top && window.isSecureContext) {
    navigator.serviceWorker.register('/sw.js', {scope:'/',updateViaCache:'none'}).catch(() => {});
  }
})();

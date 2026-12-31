import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));

// PWA instalável: registra o service worker só no site publicado (https),
// nunca no desenvolvimento local — assim o `ng serve` nunca serve versão
// velha em cache. O SW guarda só o app shell; dados do usuário, nunca.
if (
  'serviceWorker' in navigator &&
  window.location.protocol === 'https:' &&
  !['localhost', '127.0.0.1'].includes(window.location.hostname)
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Sem service worker o site continua funcionando normalmente;
      // só não abre offline nem oferece instalação em alguns navegadores.
    });
  });
}

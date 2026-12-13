import './style.css';
import { welkom } from './welkom.js';

/* global __VERSIE__ */
const app = document.getElementById('app');
app.innerHTML = welkom({ versie: __VERSIE__, opBeginscherm: opBeginscherm() });

// Draait de app vanaf het beginscherm (en niet in Safari)?
function opBeginscherm() {
  return window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

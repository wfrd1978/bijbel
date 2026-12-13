// Licht of donker, al vóór de rest van de app laadt (zodat het scherm niet eerst wit oplicht).
// Keuzes: 'avond' (standaard: donker van 20:00 tot 7:00, en altijd als de iPad donker staat),
// 'ipad' (precies zoals de iPad), 'licht' en 'donker'. Bewaard als JSON onder 'bijbel:weergave'.
(function () {
  function keuze() {
    try {
      var w = localStorage.getItem('bijbel:weergave');
      return w ? JSON.parse(w) : 'avond';
    } catch (e) {
      return 'avond';
    }
  }
  function toepassen() {
    var k = keuze();
    var uur = new Date().getHours();
    var avond = uur >= 20 || uur < 7;
    var thema = k === 'licht' ? 'licht' : k === 'donker' || (k === 'avond' && avond) ? 'donker' : '';
    if (thema) document.documentElement.setAttribute('data-thema', thema);
    else document.documentElement.removeAttribute('data-thema');
  }
  toepassen();
  setInterval(toepassen, 60000);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) toepassen();
  });
  window.bijbelThema = { toepassen: toepassen };
})();

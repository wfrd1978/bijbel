// Licht of donker, al vóór de rest van de app laadt (zodat het scherm niet eerst wit oplicht).
// Standaard 'avond': donker van 20:00 tot 7:00, en altijd als de iPad donker staat.
(function () {
  function keuze() {
    try {
      return localStorage.getItem('bijbel:weergave') || 'avond';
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
})();

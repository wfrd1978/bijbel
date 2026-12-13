// Het eerste scherm (stap 1): naam, korte uitleg en, in Safari, hoe je de app op het beginscherm zet.
export function welkom({ versie = '', opBeginscherm = false } = {}) {
  const uitleg = opBeginscherm
    ? `<p class="klaar">Staat op je beginscherm. Volgende stap: je vertalingen inladen.</p>`
    : `<section class="kaart">
        <h2>Zet Bijbel op je beginscherm</h2>
        <ol>
          <li>Tik in Safari op de deelknop (het vierkantje met het pijltje).</li>
          <li>Kies <strong>Zet op beginscherm</strong> en tik op <strong>Voeg toe</strong>.</li>
          <li>Open Bijbel voortaan vanaf je beginscherm.</li>
        </ol>
        <p class="zacht">Safari en de app op het beginscherm bewaren elk hun eigen gegevens. Laad je vertalingen dus in de app op het beginscherm.</p>
      </section>`;
  return `
    <div class="welkom">
      <img class="logo" src="icons/logo.svg" alt="" width="112" height="112" />
      <h1>Bijbel</h1>
      <p class="payoff">Rustig lezen, met je eigen aantekeningen.</p>
      ${uitleg}
      <p class="versie">Versie ${versie}</p>
    </div>`;
}

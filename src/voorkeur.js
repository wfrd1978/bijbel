// Voorkeuren op dit apparaat, altijd met het voorvoegsel 'bijbel:' (Uitgelezen en Boeken op
// hetzelfde adres hebben hun eigen voorkeuren). Kan de opslag niet, dan geldt de standaard.
export function lees(sleutel, standaard = null) {
  try {
    const w = localStorage.getItem(`bijbel:${sleutel}`);
    return w == null ? standaard : JSON.parse(w);
  } catch {
    return standaard;
  }
}
export function bewaar(sleutel, waarde) {
  try {
    localStorage.setItem(`bijbel:${sleutel}`, JSON.stringify(waarde));
  } catch {
    // Niet erg: dan alleen voor nu.
  }
}

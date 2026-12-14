// Het logo als tekening in de app zelf: het hoeft niet apart te worden opgehaald en staat dus meteen in beeld.
export function logo(klasse = '', maat = 40) {
  return `<svg class="${klasse}" viewBox="0 0 512 512" width="${maat}" height="${maat}" aria-hidden="true"><rect width="512" height="512" rx="112" fill="#0f3d2e"/><rect x="150" y="104" width="212" height="304" rx="18" fill="#f4efe3"/><rect x="150" y="104" width="30" height="304" rx="12" fill="#d8cfbb"/><rect x="244" y="168" width="24" height="132" rx="4" fill="#0f3d2e"/><rect x="208" y="200" width="96" height="24" rx="4" fill="#0f3d2e"/><path d="M318 104 L346 104 L346 452 L332 434 L318 452 Z" fill="#d9a514"/></svg>`;
}

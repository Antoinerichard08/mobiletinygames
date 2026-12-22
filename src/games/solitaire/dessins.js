// Dessins des cartes faites par le code : figures (Valet, Dame, Roi) et dos ornés, en SVG.
// Les figures sont des <symbol> déposés une seule fois dans la page, puis réutilisés par les douze cartes ;
// leurs couleurs viennent des variables CSS --habit et --habit2 (rouge ou bleu nuit selon la carte).

const PEAU = '#F6CFAE', TRAIT = '#3A2320', OR = '#F2B705', OR2 = '#C98A00';
const visage = (y, x = 30) => `
  <path d="M${x - 9} ${y}q0 12 9 13 9-1 9-13v-7h-18z" fill="${PEAU}"/>
  <circle cx="${x - 3.8}" cy="${y + 0.5}" r="1.25" fill="${TRAIT}"/><circle cx="${x + 3.8}" cy="${y + 0.5}" r="1.25" fill="${TRAIT}"/>
  <circle cx="${x - 6}" cy="${y + 4.2}" r="1.9" fill="#EE9C86" opacity=".65"/><circle cx="${x + 6}" cy="${y + 4.2}" r="1.9" fill="#EE9C86" opacity=".65"/>`;
const epaules = `<path d="M3 60q1-17 17-19h20q16 2 17 19z" fill="var(--habit)"/>`;

const VALET = `
  ${epaules}
  <path d="M24 40l6 9 6-9v-4H24z" fill="${PEAU}"/>
  <path d="M19 41l11 10 11-10 4 3-15 15L15 44z" fill="#fff"/><path d="M30 51v9" stroke="${OR}" stroke-width="3"/>
  <path d="M18 22v14q0 5 5 5l1-16zM42 22v14q0 5-5 5l-1-16z" fill="#B9682F"/>
  ${visage(26)}
  <path d="M27 33q3 2.4 6 0" fill="none" stroke="${TRAIT}" stroke-width="1.5" stroke-linecap="round"/>
  <path d="M15 21q0-13 17-13 14 0 14 11 0 3-3 3H18q-3 0-3-1z" fill="var(--habit)"/><rect x="16" y="18" width="28" height="4.5" rx="2.2" fill="${OR}"/>
  <path d="M39 13q2-12 15-11-3 11-15 13z" fill="var(--habit2)"/><path d="M40 14q5-7 12-11" stroke="#fff" stroke-width="1" fill="none"/>`;

const DAME = `
  <path d="M15 24q0-14 15-14t15 14v18q0 6-5 6H20q-5 0-5-6z" fill="#7A3B1E"/>
  ${epaules}
  <path d="M22 41q8 10 16 0v-5H22z" fill="${PEAU}"/>
  <path d="M20 41q10 15 20 0" fill="none" stroke="#fff" stroke-width="4"/><circle cx="30" cy="50" r="3" fill="${OR}"/>
  <path d="M9 60q2-9 8-12M51 60q-2-9-8-12" stroke="var(--habit2)" stroke-width="3" fill="none"/>
  ${visage(27)}
  <path d="M27.3 33q2.7 3 5.4 0-2.7-1.2-5.4 0z" fill="#C93A45"/>
  <path d="M20 26q0-9 10-9t10 9q-6-1-10-6-4 5-10 6z" fill="#7A3B1E"/>
  <path d="M19 16l-1-11 6 5 6-8 6 8 6-5-1 11q-11-4-22 0z" fill="${OR}" stroke="${OR2}" stroke-width="1"/>
  <circle cx="30" cy="11" r="2" fill="var(--habit)"/><circle cx="23.5" cy="12.5" r="1.3" fill="#fff"/><circle cx="36.5" cy="12.5" r="1.3" fill="#fff"/>`;

const ROI = `
  ${epaules}
  <path d="M12 44q18 14 36 0l6 9q-24 13-48 0z" fill="#fff"/>
  <g fill="${TRAIT}"><circle cx="17" cy="51" r="1.2"/><circle cx="24" cy="54" r="1.2"/><circle cx="36" cy="54" r="1.2"/><circle cx="43" cy="51" r="1.2"/></g>
  <path d="M18 20h24v14H18z" fill="#A8A29B"/>
  ${visage(25)}
  <path d="M19.5 26q2 5 10.5 4 8.5 1 10.5-4 3 20-10.5 23-13.5-3-10.5-23z" fill="#C9C3BB"/>
  <path d="M24 31q3-2.5 6 0 3-2.5 6 0-1 2.5-6 1.5-5 1-6-1.500z" fill="#A8A29B"/>
  <path d="M17 18L15 4l8 6 7-9 7 9 8-6-2 14z" fill="${OR}" stroke="${OR2}" stroke-width="1"/><rect x="16.5" y="15" width="27" height="5" rx="1.5" fill="var(--habit)"/>
  <circle cx="22" cy="17.5" r="1.3" fill="${OR}"/><circle cx="30" cy="17.5" r="1.3" fill="${OR}"/><circle cx="38" cy="17.5" r="1.3" fill="${OR}"/>
  <circle cx="30" cy="8" r="1.8" fill="var(--habit)"/>`;

/** À placer une fois dans la page : les trois figures, réutilisables avec figure(r). */
export const FIGURES = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  ${[VALET, DAME, ROI].map((d, i) => `<symbol id="fig-${11 + i}" viewBox="0 0 60 60">${d}</symbol>`).join('')}</svg>`;

export const figure = (r) => `<svg class="fig" aria-hidden="true"><use href="#fig-${r}"/></svg>`;

const DOS = {
  // treillis et médaillon
  bleu: { fond: '#2F4F9E', clair: '#5C7FD6', motif: 'treillis' },
  rubis: { fond: '#A3283A', clair: '#DB6472', motif: 'treillis' },
  // petites fleurs
  jardin: { fond: '#1F7A63', clair: '#8FD9BC', motif: 'fleurs' },
};
const MOTIFS = {
  treillis: (c) => `<path d="M0 0l12 12M12 0L0 12" stroke="${c}" stroke-width="1.3"/><circle cx="6" cy="6" r="1.7" fill="${c}"/>`,
  fleurs: (c) => `<g fill="${c}"><circle cx="6" cy="3.6" r="1.9"/><circle cx="8.4" cy="6" r="1.9"/><circle cx="6" cy="8.4" r="1.9"/><circle cx="3.6" cy="6" r="1.9"/></g><circle cx="6" cy="6" r="1.3" fill="#FFE08A"/><circle cx="0" cy="0" r="1" fill="${c}"/><circle cx="12" cy="0" r="1" fill="${c}"/><circle cx="0" cy="12" r="1" fill="${c}"/><circle cx="12" cy="12" r="1" fill="${c}"/>`,
};

/** Le dos d'une carte, en image de fond CSS. */
export function dosCss(id) {
  const { fond, clair, motif } = DOS[id];
  const coeur = motif === 'fleurs'
    ? `<g transform="translate(30 42)">${[0, 72, 144, 216, 288].map((a) => `<ellipse rx="4.5" ry="7" cy="-6.5" transform="rotate(${a})" fill="#fff"/>`).join('')}<circle r="3.6" fill="#F2B705"/></g>`
    : '<path d="M30 52c-9-6-12-10-12-15 0-7 9-8 12-2 3-6 12-5 12 2 0 5-3 9-12 15z" fill="#fff"/>';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 84"><defs><pattern id="m" width="12" height="12" patternUnits="userSpaceOnUse">${MOTIFS[motif](clair)}</pattern></defs>
    <rect width="60" height="84" fill="#fff"/><rect x="3.5" y="3.5" width="53" height="77" rx="5" fill="${fond}"/><rect x="3.5" y="3.5" width="53" height="77" rx="5" fill="url(#m)"/>
    <rect x="6.5" y="6.5" width="47" height="71" rx="3" fill="none" stroke="#fff" stroke-opacity=".75"/><circle cx="30" cy="42" r="16.5" fill="${fond}" stroke="#fff" stroke-width="1.5"/>${coeur}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

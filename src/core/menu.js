// Le menu d'un jeu : une fenêtre qui monte du bas, avec les réglages rangés par rubriques.
// Les réglages rares vivent ici, pour laisser toute la place au jeu.
import { typo } from './outils.js';
import { animer } from './mouvement.js';
import { retourFerme } from './retour.js';
import { ICONES } from './icones.js';
import { lireAmbiance, reglerAmbiance, son, vibrer } from './ambiance.js';
import { laisserArriver } from './doigt.js';

let ouvert = null;
let oublierRetour = () => {};

export function fermerMenu() {
  if (!ouvert) return;
  const f = ouvert;
  ouvert = null;
  oublierRetour();
  document.removeEventListener('keydown', clavier);
  f.style.pointerEvents = 'none';
  animer(f, [{ opacity: 1 }, { opacity: 0 }], { duration: 160 });
  animer(f.firstElementChild, [{ transform: 'none' }, { transform: 'translateY(50px)' }], { duration: 160, easing: 'ease-in' }).then(() => f.remove());
}
const clavier = (e) => { if (e.key === 'Escape') fermerMenu(); };

/** Les réglages communs à toute l'appli. */
export const rubriqueAmbiance = () => [
  { type: 'bascule', nom: 'Musique', valeur: lireAmbiance().musique, surChoix: (v) => reglerAmbiance({ musique: v }) },
  { type: 'bascule', nom: 'Sons', valeur: lireAmbiance().sons, surChoix: (v) => { reglerAmbiance({ sons: v }); son.montee(8); } },
  ...(navigator.vibrate ? [{ type: 'bascule', nom: 'Vibrations', valeur: lireAmbiance().vibrations, surChoix: (v) => { reglerAmbiance({ vibrations: v }); vibrer('pose'); } }] : []),
];

function html(r, i) {
  if (r.type === 'choix') {
    return `<fieldset class="mn-choix ${r.apercus ? 'apercus' : ''}"><legend>${r.titre}</legend><div>${r.options.map((o) => `
      <button data-r="${i}" data-id="${o.id}" aria-pressed="${o.id === r.valeur}">${o.apercu || ''}<span><b>${o.nom}</b>${o.detail ? `<small>${o.detail}</small>` : ''}</span></button>`).join('')}</div></fieldset>`;
  }
  if (r.type === 'bascule') {
    return `<button class="mn-bascule" role="switch" aria-checked="${r.valeur}" data-r="${i}"><span><b>${r.nom}</b>${r.detail ? `<small>${r.detail}</small>` : ''}</span><i></i></button>`;
  }
  if (r.type === 'action') return `<button class="btn ${r.principal ? 'primary' : ''}" data-r="${i}">${ICONES[r.icone] || ''}${r.nom}</button>`;
  return `<details class="mn-regles"><summary>${r.titre}</summary>${typo(r.texte)}</details>`;
}

/**
 * @param {string} titre
 * @param {object[]} rubriques  { type: 'choix', titre, options: [{ id, nom, detail?, apercu? }], valeur, surChoix(id), ferme? }
 *   | { type: 'bascule', nom, detail?, valeur, surChoix(bool) } | { type: 'action', nom, icone, surClic } | { type: 'regles', titre, texte (HTML) }
 */
export function ouvrirMenu(titre, rubriques) {
  fermerMenu();
  const f = document.createElement('div');
  f.className = 'sheet temp menu-jeu'; // « temp » : retirée par la navigation si l'on change d'écran
  f.innerHTML = `
    <div class="sheet-box" role="dialog" aria-modal="true" aria-labelledby="mn-titre">
      <header><h3 id="mn-titre">${titre}</h3><button class="mn-fermer" aria-label="Fermer">${ICONES.fermer}</button></header>
      ${rubriques.map(html).join('')}
    </div>`;
  f.addEventListener('click', (e) => {
    if (e.target === f || e.target.closest('.mn-fermer')) return fermerMenu();
    const b = e.target.closest('[data-r]');
    if (!b) return;
    const r = rubriques[Number(b.dataset.r)];
    son.touche();
    if (r.type === 'bascule') {
      const v = b.getAttribute('aria-checked') !== 'true';
      b.setAttribute('aria-checked', String(v));
      return r.surChoix(v);
    }
    if (r.type === 'action') {
      fermerMenu();
      return r.surClic();
    }
    if (r.ferme) fermerMenu();
    else for (const x of b.parentElement.children) x.setAttribute('aria-pressed', String(x === b));
    r.surChoix(b.dataset.id);
  });
  document.addEventListener('keydown', clavier);
  document.body.append(f);
  laisserArriver();
  ouvert = f;
  oublierRetour = retourFerme(f, fermerMenu);
  animer(f, [{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
  animer(f.firstElementChild, [{ transform: 'translateY(70px)' }, { transform: 'none' }], { duration: 340 });
  f.querySelector('.mn-fermer').focus({ preventScroll: true });
}

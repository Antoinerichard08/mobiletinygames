// Petits utilitaires partagés. Aucune dépendance au navigateur sauf chargerStyle et $/$$.

export const $ = (sel, racine = document) => racine.querySelector(sel);
export const $$ = (sel, racine = document) => [...racine.querySelectorAll(sel)];

/** Mélange un tableau sur place (Fisher-Yates) et le renvoie. */
export function melanger(tab, alea = Math.random) {
  for (let i = tab.length - 1; i > 0; i--) {
    const j = Math.floor(alea() * (i + 1));
    [tab[i], tab[j]] = [tab[j], tab[i]];
  }
  return tab;
}

/** Générateur pseudo-aléatoire reproductible (mulberry32), pratique pour les tests. */
export function aleaGraine(graine) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ajoute une feuille de style une seule fois (url absolue ou objet URL) ; `prete` est appelée quand elle vient d'être chargée. */
export function chargerStyle(url, prete = null) {
  const href = String(url);
  if (document.querySelector(`link[data-style="${href}"]`)) return;
  const lien = document.createElement('link');
  lien.rel = 'stylesheet';
  lien.href = href;
  lien.dataset.style = href;
  if (prete) lien.addEventListener('load', prete, { once: true });
  document.head.append(lien);
}

/** La typographie française : un « : » ou un « » » ne passe jamais seul à la ligne (accepte du HTML). */
export const typo = (html) => html.replace(/« /g, '«\u00a0').replace(/ ([»!?:;])(?=[\s<.,)]|$)/g, '\u00a0$1');

/** Accord simple : pluriel(3, 'case') → « 3 cases ». */
export function pluriel(n, mot, motPluriel = mot + 's') {
  return `${n} ${n > 1 ? motPluriel : mot}`;
}

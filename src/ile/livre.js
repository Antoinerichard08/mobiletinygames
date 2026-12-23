// Le livre de pêche : une page par poisson, avec sa plus grande et sa plus petite prise, et ses six coloris. Règles : poissons.js.
import { $, typo } from '../core/outils.js';
import { connu, combien, aRegarder, especesDe } from './nature.js';
import { POISSONS, ORDRE, RARETES, COLORIS, CLASSES, classeTaille, surLaCourbe, enCm, comparaison, tailleMin, nomColoris, imagePoisson, page, robesVues, totalRobes, poissonsDe } from './poissons.js';

const SAISON = { printemps: 'au printemps', ete: 'en été', automne: 'en automne', hiver: 'en hiver' };
const JOUR = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' });
const quand = (jour) => { const [a, m, j] = (jour || '').split('-').map(Number); return a ? ` le ${JOUR.format(new Date(a, m - 1, j)).replace(/^1 /, '1er ')}` : ''; };
const enListe = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}` : l[0]);
export const ouEtQuand = (sp) => `${sp.lieu === 'mer' ? 'En mer' : 'Dans un étang'}, ${sp.saisons.length === 4 ? 'toute l’année' : `${sp.saisons.length === 1 ? 'seulement ' : ''}${enListe(sp.saisons.map((s) => SAISON[s]))}`}`;

/** La courbe des tailles de l'espèce : beaucoup d'ordinaires, peu de tout petits, très peu de géants. `cm` : cette prise ; `avant` : le record d'avant. */
export function courbe(id, cm, avant = null) {
  const [typ, record] = POISSONS[id].taille, x = surLaCourbe(id, cm), xa = avant ? surLaCourbe(id, avant) : null;
  return `<div class="courbe"><svg viewBox="0 0 200 42" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="teinte-courbe"><stop offset=".17" stop-color="#8fc4e8"/><stop offset=".24" stop-color="#7cc36a"/><stop offset=".7" stop-color="#7cc36a"/><stop offset=".8" stop-color="#f0b429"/></linearGradient></defs>
      <path d="M0 40C18 39 26 37 40 32C62 24 70 5 92 5C114 5 122 27 142 34C160 38 180 38 200 39V42H0Z" fill="url(#teinte-courbe)"/></svg>${xa !== null && Math.abs(xa - x) > 1.5 ? `<i class="avant" style="left:${xa.toFixed(1)}%"></i>` : ''}<i style="left:${x.toFixed(1)}%"></i>
    <p><span>${enCm(tailleMin(id))}</span><span>${enCm(typ)}</span><span>${enCm(record)}</span></p></div>`;
}

/** @param {object} o  etat(), scene(), saison(), fenetre(), sauver(), majHud(), reduit() */
export function creerLivre(o) {
  const E = () => o.etat();
  /** Le contenu d'une page. `robe` : le coloris montré en grand. */
  function pageHtml(id, robe) {
    const e = E(), sp = POISSONS[id], vu = connu(e, id), p = page(e, id);
    const entete = `<p class="prise-tags"><em class="rar r-${sp.rare}">${RARETES[sp.rare].nom}</em>${sp.saisonnier ? '<em class="visiteur">Visiteur de saison</em>' : ''}</p>`;
    if (!vu) return `<div class="page-image inconnu">${imagePoisson(id, 112)}</div><h4>À découvrir</h4>${entete}<p>Qui cela peut-il bien être ?</p><p class="petit">${ouEtQuand(sp)}.</p>`;
    const robes = COLORIS.map((c, i) => { const su = p?.c[i] > 0 || (i === 0 && (!p || e.nature.vus[id] > p.c.reduce((s, n) => s + n, 0))); return `<button class="robe ${su ? '' : 'inconnu'} ${i === robe ? 'choisie' : ''}" ${su ? `data-robe="${i}"` : 'disabled'} aria-label="${su ? `Coloris ${nomColoris(id, i)}` : 'Coloris à découvrir'}">${imagePoisson(id, 38, i)}</button>`; }).join('');
    const mesures = p?.max ? `<p class="page-record"><b>${enCm(p.max)}</b> <span>Votre record${p.jour ? ',' : ''}${quand(p.jour)} : ${CLASSES[classeTaille(id, p.max)].nom.toLowerCase()}, comme ${comparaison(p.max)}.</span></p>${courbe(id, p.max)}<p class="petit">Le plus petit : ${enCm(p.min)}. Pêché ${e.nature.vus[id]} fois.</p>`
      : `<p class="petit">Pêché ${e.nature.vus[id]} fois, mais jamais mesuré : au prochain, on sort le mètre !</p>`;
    return `<div class="page-haut"><div class="page-image">${imagePoisson(id, 104, robe)}</div><div><h4>${sp.nom}</h4>${entete}<p class="petit">${ouEtQuand(sp)}.</p></div></div>
      ${mesures}<div class="robes">${robes}</div><p class="petit robe-nom">Coloris ${nomColoris(id, robe)}</p><p>${sp.mot}</p>`;
  }

  /** Ouvre le livre, à la page de `depart` s'il y en a un. */
  async function ouvrir(depart = null, lieu = null) {
    const fond = $('#ile-fenetre', o.scene()), e = E(), saison = o.saison();
    const FILTRES = { ici: ['En ce moment', (id) => POISSONS[id].saisons.includes(saison) && (!lieu || POISSONS[id].lieu === lieu)], mer: ['La mer', (id) => POISSONS[id].lieu === 'mer'], etang: ['L’étang', (id) => POISSONS[id].lieu === 'etang'], tous: ['Tous', () => true] };
    let filtre = 'ici', choisi = depart || null, robe = 0;
    const liste = () => ORDRE.filter(FILTRES[filtre][1]).sort((a, b) => POISSONS[a].rare - POISSONS[b].rare);
    const plusBelle = (id) => { const c = page(e, id)?.c || []; for (let i = 5; i > 0; i--) if (c[i]) return i; return 0; };
    const premiere = (id) => { const p = page(e, id); return !p || e.nature.vus[id] > p.c.reduce((s, n) => s + n, 0) ? 0 : Math.max(0, p.c.findIndex(Boolean)); }; // la robe la plus simple parmi celles qu'on a vues
    const neuf = especesDe('poisson').find((id) => e.nature.neufs[id]);
    if (!choisi) choisi = neuf || ORDRE.find((id) => connu(e, id)) || poissonsDe('mer', saison)[0];
    if (!FILTRES.ici[1](choisi)) filtre = 'tous';
    robe = depart ? plusBelle(choisi) : premiere(choisi);
    const vignette = (id) => {
      const vu = connu(e, id), p = page(e, id);
      return `<button class="vignette r-${POISSONS[id].rare} ${vu ? '' : 'a-trouver'} ${id === choisi ? 'choisie' : ''} ${e.nature.neufs[id] ? 'neuve' : ''}" data-poisson="${id}" aria-label="${vu ? POISSONS[id].nom : 'À découvrir'}"><span class="${vu ? '' : 'inconnu'}">${imagePoisson(id, 48, vu ? premiere(id) : 0)}</span><b>${vu ? POISSONS[id].nom : '?'}</b><small>${vu ? (p?.max ? enCm(p.max) : '—') : ''}</small>${vu && robesVues(e, id) > 1 ? `<i class="points">${COLORIS.map((c, i) => (p?.c[i] ? `<u class="p-${i === 1 || i === 2 ? POISSONS[id].teintes[i - 1] : i}"></u>` : '')).join('')}</i>` : ''}</button>`;
    };
    const dessiner = () => {
      const c = $('.panneau-corps', fond);
      if (!c) return;
      c.innerHTML = typo(`<section class="livre-gauche"><div class="filtres" role="tablist">${Object.entries(FILTRES).map(([id, [nom]]) => `<button role="tab" data-filtre="${id}" aria-selected="${id === filtre}">${nom}</button>`).join('')}</div>
        <div class="vignettes">${liste().map(vignette).join('')}</div></section><section class="livre-page" aria-live="polite">${pageHtml(choisi, robe)}</section>`);
      const v = $('.vignette.choisie', c), g = $('.vignettes', c);
      if (v) g.scrollTop = v.offsetTop - g.offsetTop - g.clientHeight / 2 + v.clientHeight / 2;
    };
    const surClic = (ev) => {
      const b = ev.target.closest('[data-filtre], [data-poisson], [data-robe]');
      if (!b) return;
      if (b.dataset.filtre) { filtre = b.dataset.filtre; return dessiner(); }
      if (b.dataset.poisson) { choisi = b.dataset.poisson; robe = premiere(choisi); for (const v of fond.querySelectorAll('.vignette')) v.classList.toggle('choisie', v === b); delete e.nature.neufs[choisi]; b.classList.remove('neuve'); }
      if (b.dataset.robe) robe = Number(b.dataset.robe);
      const p = $('.livre-page', fond);
      p.innerHTML = typo(pageHtml(choisi, robe));
      if (b.dataset.poisson) p.scrollTop = 0;
    };
    fond.addEventListener('click', surClic);
    const { vus, total } = combien(e, 'poisson');
    const fin = o.fenetre({ titre: 'Mon livre de pêche', large: true, classe: 'boutique livre', corps: '', entete: `<span class="livre-compte"><b>${vus}/${total}</b> poissons · <b>${totalRobes(e)}</b> coloris</span>` });
    dessiner();
    await fin;
    fond.removeEventListener('click', surClic);
    if (aRegarder(e, 'poisson')) for (const id of especesDe('poisson')) delete e.nature.neufs[id];
    o.sauver();
    o.majHud();
  }
  return { ouvrir };
}

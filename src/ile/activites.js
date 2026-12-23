// Les activités calmes de l'île : le potager (on sème, on arrose, on cueille) et les papillons. La pêche a son fichier : peche.js.
// Rien ne presse : une plante mûre attend aussi longtemps qu'il faut. Règles : nature.js.
import { $, $$, pluriel, typo } from '../core/outils.js';
import { S, sprite } from '../core/tuiles.js';
import { son } from '../core/ambiance.js';
import { trouver } from './regles.js';
import {
  ESPECES, connu, carres, graines, niveauPour, etatCarre, avancee, semer, arroser, cueillir, pluieAuJardin,
} from './nature.js';
import { SAISONS } from './saisons.js';
import { creerPeche, gainHtml as gain } from './peche.js';

const NOM_SAISON = { printemps: 'au printemps', ete: 'en été', automne: 'en automne', hiver: 'en hiver' };
/** Le temps qui reste, sans les secondes tant qu'il y a des minutes : rien ne presse. */
const reste = (o, ms) => o.duree(ms < 60000 ? ms : Math.ceil(ms / 60000) * 60000);
export const nomSaison = (s) => NOM_SAISON[s] || SAISONS[s].nom;

/**
 * @param {object} o  etat(), scene(), saison(), temps(), reduit(), fenetre(), fermer(), dire(), sauver(), majHud(), vibrer(ms), crediter({ etoiles }),
 *   icone(res, taille), musee(), duree(ms)
 */
export function creerActivites(o) {
  const E = () => o.etat();
  const gainHtml = (g) => gain(o, g);
  /** Une trouvaille : créditée tout de suite, enregistrée. */
  function encaisser(g) {
    if (g.etoiles) o.crediter({ etoiles: g.etoiles });
    o.sauver();
    o.majHud();
  }

  // ---------- Le potager ----------

  async function jardiner() {
    const fond = $('#ile-fenetre', o.scene()), p = trouver(E(), 'potager');
    if (!p?.c.niveau) return o.dire('Le potager n’est pas encore construit.');
    const niveau = p.c.niveau, saison = o.saison(), choix = graines(saison);
    let graine = choix.find((id) => niveauPour(id) <= niveau && !connu(E(), id)) || choix[0], message = '';
    if (o.temps().id === 'pluie') { pluieAuJardin(E(), Date.now()); if (E().nature.jardin.some((c) => etatCarre(c, Date.now()) === 'pousse')) message = 'Il pleut : tout est arrosé pour vous !'; o.sauver(); }

    const carre = (c, i, t) => {
      const e = etatCarre(c, t);
      if (e === 'vide') return `<button class="carre vide" data-carre="${i}" aria-label="Carré vide : semer"><span class="terre"></span><small>Semer</small></button>`;
      const sp = ESPECES[c.id], a = avancee(c, t);
      if (e === 'mur') return `<button class="carre mur" data-carre="${i}" aria-label="${sp.nom} : cueillir"><span class="terre">${sprite(S.nature[c.id], 54)}</span><small>Cueillir</small></button>`;
      return `<button class="carre pousse ${c.arrose ? 'arrose' : ''}" data-carre="${i}" aria-label="${sp.nom}, encore ${reste(o, c.fin - t)}${c.arrose ? '' : ' : arroser'}"><span class="terre">${sprite(a < 0.5 ? S.germe : S.pousseHaute, 54)}${c.arrose ? '' : `<i class="soif">${sprite(S.arrosoir, 28)}</i>`}</span><small>${reste(o, c.fin - t)}</small></button>`;
    };
    const sachet = (id) => {
      const sp = ESPECES[id], ouvert = niveauPour(id) <= niveau, vu = connu(E(), id);
      return `<button class="sachet ${id === graine ? 'choisi' : ''} ${ouvert ? '' : 'ferme'}" data-graine="${id}" aria-pressed="${id === graine}"><span class="${vu ? '' : 'inconnu'}">${sprite(S.nature[id], 42)}</span><b>${sp.nom}</b><small>${ouvert ? o.duree(sp.minutes * 60000) : `Potager niveau ${niveauPour(id)}`}</small></button>`;
    };
    const dessiner = () => {
      const c = $('.panneau-corps', fond);
      if (!c) return;
      const t = Date.now(), j = E().nature.jardin, n = carres(niveau), liste = [...Array(n).keys()].map((i) => j[i] || null);
      const murs = liste.filter((x) => etatCarre(x, t) === 'mur').length, soif = liste.filter((x) => etatCarre(x, t) === 'pousse' && !x.arrose).length, vides = liste.filter((x) => !x).length;
      const y = $('.sachets', c)?.scrollTop || 0;
      c.innerHTML = typo(`<div class="jardin"><div class="jardin-terre"><p class="jardin-mot" aria-live="polite"><span>${message || (murs ? 'C’est mûr ! Touchez vos plantes pour les cueillir.' : soif ? 'Touchez une plante pour l’arroser : elle poussera deux fois plus vite.' : vides ? 'Choisissez une graine, puis touchez un carré de terre.' : 'Tout pousse tranquillement. Revenez plus tard !')}</span></p>
        <div class="carres" style="--n:${n <= 4 ? 4 : n / 2}">${liste.map((x, i) => carre(x, i, t)).join('')}</div>
        <div class="jardin-boutons">${murs > 1 ? '<button class="petit-bouton vert" data-tout="cueillir">Tout cueillir</button>' : ''}${soif > 1 ? '<button class="petit-bouton bleu" data-tout="arroser">Tout arroser</button>' : ''}${vides > 1 ? '<button class="petit-bouton orange" data-tout="semer">Tout semer</button>' : ''}</div></div>
        <div class="sachets">${choix.map(sachet).join('')}</div></div>`);
      const r = $('.sachets', c);
      if (r) r.scrollTop = y;
    };
    /** Une fleur ou un légume cueilli : il saute du carré, avec ce qu'il rapporte. */
    const envol = (i, g) => {
      const el = $(`[data-carre="${i}"]`, fond);
      if (!el || o.reduit()) return;
      const v = document.createElement('span');
      v.className = 'envol';
      v.innerHTML = `${sprite(S.nature[g.id], 54)}<b>${g.etoiles ? `+${g.etoiles} ★` : `+${g.ble} blé`}</b>`;
      v.style.left = `${el.offsetLeft + el.offsetWidth / 2}px`;
      v.style.top = `${el.offsetTop}px`;
      $('.jardin', fond).append(v);
      v.animate([{ transform: 'translate(-50%, 0) scale(.8)', opacity: 1 }, { transform: 'translate(-50%, -46px) scale(1.15)', opacity: 1, offset: 0.6 }, { transform: 'translate(-50%, -64px)', opacity: 0 }], { duration: 1100, easing: 'ease-out' }).finished.then(() => v.remove(), () => v.remove());
    };
    const cueillirUn = (i) => {
      const g = cueillir(E(), i, Date.now(), new Date());
      if (!g) return null;
      encaisser(g);
      message = g.nouveau ? `<b>${ESPECES[g.id].nom}</b>, une nouveauté pour votre collection ! ${ESPECES[g.id].mot}` : `${ESPECES[g.id].nom} : ${gainHtml(g)}`;
      return g;
    };
    const surClic = (ev) => {
      const s = ev.target.closest('[data-graine]'), c = ev.target.closest('[data-carre]'), tout = ev.target.closest('[data-tout]')?.dataset.tout, t = Date.now(), j = E().nature.jardin;
      if (!s && !c && !tout) return;
      message = '';
      const gains = [];
      if (s) {
        if (niveauPour(s.dataset.graine) > niveau) message = `Agrandissez le potager : ces graines arrivent au niveau ${niveauPour(s.dataset.graine)}.`;
        else { graine = s.dataset.graine; message = `${ESPECES[graine].nom} : touchez un carré de terre pour semer.`; }
      } else if (c) {
        const i = Number(c.dataset.carre), e = etatCarre(j[i], t);
        if (e === 'vide') { semer(E(), i, graine, t, saison, niveau); son.pose(); o.vibrer(8); }
        else if (e === 'mur') { const g = cueillirUn(i); if (g) gains.push([i, g]); o.vibrer(15); }
        else if (arroser(E(), i, t)) { message = 'Arrosé ! Il ne reste plus que la moitié du temps.'; son.eau(); o.vibrer(8); }
        else message = `${ESPECES[j[i].id].nom} : encore ${reste(o, j[i].fin - t)}. C’est déjà arrosé.`;
      } else for (let i = 0; i < carres(niveau); i++) {
        if (tout === 'cueillir') { const g = cueillirUn(i); if (g) gains.push([i, g]); }
        else if (tout === 'arroser') arroser(E(), i, t);
        else if (!j[i]) semer(E(), i, graine, t, saison, niveau);
      }
      if (tout === 'arroser') son.eau(); else if (tout && !gains.length) son.pose();
      gains.slice(0, 6).forEach((_, i) => setTimeout(son.cueillir, i * 90));
      if (gains.length > 1) { const neufs = gains.filter(([, g]) => g.nouveau).map(([, g]) => ESPECES[g.id].nom); message = `Belle récolte : ${pluriel(gains.length, 'plante')} !${neufs.length ? ` Nouveau : ${neufs.join(', ')}.` : ''}`; }
      o.sauver();
      dessiner();
      for (const [i, g] of gains) envol(i, g);
    };
    fond.addEventListener('click', surClic);
    const fini = o.fenetre({ titre: 'Le potager', large: true, classe: 'activite-fenetre', corps: '' });
    dessiner();
    const horloge = setInterval(() => { // les minutes passent ; on ne redessine que si quelque chose a changé
      if (!fond.isConnected) return clearInterval(horloge); // on a quitté l'île
      if (!$('.jardin', fond)) return;
      const t = Date.now();
      $$('.carre.pousse', fond).forEach((el) => { const c = E().nature.jardin[Number(el.dataset.carre)]; if (c && t < c.fin) { const s = $('small', el), d = reste(o, c.fin - t); if (s.textContent !== d) s.textContent = d; } else dessiner(); });
    }, 1000);
    await fini;
    clearInterval(horloge);
    fond.removeEventListener('click', surClic);
    o.majHud();
  }

  /** Un papillon vient d'être approché : sa petite fiche s'il est nouveau, un mot sinon. */
  async function papillonVu(g) {
    encaisser(g);
    son.papillon();
    o.vibrer(15);
    const sp = ESPECES[g.id];
    if (!g.nouveau) return o.dire(`${sp.nom} ! ${g.etoiles ? `+${g.etoiles} ★` : `+${g.ble} blé`}`, 3000);
    const r = await o.fenetre({
      classe: 'nouveau', titre: 'Un nouveau papillon !',
      corps: `<div class="rayons" aria-hidden="true"></div><div class="nouveau-image">${sprite(S.nature[g.id], 112)}</div><p class="nouveau-nom">${sp.nom}</p><p>${sp.mot}</p><p class="prise-gain">${gainHtml(g)}</p>`,
      boutons: [{ id: 'musee', texte: 'Ma collection', classe: 'orange' }, { id: 'ok', texte: 'Qu’il est beau !', classe: 'vert' }],
    });
    if (r === 'musee') return o.musee('papillon');
  }

  return { pecher: creerPeche(o).pecher, jardiner, papillonVu };
}

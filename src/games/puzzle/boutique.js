// L'écran de la boutique aux pièces (règles : src/progression/boutique.js).
import { $, pluriel, typo } from '../../core/outils.js';
import { solde } from '../../core/etoiles.js';
import { soldePieces } from '../../core/pieces.js';
import { modeDev } from '../../core/config.js';
import { retourFerme } from '../../core/retour.js';
import { animer, pop, COURBE_REBOND } from '../../core/mouvement.js';
import { son, vibrer } from '../../core/ambiance.js';
import { laisserArriver } from '../../core/doigt.js';
import { sprite, S } from '../../core/tuiles.js';
import { etals, acheterLot } from '../../progression/boutique.js';

const nombre = (n) => (modeDev() ? '∞' : n);

function etal(l) {
  const etat = l.vendu ? 'vendu' : l.manque ? 'cher' : '';
  return `<li class="${etat}" data-lot="${l.id}"><span class="pz-lot">${sprite(S.lots[l.id], 60)}</span>
    <span class="pz-lot-nom"><b>${l.nom}</b><span>${pluriel(l.pieces, 'pièce')}</span></span>
    ${l.vendu ? '<span class="pz-lot-etat">Acheté ✓<small>demain, un autre</small></span>'
    : l.manque ? `<span class="pz-lot-etat"><b>${l.prix} ★</b><small>il manque ${l.manque} ★</small></span>`
      : `<button class="btn primary" aria-label="Acheter ${l.nom.toLowerCase()} pour ${pluriel(l.prix, 'étoile')}">${l.prix} ★</button>`}</li>`;
}

/** Ouvre la boutique ; la promesse se termine à la fermeture, avec le nombre de pièces achetées. */
export function ouvrirBoutique() {
  return new Promise((fin) => {
    let achetees = 0;
    const fond = document.createElement('div');
    fond.className = 'sheet temp';
    fond.innerHTML = `<div class="sheet-box pz-boutique" role="dialog" aria-modal="true" aria-label="La boutique aux pièces">
      <h3>La boutique aux pièces</h3>
      <p class="pz-bourse" aria-live="polite"></p>
      <ul class="pz-etals"></ul>
      <p class="petit">${typo('Un lot de chaque par jour : les étals se remplissent chaque matin.')}</p>
      <div class="sheet-actions"><button class="btn" data-fermer>Fermer</button></div>
    </div>`;
    const dessiner = () => {
      $('.pz-bourse', fond).innerHTML = `<span><b>${nombre(solde())}</b> ★</span><span>${sprite(S.piece, 26)}<b>${nombre(soldePieces())}</b> ${soldePieces() > 1 ? 'pièces' : 'pièce'}</span>`;
      $('.pz-etals', fond).innerHTML = etals().map(etal).join('');
    };
    const fermer = () => { if (!fond.isConnected) return; fond.remove(); fin(achetees); };
    dessiner();
    document.body.append(fond);
    laisserArriver();
    retourFerme(fond, fermer);
    animer(fond.firstElementChild, [{ transform: 'translateY(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 280 });
    fond.addEventListener('click', (ev) => {
      if (ev.target === fond || ev.target.closest('[data-fermer]')) return fermer();
      const ligne = ev.target.closest('.pz-etals .btn')?.closest('[data-lot]');
      if (!ligne) return;
      const depart = $('.pz-lot', ligne).getBoundingClientRect(), lot = acheterLot(ligne.dataset.lot);
      dessiner();
      if (!lot) return;
      achetees += lot.pieces;
      son.pose();
      vibrer('pose');
      // le lot s'envole vers la bourse
      const arrivee = $('.pz-bourse span:last-child', fond), a = arrivee.getBoundingClientRect(), vol = document.createElement('span');
      vol.className = 'pz-vol';
      vol.innerHTML = sprite(S.piece, 34);
      Object.assign(vol.style, { left: `${depart.left + depart.width / 2 - 17}px`, top: `${depart.top + depart.height / 2 - 17}px` });
      fond.append(vol);
      Promise.resolve(animer(vol, [{ transform: 'scale(.6)' }, { transform: `translate(${a.left + 12 - depart.left - depart.width / 2}px, ${a.top + a.height / 2 - depart.top - depart.height / 2}px)` }], { duration: 480, easing: COURBE_REBOND })).finally(() => { vol.remove(); if (arrivee.isConnected) pop(arrivee, 1.2); });
    });
  });
}

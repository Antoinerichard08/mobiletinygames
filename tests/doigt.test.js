// Un toucher ne compte qu'une fois : le clic que le navigateur envoie après un toucher ne doit pas tomber sur ce qui vient d'apparaître.
import { test } from 'node:test';
import assert from 'node:assert/strict';
globalThis.document ??= {};
const { clicEgare } = await import('../src/core/doigt.js');

/** Un petit arbre d'éléments, juste ce qu'il faut. */
const el = (nom, parent = null, touche = false) => {
  const e = { nom, parent, touche, isConnected: true };
  e.contains = (x) => { for (let n = x; n; n = n.parent) if (n === e) return true; return false; };
  e.closest = () => { for (let n = e; n; n = n.parent) if (n.touche) return n; return null; };
  return e;
};
const parents = (e) => { const out = []; for (let n = e; n; n = n.parent) out.push(n); return out; };
const pose = (cible) => ({ cible, parents: parents(cible), x: 10, y: 10 });
const page = el('body');
Object.assign(document, { body: page, documentElement: el('html') });
const scene = el('scene', page), toile = el('toile', scene), fenetre = el('fenetre', scene, true), fermer = el('fermer', fenetre, true);

test('le phare : la fenêtre s’ouvre sous le doigt, « Fermer » ne répond pas au même toucher', () => {
  assert.equal(clicEgare(pose(toile), fermer, () => fermer), true);
  assert.equal(clicEgare(pose(toile), toile, () => toile), false, 'toucher le monde reste un toucher');
});

test('un bouton qui s’enfonce, ou touché de justesse, répond toujours', () => {
  const missions = el('missions', scene, true), compte = el('b', missions), texte = el('span', missions);
  assert.equal(clicEgare(pose(compte), texte, () => texte), false, 'un autre morceau du même bouton');
  // le doigt est tombé juste à côté : le navigateur choisit le bouton voisin, et rien n'est venu s'interposer
  assert.equal(clicEgare(pose(toile), missions, () => toile), false);
});

test('un bouton redessiné pendant le toucher passe la main à son remplaçant', () => {
  const barre = el('barre', scene), ancien = el('ancien', barre, true), nouveau = el('nouveau', barre, true);
  const p = pose(ancien);
  ancien.isConnected = false;
  assert.equal(clicEgare(p, nouveau, () => nouveau), false);
  // mais un voile retiré de la page ne laisse pas le toucher traverser
  const voile = el('voile', page), q = pose(voile);
  voile.isConnected = false;
  assert.equal(clicEgare(q, fermer, () => fermer), true);
});

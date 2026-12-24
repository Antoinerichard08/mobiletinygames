import test from 'node:test';
import assert from 'node:assert/strict';
import { creerCode, lireCode, signature, NUMEROS, QUANTITE_MAX } from '../src/core/codes.js';
import { LOTS, lotParId, direLot, ouvrirLeCode, fabriquerCode, codesFaits } from '../src/ile/lots.js';
import { lire, ecrire, viderMemoire } from '../src/core/stockage.js';
import { solde } from '../src/core/etoiles.js';
import { creerCopie } from '../src/core/sauvegarde.js';
import { cadeauxEnReserve, etatVide } from '../src/ile/regles.js';

test('un code dit ce qu’il offre, quel que soit son numéro', () => {
  for (const [id, n, numero] of [['etoiles', 20, 0], ['pierre', QUANTITE_MAX, NUMEROS - 1], ['decor-traineau', 1, 4242]]) {
    const code = creerCode(id, n, numero);
    assert.match(code, /^[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/);
    assert.deepEqual(lireCode(code), { code, numero, signature: signature(id), quantite: n });
  }
  assert.throws(() => creerCode('etoiles', 0));
  assert.throws(() => creerCode('etoiles', QUANTITE_MAX + 1));
});

test('recopié en minuscules, sans tiret, avec un O pour un zéro, ou collé avec tout le message : il marche', () => {
  for (let numero = 0; numero < 400; numero++) {
    const code = creerCode('etoiles', 20, numero);
    const lu = (t) => assert.equal(lireCode(t)?.code, code, t);
    lu(code.toLowerCase());
    lu(` ${code.replace('-', ' ')} `);
    lu(code.replace('-', ''));
    lu(code.replace(/0/g, 'O').replace(/1/g, 'l'));
    lu(`Un cadeau t’attend dans Mom’s games ! Ouvre le jeu, touche « Options », puis « J’ai un code », et recopie : ${code}`);
    lu(`${code}\nBisous, à dimanche !`);
  }
});

test('une faute de frappe ne donne rien', () => {
  let passes = 0, essais = 0;
  const signes = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  for (let numero = 0; numero < 60; numero++) {
    const code = creerCode('etoiles', 20, numero * 97);
    for (let i = 0; i < code.length; i++) for (const c of signes) {
      if (code[i] === '-' || code[i] === c) continue;
      essais++;
      if (lireCode(code.slice(0, i) + c + code.slice(i + 1))) passes++;
    }
  }
  assert.ok(essais > 15000 && passes <= 5, `${passes} fautes acceptées sur ${essais}`);
  for (const t of ['', 'bonjour', 'ABCDE-12345', 'Mom’s games est à jour', '0000000000']) assert.equal(lireCode(t), null, t);
});

test('chaque cadeau a sa signature, son nom et son dessin', () => {
  assert.equal(new Set(LOTS.map((l) => signature(l.id))).size, LOTS.length);
  for (const l of LOTS) {
    assert.ok(l.nom && (l.sprite || l.res), l.id);
    for (const q of l.quantites || [1]) assert.ok(q <= QUANTITE_MAX);
  }
  assert.equal(direLot(lotParId('etoiles'), 1), '1 étoile');
  assert.equal(direLot(lotParId('etoiles'), 20), '20 étoiles');
});

test('un code envoyé avec la 1.2 marchera toujours', () => { // si ce test casse, les codes déjà donnés ne s'ouvrent plus
  assert.equal(creerCode('etoiles', 20, 1234), FIXE.etoiles);
  assert.equal(creerCode('fete-noel', 1, 77), FIXE.noel);
});
const FIXE = { etoiles: '4TB5G-H0D4A', noel: '09Q57-2WM07' };

test('tous les cadeaux arrivent, chacun une seule fois par code', () => {
  for (const lot of LOTS) {
    viderMemoire();
    const n = lot.quantites?.[1] || 1, code = creerCode(lot.id, n, 5);
    const r = ouvrirLeCode(code);
    assert.ok(r.ok, lot.id);
    assert.equal(r.lot.id, lot.id);
    assert.deepEqual(ouvrirLeCode(code), { ok: false, raison: 'deja' });
    const e = lire('ile', null);
    if (lot.id === 'etoiles') assert.equal(solde(), n);
    else if (lot.id === 'pieces') assert.equal(lire('pieces').solde, n);
    else if (lot.id === 'appats') assert.equal(e.nature.appats, etatVide().nature.appats + n);
    else if (lot.decors) { for (const t of lot.decors) assert.equal(cadeauxEnReserve(e, t), 1, t); assert.equal(e.fetes.recus, lot.decors.length); }
    else assert.equal(e.ressources[lot.id], n);
    assert.ok(ouvrirLeCode(creerCode(lot.id, n, 6)).ok, 'un autre code pour le même cadeau');
  }
});

test('ce qui était déjà sur l’île y reste', () => {
  viderMemoire();
  const e = etatVide();
  e.ressources.bois = 37;
  e.fetes.stock.traineau = 2;
  ecrire('ile', e);
  ouvrirLeCode(creerCode('bois', 100, 9));
  ouvrirLeCode(creerCode('fete-noel', 1, 9));
  assert.equal(lire('ile').ressources.bois, 137);
  assert.equal(cadeauxEnReserve(lire('ile'), 'traineau'), 3);
});

test('les refus disent pourquoi', () => {
  viderMemoire();
  assert.equal(ouvrirLeCode('  ').raison, 'vide');
  assert.equal(ouvrirLeCode('ABCDE-12345').raison, 'faux');
  assert.equal(ouvrirLeCode(creerCode('un cadeau de l’an prochain', 1, 3)).raison, 'recent');
  assert.deepEqual(lire('codes', []), [], 'il pourra resservir après la mise à jour');
});

test('la fabrique se souvient de ses codes, sans les mettre dans les copies de sauvegarde', () => {
  viderMemoire();
  const codes = Array.from({ length: 45 }, () => fabriquerCode('etoiles', 10));
  assert.equal(new Set(codes).size, 45);
  assert.equal(codesFaits().length, 40);
  assert.equal(codesFaits()[0].code, codes.at(-1));
  ouvrirLeCode(codes[0]);
  const copie = JSON.parse(creerCopie('1.2.0')).donnees;
  assert.ok(!('codes-faits' in copie));
  assert.deepEqual(copie.codes, [codes[0]]);
});

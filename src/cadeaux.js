// « J'ai un code » (dans les options) : on recopie un code reçu, et le cadeau s'ouvre.
// Et la page qui crée ces codes, à l'adresse #/codes : aucun bouton du jeu n'y mène.
import { $, typo } from './core/outils.js';
import { sprite, iconeRes } from './core/tuiles.js';
import { confettis } from './core/fete.js';
import { son, vibrer } from './core/ambiance.js';
import { ouvrirFenetre } from './installation.js';
import { LOTS, lotParId, direLot, ouvrirLeCode, fabriquerCode, codesFaits } from './ile/lots.js';

const RAISONS = {
  vide: 'Écrivez d’abord le code.',
  faux: 'Ce code ne marche pas. Vérifiez bien les dix lettres et chiffres.',
  deja: 'Vous avez déjà ouvert ce cadeau : il est à vous.',
  recent: 'Ce cadeau vient d’une version plus récente du jeu. Mettez d’abord le jeu à jour.',
};
const dessin = (lot, taille) => (lot.res ? iconeRes(lot.res, taille) : sprite(lot.sprite, taille));

/** @param {() => void} apres  le cadeau est reçu : l'accueil se remet à jour */
export function ouvrirCadeau(apres) {
  const f = ouvrirFenetre('J’ai un code', `
    <form class="code-saisie" novalidate>
      <label for="code-recu">Recopiez le code que vous avez reçu.</label>
      <input id="code-recu" type="text" placeholder="ABCDE-12345" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="done">
      <p class="tr-erreur" role="alert" hidden></p>
      <button class="btn primary">Ouvrir mon cadeau</button>
    </form>`);
  const champ = $('input', f), erreur = $('.tr-erreur', f);
  champ.addEventListener('input', () => { erreur.hidden = true; });
  $('form', f).addEventListener('submit', (e) => {
    e.preventDefault();
    const r = ouvrirLeCode(champ.value);
    if (!r.ok) {
      erreur.textContent = typo(RAISONS[r.raison]);
      erreur.hidden = false;
      champ.focus();
      return;
    }
    champ.blur(); // le clavier du téléphone se range
    montrerCadeau(r.lot, r.n);
    apres();
  });
}

function montrerCadeau(lot, n) {
  const decors = (lot.decors || []).map((t) => lotParId(`decor-${t}`));
  const f = ouvrirFenetre('Un cadeau pour vous !', `
    <div class="code-cadeau">${(decors.length > 1 ? decors : [lot]).map((l) => dessin(l, decors.length > 1 ? 64 : 112)).join('')}</div>
    <p class="code-nom"><b>${typo(direLot(lot, n))}</b></p>
    ${decors.length ? `<p>${decors.length > 1 ? 'Ils vous attendent' : 'Il vous attend'} sur votre île.</p><button class="btn primary code-ile">Aller sur mon île</button>` : ''}`, decors.length ? 'Plus tard' : 'Merci !');
  $('.code-ile', f)?.addEventListener('click', () => { location.hash = '#/ile'; });
  confettis();
  son.victoire();
  vibrer(40);
}

// ---------- La fabrique ----------

const FAMILLES = [['reserve', 'Des réserves'], ['fete', 'Une fête entière'], ['decor', 'Une seule décoration']];
const message = (code) => `Un cadeau t’attend dans Mom’s games ! Ouvre le jeu, touche « Options », puis « J’ai un code », et recopie : ${code}`;

export function ouvrirFabrique() {
  let id = 'etoiles', n = 20;
  const f = ouvrirFenetre('Créer un code cadeau', `
    <p>${typo('Le code s’ouvre dans le jeu : Options, puis « J’ai un code ». Il ne sert qu’une fois par téléphone.')}</p>
    ${FAMILLES.map(([cle, titre]) => `<fieldset class="code-choix"><legend>${titre}</legend>${LOTS.filter((l) => l.famille === cle).map((l) => `<button class="btn" data-lot="${l.id}">${dessin(l, 32)}<span>${typo(l.nom[0].toUpperCase() + l.nom.slice(1))}</span></button>`).join('')}</fieldset>`).join('')}
    <div class="code-pied"><div class="code-quantites" role="group" aria-label="Combien"></div>
      <button class="btn primary code-creer">Créer le code</button>
      <div class="code-fait" aria-live="polite"></div></div>
    <div class="tr-bloc code-derniers"></div>`);
  const majChoix = () => {
    const lot = lotParId(id);
    if (lot.quantites && !lot.quantites.includes(n)) n = lot.quantites[1];
    if (!lot.quantites) n = 1;
    f.querySelectorAll('[data-lot]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lot === id));
    $('.code-quantites', f).innerHTML = (lot.quantites || []).map((q) => `<button class="btn" data-n="${q}" aria-pressed="${q === n}">${q}</button>`).join('');
    $('.code-fait', f).innerHTML = '';
  };
  const majDerniers = () => {
    const l = codesFaits().slice(0, 8);
    $('.code-derniers', f).hidden = !l.length;
    $('.code-derniers', f).innerHTML = `<b>Derniers codes créés ici</b>${l.map((c) => `<small><b>${c.code}</b> ${typo(direLot(lotParId(c.id), c.n))}</small>`).join('')}`;
  };
  f.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (b?.dataset.lot) { id = b.dataset.lot; majChoix(); }
    if (b?.dataset.n) { n = Number(b.dataset.n); majChoix(); }
    if (b?.matches('.code-creer')) {
      const code = fabriquerCode(id, n);
      $('.code-fait', f).innerHTML = `<b class="code-grand">${code}</b><small>${typo(direLot(lotParId(id), n))}</small>
        <div>${navigator.share ? `<button class="btn" data-envoyer="${code}">Envoyer</button>` : ''}<button class="btn" data-copier="${code}">Copier le message</button></div>`;
      majDerniers();
      $('.code-fait', f).scrollIntoView({ block: 'nearest' });
    }
    if (b?.dataset.envoyer) navigator.share({ text: message(b.dataset.envoyer) }).catch(() => {});
    if (b?.dataset.copier) {
      try { await navigator.clipboard.writeText(message(b.dataset.copier)); b.textContent = 'Copié !'; } catch { b.textContent = 'Copie impossible : recopiez le code'; }
    }
  });
  majChoix();
  majDerniers();
}

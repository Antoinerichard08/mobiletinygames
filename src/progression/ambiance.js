// Ce qui bouge au-dessus de la route : mouettes, pollen, feuilles mortes, neige, étoiles filantes…
// Un petit canvas en pixels d'art, par-dessus l'écran ; il change en douceur avec le paysage.
const G = {
  plage: { n: 4, faire: (r, l, h) => ({ genre: 'oiseau', x: -8, y: r() * h * 0.6, vx: 9 + r() * 8, vy: -1.5 + r() * 2, c: '#ffffff', o: '#b9c9da' }), vague: 9 },
  prairie: { n: 7, faire: (r, l, h) => ({ genre: 'papillon', x: r() * l, y: r() * h, vx: 5 - r() * 10, vy: -3 - r() * 3, c: ['#ffffff', '#ffd84a', '#ff9cc0'][Math.floor(r() * 3)] }), vague: 5 },
  lavande: { n: 9, faire: (r, l, h) => ({ genre: r() < 0.5 ? 'papillon' : 'grain', x: r() * l, y: r() * h, vx: 4 - r() * 8, vy: -4 - r() * 3, c: ['#fff0a0', '#e4d2ff', '#ffffff'][Math.floor(r() * 3)] }), vague: 6 },
  foret: { n: 16, faire: (r, l, h) => ({ genre: 'luciole', x: r() * l, y: r() * h, vx: 3 - r() * 6, vy: 2 - r() * 5, c: '#fff59a' }), vague: 4 },
  lac: { n: 14, faire: (r, l, h) => ({ genre: 'eclat', x: r() * l, y: r() * h, vx: 0, vy: 0, vie: 1.2 + r(), c: '#ffffff' }), vague: 0 },
  automne: { n: 18, faire: (r, l) => ({ genre: 'feuille', x: r() * l * 1.3, y: -4, vx: -5 - r() * 6, vy: 9 + r() * 8, c: ['#d9592b', '#f0a03c', '#c8452c', '#f7d05a'][Math.floor(r() * 4)] }), vague: 8 },
  canyon: { n: 12, faire: (r, l, h) => ({ genre: 'grain', x: -3, y: r() * h, vx: 16 + r() * 14, vy: -1 + r() * 2, c: '#ffe6c4' }), vague: 3 },
  neige: { n: 40, faire: (r, l) => ({ genre: 'flocon', x: r() * l * 1.2, y: -3, vx: -2 - r() * 4, vy: 10 + r() * 12, c: r() < 0.5 ? '#ffffff' : '#c3d8ea', t: r() < 0.3 ? 2 : 1 }), vague: 4 },
  nuages: { n: 5, faire: (r, l, h) => (r() < 0.5 ? { genre: 'oiseau', x: l + 6, y: r() * h, vx: -9 - r() * 7, vy: 0, c: '#ffffff', o: '#8fa9c9' } : { genre: 'volute', x: -20, y: r() * h, vx: 4 + r() * 4, vy: 0, c: '#ffffff', t: 8 + r() * 8 }), vague: 2 },
  etoiles: { n: 16, faire: (r, l, h) => (r() < 0.12 ? { genre: 'filante', x: r() * l + 20, y: r() * h * 0.5, vx: -95, vy: 45, vie: 0.8, c: '#fff6c0' } : { genre: 'eclat', x: r() * l, y: r() * h, vx: 0, vy: 0, vie: 1.2 + r() * 1.6, c: r() < 0.6 ? '#ffffff' : '#ffe9a0' }), vague: 0 },
  ...suite(),
};

/** Les paysages 11 à 37 : quelques recettes suffisent. */
function suite() {
  const H = Math.random, un = (t) => t[Math.floor(H() * t.length)];
  const tombe = (n, genre, couleurs, v = 9, vague = 8) => ({ n, faire: (r, l) => ({ genre, x: r() * l * 1.3, y: -4, vx: -3 - r() * 5, vy: v + r() * v * 0.8, c: un(couleurs), t: r() < 0.3 ? 2 : 1 }), vague });
  const monte = (n, genre, couleurs, v = 6, vague = 5) => ({ n, faire: (r, l, h) => ({ genre, x: r() * l, y: h + 4, vx: 0, vy: -v - r() * v, vie: 22, c: un(couleurs), t: 1 + Math.floor(r() * 2.5) }), vague });
  const vole = (n, couleurs, genre = 'papillon') => ({ n, faire: (r, l, h) => ({ genre, x: r() * l, y: r() * h, vx: 5 - r() * 10, vy: -2 - r() * 4, c: un(couleurs) }), vague: 5 });
  const luit = (n, couleurs) => ({ n, faire: (r, l, h) => ({ genre: 'luciole', x: r() * l, y: r() * h, vx: 3 - r() * 6, vy: 2 - r() * 5, c: un(couleurs) }), vague: 4 });
  const brille = (n, couleurs) => ({ n, faire: (r, l, h) => ({ genre: 'eclat', x: r() * l, y: r() * h, vx: 0, vy: 0, vie: 1.4 + r(), c: un(couleurs) }), vague: 0 });
  const souffle = (n, couleurs) => ({ n, faire: (r, l, h) => ({ genre: 'grain', x: -3, y: r() * h, vx: 14 + r() * 14, vy: -1 + r() * 2, c: un(couleurs) }), vague: 3 });
  const oiseaux = (n, c, o) => ({ n, faire: (r, l, h) => ({ genre: 'oiseau', x: -8, y: r() * h * 0.7, vx: 9 + r() * 7, vy: -1.5 + r() * 2, c, o }), vague: 6 });
  return {
    lune: brille(9, ['#ffffff', '#fff6c0']), rose: luit(12, ['#ffe0f0', '#a0fff0']), bonbons: tombe(12, 'feuille', ['#ff7fae', '#6fc4e8', '#ffc93c', '#8ad05e', '#ffffff'], 7),
    aurores: { n: 26, faire: (r, l, h) => (r() < 0.12 ? { genre: 'voile', x: r() * l * 0.8, y: r() * h * 0.8, vx: 2 - r() * 4, vy: 0, vie: 9, c: un(['#8ff0c0', '#a0d0ff', '#d0a8ff']), t: 14 + r() * 16 } : { genre: 'flocon', x: r() * l * 1.2, y: -3, vx: -2 - r() * 3, vy: 7 + r() * 7, c: '#ffffff', t: 1 }), vague: 3 },
    fjord: oiseaux(4, '#ffffff', '#a9c4d4'), tulipes: vole(7, ['#ffffff', '#ffd84a', '#ff9cc0']), vignes: vole(5, ['#ffffff', '#d8bcff']), tournesols: vole(7, ['#ffffff', '#ffb45a', '#fff0a0']),
    cerisiers: tombe(22, 'feuille', ['#ffd0e0', '#ffb4cc', '#ffffff'], 7, 10), bambous: tombe(9, 'feuille', ['#a8d870', '#d8f0a0'], 7), rizieres: oiseaux(3, '#ffffff', '#c3d3dc'), jungle: vole(8, ['#6fd0ff', '#ffb43c', '#ff8fc0']),
    savane: souffle(8, ['#fff0c4', '#f7d890']), desert: souffle(14, ['#fff4d6', '#ffe8bc']), orient: luit(9, ['#ffe88a', '#ffb45a']), iles: oiseaux(4, '#ffffff', '#b9d9da'),
    recif: monte(12, 'bulle', ['#e8ffff']), abysses: monte(10, 'bulle', ['#a8f0f8', '#c8d8ff'], 4), volcan: monte(16, 'grain', ['#ffb43c', '#ff7a3c', '#ffe88a'], 9), dinosaures: vole(5, ['#ffffff', '#ffd84a']),
    champignons: luit(14, ['#c8ffd8', '#fff59a', '#e8c8ff']), fees: luit(18, ['#ffd8ff', '#c8fff4', '#fff6c0']), citrouilles: tombe(10, 'feuille', ['#f0903c', '#d9592b', '#ffc93c'], 7),
    noel: tombe(34, 'flocon', ['#ffffff', '#c3d8ea'], 9, 4), ville: vole(4, ['#ffffff', '#ffd84a']), chateau: vole(7, ['#ffffff', '#ff9cc0', '#a8d0ff']), fete: tombe(20, 'feuille', ['#ff7fae', '#ffd84a', '#7fdcf0', '#c79cf0', '#ffffff'], 8),
  };
}

/**
 * @param {HTMLCanvasElement} toile
 * @returns {{ theme(id), taille(l, h), defiler(dy), arreter() }}  (l, h et dy en pixels d'art)
 */
export function creerAmbiance(toile) {
  const ctx = toile.getContext('2d');
  let l = 1, h = 1, id = 'plage', grains = [], anim = 0, avant = 0, attente = 0;
  const p = (x, y, c, a = 1, L = 1, H = 1) => { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), L, H); };
  const DESSIN = {
    oiseau(g, t) { const haut = Math.floor(t * 5 + g.k) % 2; p(g.x - 3, g.y - (haut ? 1 : 0), g.o, 1, 2, 1); p(g.x - 1, g.y + (haut ? 0 : 1), g.c, 1, 3, 1); p(g.x + 2, g.y - (haut ? 1 : 0), g.c, 1, 2, 1); },
    papillon(g, t) { const f = Math.floor(t * 9 + g.k) % 2; if (f) p(g.x - 1, g.y, g.c, 1, 3, 2); else { p(g.x - 1, g.y, g.c, 1, 1, 2); p(g.x + 1, g.y, g.c, 0.8, 1, 2); } },
    grain(g) { p(g.x, g.y, g.c, 0.75); },
    luciole(g, t) { const a = 0.5 + 0.5 * Math.sin(t * 2.4 + g.k); p(g.x - 1, g.y - 1, g.c, a * 0.28, 3, 3); p(g.x, g.y, '#ffffd8', a); },
    eclat(g) { const a = Math.sin(Math.PI * Math.min(1, g.age / g.vie)); p(g.x - 1, g.y, g.c, a * 0.6, 3, 1); p(g.x, g.y - 1, g.c, a * 0.6, 1, 3); p(g.x, g.y, g.c, a); },
    feuille(g, t) { const f = Math.floor(t * 3 + g.k) % 2; p(g.x, g.y, g.c, 1, f ? 2 : 1, f ? 1 : 2); p(g.x + (f ? 1 : 0), g.y + 1, g.c, 0.7); },
    flocon(g) { p(g.x, g.y, g.c, 0.95, g.t, g.t); },
    volute(g) { p(g.x, g.y, g.c, 0.35, g.t * 2, 3); p(g.x + 3, g.y - 2, g.c, 0.35, g.t * 2 - 7, 2); p(g.x - 3, g.y + 3, g.c, 0.35, g.t * 2 + 2, 1); },
    bulle(g) { const t = g.t + 1; p(g.x, g.y, g.c, 0.5, t, 1); p(g.x, g.y + t, g.c, 0.5, t, 1); p(g.x - 1, g.y + 1, g.c, 0.5, 1, t - 1); p(g.x + t, g.y + 1, g.c, 0.5, 1, t - 1); p(g.x, g.y + 1, '#ffffff', 0.8); },
    voile(g, t) { const a = Math.sin(Math.PI * Math.min(1, g.age / g.vie)) * 0.2; for (let k = 0; k < 42; k++) { const y = Math.sin(k / 6 + t * 0.7 + g.k) * 4; p(g.x + k, g.y + y, g.c, a, 1, g.t); p(g.x + k, g.y + y + g.t, g.c, a * 0.5, 1, g.t * 0.6); } },
    filante(g) { for (let k = 0; k < 9; k++) p(g.x + k * 2, g.y - k, g.c, (1 - k / 9) * (1 - g.age / g.vie), 2, 1); },
  };
  const naitre = (partout) => { const g = { k: Math.random() * 9, age: 0, vie: 14, de: id, ...G[id].faire(Math.random, l, h) }; if (partout && g.genre !== 'filante') { g.x = Math.random() * l; g.y = Math.random() * h; } return g; };
  function image(t) {
    anim = requestAnimationFrame(image);
    if (t - avant < 45) return; // une vingtaine d'images par seconde suffisent, la batterie dit merci
    const dt = Math.min(0.1, (t - avant) / 1000);
    avant = t;
    ctx.clearRect(0, 0, l, h);
    attente -= dt;
    if (grains.length < G[id].n && attente <= 0) { grains.push(naitre(false)); attente = 0.15; }
    grains = grains.filter((g) => {
      g.age += dt;
      g.x += (g.vx + Math.sin(g.age * 1.7 + g.k) * G[g.de].vague) * dt;
      g.y += g.vy * dt;
      DESSIN[g.genre](g, t / 1000);
      return g.age < g.vie && g.x > -45 && g.x < l * 1.4 + 20 && g.y > -20 && g.y < h + 20 && (g.de === id || g.age < 1.5 || Math.random() > 0.06);
    });
    ctx.globalAlpha = 1;
  }
  return {
    taille(L, H) { l = toile.width = L; h = toile.height = H; grains = Array.from({ length: Math.floor(G[id].n * 0.7) }, () => naitre(true)); if (!anim) anim = requestAnimationFrame(image); },
    theme(nom) { if (nom !== id && G[nom]) id = nom; },
    defiler(dy) { for (const g of grains) g.y += dy; }, // le paysage glisse : ce qui vole glisse avec lui
    arreter() { cancelAnimationFrame(anim); anim = 0; },
  };
}

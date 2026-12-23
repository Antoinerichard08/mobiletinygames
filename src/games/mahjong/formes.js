// Les tas de tuiles du Mahjong. Chaque étage : son décalage (en demi-tuiles) et son dessin (# : une tuile).
// Au plus 7 colonnes : les tuiles restent grandes sur un téléphone. Le nombre de tuiles est toujours un multiple de 4.
const FORMES = {
  // facile : deux ou trois étages, beaucoup de bords libres
  jardin: { nom: 'Le jardin', niveau: 'facile', etages: [
    [0, 0, ['.####.', '######', '######', '######', '######', '.####.']],
    [4, 4, ['##', '##']],
  ] },
  papillon: { nom: 'Le papillon', niveau: 'facile', etages: [
    [0, 0, ['##...##', '###.###', '#######', '.#####.', '#######', '###.###', '##...##']],
    [4, 4, ['#.#']], [4, 8, ['#.#']], [6, 6, ['#']],
  ] },
  barque: { nom: 'La barque', niveau: 'facile', etages: [
    [0, 0, ['...#...', '..###..', '.#####.', '...#...', '#######', '#######', '.#####.']],
    [2, 9, ['#####']], [4, 4, ['#']], [8, 4, ['#']],
  ] },
  // moyen : trois ou quatre étages
  phare: { nom: 'Le phare', niveau: 'moyen', etages: [
    [0, 0, ['..###..', '..###..', '.#####.', '.#####.', '.#####.', '.#####.', '#######', '#######']],
    [4, 2, ['###', '###', '###', '###', '###', '###']],
    [6, 4, ['#', '#', '#', '#']],
    [6, 5, ['#', '#']],
  ] },
  coeur: { nom: 'Le cœur', niveau: 'moyen', etages: [
    [0, 0, ['.##.##.', '#######', '#######', '#######', '.#####.', '..###..', '...#...']],
    [2, 2, ['#####', '#####', '.###.', '..#..']],
    [4, 4, ['###', '.#.']],
  ] },
  village: { nom: 'Le village', niveau: 'moyen', etages: [
    [0, 0, ['###.###', '###.###', '#######', '###.###', '#######', '###.###', '###.###']],
    [1, 1, ['##..##', '##..##']], [1, 9, ['##..##', '##..##']],
    [2, 2, ['#...#']], [2, 10, ['#...#']],
  ] },
  // difficile : quatre étages
  tortue: { nom: 'La tortue', niveau: 'difficile', etages: [
    [0, 0, ['.#####.', '#######', '#######', '#######', '#######', '#######', '#######', '.#####.']],
    [2, 2, ['#####', '#####', '#####', '#####', '#####', '#####']],
    [4, 4, ['###', '###', '###', '###']],
    [5, 7, ['##']],
  ] },
  pyramide: { nom: 'La pyramide', niveau: 'difficile', etages: [
    [0, 0, ['#######', '#######', '#######', '#######', '#######', '#######', '#######']],
    [1, 1, ['######', '######', '######', '######', '######', '######']],
    [4, 4, ['###', '###', '###']],
    [6, 5, ['#', '#']],
  ] },
};
for (const f of Object.values(FORMES)) f.tuiles = f.etages.reduce((s, [, , rangs]) => s + rangs.join('').split('#').length - 1, 0);
export default FORMES;

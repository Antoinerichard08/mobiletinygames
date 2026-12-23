// Les dessins de l'Aventure (route.png, cases de 32 px) choisis pour les cartes du Memory et les tuiles du Mahjong :
// des silhouettes et des couleurs bien différentes, pour qu'on ne confonde jamais deux d'entre eux.
export const MOTIFS = [
  ['montgolfiere', 'une montgolfière', 6, 0], ['fusee', 'une fusée', 7, 0], ['palmier', 'un palmier', 0, 1], ['parasol', 'un parasol', 1, 1],
  ['phare', 'un phare', 7, 1], ['pommier', 'un pommier', 1, 2], ['champignons', 'des champignons', 4, 3], ['dinosaure', 'un dinosaure', 5, 19],
  ['voilier', 'un voilier', 4, 4], ['citrouilles', 'des citrouilles', 4, 5], ['cactus', 'un cactus', 1, 6], ['bonhomme', 'un bonhomme de neige', 4, 7],
  ['arcenciel', 'un arc-en-ciel', 3, 8], ['cerfvolant', 'un cerf-volant', 5, 8], ['chateau', 'un château rose', 7, 8], ['saturne', 'Saturne', 0, 9],
  ['terre', 'la Terre', 2, 9], ['soucoupe', 'une soucoupe volante', 4, 9], ['sucettes', 'des sucettes', 0, 11], ['gateau', 'un petit gâteau', 1, 11],
  ['glace', 'une glace', 2, 11], ['baleine', 'une baleine', 6, 12], ['tulipes', 'des tulipes', 0, 13], ['moulin', 'un moulin', 1, 13],
  ['velo', 'un vélo', 2, 13], ['tournesols', 'des tournesols', 0, 14], ['tracteur', 'un tracteur', 1, 14], ['cerisier', 'un cerisier', 4, 14],
  ['pagode', 'une pagode', 5, 14], ['panda', 'un panda', 1, 15], ['grenouille', 'une grenouille', 7, 15], ['perroquet', 'un perroquet', 1, 16],
  ['girafe', 'une girafe', 5, 16], ['elephant', 'un éléphant', 6, 16], ['lion', 'un lion', 7, 16], ['sousmarin', 'un sous-marin', 4, 18],
  ['coffre', 'un coffre au trésor', 6, 18], ['pieuvre', 'une pieuvre', 7, 18], ['dauphin', 'un dauphin', 2, 19], ['volcan', 'un volcan', 3, 19],
  ['escargot', 'un escargot', 2, 20], ['licorne', 'une licorne', 3, 20], ['nain', 'un nain de jardin', 6, 20], ['sapin', 'un sapin de Noël', 4, 21],
  ['taxi', 'un taxi', 3, 22], ['granderoue', 'une grande roue', 6, 22], ['ballons', 'des ballons', 1, 23], ['paon', 'un paon', 4, 23],
].map(([id, nom, c, r]) => ({ id, nom, c, r }));

const PLANCHE = new URL('../../assets/ile/route.png', import.meta.url);
/** Le dessin n° i, qui remplit son parent (classe .motif de jeu.css). */
export const motif = (i) => `<span class="motif" style="--mc:${MOTIFS[i].c};--mr:${MOTIFS[i].r};background-image:url('${PLANCHE}')" aria-hidden="true"></span>`;

/** À appeler en entrant dans le jeu : le navigateur prépare la planche avant la première carte. */
export function preparerMotifs() {
  const im = new Image();
  im.src = PLANCHE;
  return im.decode?.().catch(() => {}) ?? Promise.resolve();
}

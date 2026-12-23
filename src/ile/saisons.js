// Les saisons de l'archipel : elles suivent le calendrier, ou restent sur celle qu'on préfère (boutique, « L'île »).
// Sans dépendance au navigateur (testé avec Node).
export const SAISONS = {
  printemps: { nom: 'Printemps', sol: '#3d9a22', prairie: '#4bab2d', prairie2: '#53b434', touffe: '#2c7518', fleurs: true },
  ete: { nom: 'Été', sol: '#328c19', prairie: '#3b9620', prairie2: '#3f9a24', touffe: '#26700f', fleurs: true },
  automne: { nom: 'Automne', sol: '#7f8f2b', prairie: '#8f9a31', prairie2: '#98a236', touffe: '#5f6d1c', fleurs: false },
  hiver: { nom: 'Hiver', sol: '#dbe6f0', prairie: '#eaf1f8', prairie2: '#f4f8fc', touffe: '#a9bccd', fleurs: false },
};

/** Le feuillage d'automne : seulement pour les arbres à feuilles (peintre.js). */
export const FEUILLAGE = { '#2e5e2b': '#94431f', '#507032': '#c4672a', '#5f9a35': '#e39a35', '#417a2a': '#b3561f', '#24501f': '#7a3418' };

/** La saison du calendrier (dans l'hémisphère nord). */
export function saisonDuJour(date) {
  const m = date.getMonth();
  return m >= 2 && m <= 4 ? 'printemps' : m >= 5 && m <= 7 ? 'ete' : m >= 8 && m <= 10 ? 'automne' : 'hiver';
}
/** Celle de cet archipel : e.saison si la joueuse en a choisi une. */
export const saisonDe = (e, date) => (SAISONS[e.saison] ? e.saison : saisonDuJour(date));

/** La nuit tombe doucement : 0 en plein jour, 1 en pleine nuit. h : l'heure, avec les minutes (20.5 = 20 h 30). */
export function nuit(h) {
  if (h >= 19 && h < 21) return (h - 19) / 2;
  if (h >= 21 || h < 6) return 1;
  if (h < 8) return 1 - (h - 6) / 2;
  return 0;
}

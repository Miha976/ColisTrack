const strip = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** Identifiants extérieurs qui changent le point de livraison (≠ appartement, étage, porte : même bâtiment). */
const PARTS: [label: string, re: RegExp][] = [
  ['bat', /\b(?:bat|batiment|bt|bldg)\s*([a-z0-9]{1,3})\b/],
  ['ent', /\b(?:entree|ent|hall)\s*([a-z0-9]{1,3})\b/],
  ['res', /\b(?:residence|res)\s+([a-z0-9 ]{3,30}?)(?=\s+(?:bat|batiment|entree|app|appt|etage|etg)\b|$)/],
];
// alternatives les plus longues d'abord (« appt 4 » ne doit pas s'arrêter à « app »), ordinaux compris (« 3e étage »)
const INTERIOR = /\b(?:\d+(?:e|er|eme)\s+)?(?:appartement|appt|app|apt|etage|etg|porte|escalier|esc|chambre|ch)\s*[a-z0-9]{0,4}\b/g;

/** Normalise un complément pour que « Bât. C Les Marronniers », « BAT C » et « Bâtiment C » donnent la même clé. */
export function normalizeComplement(complement: string | undefined): string {
  if (!complement) return '';
  const s = strip(complement);
  const parts = PARTS.flatMap(([label, re]) => {
    const m = s.match(re);
    return m ? [`${label}:${m[1].trim()}`] : [];
  });
  if (parts.length) return parts.join(',');
  return s.replace(INTERIOR, ' ').replace(/\s+/g, ' ').trim(); // ex. "les marronniers"
}

/** Clé d'un point de livraison : adresse géocodée + bâtiment/entrée. */
export const placeKey = (addressLabel: string, complement?: string) =>
  `${strip(addressLabel)}|${normalizeComplement(complement)}`;

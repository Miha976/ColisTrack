import type { OcrBlock, OcrResult } from '@/models/Ocr';
import { analyzeAddress, type AddressCandidate } from './addressExtractor';

/** Blocs triés dans l'ordre de lecture (haut → bas, puis gauche → droite). */
const readingOrder = (blocks: OcrBlock[]) =>
  [...blocks].sort((a, b) => (a.box && b.box ? a.box.top - b.box.top || a.box.left - b.box.left : 0));

/** Deux blocs se suivent verticalement et se recouvrent horizontalement (même colonne). */
function stacked(a: OcrBlock, b: OcrBlock): boolean {
  if (!a.box || !b.box) return true;
  const overlap = Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left);
  const lineHeight = Math.max(1, (a.box.bottom - a.box.top) / Math.max(1, a.text.split('\n').length));
  return overlap > 0 && b.box.top - a.box.bottom < lineHeight * 2;
}

/**
 * Choisit le bloc adresse à partir de la mise en page renvoyée par l'OCR.
 * Candidats : chaque bloc seul, chaque bloc collé au suivant de la même colonne
 * (l'OCR coupe parfois la voie et le code postal en deux blocs), puis le texte complet en dernier recours.
 * Un bloc isolé contient moins de bruit (codes de suivi, expéditeur) que la page entière : à score égal, il gagne.
 */
export function findAddress(ocr: OcrResult): string | null {
  const blocks = readingOrder(ocr.blocks);
  const texts = [
    ...blocks.map((b) => b.text),
    ...blocks.slice(0, -1).flatMap((b, i) => (stacked(b, blocks[i + 1]) ? [`${b.text}\n${blocks[i + 1].text}`] : [])),
    ocr.text,
  ];

  let best: AddressCandidate | null = null;
  for (const t of texts) {
    const c = analyzeAddress(t);
    if (c && (!best || c.score > best.score)) best = c;
  }
  return best?.query ?? null;
}

import { describe, expect, it } from 'vitest';
import { normalizeComplement, placeKey } from './placeKey';

describe('normalizeComplement', () => {
  it('rend équivalentes les écritures d’un même bâtiment', () => {
    const k = normalizeComplement('Bât. C');
    expect(k).toBe('bat:c');
    expect(normalizeComplement('BAT C LES MARRONNIERS')).toBe(k);
    expect(normalizeComplement('Bâtiment C')).toBe(k);
  });

  it('ignore appartement, étage, porte (même point de livraison)', () => {
    expect(normalizeComplement('APP 4 ENTREE 1 BAT C MARRONIERS')).toBe('bat:c,ent:1');
    expect(normalizeComplement('Entrée 1, bât C, 3e étage, appt 12')).toBe('bat:c,ent:1');
  });

  it('distingue deux bâtiments', () => {
    expect(normalizeComplement('Bât. C')).not.toBe(normalizeComplement('Bât. D'));
  });

  it('garde un nom de résidence sans lettre de bâtiment', () => {
    expect(normalizeComplement('Résidence Les Marronniers')).toBe('res:les marronniers');
    expect(normalizeComplement('Les Marronniers, appt 4')).toBe('les marronniers');
  });

  it('vide → clé vide', () => {
    expect(normalizeComplement(undefined)).toBe('');
    expect(normalizeComplement('  ')).toBe('');
  });
});

describe('placeKey', () => {
  it('combine adresse et bâtiment, sans tenir compte des accents ni de la casse', () => {
    expect(placeKey('2 Cité Clair Matin 03700 Bellerive-sur-Allier', 'Bât C')).toBe(
      placeKey('2 CITE CLAIR MATIN 03700 BELLERIVE SUR ALLIER', 'batiment c'),
    );
    expect(placeKey('2 Cité Clair Matin 03700 Bellerive-sur-Allier', 'Bât C')).not.toBe(
      placeKey('2 Cité Clair Matin 03700 Bellerive-sur-Allier', 'Bât D'),
    );
  });
});

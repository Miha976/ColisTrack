import { describe, expect, it } from 'vitest';
import { findAddress } from './addressFinder';

const box = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom });

describe('findAddress (blocs ML Kit)', () => {
  it('sans blocs (Tesseract), se comporte comme l’extracteur sur le texte complet', () => {
    expect(findAddress({ text: 'M. Durand\n12 rue des Lilas\n75012 Paris', blocks: [] })).toBe('12 rue des Lilas 75012 Paris');
  });

  it('isole le bloc destinataire du bruit de la page', () => {
    const blocks = [
      { text: 'SD : 86650653030219 02856 DD 510550', box: box(0, 0, 900, 40) },
      { text: 'MR ET MME XX\n2 CITE CLAIR MATIN\n03700 BELLERIVE SUR ALLIER', box: box(300, 400, 900, 520) },
      { text: 'Expéditeur : 9 rue Achille Roche 03010 MOULINS CEDEX', box: box(0, 700, 900, 740) },
    ];
    const text = blocks.map((b) => b.text).join('\n');
    expect(findAddress({ text, blocks })).toBe('2 CITE CLAIR MATIN 03700 BELLERIVE SUR ALLIER');
  });

  it('recolle la voie et le code postal coupés en deux blocs empilés', () => {
    const blocks = [
      { text: '2 CITE CLAIR MATIN', box: box(300, 400, 800, 440) },
      { text: '03700 BELLERIVE SUR ALLIER', box: box(300, 450, 850, 490) },
      { text: 'Offre énergie 2026', box: box(0, 900, 400, 940) },
    ];
    expect(findAddress({ text: 'Offre énergie 2026', blocks })).toBe('2 CITE CLAIR MATIN 03700 BELLERIVE SUR ALLIER');
  });

  it('ne recolle pas deux blocs de colonnes différentes', () => {
    const blocks = [
      { text: '8 rue du Port', box: box(0, 400, 200, 440) },
      { text: '21000 Dijon', box: box(600, 450, 800, 490) },
    ];
    // texte complet en ordre de lecture : la ville seule reste trouvée, sans rue d'une autre colonne
    expect(findAddress({ text: '21000 Dijon', blocks })).toBe('21000 Dijon');
  });
});

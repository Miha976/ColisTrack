import { describe, expect, it } from 'vitest';
import { toNativeUri } from './fileUri';

describe('toNativeUri', () => {
  it('préfixe un chemin brut par file://', () => {
    expect(toNativeUri('/data/user/0/fr.colitrack.app/cache/IMG_1.jpg')).toBe('file:///data/user/0/fr.colitrack.app/cache/IMG_1.jpg');
  });
  it('encode les espaces', () => {
    expect(toNativeUri('/storage/emulated/0/DCIM/Mes photos/a.jpg')).toBe('file:///storage/emulated/0/DCIM/Mes%20photos/a.jpg');
  });
  it('laisse intactes les URI file:// et content://', () => {
    expect(toNativeUri('file:///data/x.jpg')).toBe('file:///data/x.jpg');
    expect(toNativeUri('content://media/external/images/media/42')).toBe('content://media/external/images/media/42');
  });
  it('gère l’absence de chemin', () => {
    expect(toNativeUri(undefined)).toBeUndefined();
  });
});

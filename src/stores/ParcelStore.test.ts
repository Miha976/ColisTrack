import { describe, expect, it } from 'vitest';
import type { Address } from '@/models/Address';
import { ParcelStore } from './ParcelStore';

const addr = (label: string): Address => ({ label, street: label, postcode: '03700', city: 'Bellerive', lat: 46.12, lng: 3.41 });

describe('ParcelStore.pinPosition', () => {
  it('déplace le colis et ceux du même bâtiment, pas ceux d’un autre bâtiment ni les livrés', () => {
    const store = new ParcelStore({ findAll: async () => [], saveAll: async () => {} });
    const a = store.add({ address: addr('2 Cité Clair Matin'), complement: 'Bât. C' });
    const b = store.add({ address: addr('2 CITE CLAIR MATIN'), complement: 'BATIMENT C app 4' });
    const c = store.add({ address: addr('2 Cité Clair Matin'), complement: 'Bât. D' });
    const d = store.add({ address: addr('2 Cité Clair Matin'), complement: 'Bât C' });
    store.markDelivered(d.id);
    store.setNotified(b.id, { notifiedAt: 1, arrivedNotifiedAt: 2 });

    store.pinPosition(a.id, { lat: 46.1234, lng: 3.4321 });

    const get = (id: string) => store.byId(id)!;
    expect(get(a.id).address).toMatchObject({ lat: 46.1234, lng: 3.4321 });
    expect(get(b.id)).toMatchObject({ positionLearned: true, notifiedAt: undefined, arrivedNotifiedAt: undefined });
    expect(get(b.id).address.lat).toBe(46.1234);
    expect(get(c.id).address.lat).toBe(46.12); // autre bâtiment
    expect(get(d.id).address.lat).toBe(46.12); // déjà livré
  });
});

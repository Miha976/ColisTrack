import { useState } from 'react';
import { useServices } from '@/di/ServicesContext';
import { distanceMeters } from '@/core/geo';
import { useObservable } from './useObservable';

/** Au-delà, la position GPS est trop imprécise pour distinguer deux bâtiments voisins. */
export const MAX_PIN_ACCURACY = 30;

export type PinState =
  | { status: 'idle' }
  | { status: 'locating' }
  | { status: 'saved'; accuracy: number; moved: number }
  | { status: 'weak'; accuracy: number }
  | { status: 'error'; message: string };

export function useParcelDetailViewModel(id: string) {
  const { parcelStore, proximity, navigation, places, currentPosition } = useServices();
  useObservable(parcelStore); // ré-rendu à chaque changement
  const { position } = useObservable(proximity);
  const parcel = parcelStore.byId(id);
  const [pin, setPin] = useState<PinState>({ status: 'idle' });

  /** « Je suis devant » : relève la position réelle et la mémorise pour cette adresse + ce bâtiment. */
  async function pinHere() {
    if (!parcel) return;
    setPin({ status: 'locating' });
    try {
      const fix = await currentPosition.get();
      if (fix.accuracy > MAX_PIN_ACCURACY) return setPin({ status: 'weak', accuracy: Math.round(fix.accuracy) });
      const moved = Math.round(distanceMeters(parcel.address, fix));
      parcelStore.pinPosition(id, fix);
      places.remember(parcel.address.label, parcel.complement, { lat: fix.lat, lng: fix.lng, accuracy: fix.accuracy });
      setPin({ status: 'saved', accuracy: Math.round(fix.accuracy), moved });
    } catch {
      setPin({ status: 'error', message: 'Position introuvable. Vérifiez que la localisation est activée.' });
    }
  }

  return {
    parcel,
    distance: parcel && position ? distanceMeters(position, parcel.address) : null,
    pin,
    pinHere,
    setComplement: (value: string) => parcelStore.setComplement(id, value),
    deliver: () => parcelStore.markDelivered(id),
    undo: () => parcelStore.undoDelivered(id),
    navigate: () => parcel && navigation.navigateTo(parcel.address),
    remove: () => parcelStore.remove(id),
  };
}

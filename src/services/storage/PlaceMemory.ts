import { Observable } from '@/core/Observable';
import { placeKey } from '@/core/placeKey';
import type { GeoPoint } from '@/models/Address';
import type { KeyValueStorage } from './KeyValueStorage';

export interface LearnedPlace extends GeoPoint {
  /** Précision GPS au moment de l'enregistrement, en mètres */
  accuracy: number;
  updatedAt: number;
}

type Places = Record<string, LearnedPlace>;

/**
 * Positions réelles des points de livraison (adresse + bâtiment), enregistrées par le facteur sur place.
 * Stockées uniquement sur le téléphone ; réutilisées pour chaque nouveau colis à la même adresse et au même bâtiment.
 */
export class PlaceMemory extends Observable<Places> {
  private static readonly KEY = 'places.v1';

  constructor(private readonly storage: KeyValueStorage) {
    super({});
  }

  async load(): Promise<void> {
    this.setState((await this.storage.get<Places>(PlaceMemory.KEY)) ?? {});
  }

  find(addressLabel: string, complement?: string): LearnedPlace | undefined {
    return this.state[placeKey(addressLabel, complement)];
  }

  remember(addressLabel: string, complement: string | undefined, place: Omit<LearnedPlace, 'updatedAt'>): void {
    this.commit({ ...this.state, [placeKey(addressLabel, complement)]: { ...place, updatedAt: Date.now() } });
  }

  clear(): void {
    this.commit({});
  }

  private commit(places: Places): void {
    this.setState(places);
    void this.storage.set(PlaceMemory.KEY, places);
  }
}

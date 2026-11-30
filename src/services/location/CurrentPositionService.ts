import { Geolocation } from '@capacitor/geolocation';
import type { GeoPoint } from '@/models/Address';

export interface PositionFix extends GeoPoint {
  accuracy: number;
}

/** Position ponctuelle et précise (bouton « Je suis devant »), indépendante du suivi de tournée. */
export class CurrentPositionService {
  async get(): Promise<PositionFix> {
    const { coords } = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 20_000, maximumAge: 0 });
    return { lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy };
  }
}

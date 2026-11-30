import { useEffect, useRef, useState } from 'react';
import { useServices } from '@/di/ServicesContext';
import { findAddress } from '@/core/addressFinder';
import type { CapturedImage } from '@/models/Ocr';
import { makeThumbnail } from '@/core/image';
import type { Address } from '@/models/Address';

/** Machine à états simple : un seul écran, étapes successives et guidées. */
export type AddStep = 'start' | 'reading' | 'address' | 'details';

export function useAddParcelViewModel() {
  const { images, ocr, geocoding, parcelStore, places } = useServices();
  const [step, setStep] = useState<AddStep>('start');
  const [photo, setPhoto] = useState<string>();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Address[]>([]);
  const [searching, setSearching] = useState(false);
  const [address, setAddress] = useState<Address | null>(null);
  const [recipient, setRecipient] = useState('');
  const [complement, setComplement] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  // Recherche d'adresse avec anti-rebond (debounce 350 ms)
  useEffect(() => {
    if (step !== 'address') return;
    const id = ++requestId.current;
    const timer = setTimeout(async () => {
      if (query.trim().length < 3) return setSuggestions([]);
      setSearching(true);
      try {
        const res = await geocoding.search(query);
        if (id === requestId.current) {
          setSuggestions(res);
          setError(res.length ? null : 'Aucune adresse trouvée. Corrigez le texte ci-dessus.');
        }
      } catch {
        if (id === requestId.current) setError('Pas de connexion internet pour chercher l’adresse.');
      } finally {
        if (id === requestId.current) setSearching(false);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [query, step, geocoding]);

  async function read(acquire: () => Promise<CapturedImage | null>) {
    setError(null);
    const image = await acquire();
    if (!image) return;
    setStep('reading');
    try {
      const [thumb, result] = await Promise.all([makeThumbnail(image.src), ocr.recognize(image)]);
      const found = findAddress(result);
      setPhoto(thumb);
      setQuery(found ?? '');
      setError(found ? null : 'Adresse non lue. Tapez-la ci-dessous.');
    } catch {
      setError('Lecture impossible. Tapez l’adresse ci-dessous.');
    }
    setStep('address');
  }

  const typeManually = () => {
    setError(null);
    setStep('address');
  };

  const chooseAddress = (a: Address) => {
    setAddress(a);
    setStep('details');
  };

  const save = (): string | null => {
    if (!address) return null;
    // Position déjà relevée sur le terrain pour ce bâtiment : elle prime sur le géocodage
    const learned = places.find(address.label, complement);
    return parcelStore.add({
      address: learned ? { ...address, lat: learned.lat, lng: learned.lng } : address,
      positionLearned: !!learned,
      complement: complement.trim() || undefined,
      photo,
      recipient: recipient.trim() || undefined,
      note: note.trim() || undefined,
    }).id;
  };

  const back = () => setStep(step === 'details' ? 'address' : 'start');

  return {
    step, photo, query, setQuery, suggestions, searching, address,
    recipient, setRecipient, complement, setComplement, note, setNote, error,
    knownPlace: !!address && !!places.find(address.label, complement),
    scan: () => read(() => images.scan()),
    pickFromGallery: () => read(() => images.pickFromGallery()),
    typeManually, chooseAddress, save, back,
  };
}

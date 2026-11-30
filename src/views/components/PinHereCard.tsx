import { useState } from 'react';
import { Loader2, MapPinned, Pencil } from 'lucide-react';
import type { PinState } from '@/viewmodels/useParcelDetailViewModel';

interface Props {
  complement?: string;
  learned?: boolean;
  pin: PinState;
  onPin: () => void;
  onComplement: (value: string) => void;
}

/** Bâtiment du colis + bouton « Je suis devant » pour enregistrer la position réelle du point de livraison. */
export function PinHereCard({ complement, learned, pin, onPin, onComplement }: Props) {
  const [editing, setEditing] = useState(!complement);
  const [value, setValue] = useState(complement ?? '');

  return (
    <section className="card flex flex-col gap-3">
      {editing ? (
        <div className="flex gap-2">
          <input
            className="input flex-1"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Bâtiment / entrée (ex : Bât. C)"
            aria-label="Bâtiment ou entrée"
          />
          <button
            className="btn btn--primary"
            onClick={() => {
              onComplement(value);
              setEditing(false);
            }}
          >
            OK
          </button>
        </div>
      ) : (
        <button className="flex items-center gap-2 text-left" onClick={() => setEditing(true)}>
          <span className="flex-1 text-xl font-black text-coral-600">🏢 {complement}</span>
          <Pencil size={20} className="text-brand-900/40" />
        </button>
      )}

      <button className="btn btn--soft btn--block" disabled={pin.status === 'locating'} onClick={onPin}>
        {pin.status === 'locating' ? <Loader2 className="animate-spin" size={24} /> : <MapPinned size={24} />}
        {pin.status === 'locating' ? 'Recherche GPS…' : 'Je suis devant'}
      </button>

      {pin.status === 'saved' && (
        <p className="rounded-2xl bg-mint-100 p-3 font-bold text-mint-600">
          ✅ Position enregistrée (±{pin.accuracy} m, déplacée de {pin.moved} m). Elle servira pour tous les colis de
          {complement ? ' ce bâtiment' : ' cette adresse'}.
        </p>
      )}
      {pin.status === 'weak' && (
        <p className="rounded-2xl bg-sun-100 p-3 font-bold text-amber-800">
          Signal GPS trop faible (±{pin.accuracy} m). Sortez du camion ou attendez quelques secondes, puis réessayez.
        </p>
      )}
      {pin.status === 'error' && <p className="rounded-2xl bg-coral-100 p-3 font-bold text-coral-600">{pin.message}</p>}
      {pin.status === 'idle' && (
        <p className="text-sm font-semibold text-brand-900/60">
          {learned
            ? '📍 Position déjà relevée sur place. Vous pouvez la refaire si elle est fausse.'
            : 'Une fois devant la bonne porte, enregistrez la position : l’alerte des 50 m sonnera au bon endroit, ici et aux prochaines tournées.'}
          {!complement && ' Indiquez d’abord le bâtiment si l’adresse en compte plusieurs.'}
        </p>
      )}
    </section>
  );
}

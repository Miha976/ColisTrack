import { useState } from 'react';
import { useServices } from '@/di/ServicesContext';
import { findAddress } from '@/core/addressFinder';
import type { CapturedImage } from '@/models/Ocr';

export interface EngineRun {
  status: 'running' | 'done' | 'error';
  ms?: number;
  text?: string;
  query?: string | null;
  /** 1re suggestion de l'IGN pour la requête extraite */
  geocoded?: string | null;
  error?: string;
  /** Jugement humain : l'adresse trouvée est-elle la bonne ? */
  ok?: boolean;
}

export interface BenchItem {
  id: number;
  image: CapturedImage;
  runs: Record<string, EngineRun>;
}

export interface EngineScore {
  engine: string;
  judged: number;
  ok: number;
  avgMs: number;
}

/**
 * Banc d'essai de la lecture d'adresse : même lot de photos, plusieurs moteurs OCR,
 * jugement humain de chaque résultat, taux de réussite par moteur.
 */
export function useBenchmarkViewModel() {
  const { images, ocrEngines, geocoding } = useServices();
  const [engine, setEngine] = useState(ocrEngines[0].name);
  const [items, setItems] = useState<BenchItem[]>([]);
  const [busy, setBusy] = useState(false);

  const patch = (id: number, name: string, run: Partial<EngineRun>) =>
    setItems((list) =>
      list.map((it) => (it.id === id ? { ...it, runs: { ...it.runs, [name]: { ...it.runs[name], ...run } as EngineRun } } : it)),
    );

  async function run(list: BenchItem[], name: string) {
    const strategy = ocrEngines.find((e) => e.name === name)!;
    setBusy(true);
    for (const it of list) {
      patch(it.id, name, { status: 'running', ok: undefined });
      const start = performance.now();
      try {
        const result = await strategy.recognize(it.image);
        const ms = Math.round(performance.now() - start);
        const query = findAddress(result);
        const geocoded = query ? ((await geocoding.search(query, 1).catch(() => []))[0]?.label ?? null) : null;
        patch(it.id, name, { status: 'done', ms, text: result.text, query, geocoded });
      } catch (e) {
        patch(it.id, name, { status: 'error', error: (e as Error).message });
      }
    }
    setBusy(false);
  }

  async function pickImages() {
    const picked = await images.pickManyFromGallery(0);
    if (!picked.length) return;
    const list = picked.map((image, i) => ({ id: Date.now() + i, image, runs: {} }));
    setItems(list);
    await run(list, engine);
  }

  const scores: EngineScore[] = ocrEngines.map(({ name }) => {
    const runs = items.map((it) => it.runs[name]).filter((r): r is EngineRun => r?.status === 'done' || r?.status === 'error');
    const judged = runs.filter((r) => r.ok !== undefined);
    const timed = runs.filter((r) => r.ms !== undefined);
    return {
      engine: name,
      judged: judged.length,
      ok: judged.filter((r) => r.ok).length,
      avgMs: timed.length ? Math.round(timed.reduce((s, r) => s + r.ms!, 0) / timed.length) : 0,
    };
  });

  /** Rapport texte à copier-coller pour analyse (contient le texte OCR brut). */
  const report = () =>
    [
      `Mesure lecture d'adresse — ${new Date().toLocaleString('fr-FR')} — ${items.length} photo(s)`,
      ...scores.filter((s) => s.judged).map((s) => `${s.engine} : ${s.ok}/${s.judged} correctes, ${s.avgMs} ms en moyenne`),
      ...items.flatMap((it, i) =>
        Object.entries(it.runs).map(([name, r]) =>
          [
            `\n===== Photo ${i + 1} — ${name} — ${r.ok === undefined ? 'non jugée' : r.ok ? 'OK' : 'ÉCHEC'} (${r.ms ?? '?'} ms)`,
            `Extrait : ${r.query ?? '—'}`,
            `IGN : ${r.geocoded ?? '—'}`,
            r.error ? `Erreur : ${r.error}` : `Texte brut :\n${r.text ?? ''}`,
          ].join('\n'),
        ),
      ),
    ].join('\n');

  return {
    engines: ocrEngines.map((e) => e.name),
    engine,
    setEngine,
    items,
    busy,
    scores,
    pickImages,
    rerun: () => run(items, engine),
    judge: (id: number, ok: boolean) => patch(id, engine, { ok }),
    report,
  };
}

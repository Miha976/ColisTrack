import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ClipboardCopy, Images, Loader2, Play, X } from 'lucide-react';
import { useBenchmarkViewModel } from '@/viewmodels/useBenchmarkViewModel';
import { PageHeader } from '../components/PageHeader';

export function BenchmarkPage() {
  const vm = useBenchmarkViewModel();
  const navigate = useNavigate();
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async () => {
    const text = vm.report();
    try {
      await navigator.clipboard.writeText(text);
      setCopied('Rapport copié');
    } catch {
      setCopied(text); // repli : affichage pour copie manuelle
    }
  };

  return (
    <div className="page">
      <PageHeader title="Mesure de lecture" onBack={() => navigate(-1)} />

      <section className="card flex flex-col gap-3">
        <p className="font-semibold text-brand-900/70">
          Choisissez des photos d’étiquettes, puis indiquez pour chacune si l’adresse trouvée est la bonne.
        </p>
        <div className="segmented" role="tablist" style={{ gridTemplateColumns: `repeat(${vm.engines.length}, 1fr)` }}>
          {vm.engines.map((e) => (
            <button
              key={e}
              role="tab"
              aria-selected={vm.engine === e}
              disabled={vm.busy}
              onClick={() => vm.setEngine(e)}
              className={`segmented__btn ${vm.engine === e ? 'segmented__btn--active' : ''}`}
            >
              {e}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button className="btn btn--primary" disabled={vm.busy} onClick={vm.pickImages}>
            <Images size={22} /> Photos
          </button>
          <button className="btn btn--soft" disabled={vm.busy || !vm.items.length} onClick={vm.rerun}>
            <Play size={22} /> Relancer
          </button>
        </div>
      </section>

      {vm.scores.some((s) => s.judged) && (
        <section className="hero">
          {vm.scores
            .filter((s) => s.judged)
            .map((s) => (
              <p key={s.engine} className="text-xl font-black">
                {s.engine} : {Math.round((s.ok / s.judged) * 100)} %{' '}
                <span className="text-base font-bold text-white/80">
                  ({s.ok}/{s.judged}, {s.avgMs} ms)
                </span>
              </p>
            ))}
          <button className="btn btn--soft mt-3" onClick={copy}>
            <ClipboardCopy size={20} /> Copier le rapport
          </button>
        </section>
      )}
      {copied && copied !== 'Rapport copié' && (
        <textarea className="input h-40 text-sm" readOnly value={copied} onFocus={(e) => e.target.select()} />
      )}
      {copied === 'Rapport copié' && <p className="chip self-start">✅ {copied}</p>}

      <div className="flex flex-col gap-4">
        {vm.items.map((it, i) => {
          const r = it.runs[vm.engine];
          return (
            <article key={it.id} className="card flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <img src={it.image.src} alt="" className="h-16 w-16 rounded-2xl object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-brand-900/50">
                    Photo {i + 1}
                    {r?.ms !== undefined && ` · ${r.ms} ms`}
                  </p>
                  {!r || r.status === 'running' ? (
                    <Loader2 className="animate-spin text-brand-500" />
                  ) : r.status === 'error' ? (
                    <p className="font-bold text-coral-600">{r.error}</p>
                  ) : (
                    <>
                      <p className="font-extrabold leading-tight">{r.geocoded ?? 'Aucune adresse trouvée'}</p>
                      <p className="truncate text-sm font-semibold text-brand-900/60">lu : {r.query ?? '—'}</p>
                    </>
                  )}
                </div>
              </div>
              {r?.status === 'done' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      className={`btn ${r.ok === true ? 'btn--mint' : 'btn--soft'}`}
                      onClick={() => vm.judge(it.id, true)}
                    >
                      <Check size={22} strokeWidth={3} /> Bonne
                    </button>
                    <button
                      className={`btn ${r.ok === false ? 'btn--coral' : 'btn--soft'}`}
                      onClick={() => vm.judge(it.id, false)}
                    >
                      <X size={22} strokeWidth={3} /> Fausse
                    </button>
                  </div>
                  <details className="text-sm">
                    <summary className="font-bold text-brand-700">Texte brut</summary>
                    <pre className="mt-2 whitespace-pre-wrap rounded-2xl bg-brand-50 p-3 font-mono text-xs">{r.text}</pre>
                  </details>
                </>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}

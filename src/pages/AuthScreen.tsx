import { ArrowRight, Shirt } from 'lucide-react';
import { BG } from '@/lib/backgrounds';

interface Props {
  onEnter: () => void;
  busy: boolean;
  error: string | null;
}

export function AuthScreen({ onEnter, busy, error }: Props) {
  return (
    <div className="relative min-h-screen flex flex-col">
      <img src={BG.welcome} alt="" className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0 overlay-scrim" />

      <div className="relative z-10 flex-1 flex flex-col justify-end px-6 pb-10 pt-[calc(4rem+env(safe-area-inset-top))] max-w-md mx-auto w-full">
        <div className="mb-8 animate-fade-up">
          <div className="w-14 h-14 rounded-2xl bg-cream-50/90 backdrop-blur flex items-center justify-center mb-5 shadow-card">
            <Shirt className="text-terracotta-600" size={28} />
          </div>
          <h1 className="text-4xl font-display font-semibold text-cream-50 text-shadow-soft leading-tight">
            Come mi vesto?
          </h1>
          <p className="text-cream-100 mt-2 text-shadow-soft max-w-xs">
            Il tuo stylist personale: fotografa i capi, scopri abbinamenti e crea outfit per ogni occasione.
          </p>
        </div>

        <div className="card p-6 animate-fade-up" style={{ animationDelay: '120ms' }}>
          <p className="text-sm text-cream-700 text-center mb-5">
            Il tuo guardaroba è pronto.
          </p>
          {error && <p className="text-sm text-terracotta-700 bg-terracotta-50 rounded-lg px-3 py-2 mb-4">{error}</p>}
          <button onClick={onEnter} disabled={busy} className="btn-primary w-full">
            {busy ? 'Preparazione…' : 'ENTRA'}
            {!busy && <ArrowRight size={16} />}
          </button>
          <p className="text-xs text-cream-600 text-center mt-4">
            I tuoi capi sono privati e visibili solo a te.
          </p>
        </div>
      </div>
    </div>
  );
}

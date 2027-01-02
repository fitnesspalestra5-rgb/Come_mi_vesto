import { useState } from 'react';
import { Lock } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { BG } from '@/lib/backgrounds';

export function LoginPage() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const err = await signIn(email, password);
    if (err) setError(err);
    setBusy(false);
  };

  return (
    <div className="relative min-h-screen flex flex-col">
      <div className="relative h-[38vh] min-h-[240px]">
        <img src={BG.welcome} alt="" decoding="async" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-cream-900/30" />
        <div className="relative z-10 h-full flex flex-col items-center justify-center px-6">
          <h1 className="font-display text-3xl font-semibold text-cream-50 text-shadow-soft text-center">
            Come mi vesto?
          </h1>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 max-w-md w-full mx-auto px-6 pt-10 space-y-4">
        <p className="text-sm text-cream-700">
          Accedi con la tua email e la tua password per ritrovare il tuo guardaroba.
        </p>
        <input
          type="email"
          inputMode="email"
          autoComplete="email"
          className="input"
          placeholder="la-tua-email@esempio.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          type="password"
          autoComplete="current-password"
          className="input"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && (
          <p className="text-sm text-terracotta-700 bg-terracotta-50 rounded-xl px-4 py-3">{error}</p>
        )}
        <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60">
          <Lock size={18} /> Accedi
        </button>
      </form>
    </div>
  );
}

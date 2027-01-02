import { useRef, useState } from 'react';
import { Save, Upload, ShieldCheck, Download, AlertTriangle, MailCheck } from 'lucide-react';
import { PageHeader, Banner, Spinner } from '@/components/ui';
import { useGarments } from '@/lib/garments';
import { useAuth } from '@/lib/auth';
import {
  createBackup,
  downloadBackup,
  readBackupFile,
  summarizeBackup,
  applyBackup,
  type BackupData,
  type BackupSummary,
  type ImportResult,
} from '@/lib/backup';

interface PendingBackup {
  data: BackupData;
  photos: Record<string, Uint8Array>;
  summary: BackupSummary;
}

type Message = { tone: 'info' | 'warn' | 'error'; text: string } | null;

export function ImpostazioniPage() {
  const { garments, reload } = useGarments();
  const { needsRecovery, recoveryNotice, sendRecoveryLink } = useAuth();
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoverySent, setRecoverySent] = useState(false);
  const [recoveryError, setRecoveryError] = useState<string | null>(null);
  const [recoveryBusy, setRecoveryBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [pending, setPending] = useState<PendingBackup | null>(null);
  const [message, setMessage] = useState<Message>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleExport = async () => {
    setExporting(true);
    setMessage(null);
    try {
      const blob = await createBackup();
      downloadBackup(blob);
      setMessage({
        tone: 'info',
        text: `Esportazione completata: ${garments.length} cap${garments.length === 1 ? 'o' : 'i'} salvati nel file scaricato. Conservalo in un posto sicuro (ad esempio in File o su iCloud).`,
      });
    } catch (err) {
      console.error('[Backup] esportazione non riuscita', err);
      setMessage({ tone: 'error', text: 'Esportazione non riuscita. Controlla la connessione e riprova.' });
    } finally {
      setExporting(false);
    }
  };

  const handleFilePicked = async (file: File | undefined) => {
    if (!file) return;
    setMessage(null);
    try {
      const { data, photos } = await readBackupFile(file);
      setPending({ data, photos, summary: summarizeBackup(data, photos) });
    } catch (err) {
      console.error('[Backup] lettura file non riuscita', err);
      setMessage({ tone: 'error', text: err instanceof Error ? err.message : 'File non leggibile.' });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleConfirmImport = async () => {
    if (!pending) return;
    setImporting(true);
    setMessage(null);
    try {
      const result: ImportResult = await applyBackup(pending.data, pending.photos);
      const parts: string[] = [`Ripristino completato: ${result.added} cap${result.added === 1 ? 'o aggiunto' : 'i aggiunti'}`];
      if (result.duplicates) parts.push(`${result.duplicates} già presenti (saltati)`);
      if (result.failed) parts.push(`${result.failed} non riusciti`);
      await reload();
      setMessage({
        tone: result.failed > 0 ? 'warn' : 'info',
        text: parts.join(', ') + '.',
      });
    } catch (err) {
      console.error('[Backup] ripristino non riuscito', err);
      setMessage({ tone: 'error', text: 'Ripristino non riuscito. Nessun dato è stato cancellato: riprova.' });
    } finally {
      setImporting(false);
      setPending(null);
    }
  };

  const handleSendRecovery = async () => {
    setRecoveryBusy(true);
    setRecoveryError(null);
    const err = await sendRecoveryLink(recoveryEmail);
    if (err) setRecoveryError(err);
    else setRecoverySent(true);
    setRecoveryBusy(false);
  };

  return (
    <div className="relative min-h-screen pb-24">
      <PageHeader title="Impostazioni" subtitle="Backup, ripristino e account" />

      <div className="px-5 space-y-4">
        {message && <Banner tone={message.tone}>{message.text}</Banner>}

        {needsRecovery && (
          <section className="card p-5 space-y-3 border-terracotta-300">
            <div className="flex items-center gap-2 text-cream-900">
              <MailCheck size={18} className="text-terracotta-600" />
              <h2 className="font-display text-lg">Recupera l'accesso</h2>
            </div>
            {recoveryNotice && <Banner tone="warn">{recoveryNotice}</Banner>}
            <p className="text-sm text-cream-700">
              Inserisci l'email del tuo account: ti invieremo un link per ripristinare l'accesso e ritrovare
              tutti i tuoi capi. Nessun account nuovo viene creato.
            </p>
            {recoverySent ? (
              <Banner tone="info">
                Link inviato! Apri la email nel telefono e tieni premuto sul collegamento, poi scegli «Apri in
                Safari»: la sessione verrà salvata proprio dove vive l'app installata.
              </Banner>
            ) : (
              <>
                <input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  className="input"
                  placeholder="la-tua-email@esempio.com"
                  value={recoveryEmail}
                  onChange={(e) => setRecoveryEmail(e.target.value)}
                />
                {recoveryError && <Banner tone="warn">{recoveryError}</Banner>}
                <button onClick={handleSendRecovery} disabled={recoveryBusy} className="btn-primary w-full disabled:opacity-60">
                  {recoveryBusy ? <Spinner /> : <MailCheck size={18} />} Invia link di accesso
                </button>
              </>
            )}
          </section>
        )}

        <section className="card p-5 space-y-3">
          <div className="flex items-center gap-2 text-cream-900">
            <ShieldCheck size={18} className="text-terracotta-600" />
            <h2 className="font-display text-lg">Backup e ripristino</h2>
          </div>
          <p className="text-sm text-cream-700">
            Salva una copia completa del tuo guardaroba (capi, categorie, colori, stagioni, materiali, preferiti,
            outfit e fotografie) in un unico file. Puoi ripristinarlo in qualsiasi momento, anche su un nuovo
            dispositivo.
          </p>

          <button onClick={handleExport} disabled={exporting || importing} className="btn-primary w-full disabled:opacity-60">
            {exporting ? <Spinner /> : <Download size={18} />} Esporta backup
          </button>

          <button
            onClick={() => fileRef.current?.click()}
            disabled={exporting || importing}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-cream-300 bg-cream-50 px-4 py-3 text-sm font-medium text-cream-800 hover:bg-cream-100 transition disabled:opacity-60"
          >
            <Upload size={18} /> Importa backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => handleFilePicked(e.target.files?.[0])}
          />

          <p className="text-xs text-cream-600 flex items-start gap-1.5">
            <AlertTriangle size={14} className="shrink-0 mt-0.5" />
            L'importazione aggiunge soltanto capi nuovi: non sovrascrive e non cancella nulla di esistente.
          </p>
        </section>
      </div>

      {pending && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-cream-900/50 p-4" role="dialog" aria-modal="true">
          <div className="card w-full max-w-md p-5 space-y-4 animate-fade-up">
            <h3 className="font-display text-lg text-cream-900">Ripristinare questo backup?</h3>
            <div className="text-sm text-cream-700 space-y-1">
              <p>
                Backup del {pending.summary.createdAt ? new Date(pending.summary.createdAt).toLocaleDateString('it-IT') : 'file'} con:
              </p>
              <ul className="list-disc list-inside">
                <li>{pending.summary.garments} capi</li>
                <li>{pending.summary.photos} fotografie</li>
                <li>{pending.summary.outfits} outfit</li>
              </ul>
              <p className="text-cream-600">
                Verranno aggiunti solo i capi non già presenti nel guardaroba attuale.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setPending(null)}
                disabled={importing}
                className="flex-1 rounded-xl border border-cream-300 px-4 py-2.5 text-sm font-medium text-cream-800 hover:bg-cream-100 transition disabled:opacity-60"
              >
                Annulla
              </button>
              <button onClick={handleConfirmImport} disabled={importing} className="btn-primary flex-1 justify-center disabled:opacity-60">
                {importing ? <Spinner /> : <Save size={16} />} {importing ? 'Ripristino…' : 'Ripristina'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

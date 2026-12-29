import { Suspense, lazy, useRef, useState } from 'react';
import { BookLogo } from '@/components/BookLogo';
import { cn, isInstagramWebView } from '@/lib/utils';

const QRCode = lazy(() =>
  import('@/components/kibo-ui/qr-code').then((mod) => ({ default: mod.QRCode })),
);

interface ChapterCardModalProps {
  open: boolean;
  onClose: () => void;
  displayName: string;
  stampsCount: number;
  volumeLabel?: string;
}

export function ChapterCardModal({
  open,
  onClose,
  displayName,
  stampsCount,
  volumeLabel = 'VOL-8.1',
}: ChapterCardModalProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [theme, setTheme] = useState<'paper' | 'ink'>('paper');
  const [exporting, setExporting] = useState(false);
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const igBrowser = isInstagramWebView();

  if (!open) return null;

  const verifyUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/passport`
      : 'https://tcetewt.pages.dev/passport';

  async function handleDownload() {
    if (!cardRef.current) return;
    setExporting(true);
    setExportError(null);
    try {
      await document.fonts.ready;
      const { toPng } = await import('html-to-image');
      await toPng(cardRef.current, { cacheBust: true, pixelRatio: 2 });
      const png = await toPng(cardRef.current, { cacheBust: true, pixelRatio: 2 });
      setDataUrl(png);

      if (!igBrowser) {
        const link = document.createElement('a');
        link.href = png;
        link.download = 'ewt-chapter-card-2026-27.png';
        document.body.appendChild(link);
        link.click();
        link.remove();
      }
    } catch {
      setExportError('Could not render PNG in this browser. Take a screenshot of the card instead.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Chapter card preview"
      onClick={onClose}
    >
      <div
        className="overlay-scroll max-h-[92svh] w-full max-w-sm overflow-y-auto rounded-[28px] border border-rule-strong bg-cream p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-rule pb-3">
          <div>
            <p className="font-mono-label text-[13px] text-ink-2">9:16 chapter card</p>
            <h2 className="font-display text-[22px] text-espresso">Your chapter card</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close card preview"
            className="btn-press inline-flex min-h-[44px] items-center rounded-full bg-oat px-4 font-mono-label text-[13px] text-espresso hover:bg-rule"
          >
            Close
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-1 rounded-full bg-oat p-1" role="group" aria-label="Card theme">
          <button
            type="button"
            onClick={() => setTheme('paper')}
            className={cn(
              'min-h-[44px] rounded-full font-mono-label text-[13px] transition-colors',
              theme === 'paper' ? 'bg-cream font-medium text-espresso' : 'bg-transparent text-ink-2',
            )}
          >
            Cream
          </button>
          <button
            type="button"
            onClick={() => setTheme('ink')}
            className={cn(
              'min-h-[44px] rounded-full font-mono-label text-[13px] transition-colors',
              theme === 'ink' ? 'bg-espresso font-medium text-cream' : 'bg-transparent text-ink-2',
            )}
          >
            Espresso
          </button>
        </div>

        <div className="mt-5 flex justify-center">
          <div
            ref={cardRef}
            className={cn(
              'flex aspect-[9/16] w-full max-w-[260px] flex-col justify-between rounded-[24px] border p-6',
              theme === 'paper'
                ? 'border-rule-strong bg-cream text-espresso'
                : 'border-coral bg-espresso text-cream',
            )}
          >
            <div className="flex items-center justify-between border-b border-current/20 pb-3">
              <div className="flex items-center gap-2">
                <BookLogo inverted={theme === 'ink'} className="h-7" />
              </div>
              <span className="font-mono-label text-[13px] opacity-80">26-27</span>
            </div>

            <div>
              <p className={cn('font-mono-label text-[13px]', theme === 'ink' ? 'text-coral' : 'text-brass-ink')}>
                Chapter passport
              </p>
              <p className="mt-2 font-display text-[26px] leading-tight">
                {displayName.trim() || 'Reader'}
              </p>
              <p className="mt-3 text-[13px] leading-relaxed opacity-85">
                I stamped {stampsCount} of 10 chapters in The Open Book. Real drives, named volunteers, Epiphany Vol. 8.1.
              </p>
            </div>

            <div className="flex items-end justify-between gap-3 border-t border-current/20 pt-3">
              <div className="space-y-1 font-mono-label text-[13px]">
                <div>
                  <span className="block opacity-75">Edition</span>
                  <span>{volumeLabel}</span>
                </div>
              </div>
              <Suspense fallback={<div className="h-14 w-14 rounded-lg bg-oat" />}>
                <QRCode
                  data={verifyUrl}
                  foreground={theme === 'ink' ? '#F7EFE2' : '#1F0B08'}
                  background={theme === 'ink' ? '#1F0B08' : '#F7EFE2'}
                  className="h-14 w-14 shrink-0 rounded-lg border border-current/20 p-0.5"
                />
              </Suspense>
            </div>
          </div>
        </div>

        {igBrowser && dataUrl && (
          <div className="mt-4 rounded-[20px] bg-oat p-3 text-center">
            <img src={dataUrl} alt="Saved chapter card preview" className="mx-auto max-h-56 rounded-xl" decoding="async" />
            <p className="mt-2 text-[13px] text-ink-2">Press and hold the image to save it.</p>
          </div>
        )}

        {exportError && <p className="mt-3 text-[13px] text-stamp-ink">{exportError}</p>}

        <button
          type="button"
          onClick={handleDownload}
          disabled={exporting}
          className="btn-arch-dark mt-5 w-full disabled:opacity-60"
        >
          {exporting ? 'Preparing PNG' : 'Download card PNG'}
        </button>
      </div>
    </div>
  );
}

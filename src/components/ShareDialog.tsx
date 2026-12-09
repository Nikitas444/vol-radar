import { useEffect, useState } from 'react';
import { renderSnapshot, SNAPSHOT_SIZES, type SnapshotFormat, type SnapshotInput } from '../canvas/snapshot';
import { cx, Icon, Segmented } from './ui';

interface Props {
  buildInput: (format: SnapshotFormat) => SnapshotInput;
  onClose: () => void;
}

const canCopy = typeof window !== 'undefined' && 'ClipboardItem' in window && !!navigator.clipboard?.write;

export function ShareDialog({ buildInput, onClose }: Props) {
  const [format, setFormat] = useState<SnapshotFormat>('x');
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(true);
  const [status, setStatus] = useState<string | null>(null);
  // input is captured once per format so the picture doesn't change under the user
  const [build] = useState(() => buildInput);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    setBusy(true);
    setStatus(null);
    renderSnapshot(build(format))
      .then((b) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(b);
        setBlob(b);
        setUrl(objectUrl);
      })
      .catch((e: unknown) => !cancelled && setStatus(e instanceof Error ? e.message : 'Rendering failed'))
      .finally(() => !cancelled && setBusy(false));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [build, format]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const fileName = `vol-radar-${format}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.png`;
  const file = blob ? new File([blob], fileName, { type: 'image/png' }) : null;
  const canNativeShare = !!file && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });

  const download = () => {
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    setStatus('Saved ✓');
  };

  const copy = async () => {
    if (!blob) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setStatus('Copied to clipboard ✓');
    } catch {
      setStatus('Clipboard is not available — use Download');
    }
  };

  const share = async () => {
    if (!file) return;
    try {
      await navigator.share({ files: [file], title: 'Vol Radar snapshot' });
    } catch {
      /* user cancelled */
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Share snapshot">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="glass animate-sheet-in relative flex max-h-[94dvh] w-full max-w-3xl flex-col gap-3 rounded-t-3xl p-4 sm:rounded-2xl">
        <div className="flex items-center gap-3">
          <h2 className="text-base font-bold text-white">Share Snapshot</h2>
          <Segmented
            ariaLabel="Snapshot format"
            size="sm"
            value={format}
            onChange={setFormat}
            options={(Object.keys(SNAPSHOT_SIZES) as SnapshotFormat[]).map((f) => ({ value: f, label: SNAPSHOT_SIZES[f].label }))}
          />
          <button type="button" onClick={onClose} aria-label="Close" className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white">
            <Icon.X />
          </button>
        </div>

        <div className="glass-inset flex min-h-48 flex-1 items-center justify-center overflow-hidden rounded-xl p-2">
          {busy && <div className="animate-pulse text-sm text-slate-500">Rendering…</div>}
          {!busy && url && (
            <img
              src={url}
              alt="Market snapshot preview"
              className={cx('max-w-full rounded-lg object-contain shadow-2xl', format === 'story' ? 'max-h-[58dvh]' : 'max-h-[60dvh]')}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={download}
            disabled={!url}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-up px-4 text-sm font-bold text-[#101010] hover:brightness-110 disabled:opacity-50"
          >
            <Icon.Download /> Download PNG
          </button>
          {canCopy && (
            <button
              type="button"
              onClick={copy}
              disabled={!blob}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 text-sm font-semibold text-white hover:bg-white/10 disabled:opacity-50"
            >
              <Icon.Copy /> Copy
            </button>
          )}
          {canNativeShare && (
            <button
              type="button"
              onClick={share}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 text-sm font-semibold text-white hover:bg-white/10"
            >
              <Icon.Share /> Share…
            </button>
          )}
          {status && <span className="text-[13px] text-slate-400">{status}</span>}
        </div>
      </div>
    </div>
  );
}

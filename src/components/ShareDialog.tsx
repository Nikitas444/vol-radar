import { useEffect, useState } from 'react';
import { renderSnapshot, SNAPSHOT_SIZES, type SnapshotFormat, type SnapshotInput } from '../canvas/snapshot';
import { cx, Icon, Segmented } from './ui';
import { useI18n } from '../i18n';

interface Props {
  buildInput: (format: SnapshotFormat) => SnapshotInput;
  onClose: () => void;
}

const canCopy = typeof window !== 'undefined' && 'ClipboardItem' in window && !!navigator.clipboard?.write;

export function ShareDialog({ buildInput, onClose }: Props) {
  const { lang, t } = useI18n();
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
      .catch((e: unknown) => !cancelled && setStatus(e instanceof Error ? e.message : t('share.failed')))
      .finally(() => !cancelled && setBusy(false));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
    // lang: re-render the picture when the language is switched with the dialog open
  }, [build, format, lang]);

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
    setStatus(t('share.saved'));
  };

  const copy = async () => {
    if (!blob) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setStatus(t('share.copied'));
    } catch {
      setStatus(t('share.noClipboard'));
    }
  };

  const share = async () => {
    if (!file) return;
    try {
      await navigator.share({ files: [file], title: t('share.snapTitle') });
    } catch {
      /* user cancelled */
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={t('share.title')}>
      <button type="button" aria-label={t('close')} onClick={onClose} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div className="glass animate-sheet-in relative flex max-h-[94dvh] w-full max-w-3xl flex-col gap-3 rounded-t-3xl p-4 sm:rounded-2xl">
        <div className="flex items-center gap-3">
          <h2 className="text-base font-bold text-white">{t('share.title')}</h2>
          <Segmented
            ariaLabel={t('share.format')}
            size="sm"
            value={format}
            onChange={setFormat}
            options={(Object.keys(SNAPSHOT_SIZES) as SnapshotFormat[]).map((f) => ({ value: f, label: t(`share.fmt.${f}`) }))}
          />
          <button type="button" onClick={onClose} aria-label={t('close')} className="ms-auto rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white">
            <Icon.X />
          </button>
        </div>

        <div className="glass-inset flex min-h-48 flex-1 items-center justify-center overflow-hidden rounded-xl p-2">
          {busy && <div className="animate-pulse text-sm text-slate-500">{t('share.rendering')}</div>}
          {!busy && url && (
            <img
              src={url}
              alt={t('share.preview')}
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
            <Icon.Download /> {t('share.download')}
          </button>
          {canCopy && (
            <button
              type="button"
              onClick={copy}
              disabled={!blob}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 text-sm font-semibold text-white hover:bg-white/10 disabled:opacity-50"
            >
              <Icon.Copy /> {t('share.copy')}
            </button>
          )}
          {canNativeShare && (
            <button
              type="button"
              onClick={share}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 text-sm font-semibold text-white hover:bg-white/10"
            >
              <Icon.Share /> {t('share.native')}
            </button>
          )}
          {status && <span className="text-[13px] text-slate-400">{status}</span>}
        </div>
      </div>
    </div>
  );
}

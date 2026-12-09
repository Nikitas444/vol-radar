type EntryState = 'loading' | 'ok' | 'error';

interface Entry {
  img: HTMLImageElement;
  state: EntryState;
  /** loaded in CORS mode — safe to draw on a canvas that will be exported */
  cors: boolean;
  done: Promise<void>;
}

/** Hosts known to send `Access-Control-Allow-Origin: *`. */
const CORS_HOSTS = ['coin-images.coingecko.com', 'assets.coingecko.com'];

export function supportsCors(url: string): boolean {
  try {
    return CORS_HOSTS.includes(new URL(url).hostname);
  } catch {
    return false;
  }
}

/**
 * Loads each logo once and hands decoded images to the render loop.
 *
 * Images from CORS-enabled hosts are *always* requested in CORS mode (also for the live view):
 * those CDNs add the ACAO header only when an Origin header is present and don't send
 * `Vary: Origin`, so mixing modes makes the browser reuse a non-CORS cached copy and the
 * export fails. Logos from other hosts are shown on screen but skipped in PNG exports
 * (ticker circle instead), so the export canvas is never tainted.
 */
class ImageCache {
  private readonly entries = new Map<string, Entry>();

  private load(url: string): Entry {
    const img = new Image();
    img.decoding = 'async';
    const cors = supportsCors(url);
    if (cors) img.crossOrigin = 'anonymous';
    let resolve!: () => void;
    const done = new Promise<void>((r) => (resolve = r));
    const entry: Entry = { img, state: 'loading', cors, done };
    img.onload = () => {
      entry.state = img.naturalWidth > 0 ? 'ok' : 'error';
      resolve();
    };
    img.onerror = () => {
      entry.state = 'error';
      resolve();
    };
    img.src = url;
    this.entries.set(url, entry);
    return entry;
  }

  /** Ready image or null (loading / failed). `exportSafe` only returns CORS-clean images. */
  get(url: string, exportSafe = false): HTMLImageElement | null {
    const e = this.entries.get(url) ?? this.load(url);
    if (e.state !== 'ok') return null;
    return !exportSafe || e.cors ? e.img : null;
  }

  async preload(urls: string[], timeoutMs: number): Promise<void> {
    const waits = urls.filter(supportsCors).map((u) => (this.entries.get(u) ?? this.load(u)).done);
    await Promise.race([Promise.all(waits), new Promise((r) => setTimeout(r, timeoutMs))]);
  }
}

export const images = new ImageCache();

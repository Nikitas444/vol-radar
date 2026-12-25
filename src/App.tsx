import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ColorMode, Coin, Timeframe } from './types/market';
import type { BubbleEngine } from './canvas/engine';
import type { SnapshotFormat, SnapshotInput } from './canvas/snapshot';
import { ALL_RANGE, PAGES, pageRange, REFRESH_INTERVAL_MS, TF_LABEL, type Page } from './lib/constants';
import { isoRange } from './lib/format';
import { DEFAULT_SETTINGS, sanitizeSettings, type Settings } from './lib/settings';
import { applyPreset, averageChange, PRESET_IDS, presetLabel, type PresetId } from './lib/presets';
import { getLocale, sitePath, useI18n } from './i18n';
import { searchCoins } from './lib/metrics';
import { TF_SCALE } from './canvas/colors';
import { useMarkets } from './hooks/useMarkets';
import { useWatchlist } from './hooks/useWatchlist';
import { useTrending } from './hooks/useTrending';
import { QUANTUM_CHECKED, quantumInfo } from './lib/quantum';
import { buildTrendIndex, trendPosition } from './lib/trending';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useElementHeight } from './hooks/useElementHeight';
import { Header } from './components/Header';
import { cx, Icon } from './components/ui';
import { ControlBar, type GroupStat } from './components/ControlBar';
import { BubbleCanvas } from './components/BubbleCanvas';
import { CoinTable } from './components/CoinTable';
import { CoinPanel } from './components/CoinPanel';
import { fetchCoinsByIds } from './lib/api';
import { ShareDialog } from './components/ShareDialog';
import { FreshnessBadge } from './components/FreshnessBadge';
import { useAir } from './hooks/useAir';
import { FIREWORKS_PAUSE_MS, nextMove, type QueuedMove } from './lib/live';
import { NO_PRICES, useLive, type LivePrices } from './hooks/useLive';
import { DEFAULT_PREFS, sanitizePrefs, type Prefs } from './lib/prefs';
import { setPalette, getPalette } from './canvas/colors';
import { sound } from './fx/sound';
import { FxLayer, SHOW_MS, type FxHandle } from './components/FxLayer';
import { SettingsMenu } from './components/SettingsMenu';
import { AirOverlay } from './components/AirOverlay';
import { PwaPrompts } from './components/PwaPrompts';


const EMPTY_COINS: Coin[] = [];

export default function App() {
  const { t, lang } = useI18n();
  const { watchlist, watchIds, toggle } = useWatchlist();
  const [settings, setSettings] = useLocalStorage<Settings>('vol-radar:settings', DEFAULT_SETTINGS, sanitizeSettings);
  const [prefs, setPrefs] = useLocalStorage<Prefs>('vol-radar:prefs', DEFAULT_PREFS, sanitizePrefs);
  // before anything below draws with it
  useMemo(() => setPalette(prefs.palette), [prefs.palette]);
  const [prices, setPrices] = useState<LivePrices>(NO_PRICES);
  const countRef = useRef<(p: PresetId) => number>(() => 0);
  const holdRef = useRef(false);
  const air = useAir(settings.tabs.map((x) => x.id), (p) => countRef.current(p), holdRef.current);
  const onAir = air.view !== null;
  // the rank range applies to «All» only; every filter looks through the whole top 300
  const { data, pages, shownPage, known, snapshot, error, loading, refresh, cooldownUntil } = useMarkets(
    settings.page,
    onAir || settings.preset !== 'top100',
    prices,
  );
  const [frozen, setFrozen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [shareOpen, setShareOpen] = useState(false);
  const trendingList = useTrending();
  const trends = useMemo(() => buildTrendIndex(trendingList), [trendingList]);
  /** «Trending» normally stays inside the top 300; this adds the trending coins ranked below it */
  const [trendingAll, setTrendingAll] = useState(false);
  /** coins outside the loaded rank pages: search picks and starred coins ranked beyond 300 */
  const [extra, setExtra] = useState<Record<string, Coin>>({});
  const addExtra = useCallback((coins: Coin[]) => {
    if (coins.length) setExtra((prev) => ({ ...prev, ...Object.fromEntries(coins.map((c) => [c.id, c])) }));
  }, []);
  const allKnown = useMemo(() => {
    const ids = new Set(known.map((c) => c.id));
    const more = Object.values(extra).filter((c) => !ids.has(c.id));
    return more.length ? [...known, ...more].sort((a, b) => a.rank - b.rank) : known;
  }, [known, extra]);

  const engineRef = useRef<BubbleEngine | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const topH = useElementHeight(topRef);
  const bottomRef = useRef<HTMLDivElement>(null);
  const bottomH = useElementHeight(bottomRef);

  const { tabs, hideStables, page } = settings;
  // «on air» leads its own way through tabs and filters; the visitor's choice is untouched underneath
  const view = onAir ? 'physics' : settings.view;
  const activeTab = air.view?.tab ?? settings.activeTab;
  const preset = air.view?.preset ?? settings.preset;
  const tab = tabs.find((x) => x.id === activeTab) ?? tabs[0];
  const tabsRef = useRef(tabs);
  tabsRef.current = tabs;
  const { period: tf, size: metric, content, color } = tab;
  const patch = useCallback((p: Partial<Settings>) => setSettings((s) => ({ ...s, ...p })), [setSettings]);

  // deep links (PWA shortcuts): ?view=physics|quadrant|table, ?preset=<id>
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const v = q.get('view');
    const pr = q.get('preset');
    const next: Partial<Settings> = {};
    if (v === 'physics' || v === 'quadrant' || v === 'table') next.view = v;
    if (pr && (PRESET_IDS as string[]).includes(pr)) next.preset = pr as PresetId;
    if (Object.keys(next).length) patch(next);
  }, [patch]);

  // «All» shows the selected rank page; filters span every rank page, the watchlist also coins beyond them
  const pageCoins = data?.coins ?? EMPTY_COINS;
  const source = useCallback(
    (id: PresetId) => (id === 'top100' ? pageCoins : id === 'watchlist' || (id === 'trending' && trendingAll) ? allKnown : known),
    [allKnown, known, pageCoins, trendingAll],
  );

  // starred coins that are not on a loaded page are fetched by id while the watchlist is shown
  const missingWatchIds = useMemo(() => {
    if (!known.length) return ''; // wait for page 1, most starred coins are on it
    const loaded = new Set(known.map((c) => c.symbol));
    return [...watchlist].filter((sym) => !loaded.has(sym) && watchIds[sym]).map((sym) => watchIds[sym]).sort().join(',');
  }, [watchlist, watchIds, known]);
  useEffect(() => {
    if (preset !== 'watchlist' || !missingWatchIds) return;
    const ac = new AbortController();
    const load = () => fetchCoinsByIds(missingWatchIds.split(','), ac.signal).then(addExtra).catch(() => {});
    void load();
    const timer = window.setInterval(() => document.visibilityState === 'visible' && void load(), REFRESH_INTERVAL_MS * 2);
    return () => {
      ac.abort();
      window.clearInterval(timer);
    };
  }, [preset, missingWatchIds, addExtra]);
  // trending coins that are not on a rank page (ranked below 300, or with no rank yet)
  const missingTrendIds = useMemo(() => {
    if (!known.length) return '';
    const loaded = new Set(known.map((c) => c.geckoId ?? c.id));
    return trendingList.filter((c) => !loaded.has(c.id)).map((c) => c.id).sort().join(',');
  }, [trendingList, known]);
  useEffect(() => {
    if (preset !== 'trending' || !trendingAll || !missingTrendIds) return;
    const ac = new AbortController();
    const load = () => fetchCoinsByIds(missingTrendIds.split(','), ac.signal).then(addExtra).catch(() => {});
    void load();
    const timer = window.setInterval(() => document.visibilityState === 'visible' && void load(), REFRESH_INTERVAL_MS * 2);
    return () => {
      ac.abort();
      window.clearInterval(timer);
    };
  }, [preset, trendingAll, missingTrendIds, addExtra]);
  const ctx = useMemo(() => ({ tf, watchlist, hideStables, trends }), [tf, watchlist, hideStables, trends]);
  /** ids of every known coin that is trending — for the flame badge */
  const trendingIds = useMemo(() => {
    const ids = new Set<string>();
    if (trends.size) for (const c of allKnown) if (trendPosition(c, trends) !== null) ids.add(c.id);
    return ids;
  }, [allKnown, trends]);
  const visible = useMemo(() => applyPreset(source(preset), preset, ctx), [source, preset, ctx]);
  /** size and average move of every filter, over the active tab's period */
  const groups = useMemo(
    () =>
      Object.fromEntries(
        PRESET_IDS.map((id) => {
          const coins = applyPreset(source(id), id, ctx);
          return [id, { count: coins.length, avg: averageChange(coins, tf) }];
        }),
      ) as Record<PresetId, GroupStat>,
    [source, ctx, tf],
  );
  countRef.current = (p) => groups[p].count;
  const pageAvg = useMemo(
    () => Object.fromEntries(PAGES.map((n) => [n, averageChange(applyPreset(pages[n]?.coins ?? EMPTY_COINS, 'top100', ctx), tf)])) as Record<Page, number | null>,
    [pages, ctx, tf],
  );
  const highlight = useMemo(() => {
    if (!query.trim()) return null;
    return new Set(searchCoins(visible, query, 50).map((c) => c.id));
  }, [visible, query]);
  const selected = useMemo(() => allKnown.find((c) => c.id === selectedId) ?? null, [allKnown, selectedId]);

  /** «Quantum-ready» shows who is still testing in grey */
  const muted = useMemo(
    () => (preset === 'quantum' ? { ids: new Set(visible.filter((c) => quantumInfo(c)?.stage === 'testing').map((c) => c.id)), label: t('quantum.testing') } : null),
    [preset, visible, t],
  );

  // sharp moves wait for their turn: one show at a time, a pause between fireworks, and never over an open coin card or dialog
  const fxRef = useRef<FxHandle>(null);
  const moves = useRef<QueuedMove[]>([]);
  const busyUntil = useRef(0);
  const fireworksFrom = useRef(0);
  const dialogOpen = selectedId !== null || shareOpen;
  holdRef.current = dialogOpen;
  const stage = useRef({ visible, prefs, dialogOpen });
  stage.current = { visible, prefs, dialogOpen };
  const nextShow = useCallback(() => {
    const now = Date.now();
    const { visible: field, prefs: pf, dialogOpen: covered } = stage.current;
    if (now < busyUntil.current || covered) return;
    const { move, rest } = nextMove(moves.current, now, fireworksFrom.current);
    moves.current = rest;
    const coin = move && field.find((c) => c.id === move.id);
    if (!coin || !fxRef.current?.play(coin, move.pct, pf.sound)) return;
    busyUntil.current = now + SHOW_MS;
    if (move.pct > 0) fireworksFrom.current = busyUntil.current + FIREWORKS_PAUSE_MS;
  }, []);
  useEffect(() => {
    const timer = window.setInterval(nextShow, 1000);
    return () => window.clearInterval(timer);
  }, [nextShow]);
  const connected = useLive(snapshot, prefs.live, setPrices, {
    onTick: (id, dir) => engineRef.current?.glimmer(id, dir),
    onMove: (id, pct) => {
      if (stage.current.prefs.events) moves.current.push({ id, pct, at: Date.now() });
    },
  });
  // browsers allow sound only after the page has been touched
  useEffect(() => {
    if (!prefs.sound) return;
    const unlock = () => sound.unlock();
    window.addEventListener('pointerup', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerup', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [prefs.sound]);
  /** sample show on a big bubble of the current field; asked for, so it does not wait for the pause */
  const demo = useCallback(() => {
    if (Date.now() < busyUntil.current) return;
    const { visible: field, prefs: pf } = stage.current;
    const top = [...field].sort((a, b) => b.marketCap - a.marketCap).slice(0, 8);
    const coin = top[Math.floor(Math.random() * top.length)];
    if (!coin || !fxRef.current?.play(coin, 2 + Math.random() * 2, pf.sound)) return;
    busyUntil.current = Date.now() + SHOW_MS;
    fireworksFrom.current = busyUntil.current + FIREWORKS_PAUSE_MS;
  }, []);
  const startAir = useCallback(() => {
    setFrozen(false);
    setQuery('');
    air.start({ preset: settings.preset, tab: tab.id });
  }, [air.start, settings.preset, tab.id]);

  // keyboard shortcuts: Ctrl/⌘+K search, Space freeze
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
        return;
      }
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      // 1–9: switch view tabs
      if (!typing && !e.ctrlKey && !e.metaKey && !e.altKey && /^[1-9]$/.test(e.key)) {
        const next = tabsRef.current[Number(e.key) - 1];
        if (next) patch({ activeTab: next.id });
        return;
      }
      if (e.code === 'Space' && !typing && view !== 'table' && !e.repeat) {
        e.preventDefault();
        toggleFrozen();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view]);

  const onSelect = useCallback((c: Coin) => setSelectedId(c.id), []);
  // zooming in pauses the field (moving bubbles can't be read up close); Resume zooms back out,
  // and zooming all the way out lifts the pause again — unless the visitor had paused it themselves
  const frozenRef = useRef(frozen);
  frozenRef.current = frozen;
  const pausedByZoom = useRef(false);
  const onZoom = useCallback((z: boolean) => {
    setZoomed(z);
    if (z) {
      if (!frozenRef.current) {
        pausedByZoom.current = true;
        setFrozen(true);
      }
    } else if (pausedByZoom.current) {
      pausedByZoom.current = false;
      setFrozen(false);
    }
  }, []);
  /** Freeze / Resume pressed by hand (button or Space): from here on the pause is the visitor's own */
  const toggleFrozen = useCallback(() => {
    pausedByZoom.current = false;
    setFrozen((f) => !f);
  }, []);
  const closeDrawer = useCallback(() => {
    setSelectedId(null);
    // the coin was found and opened: light the rest of the field up again (the table keeps its filter for the next row)
    if (view !== 'table') setQuery('');
  }, [view]);
  const closeShare = useCallback(() => setShareOpen(false), []);

  const buildSnapshotInput = useCallback(
    (format: SnapshotFormat): SnapshotInput => {
      const fromEngine = engineRef.current?.getSnapshotItems() ?? [];
      const ids = new Set(visible.map((c) => c.id));
      const items = fromEngine.filter((i) => ids.has(i.coin.id));
      return {
        format,
        items: items.length ? items : visible.map((coin) => ({ coin, x: Math.random(), y: Math.random() })),
        tf,
        metric,
        content,
        color,
        sentiment: data?.sentiment ?? null,
        trending: trendingIds,
        muted,
        presetLabel: preset === 'watchlist' || (preset === 'trending' && trendingAll) ? presetLabel(preset) : preset === 'top100' ? isoRange(pageRange(shownPage)) : `${isoRange(ALL_RANGE)} · ${presetLabel(preset)}`,
        updatedAt: data?.updatedAt ?? Date.now(),
        watermark: window.location.host || 'vol-radar',
      };
    },
    [visible, tf, metric, content, color, data, preset, shownPage, trendingIds, trendingAll, muted],
  );

  const insetTop = onAir ? 6 : topH + 4;
  // Matrix: the axis labels must clear the bottom buttons, which are taller on phones (48 px + the home-indicator inset)
  // measured: on phones with a home indicator the bar stands higher than its own height
  // the field's walls are soft (crowded bubbles sink in a few px), hence the larger margin there
  const insetBottom = onAir ? 48 : Math.max(56, Math.ceil(bottomH) + (view === 'quadrant' ? 4 : 12));
  const initialLoading = !data && !error;
  const settingsMenu = (
    <SettingsMenu prefs={prefs} onPrefs={(p) => setPrefs((s) => ({ ...s, ...p }))} onDemo={demo} canDemo={view !== 'table' && visible.length > 0} onAir={startAir} />
  );

  return (
    <div className="relative h-dvh w-full overflow-hidden">
      <div aria-hidden className="bg-aurora pointer-events-none absolute inset-0" />
      {/* the page is a canvas: this is its only heading for screen readers and search engines */}
      <h1 className="sr-only">{t('app.title')}</h1>

      <BubbleCanvas
        engineRef={engineRef}
        coins={visible}
        mode={view === 'quadrant' ? 'quadrant' : 'physics'}
        active={view !== 'table'}
        tf={tf}
        metric={metric}
        content={content}
        color={color}
        palette={prefs.palette}
        roomy={preset === 'watchlist'}
        frozen={frozen}
        highlight={highlight}
        selectedId={selectedId}
        watchlist={watchlist}
        trending={trendingIds}
        muted={muted}
        insetTop={insetTop}
        insetBottom={insetBottom}
        onSelect={onSelect}
        onZoom={onZoom}
      />

      {view === 'table' && (
        <CoinTable
          coins={visible}
          tf={tf}
          query={query}
          watchlist={watchlist}
          trends={trends}
          keepOrder={preset === 'trending' || preset === 'quantum'}
          showQuantum={preset === 'quantum'}
          onToggleStar={toggle}
          onSelect={onSelect}
          insetTop={insetTop}
        />
      )}

      {/* empty / loading states */}
      {view !== 'table' && (initialLoading || (data && visible.length === 0) || (!data && error)) && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6" style={{ paddingTop: insetTop }}>
          <div className="glass pointer-events-auto max-w-sm rounded-2xl p-5 text-center">
            {initialLoading && <div className="animate-pulse text-sm text-slate-400">{t('state.scanning')}</div>}
            {!data && error && (
              <>
                <div className="text-sm font-semibold text-down">{t('state.loadError')}</div>
                <div className="mt-1 text-xs text-slate-500">{error}</div>
                <button type="button" onClick={refresh} className="mt-3 rounded-lg bg-white/10 px-3 py-1.5 text-sm text-white hover:bg-white/15">
                  {t('state.retry')}
                </button>
              </>
            )}
            {data && visible.length === 0 && (
              <div className="text-sm text-slate-400">
                {preset === 'watchlist' ? (
                  <>
                    {t('state.emptyWatchlist')} <span className="text-amber-300">★ {t('watch.add')}</span>.
                  </>
                ) : (
                  <>{t('state.emptyPreset', { p: presetLabel(preset) })}</>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* top overlay */}
      <div
        ref={topRef}
        className={cx('pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col', onAir && 'hidden')}
      >
        <Header
          view={view}
          onView={(v) => patch({ view: v })}
          coins={allKnown}
          query={query}
          onQuery={setQuery}
          onPick={(c) => {
            if (!known.some((k) => k.id === c.id)) {
              // found by market-wide search: keep it around and refresh its price
              addExtra([c]);
              if (c.geckoId) fetchCoinsByIds([c.geckoId]).then(addExtra).catch(() => {});
            }
            setSelectedId(c.id);
            // the search is over: a query left in the field would keep every other bubble dimmed
            setQuery('');
          }}
          searchRef={searchRef}
          sentiment={data?.sentiment ?? null}
          tf={tf}
          onShare={() => setShareOpen(true)}
          canShare={visible.length > 0}
          onAir={startAir}
          settings={settingsMenu}
        />
        <ControlBar
          view={view}
          tabs={tabs}
          activeTab={tab.id}
          onActiveTab={(id) => patch({ activeTab: id })}
          onTabs={(next, active) => patch(active ? { tabs: next, activeTab: active } : { tabs: next })}
          preset={preset}
          onPreset={(p) => patch({ preset: p })}
          groups={groups}
          pageAvg={pageAvg}
          tf={tf}
          frozen={frozen}
          onFreeze={toggleFrozen}
          hideStables={hideStables}
          onHideStables={(v) => patch({ hideStables: v })}
          sentiment={data?.sentiment ?? null}
          page={page}
          unbounded={preset === 'watchlist' || (preset === 'trending' && trendingAll)}
          // picking a rank range is a way back from a filter to the plain list
          onPage={(pg) => patch({ page: pg, preset: 'top100' })}
        />
        {preset === 'quantum' && (
          <div className="glass-soft pointer-events-auto mx-auto mt-1.5 max-w-[calc(100%-1rem)] rounded-xl px-3 py-1.5 text-center text-[11px] leading-snug font-medium text-slate-400 sm:text-[12px]" data-testid="quantum-note">
            <span className="font-semibold text-up-ink">{t('quantum.live')}</span> — {t('quantum.live.hint')} <span className="font-semibold text-slate-200">{t('quantum.testing')}</span> — {t('quantum.testing.hint')}{' '}
            <span className="whitespace-nowrap text-slate-500">{t('quantum.checked', { d: new Date(QUANTUM_CHECKED).toLocaleDateString(getLocale(), { dateStyle: 'medium', timeZone: 'UTC' }) })}</span>{' '}
            <a href={sitePath(lang, 'quantum-resistant-coins')} className="font-semibold whitespace-nowrap text-slate-300 underline underline-offset-2 hover:text-white">
              {t('quantum.more')}
            </a>
          </div>
        )}

        {/* few trending coins make it into the top 300: say so and offer the rest, or a way out */}
        {preset === 'trending' && !trendingAll && trends.size > 0 && groups.trending.count < 5 && missingTrendIds && (
          <div className="bar pointer-events-auto flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1.5 text-xs text-slate-400">
            <span>{t('trend.few', { n: groups.trending.count, total: trends.size })}</span>
            <button type="button" onClick={() => setTrendingAll(true)} className="font-semibold text-up-ink hover:underline">
              {t('trend.showAll', { total: trends.size })}
            </button>
            <button type="button" onClick={() => patch({ preset: 'top100' })} className="font-semibold text-slate-300 hover:underline">
              {t('trend.reset')}
            </button>
          </div>
        )}
      </div>

      {/* bottom overlay */}
      <div
        ref={bottomRef}
        className={cx('pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-2 p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]', onAir && 'hidden')}
      >
        <div className="flex items-end gap-2">
          {view !== 'table' && (
            // phones: Freeze lives in the thumb zone
            <button
              type="button"
              onClick={toggleFrozen}
              title={t('zoom.hint')}
              aria-pressed={frozen}
              aria-label={frozen ? t('resume') : t('freeze')}
              className={cx(
                'pointer-events-auto inline-flex h-10 w-10 items-center justify-center rounded-xl border sm:hidden',
                frozen ? 'border-up bg-up text-[#101010]' : 'glass text-slate-200',
              )}
            >
              {frozen ? <Icon.Play /> : <Icon.Pause />}
            </button>
          )}
          {/* phones: next to Freeze, unless the zoom button needs the room */}
          {!zoomed && <span className="pointer-events-auto sm:hidden">{settingsMenu}</span>}
          {view !== 'table' && zoomed && (
            <button
              type="button"
              onClick={() => engineRef.current?.resetZoom()}
              title={t('zoom.hint')}
              aria-label={t('zoom.reset')}
              className="glass pointer-events-auto inline-flex h-10 w-10 shrink-0 items-center justify-center gap-2 rounded-xl text-sm font-semibold whitespace-nowrap text-slate-200 sm:h-9 sm:w-auto sm:rounded-lg sm:px-3 sm:text-xs"
            >
              <Icon.ZoomOut />
              {/* phones: icon only, the bottom row is already full */}
              <span className="hidden sm:inline">{t('zoom.reset')}</span>
            </button>
          )}
          <Legend tf={tf} color={color} />
        </div>
        <div className="flex items-end gap-2">
          {/* phones: the bottom row is full, the guide is in the settings */}
          <a
            href={sitePath(lang, 'guide')}
            title={t('guide.link')}
            aria-label={t('guide.link')}
            className="glass-soft pointer-events-auto hidden h-9 w-9 items-center justify-center rounded-lg text-sm font-bold text-slate-400 hover:text-white sm:inline-flex"
          >
            ?
          </a>
          <FreshnessBadge
            updatedAt={data?.updatedAt ?? null}
            source={data?.source ?? null}
            provider={data?.provider ?? null}
            note={data?.note}
            loading={loading}
            error={error}
            cooldownUntil={cooldownUntil}
            onRefresh={refresh}
            live={connected}
          />
        </div>
      </div>

      {selected && (
        <CoinPanel
          key={selected.id}
          coin={selected}
          tf={tf}
          starred={watchlist.has(selected.symbol)}
          trendPos={trendPosition(selected, trends)}
          onToggleStar={() => toggle(selected)}
          onClose={closeDrawer}
        />
      )}
      {shareOpen && <ShareDialog buildInput={buildSnapshotInput} onClose={closeShare} />}
      {onAir && <AirOverlay title={presetLabel(preset)} period={TF_LABEL[tf]} avg={groups[preset].avg} onExit={air.stop} />}
      <FxLayer ref={fxRef} engineRef={engineRef} />
      {!onAir && <PwaPrompts />}
    </div>
  );
}

function Legend({ tf, color }: { tf: Timeframe; color: ColorMode }) {
  const { t } = useI18n();
  const s = TF_SCALE[tf];
  return (
    <div className="glass-soft pointer-events-auto hidden h-8 items-center gap-3 rounded-lg px-2.5 text-[11px] font-semibold text-slate-500 tabular-nums sm:flex">
      {color === 'turnover' && (
        <span className="flex items-center gap-1.5" title={t('stat.ratioHint')}>
          0%
          <span className="h-1.5 w-20 rounded-full bg-gradient-to-r from-[#585858] to-[#ffb020]" />
          50%+ <span className="text-slate-600">{t('metric.short.turnover')}</span>
        </span>
      )}
      {color === 'change' && (
      <span className="flex items-center gap-1.5">
        −{s}%
        <span className="h-1.5 w-20 rounded-full" style={{ background: `linear-gradient(90deg, rgb(${getPalette().down.join()}), #555, rgb(${getPalette().up.join()}))` }} />+{s}%
        <span className="text-slate-600">{TF_LABEL[tf]}</span>
      </span>
      )}
      {color !== 'neutral' && <span className="h-4 w-px bg-white/10" />}
      <span className="flex items-center gap-1.5" title={t('legend.hot.hint')}>
        <span className="h-2.5 w-2.5 rounded-full shadow-[0_0_8px_2px_rgba(245,197,66,0.7)] ring-1 ring-hot" /> {t('legend.hot')}
      </span>
    </div>
  );
}

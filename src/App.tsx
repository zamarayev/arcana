import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AdditionalTraditionsUiContext } from './components/InterpretationSettingsPanel';
import { LazyViewBoundary, lazyWithRetry } from './components/LazyViewBoundary';
import { Navigation, type MainTab } from './components/Navigation';
import { ScreenBackdrop } from './components/ScreenBackdrop';
import { resolveActiveScreenKey } from './data/backgrounds';
import { sanitizeUserSettings, SHOW_ADDITIONAL_TRADITIONS } from './domain/interpretationVisibility';
import {
  resolveSwipeDirection,
  shouldIgnoreSwipeTarget,
  updateSwipeLock,
  type SwipeLock,
} from './domain/swipe';
import type { ReadingRecord, UserSettings } from './domain/types';
import type { TraditionId } from './domain/types/knowledge';
import { UI_COPY } from './i18n/translations';
import {
  DEFAULT_SETTINGS,
  extractInterpretationConfig,
  loadReadings,
  loadSettings,
  loadSyncQueueCount,
  saveSettings,
  softDeleteReading,
  StorageError,
  upsertReading,
  wipeAllLocalData,
} from './infrastructure/storage';
import { HomeView } from './views/HomeView';
import { useAmbientAudio } from './hooks/useAmbientAudio';

const SpreadsView = lazyWithRetry(() =>
  import('./views/SpreadsView').then((m) => ({ default: m.SpreadsView }))
);
const DailyView = lazyWithRetry(() =>
  import('./views/DailyView').then((m) => ({ default: m.DailyView }))
);
const SolarView = lazyWithRetry(() =>
  import('./views/SolarView').then((m) => ({ default: m.SolarView }))
);
const EncyclopediaView = lazyWithRetry(() =>
  import('./views/EncyclopediaView').then((m) => ({ default: m.EncyclopediaView }))
);
const ShopView = lazyWithRetry(() =>
  import('./views/ShopView').then((m) => ({ default: m.ShopView }))
);
const HistoryView = lazyWithRetry(() =>
  import('./views/HistoryView').then((m) => ({ default: m.HistoryView }))
);
const ProfileView = lazyWithRetry(() =>
  import('./views/ProfileView').then((m) => ({ default: m.ProfileView }))
);

type SubRoute = 'none' | 'daily' | 'solar' | 'encyclopedia';
type TransitionDir = 'left' | 'right' | 'up';

const MAIN_TABS: MainTab[] = ['home', 'spreads', 'shop', 'history', 'profile'];

export function App() {
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [subRoute, setSubRoute] = useState<SubRoute>('none');
  const [transitionDir, setTransitionDir] = useState<TransitionDir>('up');
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [snapBack, setSnapBack] = useState(false);
  const showAdditionalTraditions =
    useContext(AdditionalTraditionsUiContext) ?? SHOW_ADDITIONAL_TRADITIONS;
  const [rawSettings, setRawSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const settings = useMemo(
    () => sanitizeUserSettings(rawSettings, { showAdditionalTraditions }),
    [rawSettings, showAdditionalTraditions]
  );
  const [readings, setReadings] = useState<ReadingRecord[]>([]);
  const [selectedHistoryReading, setSelectedHistoryReading] = useState<ReadingRecord | null>(null);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [loaded, setLoaded] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);

  const swipeAreaRef = useRef<HTMLElement | null>(null);
  const activeTabRef = useRef<MainTab>(activeTab);
  const subRouteRef = useRef<SubRoute>(subRoute);
  const suppressClickRef = useRef(false);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    subRouteRef.current = subRoute;
  }, [subRoute]);

  const reportStorageError = useCallback(
    (err: unknown, locale: UserSettings['locale']) => {
      console.warn('[arcana/app] Storage operation failed:', err);
      const t = UI_COPY[locale];
      if (err instanceof StorageError && err.code === 'quota_exceeded') {
        setStorageError(t.common.storageQuotaError);
      } else {
        setStorageError(t.common.storageSaveError);
      }
    },
    []
  );

  const refreshData = useCallback(async () => {
    try {
      const [loadedSettings, loadedReadings, queueCount] = await Promise.all([
        loadSettings({ showAdditionalTraditions: true }),
        loadReadings(),
        loadSyncQueueCount(),
      ]);
      setRawSettings(loadedSettings);
      setReadings(loadedReadings);
      setPendingSyncCount(queueCount);
      setStorageError(null);
    } catch (err) {
      reportStorageError(err, settings.locale);
    } finally {
      setLoaded(true);
    }
  }, [reportStorageError, settings.locale]);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  useEffect(() => {
    document.documentElement.lang = settings.locale;
  }, [settings.locale]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleUpdateSettings = useCallback(
    async (next: UserSettings) => {
      const persistedNext: UserSettings = showAdditionalTraditions
        ? next
        : {
            ...next,
            enabledAdditionalTraditions: rawSettings.enabledAdditionalTraditions,
            interpretationDisplayMode: rawSettings.interpretationDisplayMode,
            standaloneTraditionId: rawSettings.standaloneTraditionId,
          };
      setRawSettings(persistedNext);
      try {
        await saveSettings(persistedNext);
        setStorageError(null);
      } catch (err) {
        reportStorageError(err, persistedNext.locale);
      }
    },
    [
      rawSettings.enabledAdditionalTraditions,
      rawSettings.interpretationDisplayMode,
      rawSettings.standaloneTraditionId,
      reportStorageError,
      showAdditionalTraditions,
    ]
  );

  const interpretationConfig = useMemo(
    () => extractInterpretationConfig(settings, { showAdditionalTraditions }),
    [settings, showAdditionalTraditions]
  );

  const handlePersistSoundEnabled = useCallback(
    (enabled: boolean) => {
      setRawSettings((prev) => {
        const next = { ...prev, soundEnabled: enabled };
        void saveSettings(next)
          .then(() => setStorageError(null))
          .catch((err) => reportStorageError(err, next.locale));
        return next;
      });
    },
    [reportStorageError]
  );

  const { isSoundOn, toggleSound } = useAmbientAudio({
    soundEnabled: Boolean(settings.soundEnabled),
    onPersistSoundEnabled: handlePersistSoundEnabled,
  });

  const handleToggleLocale = async () => {
    const nextLocale =
      settings.locale === 'ru' ? 'uk' : settings.locale === 'uk' ? 'en' : 'ru';
    await handleUpdateSettings({ ...settings, locale: nextLocale });
  };

  const handleSaveReading = async (reading: ReadingRecord) => {
    try {
      await upsertReading(reading, settings.syncEnabled);
      setStorageError(null);
      await refreshData();
    } catch (err) {
      reportStorageError(err, settings.locale);
    }
  };

  const handleDeleteReading = async (reading: ReadingRecord) => {
    try {
      await softDeleteReading(reading, settings.syncEnabled);
      setStorageError(null);
      await refreshData();
    } catch (err) {
      reportStorageError(err, settings.locale);
    }
  };

  const handleWipeAllData = async () => {
    try {
      await wipeAllLocalData();
      setSelectedHistoryReading(null);
      setStorageError(null);
      await refreshData();
    } catch (err) {
      reportStorageError(err, settings.locale);
    }
  };

  const selectMainTab = useCallback(
    (tab: MainTab) => {
      const currentIdx = MAIN_TABS.indexOf(activeTab);
      const nextIdx = MAIN_TABS.indexOf(tab);
      if (subRoute !== 'none') {
        setTransitionDir('up');
      } else if (nextIdx > currentIdx) {
        setTransitionDir('right');
      } else if (nextIdx < currentIdx) {
        setTransitionDir('left');
      } else {
        setTransitionDir('up');
      }
      setActiveTab(tab);
      setSubRoute('none');
      if (tab !== 'history') {
        setSelectedHistoryReading(null);
      }
      if (window.scrollY > 0) {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [activeTab, subRoute]
  );

  const openSubRoute = useCallback((route: Exclude<SubRoute, 'none'>) => {
    setTransitionDir('up');
    setSubRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const closeSubRoute = useCallback(() => {
    setTransitionDir('up');
    setSubRoute('none');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const selectMainTabRef = useRef(selectMainTab);
  useEffect(() => {
    selectMainTabRef.current = selectMainTab;
  }, [selectMainTab]);

  useEffect(() => {
    if (!loaded) return;
    const el = swipeAreaRef.current;
    if (!el) return;

    const gesture = {
      active: false,
      mode: 'none' as 'none' | 'touch' | 'pointer',
      multiTouch: false,
      pointerId: -1,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      startTime: 0,
      locked: 'none' as SwipeLock,
    };

    const canStartSwipe = (target: EventTarget | null) => {
      if (subRouteRef.current !== 'none') return false;
      if (el.querySelector('[data-swipe-back="true"]')) return false;
      if (shouldIgnoreSwipeTarget(target, el)) return false;
      return true;
    };

    const applyDrag = (dx: number) => {
      const currentIdx = MAIN_TABS.indexOf(activeTabRef.current);
      const atLeftEdge = currentIdx === 0 && dx > 0;
      const atRightEdge = currentIdx === MAIN_TABS.length - 1 && dx < 0;
      const factor = atLeftEdge || atRightEdge ? 0.16 : 0.45;
      const clamped = Math.max(-64, Math.min(64, dx * factor));
      setSnapBack(false);
      setDragOffsetX(clamped);
    };

    const finishGesture = (dx: number, dy: number, allowFromCancel = false) => {
      const elapsedMs = Date.now() - gesture.startTime;
      const direction = resolveSwipeDirection({
        dx,
        dy,
        elapsedMs,
        locked: gesture.locked,
        allowFromCancel,
      });

      const currentIdx = MAIN_TABS.indexOf(activeTabRef.current);
      if (direction === 'next' && currentIdx < MAIN_TABS.length - 1) {
        setSnapBack(false);
        setDragOffsetX(0);
        selectMainTabRef.current(MAIN_TABS[currentIdx + 1]);
      } else if (direction === 'prev' && currentIdx > 0) {
        setSnapBack(false);
        setDragOffsetX(0);
        selectMainTabRef.current(MAIN_TABS[currentIdx - 1]);
      } else {
        setSnapBack(true);
        setDragOffsetX(0);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        gesture.multiTouch = true;
        gesture.active = false;
        gesture.mode = 'none';
        setSnapBack(true);
        setDragOffsetX(0);
        return;
      }
      if (gesture.multiTouch || !canStartSwipe(e.target)) return;
      const t = e.touches[0];
      gesture.active = true;
      gesture.mode = 'touch';
      gesture.startX = t.clientX;
      gesture.startY = t.clientY;
      gesture.lastX = t.clientX;
      gesture.lastY = t.clientY;
      gesture.startTime = Date.now();
      gesture.locked = 'none';
      suppressClickRef.current = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        gesture.multiTouch = true;
        if (gesture.active) {
          gesture.active = false;
          gesture.mode = 'none';
          setSnapBack(true);
          setDragOffsetX(0);
        }
        return;
      }
      if (gesture.multiTouch || !gesture.active || gesture.mode !== 'touch' || e.touches.length !== 1) {
        return;
      }
      const t = e.touches[0];
      const dx = t.clientX - gesture.startX;
      const dy = t.clientY - gesture.startY;
      gesture.lastX = t.clientX;
      gesture.lastY = t.clientY;
      gesture.locked = updateSwipeLock(gesture.locked, dx, dy);

      if (gesture.locked === 'horizontal') {
        if (Math.abs(dx) > 12) {
          suppressClickRef.current = true;
        }
        if (e.cancelable) e.preventDefault();
        applyDrag(dx);
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (gesture.multiTouch) {
        if (e.touches.length === 0) {
          gesture.multiTouch = false;
        }
        gesture.active = false;
        gesture.mode = 'none';
        return;
      }
      if (!gesture.active || gesture.mode !== 'touch') return;
      gesture.active = false;
      gesture.mode = 'none';
      const t = e.changedTouches[0];
      const dx = (t ? t.clientX : gesture.lastX) - gesture.startX;
      const dy = (t ? t.clientY : gesture.lastY) - gesture.startY;
      finishGesture(dx, dy, false);
      if (suppressClickRef.current) {
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 120);
      }
    };

    const onTouchCancel = (e: TouchEvent) => {
      if (gesture.multiTouch) {
        if (e.touches.length === 0) {
          gesture.multiTouch = false;
        }
        gesture.active = false;
        gesture.mode = 'none';
        suppressClickRef.current = false;
        setSnapBack(true);
        setDragOffsetX(0);
        return;
      }
      if (gesture.active && gesture.mode === 'touch') {
        const dx = gesture.lastX - gesture.startX;
        const dy = gesture.lastY - gesture.startY;
        gesture.active = false;
        gesture.mode = 'none';
        finishGesture(dx, dy, true);
        if (suppressClickRef.current) {
          window.setTimeout(() => {
            suppressClickRef.current = false;
          }, 120);
        }
        return;
      }
      gesture.active = false;
      gesture.mode = 'none';
      suppressClickRef.current = false;
      setSnapBack(true);
      setDragOffsetX(0);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || e.button !== 0 || !canStartSwipe(e.target)) return;
      gesture.active = true;
      gesture.mode = 'pointer';
      gesture.pointerId = e.pointerId;
      gesture.startX = e.clientX;
      gesture.startY = e.clientY;
      gesture.lastX = e.clientX;
      gesture.lastY = e.clientY;
      gesture.startTime = Date.now();
      gesture.locked = 'none';
      suppressClickRef.current = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!gesture.active || gesture.mode !== 'pointer' || e.pointerId !== gesture.pointerId) return;
      const dx = e.clientX - gesture.startX;
      const dy = e.clientY - gesture.startY;
      gesture.lastX = e.clientX;
      gesture.lastY = e.clientY;
      gesture.locked = updateSwipeLock(gesture.locked, dx, dy);

      if (gesture.locked === 'horizontal') {
        if (Math.abs(dx) > 18) {
          suppressClickRef.current = true;
          window.getSelection()?.removeAllRanges();
        }
        applyDrag(dx);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!gesture.active || gesture.mode !== 'pointer' || e.pointerId !== gesture.pointerId) return;
      gesture.active = false;
      gesture.mode = 'none';
      const dx = e.clientX - gesture.startX;
      const dy = e.clientY - gesture.startY;
      finishGesture(dx, dy, false);
      if (suppressClickRef.current) {
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 80);
      }
    };

    const onPointerCancel = (e: PointerEvent) => {
      if (!gesture.active || gesture.mode !== 'pointer' || e.pointerId !== gesture.pointerId) return;
      gesture.active = false;
      gesture.mode = 'none';
      suppressClickRef.current = false;
      setSnapBack(true);
      setDragOffsetX(0);
    };

    const onDragStart = (e: DragEvent) => {
      if (gesture.active && gesture.mode === 'pointer') {
        e.preventDefault();
      }
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', onTouchCancel, { passive: true });
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('dragstart', onDragStart);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchCancel);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('dragstart', onDragStart);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
    };
  }, [loaded]);

  const getLocalIsoDate = () => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const todayLocalDate = getLocalIsoDate();
  const preferredTradition = settings.baseInterpretationSystem as TraditionId;

  const todayDailyReadings = useMemo(
    () =>
      readings.filter(
        (r) => r.kind === 'daily' && (r.localDate ?? r.createdAt.slice(0, 10)) === todayLocalDate
      ),
    [readings, todayLocalDate]
  );

  const todayDailyReading = useMemo(
    () =>
      todayDailyReadings.find((r) => !r.dailyCategory || r.dailyCategory === 'general') ??
      todayDailyReadings[0],
    [todayDailyReadings]
  );

  const activeBackgroundKey = resolveActiveScreenKey(subRoute, activeTab);

  return (
    <div className="relative flex min-h-screen flex-col bg-[#101321] text-[#F5F1F5]">
      <ScreenBackdrop screenKey={activeBackgroundKey} />

      {!loaded ? (
        <div className="relative z-10 flex min-h-screen flex-1 items-center justify-center text-[#D2B982]">
          <span className="font-display text-2xl tracking-widest">ARCANA</span>
        </div>
      ) : (
        <>
          <Navigation
            activeTab={activeTab}
            onSelectTab={selectMainTab}
            onOpenDaily={() => openSubRoute('daily')}
            locale={settings.locale}
            onToggleLocale={handleToggleLocale}
            isSoundOn={isSoundOn}
            onToggleSound={toggleSound}
            isOnline={isOnline}
          />

          <main
        ref={swipeAreaRef}
        onClickCapture={(e) => {
          if (suppressClickRef.current) {
            e.preventDefault();
            e.stopPropagation();
            suppressClickRef.current = false;
          }
        }}
        className="relative z-10 w-full flex-1 overflow-x-clip touch-pan-y overscroll-x-none"
      >
        <div className="mx-auto max-w-6xl px-4 pt-5 pb-28 sm:px-8 sm:pt-9 md:px-12 md:pt-10 md:pb-16">
          {storageError && (
            <div
              role="alert"
              className="mb-5 flex items-center justify-between gap-4 rounded-xl border border-[#B8A6A0]/50 bg-[#222438] px-4 py-3 text-sm text-[#F5F1F5]"
            >
              <span>{storageError}</span>
              <button
                type="button"
                onClick={() => setStorageError(null)}
                className="shrink-0 rounded-lg border border-[#77718D]/40 px-3 py-1 text-xs font-medium text-[#D2B982] hover:border-[#D2B982]"
              >
                {UI_COPY[settings.locale].common.close}
              </button>
            </div>
          )}
          <div
            style={{
              transform: dragOffsetX !== 0 ? `translate3d(${dragOffsetX}px, 0, 0)` : undefined,
              opacity: dragOffsetX !== 0 ? Math.max(0.72, 1 - Math.abs(dragOffsetX) / 220) : undefined,
              transition: snapBack ? 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease-out' : 'none',
            }}
          >
          <div
            key={`${subRoute}:${activeTab}`}
            className={
              transitionDir === 'right'
                ? 'animate-view-right'
                : transitionDir === 'left'
                  ? 'animate-view-left'
                  : 'animate-view-up'
            }
          >
            {subRoute === 'none' && activeTab === 'home' ? (
              <HomeView
                locale={settings.locale}
                displayName={settings.displayName}
                readings={readings}
                todayDailyReading={todayDailyReading}
                onOpenDaily={() => openSubRoute('daily')}
                onOpenCatalog={() => selectMainTab('spreads')}
                onOpenSolar={() => openSubRoute('solar')}
                onOpenEncyclopedia={() => openSubRoute('encyclopedia')}
                onOpenReadingDetail={(reading) => {
                  setSelectedHistoryReading(reading);
                  selectMainTab('history');
                }}
                onOpenHistory={() => selectMainTab('history')}
              />
            ) : (
              <LazyViewBoundary
                locale={settings.locale}
                resetKey={`${subRoute}:${activeTab}`}
              >
                {subRoute === 'daily' ? (
                  <DailyView
                    locale={settings.locale}
                    allowReversed={settings.allowReversedCards}
                    preferredTradition={preferredTradition}
                    interpretationConfig={interpretationConfig}
                    localDate={todayLocalDate}
                    todayReadings={todayDailyReadings}
                    syncEnabled={settings.syncEnabled}
                    onSaveReading={handleSaveReading}
                    onBack={closeSubRoute}
                  />
                ) : subRoute === 'solar' ? (
                  <SolarView
                    locale={settings.locale}
                    settings={settings}
                    preferredTradition={preferredTradition}
                    interpretationConfig={interpretationConfig}
                    onUpdateSettings={handleUpdateSettings}
                    onSaveReading={handleSaveReading}
                    onBack={closeSubRoute}
                  />
                ) : subRoute === 'encyclopedia' ? (
                  <EncyclopediaView
                    locale={settings.locale}
                    settings={settings}
                    interpretationConfig={interpretationConfig}
                    onUpdateSettings={handleUpdateSettings}
                    onBack={closeSubRoute}
                  />
                ) : activeTab === 'spreads' ? (
                  <SpreadsView
                    locale={settings.locale}
                    allowReversed={settings.allowReversedCards}
                    preferredTradition={preferredTradition}
                    interpretationConfig={interpretationConfig}
                    syncEnabled={settings.syncEnabled}
                    onSaveReading={handleSaveReading}
                    onOpenEncyclopedia={() => openSubRoute('encyclopedia')}
                    onOpenSolar={() => openSubRoute('solar')}
                    onOpenHistory={() => selectMainTab('history')}
                  />
                ) : activeTab === 'shop' ? (
                  <ShopView locale={settings.locale} />
                ) : activeTab === 'history' ? (
                  <HistoryView
                    locale={settings.locale}
                    readings={readings}
                    selectedReading={selectedHistoryReading}
                    onSelectReading={setSelectedHistoryReading}
                    onUpdateReading={handleSaveReading}
                    onDeleteReading={handleDeleteReading}
                  />
                ) : (
                  <ProfileView
                    locale={settings.locale}
                    settings={settings}
                    pendingSyncCount={pendingSyncCount}
                    isSoundOn={isSoundOn}
                    onToggleSound={toggleSound}
                    onUpdateSettings={handleUpdateSettings}
                    onRefreshData={refreshData}
                    onWipeAllData={handleWipeAllData}
                  />
                )}
              </LazyViewBoundary>
            )}
          </div>
        </div>
        </div>
      </main>
        </>
      )}
    </div>
  );
}

export default App;

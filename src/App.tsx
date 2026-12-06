import { useCallback, useEffect, useMemo, useRef, useState, type TouchEvent } from 'react';
import { Navigation, type MainTab } from './components/Navigation';
import type { ReadingRecord, UserSettings } from './domain/types';
import {
  DEFAULT_SETTINGS,
  loadReadings,
  loadSettings,
  loadSyncQueueCount,
  saveSettings,
  softDeleteReading,
  upsertReading,
  wipeAllLocalData,
} from './infrastructure/storage';
import { HomeView } from './views/HomeView';
import { SpreadsView } from './views/SpreadsView';
import { DailyView } from './views/DailyView';
import { SolarView } from './views/SolarView';
import { EncyclopediaView } from './views/EncyclopediaView';
import { ShopView } from './views/ShopView';
import { HistoryView } from './views/HistoryView';
import { ProfileView } from './views/ProfileView';
import { useAmbientAudio } from './hooks/useAmbientAudio';

type SubRoute = 'none' | 'daily' | 'solar' | 'encyclopedia';
type TransitionDir = 'left' | 'right' | 'up';

const MAIN_TABS: MainTab[] = ['home', 'spreads', 'shop', 'history', 'profile'];

export function App() {
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [subRoute, setSubRoute] = useState<SubRoute>('none');
  const [transitionDir, setTransitionDir] = useState<TransitionDir>('up');
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [readings, setReadings] = useState<ReadingRecord[]>([]);
  const [selectedHistoryReading, setSelectedHistoryReading] = useState<ReadingRecord | null>(null);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [loaded, setLoaded] = useState(false);

  const touchRef = useRef<{
    startX: number;
    startY: number;
    locked: 'none' | 'horizontal' | 'vertical';
    active: boolean;
  }>({ startX: 0, startY: 0, locked: 'none', active: false });

  const refreshData = useCallback(async () => {
    const [loadedSettings, loadedReadings, queueCount] = await Promise.all([
      loadSettings(),
      loadReadings(),
      loadSyncQueueCount(),
    ]);
    setSettings(loadedSettings);
    setReadings(loadedReadings);
    setPendingSyncCount(queueCount);
    setLoaded(true);
  }, []);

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

  const handleUpdateSettings = useCallback(async (next: UserSettings) => {
    setSettings(next);
    await saveSettings(next);
  }, []);

  const handlePersistSoundEnabled = useCallback((enabled: boolean) => {
    setSettings((prev) => {
      const next = { ...prev, soundEnabled: enabled };
      void saveSettings(next);
      return next;
    });
  }, []);

  const { isSoundOn, toggleSound } = useAmbientAudio({
    soundEnabled: Boolean(settings.soundEnabled),
    onPersistSoundEnabled: handlePersistSoundEnabled,
  });

  const handleToggleLocale = async () => {
    const nextLocale = settings.locale === 'ru' ? 'uk' : 'ru';
    await handleUpdateSettings({ ...settings, locale: nextLocale });
  };

  const handleSaveReading = async (reading: ReadingRecord) => {
    await upsertReading(reading, settings.syncEnabled);
    await refreshData();
  };

  const handleDeleteReading = async (reading: ReadingRecord) => {
    await softDeleteReading(reading, settings.syncEnabled);
    await refreshData();
  };

  const handleWipeAllData = async () => {
    await wipeAllLocalData();
    setSelectedHistoryReading(null);
    await refreshData();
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
      window.scrollTo({ top: 0, behavior: 'smooth' });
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

  const handleTouchStart = (e: TouchEvent<HTMLElement>) => {
    if (subRoute !== 'none' || e.touches.length !== 1) return;
    if (typeof document !== 'undefined' && document.querySelector('[role="dialog"]')) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, [data-no-swipe="true"]')) return;

    const touch = e.touches[0];
    touchRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      locked: 'none',
      active: true,
    };
  };

  const handleTouchMove = (e: TouchEvent<HTMLElement>) => {
    const state = touchRef.current;
    if (!state.active || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const dx = touch.clientX - state.startX;
    const dy = touch.clientY - state.startY;

    if (state.locked === 'none') {
      if (Math.abs(dy) > 12 && Math.abs(dy) >= Math.abs(dx)) {
        state.locked = 'vertical';
        return;
      }
      if (Math.abs(dx) > 16 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        state.locked = 'horizontal';
      }
    }

    if (state.locked === 'horizontal') {
      const currentIdx = MAIN_TABS.indexOf(activeTab);
      const atLeftEdge = currentIdx === 0 && dx > 0;
      const atRightEdge = currentIdx === MAIN_TABS.length - 1 && dx < 0;
      const factor = atLeftEdge || atRightEdge ? 0.12 : 0.28;
      const clamped = Math.max(-28, Math.min(28, dx * factor));
      setDragOffsetX(clamped);
    }
  };

  const handleTouchEnd = (e: TouchEvent<HTMLElement>) => {
    const state = touchRef.current;
    touchRef.current.active = false;
    setDragOffsetX(0);

    if (!state.active || state.locked !== 'horizontal' || subRoute !== 'none') return;
    const touch = e.changedTouches[0];
    if (!touch) return;

    const dx = touch.clientX - state.startX;
    const dy = touch.clientY - state.startY;
    if (Math.abs(dx) <= 52 || Math.abs(dx) <= Math.abs(dy) * 1.35) return;

    const currentIdx = MAIN_TABS.indexOf(activeTab);
    if (dx < 0 && currentIdx < MAIN_TABS.length - 1) {
      selectMainTab(MAIN_TABS[currentIdx + 1]);
    } else if (dx > 0 && currentIdx > 0) {
      selectMainTab(MAIN_TABS[currentIdx - 1]);
    }
  };

  const handleTouchCancel = () => {
    touchRef.current.active = false;
    setDragOffsetX(0);
  };

  const todayIsoDate = new Date().toISOString().slice(0, 10);
  const todayDailyReading = useMemo(
    () => readings.find((r) => r.kind === 'daily' && r.createdAt.slice(0, 10) === todayIsoDate),
    [readings, todayIsoDate]
  );

  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#171923] text-[#D2B982]">
        <span className="font-display text-2xl tracking-widest">ARCANA</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#171923] text-[#F5F1F5]">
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
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        className="mx-auto max-w-6xl touch-pan-y px-4 pt-6 pb-24 sm:px-6 md:pt-8 md:pb-14"
      >
        <div
          style={{
            transform: dragOffsetX !== 0 ? `translate3d(${dragOffsetX}px, 0, 0)` : undefined,
            transition: dragOffsetX === 0 ? 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none',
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
            {subRoute === 'daily' ? (
              <DailyView
                locale={settings.locale}
                allowReversed={settings.allowReversedCards}
                todayReading={todayDailyReading}
                syncEnabled={settings.syncEnabled}
                onSaveReading={handleSaveReading}
                onBack={closeSubRoute}
              />
            ) : subRoute === 'solar' ? (
              <SolarView
                locale={settings.locale}
                settings={settings}
                onUpdateSettings={handleUpdateSettings}
                onSaveReading={handleSaveReading}
                onBack={closeSubRoute}
              />
            ) : subRoute === 'encyclopedia' ? (
              <EncyclopediaView
                locale={settings.locale}
                onBack={closeSubRoute}
              />
            ) : activeTab === 'home' ? (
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
            ) : activeTab === 'spreads' ? (
              <SpreadsView
                locale={settings.locale}
                allowReversed={settings.allowReversedCards}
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
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;

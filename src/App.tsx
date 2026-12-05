import { useCallback, useEffect, useMemo, useState } from 'react';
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

type SubRoute = 'none' | 'daily' | 'solar' | 'encyclopedia';

export function App() {
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [subRoute, setSubRoute] = useState<SubRoute>('none');
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [readings, setReadings] = useState<ReadingRecord[]>([]);
  const [selectedHistoryReading, setSelectedHistoryReading] = useState<ReadingRecord | null>(null);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [loaded, setLoaded] = useState(false);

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

  const handleUpdateSettings = async (next: UserSettings) => {
    setSettings(next);
    await saveSettings(next);
  };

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

  const selectMainTab = (tab: MainTab) => {
    setActiveTab(tab);
    setSubRoute('none');
    if (tab !== 'history') {
      setSelectedHistoryReading(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
        onOpenDaily={() => setSubRoute('daily')}
        locale={settings.locale}
        onToggleLocale={handleToggleLocale}
        isOnline={isOnline}
      />

      <main className="mx-auto max-w-6xl px-4 pt-6 pb-24 sm:px-6 md:pt-8 md:pb-14">
        {subRoute === 'daily' ? (
          <DailyView
            locale={settings.locale}
            allowReversed={settings.allowReversedCards}
            todayReading={todayDailyReading}
            syncEnabled={settings.syncEnabled}
            onSaveReading={handleSaveReading}
            onBack={() => setSubRoute('none')}
          />
        ) : subRoute === 'solar' ? (
          <SolarView
            locale={settings.locale}
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onSaveReading={handleSaveReading}
            onBack={() => setSubRoute('none')}
          />
        ) : subRoute === 'encyclopedia' ? (
          <EncyclopediaView
            locale={settings.locale}
            onBack={() => setSubRoute('none')}
          />
        ) : activeTab === 'home' ? (
          <HomeView
            locale={settings.locale}
            displayName={settings.displayName}
            readings={readings}
            todayDailyReading={todayDailyReading}
            onOpenDaily={() => setSubRoute('daily')}
            onOpenCatalog={() => selectMainTab('spreads')}
            onOpenSolar={() => setSubRoute('solar')}
            onOpenEncyclopedia={() => setSubRoute('encyclopedia')}
            onOpenReadingDetail={(reading) => {
              setSelectedHistoryReading(reading);
              setActiveTab('history');
            }}
            onOpenHistory={() => selectMainTab('history')}
          />
        ) : activeTab === 'spreads' ? (
          <SpreadsView
            locale={settings.locale}
            allowReversed={settings.allowReversedCards}
            syncEnabled={settings.syncEnabled}
            onSaveReading={handleSaveReading}
            onOpenEncyclopedia={() => setSubRoute('encyclopedia')}
            onOpenSolar={() => setSubRoute('solar')}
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
            onUpdateSettings={handleUpdateSettings}
            onRefreshData={refreshData}
            onWipeAllData={handleWipeAllData}
          />
        )}
      </main>
    </div>
  );
}

export default App;

import React, { useRef, useState } from 'react';
import { Download, HardDrive, Trash2, Upload, Volume2, VolumeX } from 'lucide-react';
import type { Locale, UserSettings } from '../domain/types';
import type {
  AdditionalTraditionId,
  BaseInterpretationSystem,
  InterpretationSystemMode,
  InterpretationDisplayMode,
} from '../domain/types/knowledge';
import { sanitizeUserSettings } from '../domain/interpretationVisibility';
import { UI_COPY } from '../i18n/translations';
import {
  InterpretationSettingsPanel,
  useShowAdditionalTraditions,
} from '../components/InterpretationSettingsPanel';
import { Modal } from '../components/Modal';
import { PWAInstallButton } from '../components/PWAInstallButton';
import {
  exportAllLocalData,
  importLocalData,
  requestPersistentStorage,
  selectStandaloneTraditionSetting,
  toggleAdditionalTraditionSetting,
} from '../infrastructure/storage';

interface ProfileViewProps {
  locale: Locale;
  settings: UserSettings;
  pendingSyncCount: number;
  isSoundOn: boolean;
  onToggleSound: () => void;
  onUpdateSettings: (next: UserSettings) => Promise<void>;
  onRefreshData: () => Promise<void>;
  onWipeAllData: () => Promise<void>;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  locale,
  settings,
  pendingSyncCount,
  isSoundOn,
  onToggleSound,
  onUpdateSettings,
  onRefreshData,
  onWipeAllData,
}) => {
  const t = UI_COPY[locale];
  const copy = t.interpretationSystem;
  const showAdditionalTraditions = useShowAdditionalTraditions();
  const effectiveSettings = sanitizeUserSettings(settings, { showAdditionalTraditions });
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [persistMessage, setPersistMessage] = useState<string | null>(null);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [confirmWipeOpen, setConfirmWipeOpen] = useState(false);

  const handleToggleAdditional = (tradId: AdditionalTraditionId) => {
    // Toggling an additional tradition MUST NOT alter baseInterpretationSystem
    // and cleanly updates/resets standaloneTraditionId when a tradition is disabled
    onUpdateSettings(toggleAdditionalTraditionSetting(settings, tradId));
  };

  const handleSelectSystemMode = (mode: InterpretationSystemMode) => {
    const baseId: BaseInterpretationSystem = mode === 'rws' ? 'rws' : 'arcana_editorial';
    onUpdateSettings({
      ...settings,
      interpretationSystemMode: mode,
      baseInterpretationSystem: baseId,
      preferredTradition: baseId,
    });
  };

  const handleSelectDisplayMode = (mode: InterpretationDisplayMode) => {
    const fallbackStandalone =
      settings.standaloneTraditionId ?? settings.enabledAdditionalTraditions[0];
    onUpdateSettings({
      ...settings,
      interpretationDisplayMode: mode,
      standaloneTraditionId: fallbackStandalone,
    });
  };

  const handleSelectStandalone = (tradId: AdditionalTraditionId | undefined) => {
    onUpdateSettings(selectStandaloneTraditionSetting(settings, tradId));
  };

  const handleExportAll = async () => {
    const json = await exportAllLocalData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `arcana-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = await importLocalData(text);
      await onRefreshData();
      setImportMessage(
        `${t.profile.importSuccess}: ${t.profile.importImportedLabel}: ${result.importedCount}, ${t.profile.importSkippedLabel}: ${result.skippedCount}, ${t.profile.importFailedLabel}: ${result.failedCount}`
      );
    } catch {
      setImportMessage(t.profile.importError);
    } finally {
      e.target.value = '';
      setTimeout(() => setImportMessage(null), 5000);
    }
  };

  const handleRequestPersist = async () => {
    const result = await requestPersistentStorage();
    setPersistMessage(
      result === 'granted' ? t.profile.persistGranted : t.profile.persistDenied
    );
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#F5F1F5] sm:text-4xl">
          {t.profile.title}
        </h1>
        <p className="mt-2 text-sm text-[#C9C5D0]">{t.profile.subtitle}</p>
      </div>

      <PWAInstallButton locale={locale} variant="card" />

      {/* Language switcher */}
      <section className="rounded-2xl border border-[#77718D]/25 bg-[#222438] p-6">
        <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
          {t.profile.languageTitle}
        </h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onUpdateSettings({ ...settings, locale: 'ru' })}
            className={`min-h-[44px] rounded-xl border px-5 py-2.5 text-sm font-semibold transition-colors ${
              settings.locale === 'ru'
                ? 'border-[#D2B982] bg-[#D2B982] text-[#171923]'
                : 'border-[#77718D]/35 bg-[#303044] text-[#F5F1F5]'
            }`}
          >
            Русский (RU)
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings({ ...settings, locale: 'uk' })}
            className={`min-h-[44px] rounded-xl border px-5 py-2.5 text-sm font-semibold transition-colors ${
              settings.locale === 'uk'
                ? 'border-[#D2B982] bg-[#D2B982] text-[#171923]'
                : 'border-[#77718D]/35 bg-[#303044] text-[#F5F1F5]'
            }`}
          >
            Українська (UK)
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings({ ...settings, locale: 'en' })}
            className={`min-h-[44px] rounded-xl border px-5 py-2.5 text-sm font-semibold transition-colors ${
              settings.locale === 'en'
                ? 'border-[#D2B982] bg-[#D2B982] text-[#171923]'
                : 'border-[#77718D]/35 bg-[#303044] text-[#F5F1F5]'
            }`}
          >
            English (EN)
          </button>
        </div>
      </section>

      <InterpretationSettingsPanel
        locale={locale}
        config={effectiveSettings}
        scopeTitle={copy.appScopeTitle}
        scopeHint={copy.appScopeHint}
        standaloneSelectId="profile-standalone-select"
        onSelectSystemMode={handleSelectSystemMode}
        onSelectDisplayMode={handleSelectDisplayMode}
        onToggleAdditional={handleToggleAdditional}
        onSelectStandalone={handleSelectStandalone}
      />

      {/* Optional preferences */}
      <section className="space-y-4 rounded-2xl border border-[#77718D]/25 bg-[#222438] p-6">
        <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
          {t.profile.personalTitle}
        </h2>

        <div>
          <label htmlFor="profile-name" className="block text-xs font-medium text-[#C9C5D0]">
            {t.profile.nameLabel}
          </label>
          <input
            id="profile-name"
            type="text"
            value={settings.displayName}
            onChange={(e) => onUpdateSettings({ ...settings, displayName: e.target.value })}
            placeholder={t.profile.namePlaceholder}
            className="mt-1.5 w-full rounded-xl border border-[#77718D]/35 bg-[#171923] px-4 py-3 text-sm text-[#F5F1F5] placeholder-[#AAA5B8] focus:border-[#D2B982] focus:outline-none"
          />
        </div>

        <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#77718D]/20 bg-[#303044]/50 px-4 py-3">
          <span className="text-sm text-[#F5F1F5]">{t.profile.allowReversedLabel}</span>
          <input
            type="checkbox"
            checked={settings.allowReversedCards}
            onChange={(e) =>
              onUpdateSettings({ ...settings, allowReversedCards: e.target.checked })
            }
            className="h-5 w-5 accent-[#D2B982]"
          />
        </label>

        <button
          type="button"
          data-sound-toggle="true"
          onClick={onToggleSound}
          aria-pressed={isSoundOn}
          className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#77718D]/20 bg-[#303044]/50 px-4 py-3 text-left transition-colors hover:border-[#D2B982]/50"
        >
          <div className="min-w-0">
            <p className="text-sm text-[#F5F1F5]">{t.profile.ambientMusicLabel}</p>
            <p className="mt-0.5 text-xs text-[#C9C5D0]">{t.profile.ambientMusicHint}</p>
          </div>
          <span
            className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors ${
              isSoundOn
                ? 'border-[#D2B982]/70 bg-[#D2B982]/15 text-[#D2B982]'
                : 'border-[#77718D]/35 bg-[#171923] text-[#C9C5D0]'
            }`}
          >
            {isSoundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </span>
        </button>
      </section>

      {/* Honest Local Storage & Sync Queue */}
      <section className="space-y-4 rounded-2xl border border-[#77718D]/25 bg-[#222438] p-6">
        <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
          {t.profile.syncTitle}
        </h2>
        <p className="text-sm leading-relaxed text-[#C9C5D0]">{t.profile.syncExplanation}</p>

        <label className="flex min-h-[44px] cursor-pointer items-start justify-between gap-4 rounded-xl border border-[#77718D]/20 bg-[#303044]/50 px-4 py-3">
          <div>
            <p className="text-sm font-medium text-[#F5F1F5]">{t.profile.syncQueueLabel}</p>
            <p className="mt-0.5 text-xs text-[#C9C5D0]">{t.profile.syncQueueHint}</p>
          </div>
          <input
            type="checkbox"
            checked={settings.syncEnabled}
            onChange={(e) => onUpdateSettings({ ...settings, syncEnabled: e.target.checked })}
            className="mt-1 h-5 w-5 shrink-0 accent-[#D2B982]"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#77718D]/20 bg-[#171923]/60 px-4 py-3 text-xs text-[#C9C5D0]">
          <span>
            {t.profile.pendingCount}:{' '}
            <strong className="text-[#D2B982] tabular-nums">{pendingSyncCount}</strong>
          </span>
          <button
            type="button"
            onClick={handleRequestPersist}
            className="inline-flex min-h-[40px] items-center gap-1.5 font-medium text-[#D2B982] hover:underline"
          >
            <HardDrive className="h-3.5 w-3.5" />
            <span>{t.profile.persistStorageBtn}</span>
          </button>
        </div>
        {persistMessage && <p className="text-xs text-[#D2B982]">{persistMessage}</p>}
      </section>

      {/* Export, Import, Wipe */}
      <section className="space-y-4 rounded-2xl border border-[#77718D]/25 bg-[#222438] p-6">
        <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
          {t.profile.dataControlTitle}
        </h2>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportAll}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#D2B982] px-4 py-2.5 text-sm font-semibold text-[#171923]"
          >
            <Download className="h-4 w-4" />
            <span>{t.profile.exportAllBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#77718D]/35 bg-[#303044] px-4 py-2.5 text-sm font-medium text-[#F5F1F5] hover:border-[#D2B982]/60"
          >
            <Upload className="h-4 w-4 text-[#D2B982]" />
            <span>{t.profile.importBtn}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => setConfirmWipeOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#B8A6A0]/40 bg-[#171923] px-4 py-2.5 text-sm font-medium text-[#B8A6A0] hover:bg-[#B8A6A0]/15"
          >
            <Trash2 className="h-4 w-4" />
            <span>{t.profile.deleteAllBtn}</span>
          </button>
        </div>

        {importMessage && <p className="text-xs text-[#D2B982]">{importMessage}</p>}
      </section>

      {/* MVP scope & version info */}
      <section className="rounded-2xl border border-[#77718D]/20 bg-[#171923]/80 p-6">
        <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
          {t.profile.aboutTitle}
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-[#C9C5D0]">{t.profile.aboutText}</p>
      </section>

      <Modal
        open={confirmWipeOpen}
        title={t.profile.deleteAllConfirmTitle}
        onClose={() => setConfirmWipeOpen(false)}
      >
        <p className="text-sm leading-relaxed text-[#C9C5D0]">{t.profile.deleteAllConfirmDesc}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setConfirmWipeOpen(false)}
            className="min-h-[44px] rounded-xl border border-[#77718D]/35 bg-[#303044] px-4 py-2 text-sm font-medium text-[#F5F1F5]"
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            onClick={async () => {
              await onWipeAllData();
              setConfirmWipeOpen(false);
            }}
            className="min-h-[44px] rounded-xl bg-[#B8A6A0] px-4 py-2 text-sm font-semibold text-[#171923]"
          >
            {t.common.delete}
          </button>
        </div>
      </Modal>
    </div>
  );
};

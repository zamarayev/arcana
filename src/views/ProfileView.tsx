import React, { useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Download, HardDrive, Trash2, Upload, Volume2, VolumeX } from 'lucide-react';
import type { Locale, UserSettings } from '../domain/types';
import { getTraditionCoverage, getTraditions, resolveText } from '../adapters/knowledgeAdapter';
import type {
  AdditionalTraditionId,
  BaseInterpretationSystem,
  InterpretationDisplayMode,
} from '../domain/types/knowledge';
import { UI_COPY } from '../i18n/translations';
import { Modal } from '../components/Modal';
import {
  exportAllLocalData,
  importLocalData,
  requestPersistentStorage,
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
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const traditions = useMemo(() => getTraditions(), []);
  const baseTraditions = useMemo(
    () => traditions.filter((tr) => tr.role === 'base'),
    [traditions]
  );
  const additionalTraditions = useMemo(
    () => traditions.filter((tr) => tr.role === 'additional'),
    [traditions]
  );

  const coverageMap = useMemo(() => {
    return Object.fromEntries(
      traditions.map((tr) => [tr.id, getTraditionCoverage(tr.id)])
    );
  }, [traditions]);

  const [expandedInfo, setExpandedInfo] = useState<Record<string, boolean>>({});
  const [persistMessage, setPersistMessage] = useState<string | null>(null);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [confirmWipeOpen, setConfirmWipeOpen] = useState(false);

  const handleToggleAdditional = (tradId: AdditionalTraditionId) => {
    const exists = settings.enabledAdditionalTraditions.includes(tradId);
    const nextAdditional = exists
      ? settings.enabledAdditionalTraditions.filter((id) => id !== tradId)
      : [...settings.enabledAdditionalTraditions, tradId];

    // Toggling an additional tradition MUST NOT alter baseInterpretationSystem
    onUpdateSettings({
      ...settings,
      enabledAdditionalTraditions: nextAdditional,
      standaloneTraditionId:
        settings.standaloneTraditionId ?? (exists ? undefined : tradId),
    });
  };

  const handleSelectBaseSystem = (baseId: BaseInterpretationSystem) => {
    onUpdateSettings({
      ...settings,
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
      await importLocalData(text);
      await onRefreshData();
      setImportMessage(t.profile.importSuccess);
    } catch {
      setImportMessage(t.profile.importError);
    } finally {
      e.target.value = '';
      setTimeout(() => setImportMessage(null), 3500);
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

      {/* Block 1: Base Interpretation System (ARCANA vs Classic RWS) */}
      <section className="space-y-4 rounded-2xl border border-[#77718D]/25 bg-[#222438] p-6">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
            {copy.baseSystemTitle}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#C9C5D0]">{copy.baseSystemHint}</p>
        </div>

        <div className="space-y-3" role="radiogroup" aria-label={copy.baseSystemTitle}>
          {baseTraditions.map((tr) => {
            const baseId = tr.id as BaseInterpretationSystem;
            const selected = settings.baseInterpretationSystem === baseId;
            const cov = coverageMap[tr.id];
            const infoOpen = Boolean(expandedInfo[tr.id]);

            return (
              <div
                key={tr.id}
                className={`rounded-xl border p-4 transition-colors ${
                  selected
                    ? 'border-[#D2B982] bg-[#303044]/85'
                    : 'border-[#77718D]/25 bg-[#171923]/60'
                }`}
              >
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="radio"
                    name="base-interpretation-system"
                    checked={selected}
                    onChange={() => handleSelectBaseSystem(baseId)}
                    className="mt-1 h-4 w-4 shrink-0 accent-[#D2B982]"
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display text-lg font-semibold text-[#F5F1F5]">
                        {resolveText(tr.name, locale).text}
                      </span>
                      <span className="text-[11px] text-[#D2B982] tabular-nums">
                        {copy.coverageFull}: {cov.fullCount}
                        {cov.partialCount > 0 ? ` · ${copy.coveragePartial}: ${cov.partialCount}` : ''}{' '}
                        {copy.coverageOfTotal} {cov.totalCards}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#C9C5D0]">
                      {resolveText(tr.description, locale).text}
                    </p>
                  </div>
                </label>

                <div className="mt-2.5 pl-7">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedInfo((prev) => ({ ...prev, [tr.id]: !prev[tr.id] }))
                    }
                    className="inline-flex min-h-[32px] items-center gap-1 text-[11px] font-medium text-[#D2B982] hover:underline"
                  >
                    <span>{copy.limitationsHeading}</span>
                    {infoOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </button>
                  {infoOpen && (
                    <div className="mt-2 space-y-1.5 rounded-lg border border-[#77718D]/20 bg-[#171923]/65 p-3 text-[11px] leading-relaxed text-[#C9C5D0]">
                      <p>{resolveText(tr.differenceFromBase, locale).text}</p>
                      <p className="text-[#AAA5B8]">{resolveText(tr.limitations, locale).text}</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Block 2: Interpretation Display Mode */}
      <section className="space-y-4 rounded-2xl border border-[#77718D]/25 bg-[#222438] p-6">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
            {copy.displayModeTitle}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#C9C5D0]">{copy.displayModeHint}</p>
        </div>

        <div className="space-y-2.5" role="radiogroup" aria-label={copy.displayModeTitle}>
          {(
            [
              {
                id: 'primary',
                label: copy.modePrimaryLabel,
                desc: copy.modePrimaryDesc,
              },
              {
                id: 'comparison',
                label: copy.modeComparisonLabel,
                desc: copy.modeComparisonDesc,
              },
              {
                id: 'additional_only',
                label: copy.modeAdditionalOnlyLabel,
                desc: copy.modeAdditionalOnlyDesc,
              },
            ] as const
          ).map((modeOpt) => {
            const selected = settings.interpretationDisplayMode === modeOpt.id;
            return (
              <label
                key={modeOpt.id}
                className={`flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                  selected
                    ? 'border-[#D2B982] bg-[#303044]/85'
                    : 'border-[#77718D]/25 bg-[#171923]/60'
                }`}
              >
                <input
                  type="radio"
                  name="interpretation-display-mode"
                  checked={selected}
                  onChange={() => handleSelectDisplayMode(modeOpt.id)}
                  className="mt-1 h-4 w-4 shrink-0 accent-[#D2B982]"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#F5F1F5]">{modeOpt.label}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#C9C5D0]">{modeOpt.desc}</p>
                </div>
              </label>
            );
          })}
        </div>

        {settings.interpretationDisplayMode === 'additional_only' && (
          <div className="space-y-2 rounded-xl border border-[#D2B982]/30 bg-[#171923]/65 p-4">
            <label
              htmlFor="standalone-tradition-select"
              className="block text-xs font-semibold text-[#D2B982]"
            >
              {copy.standalonePickerLabel}
            </label>
            <select
              id="standalone-tradition-select"
              value={settings.standaloneTraditionId ?? ''}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  standaloneTraditionId: (e.target.value || undefined) as
                    | AdditionalTraditionId
                    | undefined,
                })
              }
              className="w-full rounded-xl border border-[#77718D]/35 bg-[#222438] px-3.5 py-2.5 text-sm text-[#F5F1F5] focus:border-[#D2B982] focus:outline-none"
            >
              <option value="">{copy.standalonePickerLabel}</option>
              {additionalTraditions.map((tr) => (
                <option key={tr.id} value={tr.id}>
                  {resolveText(tr.name, locale).text}
                </option>
              ))}
            </select>
          </div>
        )}
      </section>

      {/* Block 3: 6 Additional Traditions */}
      <section className="space-y-4 rounded-2xl border border-[#77718D]/25 bg-[#222438] p-6">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#F5F1F5]">
            {copy.additionalTraditionsTitle}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#C9C5D0]">
            {copy.additionalTraditionsHint}
          </p>
        </div>

        <div className="space-y-3">
          {additionalTraditions.map((tr) => {
            const addId = tr.id as AdditionalTraditionId;
            const checked = settings.enabledAdditionalTraditions.includes(addId);
            const cov = coverageMap[tr.id];
            const infoOpen = Boolean(expandedInfo[tr.id]);

            return (
              <div
                key={tr.id}
                className={`rounded-xl border p-4 transition-colors ${
                  checked
                    ? 'border-[#D2B982]/60 bg-[#303044]/75'
                    : 'border-[#77718D]/25 bg-[#171923]/60'
                }`}
              >
                <label className="flex min-h-[44px] cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => handleToggleAdditional(addId)}
                    className="mt-1 h-5 w-5 shrink-0 accent-[#D2B982]"
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#F5F1F5]">
                        {resolveText(tr.name, locale).text}
                      </span>
                      <span className="text-[11px] text-[#C9C5D0] tabular-nums">
                        {copy.coverageFull}: {cov.fullCount}
                        {cov.partialCount > 0 ? ` · ${copy.coveragePartial}: ${cov.partialCount}` : ''}{' '}
                        {copy.coverageOfTotal} {cov.totalCards}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#C9C5D0]">
                      {resolveText(tr.description, locale).text}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#AAA5B8]">
                      <span>
                        {tr.supportsReversed ? copy.supportsReversalsYes : copy.supportsReversalsNo}
                      </span>
                      {tr.isPsychologicalLens && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#D2B982]">{copy.jungianLensBadge}</span>
                        </>
                      )}
                    </div>
                  </div>
                </label>

                <div className="mt-2.5 pl-8">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedInfo((prev) => ({ ...prev, [tr.id]: !prev[tr.id] }))
                    }
                    className="inline-flex min-h-[32px] items-center gap-1 text-[11px] font-medium text-[#D2B982] hover:underline"
                  >
                    <span>{copy.differenceToggle}</span>
                    {infoOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </button>
                  {infoOpen && (
                    <div className="mt-2 space-y-1.5 rounded-lg border border-[#77718D]/20 bg-[#171923]/65 p-3 text-[11px] leading-relaxed text-[#C9C5D0]">
                      <p>{resolveText(tr.differenceFromBase, locale).text}</p>
                      <p className="text-[#AAA5B8]">{resolveText(tr.limitations, locale).text}</p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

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
            className="mt-1.5 w-full rounded-xl border border-[#77718D]/35 bg-[#171923] px-4 py-3 text-sm text-[#F5F1F5] placeholder-[#77718D] focus:border-[#D2B982] focus:outline-none"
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

import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Modal } from '../components/Modal';
import type { ReadingRecord } from './types';
import { HistoryView } from '../views/HistoryView';

const sampleReading: ReadingRecord = {
  id: 'reading-12345678',
  kind: 'daily',
  spreadId: 'daily-creativity',
  spreadVersion: '1.0.0',
  spreadName: {
    ru: 'Ежедневный быстрый расклад — Творчество',
    uk: 'Щоденний швидкий розклад — Творчість',
    en: 'Daily Quick Spread — Creativity',
  },
  dailyCategory: 'creativity',
  localDate: '2026-12-09',
  cards: [
    {
      positionId: 'pos-1',
      positionKey: 'focus',
      positionName: { ru: 'Фокус дня', uk: 'Фокус дня', en: 'Focus of the day' },
      positionDescription: { ru: '', uk: '', en: '' },
      cardId: 'major-00-fool',
      cardName: { ru: 'Шут', uk: 'Блазень', en: 'The Fool' },
      orientation: 'upright',
      revealOrder: 1,
      interpretationSnapshot: { ru: 'Свежий старт', uk: 'Свіжий старт', en: 'Fresh start' },
    },
  ],
  note: '',
  tags: ['daily', 'creativity'],
  isFavorite: false,
  createdAt: '2026-12-09T09:20:00.000Z',
  updatedAt: '2026-12-09T09:20:00.000Z',
  revision: 1,
  syncStatus: 'local-only',
};

describe('Modal top-of-viewport positioning and History list card delete action', () => {
  it('renders Modal aligned to the top of the viewport by default and skips output when closed', () => {
    const closedHtml = renderToStaticMarkup(
      React.createElement(Modal, {
        open: false,
        title: 'Удалить запись из истории?',
        onClose: () => undefined,
        children: React.createElement('p', null, 'Confirm'),
      })
    );
    expect(closedHtml).toBe('');

    const openHtml = renderToStaticMarkup(
      React.createElement(Modal, {
        open: true,
        title: 'Удалить запись из истории?',
        onClose: () => undefined,
        children: React.createElement('p', null, 'Confirm'),
      })
    );
    expect(openHtml).toContain('role="dialog"');
    expect(openHtml).toContain('fixed inset-0');
    expect(openHtml).toContain('data-modal-position="top"');
    expect(openHtml).toContain('backdrop-blur-sm items-start justify-center');
    expect(openHtml).not.toContain('backdrop-blur-sm items-center');
  });

  it('renders a Delete button directly on each History list card alongside Open without opening detail view', () => {
    const noop = async () => undefined;

    const ruHtml = renderToStaticMarkup(
      React.createElement(HistoryView, {
        locale: 'ru',
        readings: [sampleReading],
        selectedReading: null,
        onSelectReading: () => undefined,
        onUpdateReading: noop,
        onDeleteReading: noop,
      })
    );
    expect(ruHtml).toContain('Открыть');
    expect(ruHtml).toContain('Удалить');
    expect(ruHtml).toContain('aria-label="Удалить"');

    const ukHtml = renderToStaticMarkup(
      React.createElement(HistoryView, {
        locale: 'uk',
        readings: [sampleReading],
        selectedReading: null,
        onSelectReading: () => undefined,
        onUpdateReading: noop,
        onDeleteReading: noop,
      })
    );
    expect(ukHtml).toContain('Відкрити');
    expect(ukHtml).toContain('Видалити');
    expect(ukHtml).toContain('aria-label="Видалити"');
  });

  it('also keeps Delete button in History reading detail view', () => {
    const noop = async () => undefined;
    const detailHtml = renderToStaticMarkup(
      React.createElement(HistoryView, {
        locale: 'uk',
        readings: [sampleReading],
        selectedReading: sampleReading,
        onSelectReading: () => undefined,
        onUpdateReading: noop,
        onDeleteReading: noop,
      })
    );
    expect(detailHtml).toContain('Видалити');
    expect(detailHtml).toContain('Експорт JSON');
  });
});

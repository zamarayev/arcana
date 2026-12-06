import { describe, expect, it } from 'vitest';
import { ALL_CARDS, CARDS_BY_ID } from '../data/cards';
import { getCardInterpretation } from './deck';
import { synthesizeReading } from './synthesis';

describe('tarot-library-arcana integration', () => {
  it('loads all 78 cards and resolves both library IDs and legacy IDs', () => {
    expect(ALL_CARDS).toHaveLength(78);
    expect(CARDS_BY_ID['major-00-fool']?.name.ru).toBe('Шут (Дурак)');
    expect(CARDS_BY_ID['major-0']?.id).toBe('major-00-fool');
    expect(CARDS_BY_ID['pentacles-king']?.id).toBe('pentacles-14-king');
    expect(CARDS_BY_ID['pentacles-14-king']?.element.uk).toBe('Земля');
  });

  it('uses upright and reversed library blocks with matching RU/UK localization', () => {
    const magician = CARDS_BY_ID['major-01-magician'];
    const upright = getCardInterpretation(magician, 'upright', 'career_resource');
    const reversed = getCardInterpretation(magician, 'reversed', 'love_self');

    expect(upright.ru).toContain(magician.uprightDetails.general.ru);
    expect(upright.ru).toContain(magician.uprightDetails.career.ru);
    expect(upright.ru).toContain(magician.uprightDetails.advice.ru);
    expect(upright.uk).toContain(magician.uprightDetails.general.uk);
    expect(upright.uk).toContain(magician.uprightDetails.advice.uk);

    expect(reversed.ru).toContain(magician.reversedDetails.general.ru);
    expect(reversed.ru).toContain(magician.reversedDetails.love.ru);
    expect(reversed.ru).toContain(magician.reversedDetails.warning.ru);
    expect(reversed.uk).toContain(magician.reversedDetails.warning.uk);
  });

  it('detects keyCombinations and applies synthesisRules for multi-card spreads', () => {
    const synthesis = synthesizeReading([
      { cardId: 'major-00-fool', orientation: 'upright', revealOrder: 1 },
      { cardId: 'major-01-magician', orientation: 'reversed', revealOrder: 2 },
      { cardId: 'pentacles-01-ace', orientation: 'upright', revealOrder: 3 },
    ]);

    expect(synthesis).toBeDefined();
    expect(synthesis?.keyCombinations).toHaveLength(1);
    expect(synthesis?.keyCombinations[0].theme.ru).toBe('Смелый старт с ресурсами');
    expect(synthesis?.keyCombinations[0].theme.uk).toBe('Сміливий старт із ресурсами');

    expect(synthesis?.arcanaRule.kind).toBe('major + minor');
    expect(synthesis?.arcanaRule.majorCount).toBe(2);
    expect(synthesis?.arcanaRule.minorCount).toBe(1);

    expect(synthesis?.elementInteractions.some((e) => e.synergy === 'tension')).toBe(true);
    expect(synthesis?.orientationInteractions.map((o) => o.pair)).toEqual([
      'upright + reversed',
      'reversed + upright',
    ]);
    expect(synthesis?.summary.ru).toContain('Смелый старт с ресурсами');
    expect(synthesis?.summary.uk).toContain('Сміливий старт із ресурсами');
  });

  it('handles legacy card IDs inside keyCombinations synthesis', () => {
    const synthesis = synthesizeReading([
      { cardId: 'major-19', orientation: 'upright', revealOrder: 1 },
      { cardId: 'major-21', orientation: 'upright', revealOrder: 2 },
    ]);

    expect(synthesis?.keyCombinations[0].theme.ru).toBe('Абсолютный триумф');
    expect(synthesis?.arcanaRule.kind).toBe('major + major');
    expect(synthesis?.orientationInteractions[0].pair).toBe('upright + upright');
  });
});

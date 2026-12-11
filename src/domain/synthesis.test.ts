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

  it('provides genuine EN translations on legacy combinations and matches curated v4.2 combinations with provenance', () => {
    const legacyEnSynthesis = synthesizeReading(
      [
        { cardId: 'major-00-fool', orientation: 'upright', revealOrder: 1 },
        { cardId: 'major-01-magician', orientation: 'upright', revealOrder: 2 },
      ],
      { traditionId: 'arcana_editorial' }
    );
    expect(legacyEnSynthesis?.keyCombinations[0].theme.en).toBe('Bold Start with Full Resources');
    expect(legacyEnSynthesis?.keyCombinations[0].provenance?.sourceRefs).toContain('src-arcana-library-v1');

    const v42ComboSynthesis = synthesizeReading(
      [
        { cardId: 'major-00-fool', orientation: 'upright', revealOrder: 1 },
        { cardId: 'major-11-justice', orientation: 'upright', revealOrder: 2 },
      ],
      { traditionId: 'rws', contextKey: 'choices' }
    );
    expect(v42ComboSynthesis?.keyCombinations).toHaveLength(1);
    const combo = v42ComboSynthesis!.keyCombinations[0];
    expect(combo.ruleId).toBe('combo-v42-01-fool-justice');
    expect(combo.interactionType).toBe('compensation');
    expect(combo.provenance?.sourceRefs).toContain('src-crowley-thoth-1944');
    expect(combo.meaning.en?.length).toBeGreaterThan(20);
  });

  it('triggers v4.2 dynamic AST rules (court presence, single-suit concentration, four-element wholeness)', () => {
    const courtAndSuitSynthesis = synthesizeReading(
      [
        { cardId: 'wands-11-page', orientation: 'upright', revealOrder: 1 },
        { cardId: 'wands-13-queen', orientation: 'upright', revealOrder: 2 },
        { cardId: 'wands-03-three', orientation: 'upright', revealOrder: 3 },
      ],
      { traditionId: 'arcana_editorial' }
    );
    const courtAndSuitIds = courtAndSuitSynthesis?.dynamicInsights?.map((d) => d.ruleId) ?? [];
    expect(courtAndSuitIds).toContain('rule-court-presence');
    expect(courtAndSuitIds).toContain('rule-suit-concentration');

    const wholenessSynthesis = synthesizeReading(
      [
        { cardId: 'wands-01-ace', orientation: 'upright', revealOrder: 1 },
        { cardId: 'cups-02-two', orientation: 'upright', revealOrder: 2 },
        { cardId: 'swords-03-three', orientation: 'upright', revealOrder: 3 },
        { cardId: 'pentacles-04-four', orientation: 'upright', revealOrder: 4 },
      ],
      { traditionId: 'rws' }
    );
    const wholenessIds = wholenessSynthesis?.dynamicInsights?.map((d) => d.ruleId) ?? [];
    expect(wholenessIds).toContain('rule-four-elements-wholeness');
  });
});


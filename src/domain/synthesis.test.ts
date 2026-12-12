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

    const leakedThothInRws = synthesizeReading(
      [
        { cardId: 'major-00-fool', orientation: 'upright', revealOrder: 1 },
        { cardId: 'major-11-justice', orientation: 'upright', revealOrder: 2 },
      ],
      { traditionId: 'rws', contextKey: 'choices' }
    );
    expect(leakedThothInRws?.keyCombinations).toHaveLength(0);

    const v42ComboSynthesis = synthesizeReading(
      [
        { cardId: 'major-02-high-priestess', orientation: 'upright', revealOrder: 1 },
        { cardId: 'major-05-hierophant', orientation: 'upright', revealOrder: 2 },
      ],
      { traditionId: 'rws', contextKey: 'choices' }
    );
    expect(v42ComboSynthesis?.keyCombinations).toHaveLength(1);
    const combo = v42ComboSynthesis!.keyCombinations[0];
    expect(combo.ruleId).toBe('combo-v42-03-priestess-hierophant');
    expect(combo.interactionType).toBe('contradiction');
    expect(combo.provenance?.sourceRefs).toContain('src-waite-1910');
    expect(combo.provenance?.sourceRefs).not.toContain('src-crowley-thoth-1944');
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

import { getCard } from '../adapters/knowledgeAdapter';
import { SYNTHESIS_RULES_V4 } from '../data/knowledge/synthesisRules';
import { evaluateSynthesisRules } from '../engine/synthesis/astSynthesis';

function evalCuratedComboIds(
  cardIds: [string, string],
  traditionId: Parameters<typeof evaluateSynthesisRules>[1]['traditionId'],
  contextKey: Parameters<typeof evaluateSynthesisRules>[1]['contextKey'] = 'general'
) {
  const items = cardIds.map((id, idx) => ({
    card: getCard(id)!,
    orientation: 'upright' as const,
    revealOrder: idx + 1,
  }));
  return evaluateSynthesisRules(SYNTHESIS_RULES_V4, {
    items,
    traditionId,
    contextKey,
  }).filter((r) => r.kind === 'curated_combination');
}

describe('tradition & context isolation in card combinations', () => {
  it('excludes Thoth-specific combinations from RWS while keeping them in Thoth', () => {
    const thothPairs: Array<{ cards: [string, string]; ctx: Parameters<typeof evaluateSynthesisRules>[1]['contextKey']; expectedId: string }> = [
      { cards: ['major-00-fool', 'major-11-justice'], ctx: 'choices', expectedId: 'combo-v42-01-fool-justice' },
      { cards: ['major-06-lovers', 'major-14-temperance'], ctx: 'love', expectedId: 'combo-v42-06-lovers-temperance' },
      { cards: ['wands-02-two', 'wands-03-three'], ctx: 'career', expectedId: 'combo-v42-41-twowands-threewands' },
      { cards: ['wands-12-knight', 'cups-12-knight'], ctx: 'love', expectedId: 'combo-v42-45-knightwands-knightcups' },
    ];

    for (const pair of thothPairs) {
      const rwsSynth = synthesizeReading(
        pair.cards.map((cardId, i) => ({ cardId, orientation: 'upright', revealOrder: i + 1 })),
        { traditionId: 'rws', contextKey: pair.ctx }
      );
      expect(rwsSynth?.keyCombinations.some((c) => c.ruleId === pair.expectedId)).toBe(false);
      expect(
        rwsSynth?.keyCombinations.some((c) => c.provenance?.sourceRefs.includes('src-crowley-thoth-1944'))
      ).toBe(false);

      const thothRules = evalCuratedComboIds(pair.cards, 'thoth', pair.ctx);
      expect(thothRules.map((r) => r.id)).toContain(pair.expectedId);
    }
  });

  it('excludes Etteilla-specific combination from RWS and Marseille while keeping it in Etteilla', () => {
    const rwsRules = evalCuratedComboIds(['major-12-hanged-man', 'major-19-sun'], 'rws', 'choices');
    const marseilleRules = evalCuratedComboIds(
      ['major-12-hanged-man', 'major-19-sun'],
      'marseille',
      'choices'
    );
    const etteillaRules = evalCuratedComboIds(
      ['major-12-hanged-man', 'major-19-sun'],
      'etteilla',
      'choices'
    );

    expect(rwsRules.map((r) => r.id)).not.toContain('combo-v42-59-hangedman-sun-etteilla');
    expect(marseilleRules.map((r) => r.id)).not.toContain('combo-v42-59-hangedman-sun-etteilla');
    expect(etteillaRules.map((r) => r.id)).toContain('combo-v42-59-hangedman-sun-etteilla');
    const etteillaRule = etteillaRules.find((r) => r.id === 'combo-v42-59-hangedman-sun-etteilla')!;
    expect(etteillaRule.explanation.translations.ru?.text).not.toMatch(/RWS|Марсел/i);
    expect(etteillaRule.explanation.translations.en?.text).not.toMatch(/RWS|Marseille/i);
  });

  it('excludes Jungian-sourced combinations from historical RWS while allowing ARCANA Editorial & Jungian Lens', () => {
    const jungPairs: Array<{ cards: [string, string]; ctx: Parameters<typeof evaluateSynthesisRules>[1]['contextKey']; id: string; editorialAllowed: boolean }> = [
      { cards: ['major-04-emperor', 'major-08-strength'], ctx: 'career', id: 'combo-v42-04-emperor-strength', editorialAllowed: true },
      { cards: ['major-05-hierophant', 'major-15-devil'], ctx: 'self_discovery', id: 'combo-v42-05-hierophant-devil', editorialAllowed: false },
      { cards: ['major-09-hermit', 'major-15-devil'], ctx: 'self_discovery', id: 'combo-v42-08-hermit-devil', editorialAllowed: false },
      { cards: ['cups-07-seven', 'major-18-moon'], ctx: 'self_discovery', id: 'combo-v42-49-sevencups-moon', editorialAllowed: false },
    ];

    for (const pair of jungPairs) {
      const rwsSynth = synthesizeReading(
        pair.cards.map((cardId, i) => ({ cardId, orientation: 'upright', revealOrder: i + 1 })),
        { traditionId: 'rws', contextKey: pair.ctx }
      );
      expect(rwsSynth?.keyCombinations.some((c) => c.ruleId === pair.id)).toBe(false);
      expect(
        rwsSynth?.keyCombinations.some((c) => c.provenance?.sourceRefs.includes('src-jung-1959'))
      ).toBe(false);

      const jungRules = evalCuratedComboIds(pair.cards, 'jungian_lens', pair.ctx);
      expect(jungRules.map((r) => r.id)).toContain(pair.id);

      const editorialSynth = synthesizeReading(
        pair.cards.map((cardId, i) => ({ cardId, orientation: 'upright', revealOrder: i + 1 })),
        { traditionId: 'arcana_editorial', contextKey: pair.ctx }
      );
      expect(editorialSynth?.keyCombinations.some((c) => c.ruleId === pair.id)).toBe(pair.editorialAllowed);
    }
  });

  it('filters rules by both tradition and context before returning results and keeps ARCANA legacy combos out of non-base traditions', () => {
    // Context isolation: Fool + Justice in Thoth matches 'choices', not 'finance'
    expect(evalCuratedComboIds(['major-00-fool', 'major-11-justice'], 'thoth', 'choices').map((r) => r.id)).toContain(
      'combo-v42-01-fool-justice'
    );
    expect(evalCuratedComboIds(['major-00-fool', 'major-11-justice'], 'thoth', 'finance')).toHaveLength(0);

    // Context isolation: Priestess + Hierophant in RWS matches 'choices', not 'finance'
    expect(evalCuratedComboIds(['major-02-high-priestess', 'major-05-hierophant'], 'rws', 'choices').map((r) => r.id)).toContain(
      'combo-v42-03-priestess-hierophant'
    );
    expect(evalCuratedComboIds(['major-02-high-priestess', 'major-05-hierophant'], 'rws', 'finance')).toHaveLength(0);

    // French Occult Alpha-Omega isolated from Marseille, Thoth, RWS, ARCANA Editorial
    expect(evalCuratedComboIds(['major-01-magician', 'major-21-world'], 'french_occult', 'general').map((r) => r.id)).toContain(
      'combo-v42-60-magician-world-french'
    );
    for (const otherTrad of ['marseille', 'thoth', 'rws', 'arcana_editorial'] as const) {
      expect(evalCuratedComboIds(['major-01-magician', 'major-21-world'], otherTrad, 'general')).toHaveLength(0);
    }

    // Legacy ARCANA combos (rule-combo-1: Fool + Magician) stay scoped to arcana_editorial & rws only
    expect(evalCuratedComboIds(['major-00-fool', 'major-01-magician'], 'arcana_editorial', 'general').map((r) => r.id)).toContain(
      'rule-combo-1'
    );
    for (const nonBase of ['thoth', 'etteilla', 'marseille', 'french_occult', 'golden_dawn', 'jungian_lens'] as const) {
      expect(evalCuratedComboIds(['major-00-fool', 'major-01-magician'], nonBase, 'general').map((r) => r.id)).not.toContain(
        'rule-combo-1'
      );
    }
  });

  it('audits all 60 v4.2 curated combinations for card validity, duplicate pairs, AST reachability, and zero cross-tradition leakage', async () => {
    const { V42_COMBINATION_RECORDS, CARDS_V4_BY_ID, TRADITIONS } = await import(
      '../data/knowledge'
    );
    const { isSynthesisSupportedForTradition } = await import('./synthesis');

    expect(V42_COMBINATION_RECORDS).toHaveLength(60);
    const curatedRules = SYNTHESIS_RULES_V4.filter((r) => r.kind === 'curated_combination');
    expect(curatedRules).toHaveLength(76); // 16 legacy + 60 v4.2

    const allTraditionIds = TRADITIONS.map((t) => t.id);
    const seenPairByTradition = new Set<string>();
    const lexicalGuards: Array<{ re: RegExp; allowed: (typeof allTraditionIds)[number] }> = [
      { re: /\b(Thoth|Crowley|Adjustment|Lust|Aeon|Universe|Disks)\b|Таро Тота|Кроул[иі]/i, allowed: 'thoth' },
      { re: /\bEtteilla\b|[ЭЕ]ттейл/i, allowed: 'etteilla' },
      { re: /\bMarseille\b|Марсел/i, allowed: 'marseille' },
      { re: /\b(Golden Dawn|Regardie|Book T)\b|Золота[я] Зар|Золота Зор|Регард[иі]/i, allowed: 'golden_dawn' },
      { re: /\b(French Occult|Papus)\b|Французск|Французьк|Леви|Леві|Папюс/i, allowed: 'french_occult' },
      { re: /\b(Jung|individuation)\b|Юнг|индивидуаци|індивідуаці/i, allowed: 'jungian_lens' },
      { re: /\b(Waite|RWS|Rider)\b|Уэйт|Вейт/i, allowed: 'rws' },
    ];

    for (const rec of V42_COMBINATION_RECORDS) {
      expect(rec.cardA).not.toBe(rec.cardB);
      expect(CARDS_V4_BY_ID[rec.cardA]).toBeDefined();
      expect(CARDS_V4_BY_ID[rec.cardB]).toBeDefined();
      expect(rec.contexts.length).toBeGreaterThan(0);
      expect(rec.traditionIds.length).toBeGreaterThan(0);
      expect(rec.provenance.sourceRefs.length).toBeGreaterThan(0);

      for (const tid of rec.traditionIds) {
        const dedupeKey = `${tid}::${[rec.cardA, rec.cardB].sort().join('+')}`;
        expect(seenPairByTradition.has(dedupeKey)).toBe(false);
        seenPairByTradition.add(dedupeKey);
      }

      if (rec.traditionIds.includes('rws')) {
        expect(rec.provenance.sourceRefs).not.toContain('src-crowley-thoth-1944');
        expect(rec.provenance.sourceRefs).not.toContain('src-etteilla-1783');
        expect(rec.provenance.sourceRefs).not.toContain('src-levi-1854');
        expect(rec.provenance.sourceRefs).not.toContain('src-papus-1892');
        expect(rec.provenance.sourceRefs).not.toContain('src-jung-1959');
        expect(rec.provenance.sourceRefs).not.toContain('src-jung-archetypes');
      }

      const fullText = [rec.interpretation.ru, rec.interpretation.uk, rec.interpretation.en].join(' ');
      for (const guard of lexicalGuards) {
        if (guard.re.test(fullText)) {
          expect(rec.traditionIds).toContain(guard.allowed);
        }
      }

      const primaryCtx = rec.contexts[0];
      for (const tid of allTraditionIds) {
        const matchedIds = evalCuratedComboIds([rec.cardA, rec.cardB], tid, primaryCtx).map((r) => r.id);
        if (rec.traditionIds.includes(tid)) {
          expect(matchedIds).toContain(rec.id);
        } else {
          expect(matchedIds).not.toContain(rec.id);
        }
      }
    }

    // Current scope gate remains explicit (pending owner decision for additional traditions)
    expect(isSynthesisSupportedForTradition('arcana_editorial')).toBe(true);
    expect(isSynthesisSupportedForTradition('rws')).toBe(true);
    for (const addTid of [
      'thoth',
      'etteilla',
      'golden_dawn',
      'marseille',
      'french_occult',
      'jungian_lens',
    ] as const) {
      expect(isSynthesisSupportedForTradition(addTid)).toBe(false);
    }
  });
});

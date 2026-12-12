import type {
  InterpretationContextKey,
  SynthesisAstField,
  SynthesisAstNode,
  SynthesisAstOperator,
  SynthesisRule,
  TarotCardV4,
  TraditionId,
} from '../../domain/types/knowledge';

export const ALLOWED_AST_OPERATORS: ReadonlySet<SynthesisAstOperator> = new Set([
  'and',
  'or',
  'not',
  'eq',
  'neq',
  'gte',
  'lte',
  'gt',
  'lt',
  'in',
  'contains_card',
  'has_pair',
]);

export const ALLOWED_AST_FIELDS: ReadonlySet<SynthesisAstField> = new Set([
  'cardCount',
  'majorCount',
  'minorCount',
  'reversedCount',
  'uprightCount',
  'fireCount',
  'waterCount',
  'airCount',
  'earthCount',
  'missingElementCount',
  'courtCount',
  'repeatedRankMax',
  'hasSequentialNumbers',
  'context',
  'traditionId',
  'cards',
  'suitsPresentCount',
]);

export const MAX_AST_DEPTH = 5;
export const MAX_AST_NODES = 25;

export interface AstValidationResult {
  valid: boolean;
  errors: string[];
  depth: number;
  nodeCount: number;
}

export function validateAstNode(node: SynthesisAstNode): AstValidationResult {
  const errors: string[] = [];
  let nodeCount = 0;
  let maxDepth = 0;

  function walk(current: unknown, depth: number): void {
    maxDepth = Math.max(maxDepth, depth);
    nodeCount += 1;

    if (depth > MAX_AST_DEPTH) {
      errors.push(`AST depth ${depth} exceeds max allowed depth ${MAX_AST_DEPTH}`);
      return;
    }
    if (nodeCount > MAX_AST_NODES) {
      errors.push(`AST node count exceeds max allowed ${MAX_AST_NODES}`);
      return;
    }

    if (!current || typeof current !== 'object') {
      errors.push('AST node must be a non-null object');
      return;
    }

    const record = current as Record<string, unknown>;
    const op = record.op;
    if (typeof op !== 'string' || !ALLOWED_AST_OPERATORS.has(op as SynthesisAstOperator)) {
      errors.push(`Disallowed or missing AST operator: ${String(op)}`);
      return;
    }

    if (op === 'and' || op === 'or') {
      if (!Array.isArray(record.args) || record.args.length === 0) {
        errors.push(`Operator "${op}" requires non-empty args array`);
        return;
      }
      for (const child of record.args) {
        walk(child, depth + 1);
      }
      return;
    }

    if (op === 'not') {
      if (!record.arg) {
        errors.push('Operator "not" requires "arg" node');
        return;
      }
      walk(record.arg, depth + 1);
      return;
    }

    if (op === 'contains_card') {
      if (typeof record.cardId !== 'string' || record.cardId.trim().length === 0) {
        errors.push('Operator "contains_card" requires non-empty cardId string');
      }
      return;
    }

    if (op === 'has_pair') {
      if (
        typeof record.cardA !== 'string' ||
        record.cardA.trim().length === 0 ||
        typeof record.cardB !== 'string' ||
        record.cardB.trim().length === 0
      ) {
        errors.push('Operator "has_pair" requires non-empty cardA and cardB strings');
      }
      return;
    }

    // Comparison operators: eq, neq, gte, lte, gt, lt, in
    const field = record.field;
    if (typeof field !== 'string' || !ALLOWED_AST_FIELDS.has(field as SynthesisAstField)) {
      errors.push(`Disallowed or missing AST field: ${String(field)}`);
    }
    if (record.value === undefined) {
      errors.push(`Comparison operator "${op}" requires "value"`);
    }
    if (op === 'in' && !Array.isArray(record.value)) {
      errors.push('Operator "in" requires an array value');
    }
  }

  walk(node, 1);

  return {
    valid: errors.length === 0,
    errors,
    depth: maxDepth,
    nodeCount,
  };
}

export interface SynthesisEvalItem {
  card: TarotCardV4;
  orientation: 'upright' | 'reversed';
  revealOrder: number;
}

export interface SynthesisEvalContext {
  items: SynthesisEvalItem[];
  traditionId: TraditionId;
  contextKey: InterpretationContextKey;
}

interface ComputedFacts {
  cardCount: number;
  majorCount: number;
  minorCount: number;
  reversedCount: number;
  uprightCount: number;
  fireCount: number;
  waterCount: number;
  airCount: number;
  earthCount: number;
  missingElementCount: number;
  courtCount: number;
  repeatedRankMax: number;
  hasSequentialNumbers: boolean;
  context: InterpretationContextKey;
  traditionId: TraditionId;
  cards: string[];
  suitsPresentCount: number;
  cardEntries: Array<{ id: string; orientation: 'upright' | 'reversed' }>;
}

export function buildEvaluationFacts(ctx: SynthesisEvalContext): ComputedFacts {
  let majorCount = 0;
  let minorCount = 0;
  let reversedCount = 0;
  let uprightCount = 0;
  let fireCount = 0;
  let waterCount = 0;
  let airCount = 0;
  let earthCount = 0;
  let courtCount = 0;
  const suits = new Set<string>();
  const rankCounts = new Map<string, number>();
  const numbers: number[] = [];

  for (const item of ctx.items) {
    const c = item.card;
    if (c.arcanaType === 'major') {
      majorCount += 1;
      numbers.push(c.number);
    } else {
      minorCount += 1;
      suits.add(c.suit);
      numbers.push(c.number);
      if (c.number >= 11) courtCount += 1;
      rankCounts.set(c.rank, (rankCounts.get(c.rank) ?? 0) + 1);
    }

    if (item.orientation === 'reversed') reversedCount += 1;
    else uprightCount += 1;

    if (c.element === 'fire') fireCount += 1;
    else if (c.element === 'water') waterCount += 1;
    else if (c.element === 'air') airCount += 1;
    else if (c.element === 'earth') earthCount += 1;
  }

  const missingElementCount =
    (fireCount === 0 ? 1 : 0) +
    (waterCount === 0 ? 1 : 0) +
    (airCount === 0 ? 1 : 0) +
    (earthCount === 0 ? 1 : 0);

  let repeatedRankMax = 0;
  for (const count of rankCounts.values()) {
    if (count > repeatedRankMax) repeatedRankMax = count;
  }

  const uniqueSortedNumbers = Array.from(new Set(numbers)).sort((a, b) => a - b);
  let hasSequentialNumbers = false;
  for (let i = 1; i < uniqueSortedNumbers.length; i += 1) {
    if (uniqueSortedNumbers[i] - uniqueSortedNumbers[i - 1] === 1) {
      hasSequentialNumbers = true;
      break;
    }
  }

  return {
    cardCount: ctx.items.length,
    majorCount,
    minorCount,
    reversedCount,
    uprightCount,
    fireCount,
    waterCount,
    airCount,
    earthCount,
    missingElementCount,
    courtCount,
    repeatedRankMax,
    hasSequentialNumbers,
    context: ctx.contextKey,
    traditionId: ctx.traditionId,
    cards: ctx.items.map((i) => i.card.id),
    suitsPresentCount: suits.size,
    cardEntries: ctx.items.map((i) => ({ id: i.card.id, orientation: i.orientation })),
  };
}

export function evaluateAstNode(node: SynthesisAstNode, facts: ComputedFacts): boolean {
  switch (node.op) {
    case 'and':
      return node.args.every((arg) => evaluateAstNode(arg, facts));
    case 'or':
      return node.args.some((arg) => evaluateAstNode(arg, facts));
    case 'not':
      return !evaluateAstNode(node.arg, facts);
    case 'contains_card':
      return facts.cardEntries.some(
        (entry) =>
          entry.id === node.cardId &&
          (node.orientation ? entry.orientation === node.orientation : true)
      );
    case 'has_pair': {
      const hasA = facts.cardEntries.some((entry) => entry.id === node.cardA);
      const hasB = facts.cardEntries.some((entry) => entry.id === node.cardB);
      return hasA && hasB;
    }
    case 'eq':
      return facts[node.field] === node.value;
    case 'neq':
      return facts[node.field] !== node.value;
    case 'gt':
      return Number(facts[node.field]) > Number(node.value);
    case 'gte':
      return Number(facts[node.field]) >= Number(node.value);
    case 'lt':
      return Number(facts[node.field]) < Number(node.value);
    case 'lte':
      return Number(facts[node.field]) <= Number(node.value);
    case 'in':
      return Array.isArray(node.value) && node.value.includes(facts[node.field] as string | number);
    default:
      return false;
  }
}

export function evaluateSynthesisRules(
  rules: SynthesisRule[],
  ctx: SynthesisEvalContext
): SynthesisRule[] {
  const facts = buildEvaluationFacts(ctx);

  return rules
    .filter((rule) => {
      if (rule.editorialStatus === 'rejected') {
        return false;
      }
      if (
        rule.applicableTraditions !== 'all' &&
        !rule.applicableTraditions.includes(ctx.traditionId)
      ) {
        return false;
      }
      if (
        rule.applicableContexts !== 'all' &&
        !rule.applicableContexts.includes(ctx.contextKey)
      ) {
        return false;
      }
      const validation = validateAstNode(rule.condition);
      if (!validation.valid) return false;
      return evaluateAstNode(rule.condition, facts);
    })
    .sort((a, b) => b.priority - a.priority);
}

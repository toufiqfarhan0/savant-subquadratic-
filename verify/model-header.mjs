import { createBudgetState, allocateBudgetItem, sealBudget } from '../src/lib/budget-state.mjs';

const num = (value, fallback) => (value === undefined ? fallback : Number(value));
const MAX_STATES = num(process.env.MAX_STATES, 200000);
const MAX_DEPTH = num(process.env.MAX_DEPTH, Infinity);

const settled = (s) => s.status === 'sealed';
const model = {
  name: 'chronotrace token budget ledger, maxTokens 3',
  assumptions: [
    'scaled maxTokens=3 represents the Savant context cap while preserving zero, negative, fraction, and overflow guards',
    'items arrive sequentially without concurrent mutations',
    'every step that stays possible is eventually taken (strong fairness)',
  ],
  refuses: 'throw',
  init: () => createBudgetState(3),
  terminal: settled,
  actions: [
    {
      name: 'allocateBudgetItem',
      params: () => [-1, 0, 0.5, 1, 2, 3, 4],
      pre: (s, itemTokens) =>
        s.status === 'open' &&
        Number.isInteger(itemTokens) &&
        itemTokens >= 1 &&
        s.usedTokens + itemTokens <= s.maxTokens,
      apply: allocateBudgetItem,
      post: [
        (before, after, itemTokens) =>
          after.usedTokens === before.usedTokens + itemTokens || 'usedTokens must grow by itemTokens',
        (before, after) =>
          after.acceptedItems === before.acceptedItems + 1 || 'acceptedItems must increment by 1',
        (before, after) =>
          after.status === (after.usedTokens === after.maxTokens ? 'full' : 'open') ||
          'status must be full iff usedTokens reaches maxTokens',
      ],
    },
    {
      name: 'sealBudget',
      pre: (s) => s.status !== 'sealed',
      apply: sealBudget,
      post: [
        (before, after) => after.status === 'sealed' || 'sealBudget must transition status to sealed',
        (before, after) => after.usedTokens === before.usedTokens || 'sealBudget must preserve usedTokens',
        (before, after) => after.acceptedItems === before.acceptedItems || 'sealBudget must preserve acceptedItems',
      ],
    },
  ],
  invariants: [
    {
      name: 'never-overflows',
      holds: (s) => (s.usedTokens >= 0 && s.usedTokens <= s.maxTokens) || 'usedTokens overflowed maxTokens',
    },
    {
      name: 'full-status-exact',
      holds: (s) => s.status !== 'full' || s.usedTokens === s.maxTokens || 'status full without exact cap',
    },
    {
      name: 'accepted-within-tokens',
      holds: (s) =>
        (s.acceptedItems >= 0 && s.acceptedItems <= s.usedTokens) || 'acceptedItems exceeds usedTokens',
    },
  ],
  liveness: [
    { name: 'budget-eventually-seals', from: (s) => s.status !== 'sealed', to: settled },
  ],
};


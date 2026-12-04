// Auto-generated. Per-entity form-enhancements config for "Denkmalobjekte".
// Written by the backend form polish (app/services/form_polish.py) from the
// generator's manifest; scripts/parse-formulas.mjs expands the formula strings.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: ["objektname", {"row": ["art", "epoche"], "cols": "1fr 1fr"}, "gemeinde", {"row": ["privatbesitz", "eigentuemer_zustimmung"], "cols": "1fr 1fr"}, "letzte_pruefung", "baumeister_architekten", "fuehrendes_objekt", "wikipedia_link", "standort"],
  defaults: {
    'letzte_pruefung': { kind: 'today', withTime: true },
  },
  computed: {},
};

export const computedDeps: Record<string, string[]> = {};
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};

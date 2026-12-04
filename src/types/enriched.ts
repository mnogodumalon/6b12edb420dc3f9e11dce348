import type { Denkmalobjekte } from './app';

export type EnrichedDenkmalobjekte = Denkmalobjekte & {
  fuehrendes_objektName: string;
  baumeister_architektenName: string;
};

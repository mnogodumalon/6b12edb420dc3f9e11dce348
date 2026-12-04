import type { EnrichedDenkmalobjekte } from '@/types/enriched';
import type { BaumeisterUndArchitekten, Denkmalobjekte } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { displayPart } from '@/lib/journey/rules';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => displayPart(r.fields[f])).filter(Boolean).join(' ').trim();
}

interface DenkmalobjekteMaps {
  denkmalobjekteMap: Map<string, Denkmalobjekte>;
  baumeisterUndArchitektenMap: Map<string, BaumeisterUndArchitekten>;
}

export function enrichDenkmalobjekte(
  denkmalobjekte: Denkmalobjekte[],
  maps: DenkmalobjekteMaps
): EnrichedDenkmalobjekte[] {
  return denkmalobjekte.map(r => ({
    ...r,
    fuehrendes_objektName: resolveDisplay(r.fields.fuehrendes_objekt, maps.denkmalobjekteMap, 'objektname'),
    baumeister_architektenName: resolveDisplay(r.fields.baumeister_architekten, maps.baumeisterUndArchitektenMap, 'vorname', 'nachname'),
  }));
}

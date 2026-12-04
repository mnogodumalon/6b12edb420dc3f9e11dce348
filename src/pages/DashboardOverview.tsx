import { useMemo, useState } from 'react';
import { format, parseISO, differenceInDays } from 'date-fns';
import { IconAlertTriangle, IconPlus, IconSearch, IconCopy, IconHistory } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { flowActionFor, countOf } from '@/config/plan';
import type { EnrichedDenkmalobjekte } from '@/types/enriched';
import { extractRecordId } from '@/services/livingAppsService';
import { appLabel, lookupLabel, tx, dateFnsLocale } from '@/i18n';
import { useClock, gruss } from '@/lib/polish';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { HeroBanner } from '@/components/HeroBanner';
import { Input } from '@/components/ui/input';
import { MapWidget, type MapMarker } from '@/components/widgets/MapWidget';
import { ChartWidget, type ChartRow, type ChartSegment } from '@/components/widgets/ChartWidget';

type Filter = 'stale' | 'duplikat' | null;
type Seg = ChartSegment<EnrichedDenkmalobjekte>;

const STALE_DAYS = 730;

function joinNames(xs: string[], max = 2): string {
  const shown = xs.slice(0, max).join(' & ');
  return xs.length > max ? `${shown} +${xs.length - max}` : shown;
}

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const crud = useEntityCrud(data, {
    footer: (top) => {
      if (top.type !== 'denkmalobjekte') return undefined;
      const go = flowActionFor('denkmalobjekte', 'letzte_pruefung', top.record.record_id);
      return go ? { label: tx('Objekt prüfen'), onClick: go } : undefined;
    },
  });
  const objekte = crud.enriched.denkmalobjekte as EnrichedDenkmalobjekte[];
  const clock = useClock();
  const [filter, setFilter] = useState<Filter>(null);
  const [query, setQuery] = useState('');
  const [selEpoche, setSelEpoche] = useState<Seg | null>(null);
  const [selArt, setSelArt] = useState<Seg | null>(null);

  const ageDays = (o: EnrichedDenkmalobjekte): number | null => {
    const v = o.fields.letzte_pruefung;
    if (!v) return null;
    try { return differenceInDays(clock, parseISO(v)); } catch { return null; }
  };
  const isStale = (o: EnrichedDenkmalobjekte) => {
    const d = ageDays(o);
    return d === null || d > STALE_DAYS;
  };
  const isDuplikat = (o: EnrichedDenkmalobjekte) => !!extractRecordId(o.fields.fuehrendes_objekt);
  const needsConsent = (o: EnrichedDenkmalobjekte) => !!o.fields.privatbesitz && !o.fields.eigentuemer_zustimmung;
  const nameOf = (o: EnrichedDenkmalobjekte) => o.fields.objektname ?? tx('Ohne Namen');

  const originals = useMemo(() => objekte.filter(o => !isDuplikat(o)), [objekte]); // eslint-disable-line react-hooks/exhaustive-deps
  const duplikate = useMemo(() => objekte.filter(isDuplikat), [objekte]); // eslint-disable-line react-hooks/exhaustive-deps
  const stale = useMemo(
    () => originals.filter(isStale).sort((a, b) => (a.fields.letzte_pruefung ?? '').localeCompare(b.fields.letzte_pruefung ?? '')),
    [originals, clock], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const ohneZustimmung = useMemo(() => originals.filter(needsConsent), [originals]); // eslint-disable-line react-hooks/exhaustive-deps

  const q = query.trim().toLowerCase();
  const matchesQuery = (o: EnrichedDenkmalobjekte) =>
    !q || (o.fields.objektname ?? '').toLowerCase().includes(q) || (o.fields.gemeinde ?? '').toLowerCase().includes(q);

  const toRows = (list: EnrichedDenkmalobjekte[]): ChartRow<EnrichedDenkmalobjekte>[] =>
    list.map(o => ({ id: `objekt:${o.record_id}`, data: o }));
  const epocheRows = toRows(originals.filter(o => matchesQuery(o) && (!selArt || selArt.test({ id: '', data: o }))));
  const artRows = toRows(originals.filter(o => matchesQuery(o) && (!selEpoche || selEpoche.test({ id: '', data: o }))));

  const mapRecords = (filter === 'duplikat' ? duplikate : originals)
    .filter(o => matchesQuery(o))
    .filter(o => filter !== 'stale' || isStale(o))
    .filter(o => !selEpoche || selEpoche.test({ id: `objekt:${o.record_id}`, data: o }))
    .filter(o => !selArt || selArt.test({ id: `objekt:${o.record_id}`, data: o }));

  const markers: MapMarker[] = mapRecords.flatMap(o => {
    const geo = o.fields.geopos;
    if (!geo) return [];
    return [{
      id: `objekt:${o.record_id}`,
      lat: geo.lat,
      long: geo.long,
      title: nameOf(o),
      subtitle: o.fields.gemeinde,
      tone: needsConsent(o) ? 'warning' as const : isStale(o) ? 'primary' as const : 'success' as const,
    }];
  });

  const openById = (id: string) => {
    const rec = objekte.find(o => o.record_id === id.split(':')[1]);
    if (rec) crud.denkmalobjekte.openDetail(rec);
  };

  const stampOf = (o: EnrichedDenkmalobjekte) => {
    const v = o.fields.letzte_pruefung;
    if (!v) return tx('noch nie geprüft');
    try { return tx`zuletzt geprüft ${format(parseISO(v), 'dd.MM.yyyy', { locale: dateFnsLocale() })}`; } catch { return tx('noch nie geprüft'); }
  };

  const goPruefen = (o: EnrichedDenkmalobjekte) => flowActionFor('denkmalobjekte', 'letzte_pruefung', o.record_id);
  const goZuordnen = (o: EnrichedDenkmalobjekte) => flowActionFor('denkmalobjekte', 'fuehrendes_objekt', o.record_id);

  const actionOf = (go: (() => void) | null, label: string) => (go ? { label, onClick: go } : undefined);

  // context line — names in every branch
  let context: string;
  if (objekte.length === 0) {
    context = tx('Erfasse das erste Denkmal — Baudenkmal, Wegkreuz oder Grenzstein.');
  } else if (ohneZustimmung.length > 0) {
    context = tx`${joinNames(ohneZustimmung.map(nameOf))} steht in Privatbesitz und wartet auf die Zustimmung des Eigentümers.`;
  } else if (stale.length > 0) {
    context = tx`${joinNames(stale.map(nameOf))} sollte bald wieder geprüft werden.`;
  } else if (duplikate.length > 0) {
    context = tx`${joinNames(duplikate.map(nameOf))} wurde doppelt erfasst und zeigt auf ein führendes Objekt.`;
  } else {
    context = tx`Alle ${countOf('denkmalobjekte', originals.length, appLabel('denkmalobjekte'))} sind geprüft und stehen auf der Karte.`;
  }

  const epocheOf = (o: EnrichedDenkmalobjekte) => {
    const k = o.fields.epoche;
    return k ? { key: k, label: lookupLabel('denkmalobjekte', 'epoche', k) ?? k } : null;
  };

  const hero = ohneZustimmung.length > 0 && (
    <HeroBanner
      icon={<IconAlertTriangle size={18} />}
      action={{
        label: tx('Zustimmung klären'),
        onClick: () => {
          const first = ohneZustimmung[0];
          const go = flowActionFor('denkmalobjekte', 'eigentuemer_zustimmung', first.record_id);
          if (go) go(); else crud.denkmalobjekte.openDetail(first);
        },
      }}
    >
      <b>{joinNames(ohneZustimmung.map(nameOf), 3)}</b>{' '}
      {ohneZustimmung.length === 1
        ? tx('ist in Privatbesitz, der Eigentümer hat noch nicht zugestimmt — das Objekt bleibt auf der öffentlichen Karte verborgen.')
        : tx`sind in Privatbesitz, die Eigentümer haben noch nicht zugestimmt (${ohneZustimmung.length} Objekte) — sie bleiben auf der öffentlichen Karte verborgen.`}
    </HeroBanner>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
          <p className="text-sm text-muted-foreground">{context}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <IconSearch size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={tx('Name oder Gemeinde suchen')}
              className="pl-9"
            />
          </div>
          <a
            href="#/intents/objekt-erfassen"
            className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            <IconPlus size={16} className="shrink-0" />
            {tx('Objekt erfassen')}
          </a>
        </div>
      </div>

      <DashboardGrid
        variant="wide"
        hero={hero}
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Lange nicht geprüft')}
              value={stale.length}
              icon={<IconHistory size={18} className="text-muted-foreground" />}
              tone={stale.length > 0 ? 'warning' : 'default'}
              onClick={() => setFilter(f => (f === 'stale' ? null : 'stale'))}
              active={filter === 'stale'}
            />
            <StatStripItem
              title={tx('Doppelt erfasst')}
              value={duplikate.length}
              icon={<IconCopy size={18} className="text-muted-foreground" />}
              onClick={() => setFilter(f => (f === 'duplikat' ? null : 'duplikat'))}
              active={filter === 'duplikat'}
            />
          </StatStrip>
        }
        primary={
          <MapWidget
            markers={markers}
            legend={[
              { label: tx('Geprüft'), tone: 'success' },
              { label: tx('Lange nicht geprüft'), tone: 'primary' },
              { label: tx('Eigentümer-Zustimmung fehlt'), tone: 'warning' },
            ]}
            onMarkerClick={m => openById(m.id)}
          />
        }
        aside={
          <>
            <WorkList
              title={tx('Zuerst prüfen')}
              items={stale.map(o => {
                const go = goPruefen(o);
                return {
                  id: o.record_id,
                  title: nameOf(o),
                  secondLine: (
                    <>
                      <span className="font-medium text-amber-600">{stampOf(o)}</span>
                      <span className="text-muted-foreground"> · {o.fields.gemeinde}</span>
                    </>
                  ),
                  action: actionOf(go, tx('Prüfen')),
                };
              })}
              max={5}
              onItemClick={id => { const r = objekte.find(o => o.record_id === id); if (r) crud.denkmalobjekte.openDetail(r); }}
              empty={{ text: tx('Alles geprüft — kein Objekt wartet auf eine neue Prüfung.') }}
            />
            <WorkList
              title={tx('Doppelt erfasst')}
              items={duplikate.map(o => {
                const lead = o.fuehrendes_objektName;
                const go = goZuordnen(o);
                return {
                  id: o.record_id,
                  title: nameOf(o),
                  secondLine: (
                    <>
                      <span className="font-medium text-muted-foreground">{tx('führend:')}</span>
                      <span className="text-muted-foreground"> {lead}</span>
                    </>
                  ),
                  action: actionOf(go, tx('Zuordnung ändern')),
                };
              })}
              max={5}
              onItemClick={id => { const r = objekte.find(o => o.record_id === id); if (r) crud.denkmalobjekte.openDetail(r); }}
              empty={{
                text: tx('Keine Doppelerfassungen — jedes Objekt steht nur einmal auf der Karte.'),
                action: { label: tx('Doppelte zuordnen'), onClick: () => { window.location.hash = '#/intents/doppelerfassung-zuordnen'; } },
              }}
            />
          </>
        }
      />

      <div className="grid gap-6 md:grid-cols-2">
        <ChartWidget<EnrichedDenkmalobjekte>
          title={tx('Objekte nach Epoche')}
          rows={epocheRows}
          dimension={{ kind: 'category', accessor: r => epocheOf(r.data), label: tx('Epoche') }}
          interaction={{ mode: 'filter', selectedKey: selEpoche?.key ?? null, onSelect: setSelEpoche }}
        />
        <ChartWidget<EnrichedDenkmalobjekte>
          title={tx('Objekte nach Art')}
          rows={artRows}
          dimension={{ kind: 'category', accessor: r => r.data.fields.art, label: tx('Art'), mark: 'donut' }}
          interaction={{ mode: 'filter', selectedKey: selArt?.key ?? null, onSelect: setSelArt }}
        />
      </div>

      {crud.surfaces}
    </div>
  );
}

import type { Denkmalobjekte, BaumeisterUndArchitekten } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { MediaThumbnail } from '@/components/widgets/MediaViewer';
import { MapRouteLinks } from '@/components/widgets/MapWidget';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface DenkmalobjekteDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Denkmalobjekte;
  /** N:1-Ziel „Denkmalobjekte": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  denkmalobjekteList: Denkmalobjekte[];
  /** Klick auf die Denkmalobjekte-Relation → overlay.push auf dessen Detail. */
  onOpenDenkmalobjekte?: (record: Denkmalobjekte) => void;
  /** N:1-Ziel „BaumeisterUndArchitekten": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  baumeisterUndArchitektenList: BaumeisterUndArchitekten[];
  /** Reserviert — BaumeisterUndArchitekten ist hier nur über ein Mehrfach-Feld verknüpft (Text-Join, keine Einzel-Relation); Übergabe erlaubt, aber ohne Wirkung. */
  onOpenBaumeisterUndArchitekten?: (record: BaumeisterUndArchitekten) => void;
}

export function DenkmalobjekteDetails({
  record,
  denkmalobjekteList,
  onOpenDenkmalobjekte,
  baumeisterUndArchitektenList,
}: DenkmalobjekteDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const fuehrendes_objektTarget = denkmalobjekteList.find(r => r.record_id === extractRecordId(record.fields.fuehrendes_objekt));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('denkmalobjekte', 'objektname')} value={record.fields.objektname} format="text" />
        <RecordField label={fieldLabel('denkmalobjekte', 'art')} value={record.fields.art} format="pill" />
        <RecordField label={fieldLabel('denkmalobjekte', 'epoche')} value={record.fields.epoche} format="text" />
        <RecordField label={fieldLabel('denkmalobjekte', 'gemeinde')} value={record.fields.gemeinde} format="text" />
        <RecordField label={fieldLabel('denkmalobjekte', 'standort')} value={record.fields.standort} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('denkmalobjekte', 'geopos')}>
          {record.fields.geopos ? (
            <div className="space-y-1">
              <div>{record.fields.geopos.info ?? `${record.fields.geopos.lat}, ${record.fields.geopos.long}`}</div>
              {/* Directions links — the map popup is hover-fleeting; the overlay
                  is the only mobile-reachable place for navigation. */}
              <MapRouteLinks lat={record.fields.geopos.lat} long={record.fields.geopos.long} />
            </div>
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('denkmalobjekte', 'foto')} className="md:col-span-2">
          {record.fields.foto ? (
            <MediaThumbnail src={record.fields.foto as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('denkmalobjekte', 'baumeister_architekten')} value={Array.isArray(record.fields.baumeister_architekten) ? record.fields.baumeister_architekten.map((u: unknown) => baumeisterUndArchitektenList.find(t => t.record_id === extractRecordId(u))?.fields.vorname ?? '—').join(', ') : null} format="text" />
        <RecordField label={fieldLabel('denkmalobjekte', 'wikipedia_link')} value={record.fields.wikipedia_link} format="url" />
        <RecordField label={fieldLabel('denkmalobjekte', 'letzte_pruefung')} value={record.fields.letzte_pruefung} format="datetime" />
        <RecordField label={fieldLabel('denkmalobjekte', 'privatbesitz')} value={record.fields.privatbesitz} format="bool" />
        <RecordField label={fieldLabel('denkmalobjekte', 'eigentuemer_zustimmung')} value={record.fields.eigentuemer_zustimmung} format="bool" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('denkmalobjekte', 'fuehrendes_objekt')}
          name={fuehrendes_objektTarget ? (displayNameOf('denkmalobjekte', fuehrendes_objektTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[fuehrendes_objektTarget?.fields.gemeinde].filter(Boolean).join(' · ') || undefined}
          onClick={fuehrendes_objektTarget && onOpenDenkmalobjekte ? () => onOpenDenkmalobjekte!(fuehrendes_objektTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.DENKMALOBJEKTE} recordId={record.record_id} readOnly={!perms.canWrite('denkmalobjekte')} />
    </>
  );
}

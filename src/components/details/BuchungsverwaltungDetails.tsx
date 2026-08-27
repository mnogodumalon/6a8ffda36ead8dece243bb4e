import type { Buchungsverwaltung, Gaesteverwaltung, Zimmerverwaltung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';

export interface BuchungsverwaltungDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Buchungsverwaltung;
  /** N:1-Ziel „Gaesteverwaltung": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  gaesteverwaltungList: Gaesteverwaltung[];
  /** Klick auf die Gaesteverwaltung-Relation → overlay.push auf dessen Detail. */
  onOpenGaesteverwaltung?: (record: Gaesteverwaltung) => void;
  /** N:1-Ziel „Zimmerverwaltung": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  zimmerverwaltungList: Zimmerverwaltung[];
  /** Klick auf die Zimmerverwaltung-Relation → overlay.push auf dessen Detail. */
  onOpenZimmerverwaltung?: (record: Zimmerverwaltung) => void;
}

export function BuchungsverwaltungDetails({
  record,
  gaesteverwaltungList,
  onOpenGaesteverwaltung,
  zimmerverwaltungList,
  onOpenZimmerverwaltung,
}: BuchungsverwaltungDetailsProps) {
  const gastTarget = gaesteverwaltungList.find(r => r.record_id === extractRecordId(record.fields.gast));
  const zimmerTarget = zimmerverwaltungList.find(r => r.record_id === extractRecordId(record.fields.zimmer));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('buchungsverwaltung', 'anreise')} value={record.fields.anreise} format="date" />
        <RecordField label={fieldLabel('buchungsverwaltung', 'abreise')} value={record.fields.abreise} format="date" />
        <RecordField label={fieldLabel('buchungsverwaltung', 'anzahl_personen')} value={record.fields.anzahl_personen} format="text" />
        <RecordField label={fieldLabel('buchungsverwaltung', 'buchungsstatus')} value={record.fields.buchungsstatus} format="pill" />
        <RecordField label={fieldLabel('buchungsverwaltung', 'anreise_heute')} value={record.fields.anreise_heute} format="bool" />
        <RecordField label={fieldLabel('buchungsverwaltung', 'abreise_heute')} value={record.fields.abreise_heute} format="bool" />
        <RecordField label={fieldLabel('buchungsverwaltung', 'buchungsnotizen')} value={record.fields.buchungsnotizen} format="longtext" className="md:col-span-2" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={2}>
        <RecordRelation
          label={fieldLabel('buchungsverwaltung', 'gast')}
          name={gastTarget?.fields.vorname ?? '—'}
          meta={[gastTarget?.fields.email, gastTarget?.fields.telefon].filter(Boolean).join(' · ') || undefined}
          onClick={gastTarget && onOpenGaesteverwaltung ? () => onOpenGaesteverwaltung!(gastTarget!) : undefined}
        />
        <RecordRelation
          label={fieldLabel('buchungsverwaltung', 'zimmer')}
          name={zimmerTarget?.fields.zimmernummer ?? '—'}
          meta={[zimmerTarget?.fields.bezeichnung].filter(Boolean).join(' · ') || undefined}
          onClick={zimmerTarget && onOpenZimmerverwaltung ? () => onOpenZimmerverwaltung!(zimmerTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.BUCHUNGSVERWALTUNG} recordId={record.record_id} />
    </>
  );
}

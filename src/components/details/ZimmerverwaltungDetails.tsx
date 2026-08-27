import type { Zimmerverwaltung, Buchungsverwaltung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';

export interface ZimmerverwaltungDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Zimmerverwaltung;
  /** 1:N „Buchungsverwaltung" (zimmer): VOLLE Liste — der Block filtert auf diesen Record. */
  buchungsverwaltungList: Buchungsverwaltung[];
  /** Zeilen-Klick → overlay.push auf das Buchungsverwaltung-Detail (nie der Edit-Dialog). */
  onOpenBuchungsverwaltung: (record: Buchungsverwaltung) => void;
  /** Kontextuelles „+": öffnet den Buchungsverwaltung-Dialog mit diesem Record vorgesetzt. */
  onAddBuchungsverwaltung: () => void;
}

export function ZimmerverwaltungDetails({
  record,
  buchungsverwaltungList,
  onOpenBuchungsverwaltung,
  onAddBuchungsverwaltung,
}: ZimmerverwaltungDetailsProps) {
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('zimmerverwaltung', 'zimmernummer')} value={record.fields.zimmernummer} format="text" />
        <RecordField label={fieldLabel('zimmerverwaltung', 'bezeichnung')} value={record.fields.bezeichnung} format="text" />
        <RecordField label={fieldLabel('zimmerverwaltung', 'zimmertyp')} value={record.fields.zimmertyp} format="pill" />
        <RecordField label={fieldLabel('zimmerverwaltung', 'max_personen')} value={record.fields.max_personen} format="text" />
        <RecordField label={fieldLabel('zimmerverwaltung', 'preis_pro_nacht')} value={record.fields.preis_pro_nacht} format="text" />
        <RecordField label={fieldLabel('zimmerverwaltung', 'beschreibung')} value={record.fields.beschreibung} format="longtext" className="md:col-span-2" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('buchungsverwaltung')}
        items={buchungsverwaltungList.filter(r => extractRecordId(r.fields.zimmer) === record.record_id)}
        map={r => ({ name: appLabel('buchungsverwaltung'), meta: r.fields.anreise })}
        onOpen={onOpenBuchungsverwaltung}
        onAdd={onAddBuchungsverwaltung}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.ZIMMERVERWALTUNG} recordId={record.record_id} />
    </>
  );
}

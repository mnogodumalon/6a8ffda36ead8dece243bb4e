import type { Gaesteverwaltung, Buchungsverwaltung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';

export interface GaesteverwaltungDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Gaesteverwaltung;
  /** 1:N „Buchungsverwaltung" (gast): VOLLE Liste — der Block filtert auf diesen Record. */
  buchungsverwaltungList: Buchungsverwaltung[];
  /** Zeilen-Klick → overlay.push auf das Buchungsverwaltung-Detail (nie der Edit-Dialog). */
  onOpenBuchungsverwaltung: (record: Buchungsverwaltung) => void;
  /** Kontextuelles „+": öffnet den Buchungsverwaltung-Dialog mit diesem Record vorgesetzt. */
  onAddBuchungsverwaltung: () => void;
}

export function GaesteverwaltungDetails({
  record,
  buchungsverwaltungList,
  onOpenBuchungsverwaltung,
  onAddBuchungsverwaltung,
}: GaesteverwaltungDetailsProps) {
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('gaesteverwaltung', 'vorname')} value={record.fields.vorname} format="text" />
        <RecordField label={fieldLabel('gaesteverwaltung', 'nachname')} value={record.fields.nachname} format="text" />
        <RecordField label={fieldLabel('gaesteverwaltung', 'email')} value={record.fields.email} format="email" />
        <RecordField label={fieldLabel('gaesteverwaltung', 'telefon')} value={record.fields.telefon} format="text" />
        <RecordField label={fieldLabel('gaesteverwaltung', 'strasse')} value={record.fields.strasse} format="text" />
        <RecordField label={fieldLabel('gaesteverwaltung', 'hausnummer')} value={record.fields.hausnummer} format="text" />
        <RecordField label={fieldLabel('gaesteverwaltung', 'plz')} value={record.fields.plz} format="text" />
        <RecordField label={fieldLabel('gaesteverwaltung', 'ort')} value={record.fields.ort} format="text" />
        <RecordField label={fieldLabel('gaesteverwaltung', 'notizen')} value={record.fields.notizen} format="longtext" className="md:col-span-2" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('buchungsverwaltung')}
        items={buchungsverwaltungList.filter(r => extractRecordId(r.fields.gast) === record.record_id)}
        map={r => ({ name: appLabel('buchungsverwaltung'), meta: r.fields.anreise })}
        onOpen={onOpenBuchungsverwaltung}
        onAdd={onAddBuchungsverwaltung}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.GAESTEVERWALTUNG} recordId={record.record_id} />
    </>
  );
}

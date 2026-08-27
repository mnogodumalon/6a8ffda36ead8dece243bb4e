import type { Buchungsanfragen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';

export interface BuchungsanfragenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Buchungsanfragen;
}

export function BuchungsanfragenDetails({
  record,
}: BuchungsanfragenDetailsProps) {
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('buchungsanfragen', 'anfrage_vorname')} value={record.fields.anfrage_vorname} format="text" />
        <RecordField label={fieldLabel('buchungsanfragen', 'anfrage_nachname')} value={record.fields.anfrage_nachname} format="text" />
        <RecordField label={fieldLabel('buchungsanfragen', 'anfrage_email')} value={record.fields.anfrage_email} format="email" />
        <RecordField label={fieldLabel('buchungsanfragen', 'anfrage_telefon')} value={record.fields.anfrage_telefon} format="text" />
        <RecordField label={fieldLabel('buchungsanfragen', 'anfrage_personen')} value={record.fields.anfrage_personen} format="text" />
        <RecordField label={fieldLabel('buchungsanfragen', 'anfrage_anreise')} value={record.fields.anfrage_anreise} format="date" />
        <RecordField label={fieldLabel('buchungsanfragen', 'anfrage_abreise')} value={record.fields.anfrage_abreise} format="date" />
        <RecordField label={fieldLabel('buchungsanfragen', 'anfrage_zimmertyp')} value={record.fields.anfrage_zimmertyp} format="pill" />
        <RecordField label={fieldLabel('buchungsanfragen', 'anfrage_nachricht')} value={record.fields.anfrage_nachricht} format="longtext" className="md:col-span-2" />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.BUCHUNGSANFRAGEN} recordId={record.record_id} />
    </>
  );
}

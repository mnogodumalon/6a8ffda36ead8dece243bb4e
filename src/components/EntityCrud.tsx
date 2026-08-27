/**
 * EntityCrud — pre-generated CRUD + overlay plumbing for the dashboard.
 * Compose it; NEVER re-roll dialog state, submit handlers, an overlay stack
 * or a RecordOverlayHost in the page — this file owns all of it.
 *
 * API at a glance:
 *   const data = useDashboardData();
 *   const crud = useEntityCrud(data, {
 *     // optional — the ONE semantic slot on the overlay: the record's next
 *     // workflow step. Return undefined for types without one.
 *     footer: (top) => top.type === 'gaesteverwaltung'
 *       ? { label: …, onClick: () => … }
 *       : undefined,
 *   });
 *
 *   `top.type` is the SAME camelCase key as `crud.<entity>` — one spelling
 *   per entity, everywhere in this API.
 *   …
 *   crud.gaesteverwaltung.openCreate({ …defaults })   // create dialog, prefilled — defaults are
 *                                       // shape-tolerant: bare lookup keys / record ids are fine
 *   crud.gaesteverwaltung.openEdit(record)            // edit dialog (recordId + defaults wired)
 *   crud.gaesteverwaltung.openDetail(record)          // record overlay — pass the RAW record,
 *                                       // enrichment is resolved inside
 *   crud.overlay                         // RecordOverlayStack<OverlayItem> for drills:
 *                                       // push / pop / replace / close
 *   crud.enriched.gaesteverwaltung              // the display-ready array for EVERY entity —
 *                                       // Enriched* where relations exist, the raw array
 *                                       // otherwise. Reuse these; never call enrich*()
 *                                       // in the page, and never guess which entity has
 *                                       // one: they all do.
 *   {crud.surfaces}                      // render ONCE at the end of the page JSX:
 *                                       // all entity dialogs + the overlay host
 *
 * Built in (do NOT re-implement): optimistic update + Rückgängig counter-write
 * on edit, fetchAll-on-error, edit-from-overlay, and per-entity overlay bodies
 * (RecordHeader + <{Entity}Details> with every relation reachable and the
 * contextual "+" prefilled). Drag writes (onEventDrop/onCardMove) stay YOURS:
 * optimistic setter first, PATCH in background, undoToast with counter-write.
 *
 * Overlay content per entity (the host renders these — you never compose
 * Details blocks yourself):
 *   gaesteverwaltung: vorname, nachname, email, telefon, strasse, hausnummer, plz, ort, …  ·  ← buchungsverwaltung (list + contextual +)
 *   zimmerverwaltung: zimmernummer, bezeichnung, zimmertyp, max_personen, preis_pro_nacht, beschreibung  ·  ← buchungsverwaltung (list + contextual +)
 *   buchungsverwaltung: gast, zimmer, anreise, abreise, anzahl_personen, buchungsstatus, anreise_heute, abreise_heute, …  ·  → gaesteverwaltung · → zimmerverwaltung
 *   buchungsanfragen: anfrage_vorname, anfrage_nachname, anfrage_email, anfrage_telefon, anfrage_personen, anfrage_anreise, anfrage_abreise, anfrage_zimmertyp, …
 */
import { useState, useMemo, type ReactNode } from 'react';
import type { Gaesteverwaltung, Zimmerverwaltung, Buchungsverwaltung, Buchungsanfragen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import { enrichBuchungsverwaltung } from '@/lib/enrich';
import type { EnrichedBuchungsverwaltung } from '@/types/enriched';
import { useDashboardData } from '@/hooks/useDashboardData';
import {
  useRecordOverlayStack, RecordOverlayHost, RecordHeader,
  type RecordOverlayStack,
} from '@/components/widgets/RecordView';
import { GaesteverwaltungDialog, type GaesteverwaltungDialogDefaults } from '@/components/dialogs/GaesteverwaltungDialog';
import { GaesteverwaltungDetails } from '@/components/details/GaesteverwaltungDetails';
import { ZimmerverwaltungDialog, type ZimmerverwaltungDialogDefaults } from '@/components/dialogs/ZimmerverwaltungDialog';
import { ZimmerverwaltungDetails } from '@/components/details/ZimmerverwaltungDetails';
import { BuchungsverwaltungDialog, type BuchungsverwaltungDialogDefaults } from '@/components/dialogs/BuchungsverwaltungDialog';
import { BuchungsverwaltungDetails } from '@/components/details/BuchungsverwaltungDetails';
import { BuchungsanfragenDialog, type BuchungsanfragenDialogDefaults } from '@/components/dialogs/BuchungsanfragenDialog';
import { BuchungsanfragenDetails } from '@/components/details/BuchungsanfragenDetails';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { t, appLabel } from '@/i18n';
import { undoToast } from '@/lib/polish';
import { formatDate } from '@/lib/formatters';

// The overlay union — one branch per entity, `record` typed the way the data
// flows: Enriched* where enrichment exists, the raw record type otherwise.
// The host resolves enrichment itself; pages pass raw records everywhere.
export type OverlayItem =
  | { type: 'gaesteverwaltung'; record: Gaesteverwaltung }
  | { type: 'zimmerverwaltung'; record: Zimmerverwaltung }
  | { type: 'buchungsverwaltung'; record: EnrichedBuchungsverwaltung }
  | { type: 'buchungsanfragen'; record: Buchungsanfragen };

/** The useDashboardData() return — pass it in, never re-fetch inside. */
export type EntityCrudData = ReturnType<typeof useDashboardData>;

export interface EntityCrudOptions {
  /** Per-type overlay footer — the record's next workflow step. */
  footer?: (top: OverlayItem) => ReactNode | { label: ReactNode; onClick: () => void } | undefined;
  placement?: 'side' | 'center';
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export interface EntityCrudApi<TRecord, TDefaults> {
  /** Open the create dialog, optionally prefilled (shape-tolerant defaults). */
  openCreate: (defaults?: TDefaults) => void;
  /** Open the edit dialog for a record (recordId + defaults are wired). */
  openEdit: (record: TRecord) => void;
  /** Open the record overlay (raw record is fine — enrichment resolved inside). */
  openDetail: (record: TRecord) => void;
}

export interface EntityCrud {
  /** The overlay stack for drills: push / pop / replace / close. */
  overlay: RecordOverlayStack<OverlayItem>;
  /** Render ONCE at the end of the page JSX — all dialogs + the overlay host. */
  surfaces: ReactNode;
  gaesteverwaltung: EntityCrudApi<Gaesteverwaltung, GaesteverwaltungDialogDefaults>;
  zimmerverwaltung: EntityCrudApi<Zimmerverwaltung, ZimmerverwaltungDialogDefaults>;
  buchungsverwaltung: EntityCrudApi<Buchungsverwaltung, BuchungsverwaltungDialogDefaults>;
  buchungsanfragen: EntityCrudApi<Buchungsanfragen, BuchungsanfragenDialogDefaults>;
  /** The display-ready array per entity: Enriched* where an enrich function
   *  exists, the raw array otherwise. One key per entity so no page has to
   *  know which is which. Reuse these; never re-enrich in the page. */
  enriched: { gaesteverwaltung: Gaesteverwaltung[]; zimmerverwaltung: Zimmerverwaltung[]; buchungsverwaltung: EnrichedBuchungsverwaltung[]; buchungsanfragen: Buchungsanfragen[] };
}

export function useEntityCrud(data: EntityCrudData, options?: EntityCrudOptions): EntityCrud {
  const overlay = useRecordOverlayStack<OverlayItem>();
  const [gaesteverwaltungDialog, setGaesteverwaltungDialog] = useState<{ defaults?: GaesteverwaltungDialogDefaults; editing?: Gaesteverwaltung } | null>(null);
  const [zimmerverwaltungDialog, setZimmerverwaltungDialog] = useState<{ defaults?: ZimmerverwaltungDialogDefaults; editing?: Zimmerverwaltung } | null>(null);
  const [buchungsverwaltungDialog, setBuchungsverwaltungDialog] = useState<{ defaults?: BuchungsverwaltungDialogDefaults; editing?: Buchungsverwaltung } | null>(null);
  const [buchungsanfragenDialog, setBuchungsanfragenDialog] = useState<{ defaults?: BuchungsanfragenDialogDefaults; editing?: Buchungsanfragen } | null>(null);
  const enrichedBuchungsverwaltung = useMemo(() => enrichBuchungsverwaltung(data.buchungsverwaltung, { gaesteverwaltungMap: data.gaesteverwaltungMap, zimmerverwaltungMap: data.zimmerverwaltungMap }), [data.buchungsverwaltung, data.gaesteverwaltungMap, data.zimmerverwaltungMap]);

  function detailGaesteverwaltung(record: Gaesteverwaltung, push = false) {
    const item: OverlayItem = { type: 'gaesteverwaltung', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitGaesteverwaltung(fields: Gaesteverwaltung['fields']) {
    const editing = gaesteverwaltungDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setGaesteverwaltung(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateGaesteverwaltungEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('gaesteverwaltung')} — ${t('crud_updated')}`, async () => {
        data.setGaesteverwaltung(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateGaesteverwaltungEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
    } else {
      await LivingAppsService.createGaesteverwaltungEntry(fields);
      undoToast(`${appLabel('gaesteverwaltung')} — ${t('crud_created')}`);
      data.fetchAll();
    }
  }

  function detailZimmerverwaltung(record: Zimmerverwaltung, push = false) {
    const item: OverlayItem = { type: 'zimmerverwaltung', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitZimmerverwaltung(fields: Zimmerverwaltung['fields']) {
    const editing = zimmerverwaltungDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setZimmerverwaltung(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateZimmerverwaltungEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('zimmerverwaltung')} — ${t('crud_updated')}`, async () => {
        data.setZimmerverwaltung(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateZimmerverwaltungEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
    } else {
      await LivingAppsService.createZimmerverwaltungEntry(fields);
      undoToast(`${appLabel('zimmerverwaltung')} — ${t('crud_created')}`);
      data.fetchAll();
    }
  }

  function detailBuchungsverwaltung(record: Buchungsverwaltung, push = false) {
    const rec = enrichedBuchungsverwaltung.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'buchungsverwaltung', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitBuchungsverwaltung(fields: Buchungsverwaltung['fields']) {
    const editing = buchungsverwaltungDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setBuchungsverwaltung(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateBuchungsverwaltungEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('buchungsverwaltung')} — ${t('crud_updated')}`, async () => {
        data.setBuchungsverwaltung(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateBuchungsverwaltungEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
    } else {
      await LivingAppsService.createBuchungsverwaltungEntry(fields);
      undoToast(`${appLabel('buchungsverwaltung')} — ${t('crud_created')}`);
      data.fetchAll();
    }
  }

  function detailBuchungsanfragen(record: Buchungsanfragen, push = false) {
    const item: OverlayItem = { type: 'buchungsanfragen', record };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitBuchungsanfragen(fields: Buchungsanfragen['fields']) {
    const editing = buchungsanfragenDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setBuchungsanfragen(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateBuchungsanfragenEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('buchungsanfragen')} — ${t('crud_updated')}`, async () => {
        data.setBuchungsanfragen(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateBuchungsanfragenEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
    } else {
      await LivingAppsService.createBuchungsanfragenEntry(fields);
      undoToast(`${appLabel('buchungsanfragen')} — ${t('crud_created')}`);
      data.fetchAll();
    }
  }

  const surfaces = (
    <>
      <GaesteverwaltungDialog
        open={gaesteverwaltungDialog !== null}
        onClose={() => setGaesteverwaltungDialog(null)}
        onSubmit={submitGaesteverwaltung}
        defaultValues={gaesteverwaltungDialog?.defaults}
        recordId={gaesteverwaltungDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Gaesteverwaltung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Gaesteverwaltung']}
      />
      <ZimmerverwaltungDialog
        open={zimmerverwaltungDialog !== null}
        onClose={() => setZimmerverwaltungDialog(null)}
        onSubmit={submitZimmerverwaltung}
        defaultValues={zimmerverwaltungDialog?.defaults}
        recordId={zimmerverwaltungDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Zimmerverwaltung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Zimmerverwaltung']}
      />
      <BuchungsverwaltungDialog
        open={buchungsverwaltungDialog !== null}
        onClose={() => setBuchungsverwaltungDialog(null)}
        onSubmit={submitBuchungsverwaltung}
        defaultValues={buchungsverwaltungDialog?.defaults}
        recordId={buchungsverwaltungDialog?.editing?.record_id}
        gaesteverwaltungList={data.gaesteverwaltung}
        zimmerverwaltungList={data.zimmerverwaltung}
        enablePhotoScan={AI_PHOTO_SCAN['Buchungsverwaltung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Buchungsverwaltung']}
      />
      <BuchungsanfragenDialog
        open={buchungsanfragenDialog !== null}
        onClose={() => setBuchungsanfragenDialog(null)}
        onSubmit={submitBuchungsanfragen}
        defaultValues={buchungsanfragenDialog?.defaults}
        recordId={buchungsanfragenDialog?.editing?.record_id}
        enablePhotoScan={AI_PHOTO_SCAN['Buchungsanfragen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Buchungsanfragen']}
      />
      <RecordOverlayHost
        overlay={overlay}
        placement={options?.placement}
        size={options?.size}
        footer={options?.footer}
        render={(top) => {
          if (top.type === 'gaesteverwaltung') {
            return (
              <>
                <RecordHeader title={top.record.fields.vorname ?? appLabel('gaesteverwaltung')} subtitle={undefined} />
                <GaesteverwaltungDetails
                  record={top.record}
                  buchungsverwaltungList={data.buchungsverwaltung}
                  onOpenBuchungsverwaltung={(r) => detailBuchungsverwaltung(r, true)}
                  onAddBuchungsverwaltung={() => setBuchungsverwaltungDialog({ defaults: { gast: createRecordUrl(APP_IDS.GAESTEVERWALTUNG, top.record.record_id) } })}
                />
              </>
            );
          }
          if (top.type === 'zimmerverwaltung') {
            return (
              <>
                <RecordHeader title={top.record.fields.zimmernummer ?? appLabel('zimmerverwaltung')} subtitle={undefined} />
                <ZimmerverwaltungDetails
                  record={top.record}
                  buchungsverwaltungList={data.buchungsverwaltung}
                  onOpenBuchungsverwaltung={(r) => detailBuchungsverwaltung(r, true)}
                  onAddBuchungsverwaltung={() => setBuchungsverwaltungDialog({ defaults: { zimmer: createRecordUrl(APP_IDS.ZIMMERVERWALTUNG, top.record.record_id) } })}
                />
              </>
            );
          }
          if (top.type === 'buchungsverwaltung') {
            return (
              <>
                <RecordHeader title={appLabel('buchungsverwaltung')} subtitle={top.record.fields.anreise ? formatDate(top.record.fields.anreise) : undefined} />
                <BuchungsverwaltungDetails
                  record={top.record}
                  gaesteverwaltungList={data.gaesteverwaltung}
                  onOpenGaesteverwaltung={(r) => detailGaesteverwaltung(r, true)}
                  zimmerverwaltungList={data.zimmerverwaltung}
                  onOpenZimmerverwaltung={(r) => detailZimmerverwaltung(r, true)}
                />
              </>
            );
          }
          if (top.type === 'buchungsanfragen') {
            return (
              <>
                <RecordHeader title={top.record.fields.anfrage_vorname ?? appLabel('buchungsanfragen')} subtitle={top.record.fields.anfrage_anreise ? formatDate(top.record.fields.anfrage_anreise) : undefined} />
                <BuchungsanfragenDetails
                  record={top.record}
                />
              </>
            );
          }
          return null;
        }}
        onEdit={(top) => {
          overlay.close();
          if (top.type === 'gaesteverwaltung') setGaesteverwaltungDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'zimmerverwaltung') setZimmerverwaltungDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'buchungsverwaltung') setBuchungsverwaltungDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'buchungsanfragen') setBuchungsanfragenDialog({ editing: top.record, defaults: top.record.fields });
        }}
      />
    </>
  );

  return {
    overlay,
    surfaces,
    gaesteverwaltung: {
      openCreate: (defaults?: GaesteverwaltungDialogDefaults) => setGaesteverwaltungDialog({ defaults }),
      openEdit: (record: Gaesteverwaltung) => setGaesteverwaltungDialog({ editing: record, defaults: record.fields }),
      openDetail: (record: Gaesteverwaltung) => detailGaesteverwaltung(record, false),
    },
    zimmerverwaltung: {
      openCreate: (defaults?: ZimmerverwaltungDialogDefaults) => setZimmerverwaltungDialog({ defaults }),
      openEdit: (record: Zimmerverwaltung) => setZimmerverwaltungDialog({ editing: record, defaults: record.fields }),
      openDetail: (record: Zimmerverwaltung) => detailZimmerverwaltung(record, false),
    },
    buchungsverwaltung: {
      openCreate: (defaults?: BuchungsverwaltungDialogDefaults) => setBuchungsverwaltungDialog({ defaults }),
      openEdit: (record: Buchungsverwaltung) => setBuchungsverwaltungDialog({ editing: record, defaults: record.fields }),
      openDetail: (record: Buchungsverwaltung) => detailBuchungsverwaltung(record, false),
    },
    buchungsanfragen: {
      openCreate: (defaults?: BuchungsanfragenDialogDefaults) => setBuchungsanfragenDialog({ defaults }),
      openEdit: (record: Buchungsanfragen) => setBuchungsanfragenDialog({ editing: record, defaults: record.fields }),
      openDetail: (record: Buchungsanfragen) => detailBuchungsanfragen(record, false),
    },
    enriched: { gaesteverwaltung: data.gaesteverwaltung, zimmerverwaltung: data.zimmerverwaltung, buchungsverwaltung: enrichedBuchungsverwaltung, buchungsanfragen: data.buchungsanfragen },
  };
}

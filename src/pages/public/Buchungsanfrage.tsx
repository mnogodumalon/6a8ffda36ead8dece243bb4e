import { useEffect, useMemo, useState } from 'react';
import { PublicShell } from '@/components/PublicShell';
import {
  loadPublicPagesConfig,
  listPublicRecords,
  prepareChallenge,
  PageUnavailableError,
  type PublicPagesConfig,
  type PublicPageConfig,
} from '@/lib/publicClient';
import { tx } from '@/i18n';
import { useStepForm, useJourneySubmit } from '@/lib/journey';
import { createPublicPort } from '@/lib/journey/publicPort';
import { IntentWizardShell } from '@/components/blocks/IntentWizardShell';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { AvailabilityRangePicker } from '@/components/blocks/AvailabilityRangePicker';
import { ChoiceGroup } from '@/components/blocks/ChoiceGroup';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

const SLUG = 'buchungsanfrage';

interface BelegungRecord {
  anreise: string;
  abreise: string;
}

export default function Buchungsanfrage() {
  const ZIMMERTYP_OPTIONS = [
  { key: 'einzelzimmer', label: tx('Einzelzimmer') },
  { key: 'doppelzimmer', label: tx('Doppelzimmer') },
  { key: 'familienzimmer', label: tx('Familienzimmer') },
  { key: 'suite', label: tx('Suite') },
  { key: 'keine_praeferenz', label: tx('Keine Präferenz') },
];

  const STEPS = [
  { label: tx('Zeitraum') },
  { label: tx('Kontaktdaten') },
  { label: tx('Zusammenfassung') },
];

  const [cfg, setCfg] = useState<PublicPagesConfig | null>(null);
  const [page, setPage] = useState<PublicPageConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [belegung, setBelegung] = useState<BelegungRecord[]>([]);
  const [step, setStep] = useState(1);

  // ALL hooks before any early return
  const port = useMemo(
    () => (cfg && page ? createPublicPort(cfg, page) : null),
    [cfg, page],
  );

  const anfrage = useStepForm('buchungsanfragen', {
    fields: [
      'anfrage_anreise',
      'anfrage_abreise',
      'anfrage_vorname',
      'anfrage_nachname',
      'anfrage_email',
      'anfrage_telefon',
      'anfrage_personen',
      'anfrage_zimmertyp',
      'anfrage_nachricht',
    ],
    required: {
      anfrage_vorname: true,
      anfrage_nachname: true,
      anfrage_email: true,
      anfrage_telefon: true,
      anfrage_personen: true,
      anfrage_anreise: true,
      anfrage_abreise: true,
      anfrage_zimmertyp: false,
      anfrage_nachricht: false,
    },
    steps: {
      anfrage_anreise: 1,
      anfrage_abreise: 1,
      anfrage_vorname: 2,
      anfrage_nachname: 2,
      anfrage_email: 2,
      anfrage_telefon: 2,
      anfrage_personen: 2,
      anfrage_zimmertyp: 2,
      anfrage_nachricht: 2,
    },
  });

  const submit = useJourneySubmit(
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    port!,
    [{ key: 'buchungsanfrage', entity: 'buchungsanfragen', form: anfrage, primary: true }],
    { draftKey: 'buchungsanfrage' },
  );

  useEffect(() => {
    loadPublicPagesConfig(SLUG)
      .then(c => {
        if (!c) { setUnavailable(true); setLoading(false); return; }
        const p = c.pages[SLUG] ?? null;
        if (!p) { setUnavailable(true); setLoading(false); return; }
        setCfg(c);
        setPage(p);

        // Belegung laden: buchungsverwaltung-Einträge (status != storniert)
        const belegEp = p.endpoints?.find(e => e.op === 'list' && e.entity === 'buchungsverwaltung');
        if (belegEp) {
          listPublicRecords(c, p, { appId: belegEp.app_id, limit: 500 })
            .then(map => {
              const records = Object.values(map)
                .map(r => ({
                  anreise: (r.fields.anreise as string) ?? '',
                  abreise: (r.fields.abreise as string) ?? '',
                }))
                .filter(r => r.anreise && r.abreise);
              setBelegung(records);
            })
            .catch(() => {/* Belegung nicht verfügbar — Kalender zeigt trotzdem alle Tage frei */});
        }
        setLoading(false);
      })
      .catch(err => {
        if (err instanceof PageUnavailableError) setUnavailable(true);
        setLoading(false);
      });
  }, []);

  const blocked = useMemo(
    () => belegung.map(r => ({ start: r.anreise, end: r.abreise })),
    [belegung],
  );

  const restart = () => {
    anfrage.reset();
    submit.reset();
    setStep(1);
  };

  const prepareSubmit = () => {
    if (cfg && page) {
      const createEp = page.endpoints?.find(e => e.op === 'create' && e.entity === 'buchungsanfragen');
      if (createEp) prepareChallenge(cfg, page, 'POST', `/apps/${createEp.app_id}/records`);
    }
  };

  if (loading || unavailable || !cfg || !page || !port) {
    return <PublicShell loading={loading} unavailable={!loading && (unavailable || !cfg || !page)} />;
  }

  return (
    <PublicShell
      title={tx('Buchungsanfrage')}
      description={tx('Wähle deinen Wunschzeitraum und sende uns deine Anfrage — wir melden uns in Kürze.')}
    >
      <IntentWizardShell
        steps={STEPS}
        currentStep={step}
        onStepChange={setStep}
        back={false}
        forms={[anfrage]}
        draftKey="buchungsanfrage"
        surface="plain"
      >
        {/* Schritt 1: Zeitraum wählen */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <p className="text-sm text-muted-foreground">
                {tx('Wähle dein Anreise- und Abreisedatum. Grau hinterlegte Nächte sind bereits belegt.')}
              </p>
            </div>
            <AvailabilityRangePicker
              {...anfrage.range('anfrage_anreise', 'anfrage_abreise', { blocked, minNights: 1 })}
            />
            {anfrage.error('anfrage_anreise') && (
              <p className="text-sm text-destructive" role="alert">
                {anfrage.error('anfrage_anreise')}
              </p>
            )}
            {anfrage.error('anfrage_abreise') && (
              <p className="text-sm text-destructive" role="alert">
                {anfrage.error('anfrage_abreise')}
              </p>
            )}
            <StepNav
              hideBack
              onNext={() => anfrage.validate(['anfrage_anreise', 'anfrage_abreise'])}
              nextStepLabel={tx('Kontaktdaten')}
            />
          </div>
        )}

        {/* Schritt 2: Kontaktdaten */}
        {step === 2 && (
          <div className="space-y-5" onFocus={prepareSubmit}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor={anfrage.fieldId('anfrage_vorname')}>{tx('Vorname')} *</Label>
                <Input {...anfrage.field('anfrage_vorname')} placeholder={tx('z. B. Maria')} />
                {anfrage.error('anfrage_vorname') && (
                  <p id={`${anfrage.fieldId('anfrage_vorname')}-error`} className="text-xs text-destructive" role="alert">
                    {anfrage.error('anfrage_vorname')}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={anfrage.fieldId('anfrage_nachname')}>{tx('Nachname')} *</Label>
                <Input {...anfrage.field('anfrage_nachname')} placeholder={tx('z. B. Müller')} />
                {anfrage.error('anfrage_nachname') && (
                  <p id={`${anfrage.fieldId('anfrage_nachname')}-error`} className="text-xs text-destructive" role="alert">
                    {anfrage.error('anfrage_nachname')}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor={anfrage.fieldId('anfrage_email')}>{tx('E-Mail-Adresse')} *</Label>
                <Input {...anfrage.field('anfrage_email')} placeholder={tx('z. B. maria@beispiel.de')} />
                {anfrage.error('anfrage_email') && (
                  <p id={`${anfrage.fieldId('anfrage_email')}-error`} className="text-xs text-destructive" role="alert">
                    {anfrage.error('anfrage_email')}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={anfrage.fieldId('anfrage_telefon')}>{tx('Telefon')} *</Label>
                <Input {...anfrage.field('anfrage_telefon')} placeholder={tx('z. B. +49 170 1234567')} />
                {anfrage.error('anfrage_telefon') && (
                  <p id={`${anfrage.fieldId('anfrage_telefon')}-error`} className="text-xs text-destructive" role="alert">
                    {anfrage.error('anfrage_telefon')}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={anfrage.fieldId('anfrage_personen')}>{tx('Anzahl Personen')} *</Label>
              <Input
                {...anfrage.field('anfrage_personen')}
                type="number"
                inputMode="numeric"
                min={1}
                max={20}
                placeholder={tx('z. B. 2')}
                className="max-w-[12rem]"
              />
              {anfrage.error('anfrage_personen') && (
                <p id={`${anfrage.fieldId('anfrage_personen')}-error`} className="text-xs text-destructive" role="alert">
                  {anfrage.error('anfrage_personen')}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label id="zimmertyp-label">{tx('Gewünschter Zimmertyp')} <span className="text-muted-foreground text-xs">{tx('(optional)')}</span></Label>
              <ChoiceGroup
                {...anfrage.choice('anfrage_zimmertyp')}
                options={ZIMMERTYP_OPTIONS}
                allowClear
                aria-labelledby="zimmertyp-label"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={anfrage.fieldId('anfrage_nachricht')}>{tx('Nachricht / Sonderwünsche')} <span className="text-muted-foreground text-xs">{tx('(optional)')}</span></Label>
              <Textarea
                {...anfrage.field('anfrage_nachricht')}
                placeholder={tx('z. B. Kinderbett gewünscht, Erdgeschoss bevorzugt …')}
                rows={3}
              />
            </div>

            <StepNav
              onNext={() =>
                anfrage.validate([
                  'anfrage_vorname',
                  'anfrage_nachname',
                  'anfrage_email',
                  'anfrage_telefon',
                  'anfrage_personen',
                ])
              }
              nextStepLabel={tx('Zusammenfassung')}
            />
          </div>
        )}

        {/* Schritt 3: Zusammenfassung + Absenden */}
        {step === 3 && !submit.result && (
          <SummaryStep
            forms={[anfrage]}
            submit={submit}
            whatHappensNext={tx('Anfrage eingegangen! Wir melden uns in Kürze bei dir.')}
            confirmLabel={tx('Anfrage absenden')}
          />
        )}

        {/* Erfolg */}
        {submit.result && (
          <SuccessStep
            result={submit.result}
            forms={[anfrage]}
            whatHappensNext={tx('Anfrage eingegangen! Wir melden uns in Kürze bei dir.')}
            next={[{ label: tx('Neue Anfrage stellen'), onClick: restart }]}
          />
        )}
      </IntentWizardShell>
    </PublicShell>
  );
}

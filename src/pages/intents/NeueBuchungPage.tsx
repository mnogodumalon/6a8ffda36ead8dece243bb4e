/**
 * Neue Buchung — 3-Schritt-Wizard.
 * Steps: 1) Gast wählen (oder neu anlegen) → 2) Zimmer wählen → 3) Zeitraum & Details bestätigen.
 * Reads: gaesteverwaltung, zimmerverwaltung, buchungsverwaltung.
 * Writes: buchungsverwaltung (createBuchungsverwaltungEntry); inline: gaesteverwaltung (createGaesteverwaltungEntry).
 * Composes: IntentWizardShell, EntitySelectStep, AvailabilityRangePicker, ChoiceGroup, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { IntentWizardShell, type WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { ChoiceGroup } from '@/components/blocks/ChoiceGroup';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { AvailabilityRangePicker } from '@/components/blocks/AvailabilityRangePicker';
import { useStepForm, useJourneySubmit, occupancyFor } from '@/lib/journey';
import { servicePort } from '@/services/journeyPort';
import { useDashboardData } from '@/hooks/useDashboardData';
import { LOOKUP_OPTIONS } from '@/types/app';
import { formatCurrency } from '@/lib/formatters';
import { tx } from '@/i18n';

const DRAFT_KEY = 'neue-buchung';

export default function NeueBuchungPage() {
  const STEPS: WizardStep[] = [
  { label: tx('Gast') },
  { label: tx('Zimmer') },
  { label: tx('Zeitraum & Details') },
  { label: tx('Prüfen') },
];

  const { gaesteverwaltung, zimmerverwaltung, buchungsverwaltung, loading, error, fetchAll } = useDashboardData();
  const [step, setStep] = useState(1);
  const [showGastCreate, setShowGastCreate] = useState(false);

  const buchung = useStepForm('buchungsverwaltung', {
    steps: {
      gast: 1,
      zimmer: 2,
      anreise: 3,
      abreise: 3,
      anzahl_personen: 3,
      buchungsstatus: 3,
      buchungsnotizen: 3,
    },
  });

  const gastForm = useStepForm('gaesteverwaltung', {
    fields: ['vorname', 'nachname', 'email', 'telefon'],
  });

  const statusOptions = LOOKUP_OPTIONS['buchungsverwaltung']?.['buchungsstatus'] ?? [];
  const defaultStatus = statusOptions.find(o => o.key === 'bestaetigt')?.key ?? statusOptions[0]?.key ?? 'bestaetigt';

  const submit = useJourneySubmit(servicePort, [
    { key: 'buchung', entity: 'buchungsverwaltung', form: buchung, primary: true, values: { buchungsstatus: buchung.get('buchungsstatus') as string || defaultStatus } },
  ], { draftKey: DRAFT_KEY });

  const restart = () => {
    submit.reset();
    buchung.reset();
    gastForm.reset();
    setShowGastCreate(false);
    setStep(1);
  };

  const selectedZimmerId = buchung.get('zimmer') as string | undefined;
  const selectedZimmer = zimmerverwaltung.find(z => z.record_id === selectedZimmerId);
  const maxPersonen = selectedZimmer?.fields.max_personen ?? 999;

  const blocked = occupancyFor('buchungsverwaltung', buchungsverwaltung, {
    resource: selectedZimmerId ?? null,
  });

  const buchungenPerGast: Record<string, number> = {};
  for (const b of buchungsverwaltung) {
    const gastUrl = b.fields.gast ?? '';
    const id = gastUrl.split('/').pop() ?? '';
    if (id) buchungenPerGast[id] = (buchungenPerGast[id] ?? 0) + 1;
  }

  return (
    <IntentWizardShell
      title={tx('Neue Buchung')}
      steps={STEPS}
      currentStep={step}
      onStepChange={setStep}
      loading={loading}
      error={error}
      onRetry={fetchAll}
      forms={[buchung]}
      draftKey={DRAFT_KEY}
      intro={{
        description: tx('Gast und Zimmer wählen, Zeitraum festlegen und Buchung anlegen.'),
        needs: [tx('Name des Gastes'), tx('Zimmernummer'), tx('Anreise- und Abreisedatum')],
      }}
    >
      {/* Schritt 1: Gast wählen */}
      {step === 1 && (
        <EntitySelectStep
          items={gaesteverwaltung.map(g => ({
            id: g.record_id,
            title: `${g.fields.vorname ?? ''} ${g.fields.nachname ?? ''}`.trim() || g.record_id,
            subtitle: g.fields.email,
            stats: [
              { label: tx('Buchungen'), value: buchungenPerGast[g.record_id] ?? 0 },
              ...(g.fields.telefon ? [{ label: tx('Telefon'), value: g.fields.telefon }] : []),
            ],
          }))}
          selectedId={buchung.get('gast') as string | undefined}
          onSelect={id => {
            const g = gaesteverwaltung.find(x => x.record_id === id);
            const label = `${g?.fields.vorname ?? ''} ${g?.fields.nachname ?? ''}`.trim();
            buchung.set('gast', id, label);
            setShowGastCreate(false);
            setStep(2);
          }}
          createLabel={tx('Neuen Gast anlegen')}
          onCreateNew={() => setShowGastCreate(v => !v)}
          searchPlaceholder={tx('Gast suchen …')}
          emptyText={tx('Kein Gast gefunden')}
          createDialog={showGastCreate ? (
            <div className="rounded-2xl border bg-card p-4 space-y-3">
              <p className="text-sm font-medium">{tx('Neuen Gast anlegen')}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input {...gastForm.field('vorname')} placeholder={tx('Vorname')} />
                <Input {...gastForm.field('nachname')} placeholder={tx('Nachname')} />
                <Input {...gastForm.field('email')} placeholder={tx('E-Mail')} />
                <Input {...gastForm.field('telefon')} placeholder={tx('Telefon')} />
              </div>
              <div className="flex gap-2 flex-wrap">
                <Button
                  onClick={async () => {
                    if (!gastForm.validate(['vorname', 'nachname'])) return;
                    const created = await servicePort.create('gaesteverwaltung', gastForm.payload());
                    await fetchAll();
                    const vorname = gastForm.get('vorname') as string ?? '';
                    const nachname = gastForm.get('nachname') as string ?? '';
                    buchung.set('gast', created.id, `${vorname} ${nachname}`.trim());
                    gastForm.reset();
                    setShowGastCreate(false);
                    setStep(2);
                  }}
                >
                  {tx('Anlegen & auswählen')}
                </Button>
                <Button variant="ghost" onClick={() => setShowGastCreate(false)}>
                  {tx('Abbrechen')}
                </Button>
              </div>
            </div>
          ) : undefined}
        />
      )}

      {/* Schritt 2: Zimmer wählen */}
      {step === 2 && (
        <EntitySelectStep
          items={zimmerverwaltung.map(z => ({
            id: z.record_id,
            title: z.fields.zimmernummer
              ? `${tx('Zimmer')} ${z.fields.zimmernummer}${z.fields.bezeichnung ? ` — ${z.fields.bezeichnung}` : ''}`
              : z.fields.bezeichnung ?? z.record_id,
            subtitle: z.fields.zimmertyp?.label,
            stats: [
              { label: tx('Max. Personen'), value: z.fields.max_personen ?? '—' },
              { label: tx('Preis/Nacht'), value: z.fields.preis_pro_nacht != null ? formatCurrency(z.fields.preis_pro_nacht) : '—' },
            ],
          }))}
          selectedId={buchung.get('zimmer') as string | undefined}
          onSelect={id => {
            const z = zimmerverwaltung.find(x => x.record_id === id);
            const label = z?.fields.zimmernummer
              ? `${tx('Zimmer')} ${z.fields.zimmernummer}`
              : z?.fields.bezeichnung ?? id;
            buchung.set('zimmer', id, label);
            setStep(3);
          }}
          searchPlaceholder={tx('Zimmer suchen …')}
          emptyText={tx('Kein Zimmer gefunden')}
        />
      )}

      {/* Schritt 3: Zeitraum & Details */}
      {step === 3 && (
        buchung.get('zimmer') ? (
          <div className="space-y-5">
            <div className="space-y-2">
              <p className="text-sm font-medium">{tx('Aufenthaltszeitraum')}</p>
              <AvailabilityRangePicker
                {...buchung.range('anreise', 'abreise', { blocked })}
                disablePast
                legend
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor={buchung.fieldId('anzahl_personen')}>
                {tx('Anzahl Personen')}
              </label>
              <Input
                {...buchung.number('anzahl_personen')}
                min={1}
                max={maxPersonen}
              />
              {selectedZimmer?.fields.max_personen != null && (
                <p className="text-xs text-muted-foreground">
                  {tx('Maximal')} {selectedZimmer.fields.max_personen} {tx('Personen für dieses Zimmer')}
                </p>
              )}
              {(() => {
                const val = buchung.get('anzahl_personen');
                const n = val != null ? Number(val) : NaN;
                if (!isNaN(n) && n > maxPersonen) {
                  return (
                    <p className="text-xs text-destructive">
                      {tx('Maximale Personenzahl überschritten')}
                    </p>
                  );
                }
                return null;
              })()}
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">{tx('Buchungsstatus')}</p>
              <ChoiceGroup
                {...buchung.choice('buchungsstatus')}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor={buchung.fieldId('buchungsnotizen')}>
                {tx('Buchungsnotizen')} <span className="text-muted-foreground text-xs">{tx('(optional)')}</span>
              </label>
              <Textarea {...buchung.field('buchungsnotizen')} rows={3} />
            </div>

            <StepNav
              onNext={() => {
                const val = buchung.get('anzahl_personen');
                const n = val != null ? Number(val) : NaN;
                if (!isNaN(n) && n > maxPersonen) return false;
                return buchung.validate(['anreise', 'abreise', 'anzahl_personen', 'buchungsstatus']);
              }}
              nextStepLabel={tx('Prüfen')}
            />
          </div>
        ) : (
          <StepNav onBack={() => setStep(2)} nextDisabled>
            <p className="text-sm text-muted-foreground">{tx('Bitte zuerst ein Zimmer auswählen.')}</p>
          </StepNav>
        )
      )}

      {/* Schritt 4: Zusammenfassung */}
      {step === 4 && !submit.done && (
        <SummaryStep
          forms={[buchung]}
          submit={submit}
          whatHappensNext={tx('Die Buchung wird sofort angelegt und erscheint in der Buchungsübersicht.')}
          confirmLabel={tx('Buchung anlegen')}
        />
      )}

      {/* Erfolgsmeldung */}
      {submit.result && (
        <SuccessStep
          result={submit.result}
          forms={[buchung]}
          title={tx('Buchung angelegt')}
          whatHappensNext={tx('Für Check-in und Check-out den Ablauf „Aufenthalt verwalten" nutzen.')}
          next={[
            { label: tx('Weitere Buchung anlegen'), onClick: restart },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}

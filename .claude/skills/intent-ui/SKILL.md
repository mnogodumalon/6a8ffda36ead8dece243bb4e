---
name: intent-ui
description: |
  Activate this skill when:
  - Building an intent-specific UI page (src/pages/intents/*.tsx)
  - Creating multi-step task workflows that span multiple entities
  - Building wizard/stepper interfaces for complex user tasks
allowed-tools:
  - Read
  - Write
  - Edit
  - Bash
  - Glob
  - Grep
---

# Intent UI Building Skill

Build a **multi-step task workflow** — NOT a record list with different styling.

---

## What Makes an Intent UI (vs a record list)

Every entity already has a record list on the Living Apps platform. An intent UI is fundamentally different:

| Platform record list (already exists) | Intent UI (what you build) |
|---|---|
| Shows ONE entity's records | Orchestrates MULTIPLE entities in one flow |
| Generic table + search + dialogs | Task-specific steps with clear progression |
| Creates one record at a time | Often creates MANY records in one flow |
| No context between actions | Live feedback: totals, counts, progress |
| No clear start/end | Wizard with start → steps → summary → success |

**If your intent UI is just a table/list/kanban of ONE entity — you're building a record list, not an intent UI. Stop and redesign.**

---

## Your Workflow

1. **Read `src/types/app.ts` FIRST** to learn the exact field names for each entity type. NEVER guess field names.
2. **Write the complete file** with `Write` tool — one shot, no read-back.
3. Do NOT run `npm run build` and do NOT run the `scripts/check-*.mjs` gates — both belong to the
   orchestrator, which runs them after it has wired your page into `App.tsx` and `src/config/intents.ts`.
   `check-intents` in particular CANNOT pass while you are working (it verifies the route and the registry
   entry, neither exists yet). Write the file and stop.

---

## The journey layer — you write sentences and composition, the layer does the mechanics

Every flow page is built from the SAME pre-generated pieces. Validation, required checks, focus
management, the error summary, the draft, idempotent retries, the reference number, copy/print, deep
links and accessibility are all inside them. You never re-implement any of it; the gate rejects a page
that bypasses the layer (`check-intents`: `useJourneySubmit`, `<SummaryStep>`, `<SuccessStep>` must be present).

```tsx
/**
 * Werkzeug zuweisen — 4-Schritt-Wizard.
 * Steps: 1) Werkzeug wählen → 2) Mitarbeiter wählen → 3) Details → 4) Prüfen & anlegen.
 * Reads: werkzeuge, mitarbeiter. Writes: werkzeugzuweisungen.
 * Composes: IntentWizardShell, EntitySelectStep, ChoiceGroup, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { DatePicker } from '@/components/DatePicker';
import { Textarea } from '@/components/ui/textarea';
import { IntentWizardShell, type WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { ChoiceGroup } from '@/components/blocks/ChoiceGroup';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { useStepForm, useJourneySubmit } from '@/lib/journey';
import { servicePort } from '@/services/journeyPort';
import { useDashboardData } from '@/hooks/useDashboardData';
import { tx } from '@/i18n';

const STEPS: WizardStep[] = [
  { label: 'Werkzeug' }, { label: 'Mitarbeiter' }, { label: 'Details' }, { label: 'Prüfen' },
];

export default function WerkzeugZuweisenPage() {
  const { werkzeuge, mitarbeiter, loading, error, fetchAll } = useDashboardData();
  const [step, setStep] = useState(1);

  // ONE form per entity you write. `steps` maps each field to the step that asks it —
  // that is what drives "Ändern" in the summary and the answer chips.
  const zuweisung = useStepForm('werkzeugzuweisungen', {
    steps: { werkzeug: 1, mitarbeiter: 2, ausgabedatum: 3, zustand_bei_rueckgabe: 3, notizen: 3 },
  });
  // The plan: what gets written, in order. Retries repeat ONLY what failed.
  const submit = useJourneySubmit(servicePort, [
    { key: 'zuweisung', entity: 'werkzeugzuweisungen', form: zuweisung, primary: true },
  ], { draftKey: 'werkzeug-zuweisen' });

  const restart = () => { submit.reset(); zuweisung.reset(); setStep(1); };

  return (
    <IntentWizardShell
      title={tx('Werkzeug zuweisen')}
      steps={STEPS} currentStep={step} onStepChange={setStep}
      loading={loading} error={error} onRetry={fetchAll}
      forms={[zuweisung]} draftKey="werkzeug-zuweisen"
      intro={{ description: tx('Ein Werkzeug an eine Person ausgeben.'), needs: [tx('Werkzeugnummer'), tx('Name der Person')] }}
    >
      {step === 1 && (
        <EntitySelectStep
          items={werkzeuge.map(w => ({ id: w.record_id, title: w.fields.werkzeugname ?? '' }))}
          onSelect={id => { zuweisung.set('werkzeug', id, werkzeuge.find(w => w.record_id === id)?.fields.werkzeugname); setStep(2); }}
        />
      )}
      {step === 2 && (
        <EntitySelectStep
          items={mitarbeiter.map(m => ({ id: m.record_id, title: `${m.fields.vorname ?? ''} ${m.fields.nachname ?? ''}` }))}
          onSelect={id => { zuweisung.set('mitarbeiter', id, `${mitarbeiter.find(m => m.record_id === id)?.fields.vorname ?? ''}`); setStep(3); }}
        />
      )}
      {step === 3 && (
        <div className="space-y-4">
          <DatePicker {...zuweisung.date('ausgabedatum')} />
          <ChoiceGroup {...zuweisung.choice('zustand_bei_rueckgabe')} />
          <Textarea {...zuweisung.field('notizen')} rows={3} />
          <StepNav onNext={() => zuweisung.validate(['ausgabedatum', 'zustand_bei_rueckgabe'])} nextStepLabel={tx('Prüfen')} />
        </div>
      )}
      {step === 4 && !submit.done && (
        <SummaryStep forms={[zuweisung]} submit={submit}
          whatHappensNext={tx('Die Zuweisung erscheint sofort in der Werkzeugliste des Mitarbeiters.')} />
      )}
      {submit.result && (
        <SuccessStep result={submit.result} forms={[zuweisung]}
          next={[{ label: tx('Weitere Zuweisung'), onClick: restart }, { label: tx('Zum Dashboard'), href: '#/' }]}
          whatHappensNext={tx('Bei der Rückgabe den Ablauf „Werkzeug zurücknehmen" nutzen.')} />
      )}
    </IntentWizardShell>
  );
}
```

That is a complete, gate-green flow in ~80 lines. What you add on top is the domain: which records are
eligible in a selection step, the texts, the order of steps, extra context (a BudgetTracker, stats on the
select cards, a live total).

### What the layer owns — never rebuild these

| Concern | Where it lives | Your part |
|---|---|---|
| Required / format validation, messages with the real field label | `useStepForm` (generated rules) | `form.validate([...])` in `StepNav onNext` |
| `aria-invalid`, `aria-describedby`, `type`, `inputMode`, `autoComplete` | `form.field()` bindings | spread them |
| Error summary + focus on the first invalid field | Shell (`forms=`) + `validate()` | nothing |
| "Alles richtig?" with Ändern-links, missing list, confirm | `<SummaryStep forms submit>` | one `whatHappensNext` sentence |
| Idempotent writes, per-step status, retry of the failed step only | `useJourneySubmit` plan | the plan array |
| Reference (`W-42D81A`), facts, copy, print, next actions | `<SuccessStep result>` | 2–3 `next` actions + a sentence |
| Draft in localStorage, "Entwurf von gestern fortgesetzt", Verwerfen | Shell (`draftKey=` + `forms=`) | the key |
| `?step=N` deep link, step buttons, `aria-current`, live region, focus move | Shell | nothing |
| Answer chips of earlier steps | Shell (`forms=`) | nothing |
| Conditional steps | `steps[i].enabledIf` | one boolean |

### Bindings — one per field kind

```tsx
<Input {...f.field('name')} />                         // text · email · tel · url (type/inputMode/autoComplete set for you)
<Textarea {...f.field('notizen')} rows={3} />          // textarea
<Input {...f.number('menge')} />                       // number (decimal keyboard, step="any")
<DatePicker {...f.date('termin')} />                   // date · datetime — never <Input type="date">
<ChoiceGroup {...f.choice('status')} />                // lookup with ≤ 6 options (the ◈ line says "choice")
<Checkbox {...f.checkbox('newsletter')} />             // bool
<Combobox {...f.record('kunde')} items={…} />          // applookup as dropdown
<AvailabilityRangePicker {...f.range('anreise', 'abreise', { blocked })} />   // a date PAIR is one input
```

For a selection step, `EntitySelectStep` stays the block — store the pick with its display name so the
summary can show it: `onSelect={id => f.set('kunde', id, labelOfThatRecord)}`.

Show a field's error only if you render a custom control that has no `invalid` prop:
`{f.error('menge') && <p id={`${f.fieldId('menge')}-error`} className="text-xs text-destructive">{f.error('menge')}</p>}`.

```tsx
// ❌ WRONG — hand-rolled gating, no message, no focus, nothing for screen readers
<Button disabled={!name || !datum} onClick={() => setStep(3)}>Weiter</Button>

// ✅ RIGHT — the layer validates, names the field, focuses it; the button says where it leads
<StepNav onNext={() => f.validate(['name', 'datum'])} nextStepLabel="Zimmer wählen" />
```

### The plan — creates as data

```tsx
// one record
useJourneySubmit(servicePort, [{ key: 'buchung', entity: 'buchungen', form: buchung, primary: true }], { draftKey })

// chained: the second record references the first — `link` fills the applookup with the created id
useJourneySubmit(servicePort, [
  { key: 'auftrag',   entity: 'auftraege',          form: auftrag, primary: true },
  { key: 'protokoll', entity: 'wartungsprotokolle', form: protokoll, needs: ['auftrag'], link: { auftrag: 'auftrag' } },
])

// values the user never typed (a status, a computed number) — merged over the form payload
{ key: 'buchung', entity: 'buchungen', form: buchung, values: { status: 'offen', naechte } }

// N children from a list (bulk): one step per child, keys must be unique
...gaeste.map(g => ({ key: `einladung-${g.record_id}`, entity: 'einladungen', values: { gast: g.record_id, veranstaltung: eventId, status: 'eingeladen' } }))

// anything else: `run` gets { port, done } and returns the record (or nothing)
{ key: 'status', run: async ({ done }) => { await LivingAppsService.updateAuftraegeEntry(done.auftrag.id, { status: 'in_arbeit' }); } }
```

Record ids go in as PLAIN IDS (`'6943fe…'`) — the port turns them into the reference form the API
wants. Never build URLs with `createRecordUrl` inside a plan. Never `fetchAll()` before the success
screen: `submit.result` IS the result — the success step renders from it, a refetched list never proves
that a write happened.

```tsx
// ❌ WRONG — try/catch pyramid, duplicates on retry, success from a refetch
const a = await LivingAppsService.createAuftraegeEntry({...}); await LivingAppsService.createTermineEntry({ auftrag: createRecordUrl(APP_IDS.AUFTRAEGE, a.record_id) }); await fetchAll(); setDone(true);

// ✅ RIGHT — two plan steps; retry repeats only the failed one; SuccessStep renders from submit.result
```

### Read the ◈ line of the brief — it names the input form each field wants

The orchestrator quotes the entity's shapes from `.entity_summary`:

- `anreise+abreise → range candidate` — when the ORCHESTRATOR decided it is a **stay** (your brief says
  `Belegung: per zimmer; frei wenn status ∈ storniert`), never two date fields: `AvailabilityRangePicker`
  with `{...f.range('anreise', 'abreise', { blocked })}`. `blocked` comes from ONE function, never from your
  own filter: `occupancyFor('buchungen', buchungen, { resource: f.get('zimmer') as string })` — it applies
  the rule from `src/config/journey.ts` (stay pair, booked resource, statuses that do not occupy). The
  public page calls the same function, so both calendars always agree. Pick the resource in a step BEFORE
  the calendar. No rule in the brief → the pair is not a stay → two DatePickers are right.

```tsx
// ❌ WRONG — a private rule; the public form has a different one and the two calendars disagree
const blocked = buchungen.filter(b => b.fields.status?.key === 'bestaetigt').map(b => ({ start: b.fields.anreise!, end: b.fields.abreise }));
// ✅ RIGHT — the decided rule, identical on every door
const blocked = occupancyFor('buchungen', buchungen, { resource: f.get('zimmer') as string });
```
- `status → choice (3 options)` — `ChoiceGroup`, not a `<Select>`.
- `kunde → record (kunden, EntitySelectStep)` — a selection step with search, never an id field.
- `menge → stock` — show the available quantity next to the input and warn when the entry exceeds it
  (`<p className="text-xs text-destructive">` — warn, don't block; the platform allows it).

The field is the fallback, not the default: pick the form that fits the data.

---

## Pre-Generated Shared Components (USE THESE — do NOT recreate!)

### IntentWizardShell
Props: `steps: { label, key?, enabledIf? }[]`, `currentStep`/`onStepChange` (1-based), `title?`/`subtitle?`
(omit `title` inside a `PublicShell` that already renders the heading), `loading?`/`error?`/`onRetry?` from
`useDashboardData()`, `back?: { href, label } | false`, `forms?: StepForm[]`, `draftKey?`, `intro?: { description?, needs?, startLabel? }` — `description` is ONE short sentence (max 90 chars) saying what the flow achieves; never list the steps in it, the shell renders them right below (gate 3d).
Renders the header back link (to `#/` unless you say otherwise — do NOT add a second one), the step
indicator, progress text, draft bar, answer chips, error summary. `useWizard()` (from the same module) gives
blocks inside the shell `next()`, `prev()`, `goTo()`, `nextLabel`.

**Every step must survive arriving cold via `?step=N`** — the shell restores the step number and, with
`draftKey`, the values. A step gated on a value that is missing shows the way back, never a blank body:

```tsx
// ❌ blank body on reload
{step === 3 && createdId && (…)}
// ✅ the missing prerequisite sends the user back
{step === 3 && (zuweisung.get('werkzeug') ? (…) : <StepNav onBack={() => setStep(1)} nextDisabled>{tx('Dieser Schritt braucht die Auswahl aus Schritt 1.')}</StepNav>)}
```

### EntitySelectStep — "pick an item" step WITH inline create
```tsx
const gastForm = useStepForm('gaeste', { fields: ['vorname', 'nachname', 'telefon'] });
const [showCreate, setShowCreate] = useState(false);

<EntitySelectStep
  items={gaeste.map(g => ({ id: g.record_id, title: `${g.fields.vorname ?? ''} ${g.fields.nachname ?? ''}`,
    subtitle: g.fields.telefon, stats: [{ label: tx('Buchungen'), value: countFor(g.record_id) }] }))}
  onSelect={id => { buchung.set('gast', id, titleOf(id)); setStep(2); }}
  createLabel={tx('Neuen Gast anlegen')}
  onCreateNew={() => setShowCreate(true)}
  createDialog={showCreate && (
    <div className="rounded-2xl border p-4 space-y-3">
      <Input {...gastForm.field('vorname')} placeholder={tx('Vorname')} />
      <Input {...gastForm.field('nachname')} placeholder={tx('Nachname')} />
      <Input {...gastForm.field('telefon')} placeholder={tx('Telefon')} />
      <Button onClick={async () => {
        if (!gastForm.validate()) return;
        const created = await servicePort.create('gaeste', gastForm.payload());   // the port shapes the payload
        await fetchAll();
        buchung.set('gast', created.id, `${gastForm.get('vorname')} ${gastForm.get('nachname')}`);
        setShowCreate(false); setStep(2);
      }}>{tx('Anlegen')}</Button>
    </div>
  )}
/>
```
Props: `items: {id, title, subtitle?, status?, stats?, icon?}[]`, `onSelect(id)`, `selectedId?`, `createLabel?`,
`onCreateNew?`, `createDialog?` (rendered above the list), `searchPlaceholder?`, `emptyText?`/`emptyIcon?`,
`columns?`. The mini-form is the step's OWN 2–4 fields — never the generic `{Entity}Dialog` (see below).

**Make the cards recognisable.** A card with only a name and an e-mail is a list, not a choice. Give every
item what people recognise a record by — the `^` fields of the brief — as `subtitle` (one secondary
identifier: room number, phone, city) and 1–3 `stats` (facts that help the decision: last stay, open
amount, capacity, price). Pass `selectedId={f.get('gast') as string}` so a return to the step shows the
current pick. The block draws an initials avatar when you pass no `icon`, lays items out in two columns
from four items on, and searches title, subtitle and stats.

```tsx
// ❌ a wall of identical tiles
items={gaeste.map(g => ({ id: g.record_id, title: g.fields.name ?? '' }))}
// ✅ recognisable at a glance
items={gaeste.map(g => ({
  id: g.record_id, title: `${g.fields.vorname ?? ''} ${g.fields.nachname ?? ''}`,
  subtitle: g.fields.ort, status: g.fields.status ? { key: g.fields.status.key, label: g.fields.status.label } : undefined,
  stats: [{ label: tx('Buchungen'), value: countFor(g.record_id) }, { label: tx('Zuletzt'), value: formatDate(lastStay(g.record_id)) }],
}))}
selectedId={f.get('gast') as string}
```

### StepNav · SummaryStep · SuccessStep · ChoiceGroup
- `StepNav`: `onBack?`, `onNext?` (return `false`/`form.validate(...)` to stay), `nextStepLabel?` ("Weiter: X"),
  `nextLabel?`, `backLabel?`, `nextDisabled?`, `hideBack?`, `busy?`, children between the buttons.
- `SummaryStep`: `forms` + `submit` (required), `whatHappensNext?`, `title?`, `confirmLabel?`,
  `items?: { key, label, value, step?, keys, fieldId }[]` for extra rows (a computed total).
- `SuccessStep`: `result` (required — only `submit.result` fits), `next: { label, href? | onClick? }[]`
  (first = primary; hrefs only `#/` or `#/intents/<slug>`), `forms?` (facts), `title?`, `whatHappensNext?`.
- `ChoiceGroup`: spread `f.choice(key)`; `allowClear?` for optional choices.

### BudgetTracker
`<BudgetTracker budget={n} booked={m} label?="Materialkosten" showRemaining? />` — render only when a budget
exists (`budget <= 0` shows a deliberate bar-less card).

### StatusBadge
`<StatusBadge statusKey={r.fields.status?.key} label={r.fields.status?.label} />`; same colours via
`getStatusColor(key)`. Colours a fixed table of ~30 German keys; unknown keys render neutral — never
rebuild the table.

### AvailabilityRangePicker
`blocked: { start, end? }[]` (ISO, `end` EXCLUSIVE — the departure day frees the resource), `value`/`onChange`
(`f.range(...)` provides both), `minNights?`, `months?`, `disablePast?`, `legend?`. Occupied nights are
struck through and unselectable; back-to-back bookings work. Data can go stale while the form is open — the
form re-validates the range on confirm.

---

## CRITICAL: NEVER use the pre-generated `{Entity}Dialog` inside an intent UI

The `{Entity}Dialog` components are the generic CRUD forms: every field, one modal, every situation. A
wizard step shows only what THIS decision needs, in the most ergonomic form.

```tsx
// ❌ DON'T — the full 10-field modal over the wizard
{step === 3 && <BuchungenDialog open onSubmit={…} />}
// ❌ DON'T — the CRUD dialog as the "Neu erstellen" slot
<EntitySelectStep createDialog={<KundenDialog open onSubmit={…} />} />
// ✅ DO — a useStepForm with `fields: [...]` for the 2–4 fields that matter, created through the port
```

`check-intents` rejects any `@/components/dialogs/*` import.

---

## CRITICAL: Never link the user from an intent UI to a platform record list

Allowed link targets: `#/` (dashboard) and `#/intents/<other-slug>` (follow-up flow). The sidebar owns the
record lists. On success the `next` actions are "do it again" (reset), the follow-up flow, the dashboard —
never "Zur Buchungsübersicht".

---

## Anti-Patterns (DO NOT BUILD)

- ❌ Status kanban / filtered table / read-only stats of ONE entity → dashboard or platform list
- ❌ A hand-written summary, success screen, draft, retry guard or validation → the layer owns them
- ❌ Two date fields for a stay → `AvailabilityRangePicker`
- ❌ Building record URLs (`createRecordUrl`) inside a plan → plain ids, the port converts

---

## Technical Rules

These are MANDATORY — violation causes TypeScript build errors, gate failures or runtime crashes:

- **Rules of Hooks**: ALL hooks before any early return. `check-hooks` (ESLint) fails otherwise.
- **The journey layer**: `useJourneySubmit` + `<SummaryStep>` + `<SuccessStep>` in every flow (`check-intents`).
- **Import hygiene**: only import what you use (`tsc` strict).
- **No `{Entity}Dialog`**, **no platform-list links** — see above.
- **No `toISOString()` anywhere in the file** — `check-intents` scans the whole file. The bindings and
  `DatePicker` already yield the right strings; for anything else use `format(d, 'yyyy-MM-dd')` /
  `format(d, "yyyy-MM-dd'T'HH:mm")` from date-fns.
- **Delete = undo, not confirm**: a record you remove in a flow goes through `undoToast(msg, () => recreate)`
  from `@/lib/polish` — never a confirm dialog (`check-intents` flags a `delete…Entry` call without `undoToast`).
- **`<SelectItem>` never gets an empty value** (Radix throws): use `ChoiceGroup` or the `'none'` sentinel and
  keep the sentinel out of the payload; name the local state differently from the field
  (`check-lookup-keys` reads `<field>: '<literal>'` as a write).
- **Lookup keys come from `LOOKUP_OPTIONS`** (`@/types/app`) — index with `?.` on both levels and `?? []`;
  never guess a key (`check-lookup-keys`). Prefer `options[0]?.key` over a literal for a default.
- **When you replace a declaration, grep for its callers** — a deleted setter with a surviving call is TS2304.
- **No Bash file ops, no read-back, touch-friendly (no hover-only buttons).**

## Data Access

- Reads: `useDashboardData()` — plain arrays per entity (`kunden` is `Kunden[]`), `{entity}Map` (a real
  `Map`) for applookup targets, `loading`, `error`, `fetchAll()` (after an inline create).
- Writes: the plan via `servicePort` (`@/services/journeyPort`). Direct `LivingAppsService.update…Entry` /
  `delete…Entry` only for side effects outside the plan (an undo, a status flip in a `run` step).
- Field names: `src/types/app.ts`. Method names are spelled in your brief — copy them.
- Required fields carry `!` in the brief; the generated rules enforce them in `form.validate()` and the
  summary. A required field the step deliberately does not ask must be supplied in `values` (or the
  summary will list it as missing).

## Available Libraries

- **shadcn/ui** (`@/components/ui/*`): Button, Input, Textarea, Checkbox, Select, Badge, Dialog, Tabs.
- **@tabler/icons-react**: all icons prefixed `Icon`; `stroke` prop, not `strokeWidth`.
- **date-fns**: `format`, `parseISO`, `differenceInCalendarDays`, `addDays`; locale via `dateFnsLocale()` from `@/i18n`.

## Design Tokens

Use the existing CSS custom properties — do NOT create new ones: `bg-card`, `bg-secondary`, `bg-primary`,
`bg-destructive/10`, `text-foreground`, `text-muted-foreground`, `text-primary-foreground`, `rounded-2xl`,
`shadow-lg` for card wrappers.

## Reusable Blocks (src/components/blocks/)

A reusable presentational piece of a step (a slot grid, option tiles, a quantity stepper) goes to
`src/components/blocks/<Name>.tsx`. Blocks are shared with PUBLIC pages, so they are strictly
**props in, callbacks out, no data access** — a block that needs data takes `port: JourneyPort` as a
prop and calls `port.list(...)` / `port.create(...)`; it never imports `livingAppsService`,
`useDashboardData`, `publicClient`, `@/services/journeyPort` or `@/lib/journey/publicPort`
(`check-blocks` fails the build). The page picks the door.

```tsx
// ❌ WRONG — the block chose a door, now it only works logged-in
export function SlotGrid() { const { termine } = useDashboardData(); … }
// ✅ RIGHT — the block renders what it is given (or loads through the port it received)
export function SlotGrid({ slots, onSelect }: { slots: Slot[]; onSelect: (s: Slot) => void }) { … }
```

/**
 * Objekt erfassen — 5-Schritt-Wizard + Prüfen.
 * Steps: 1) Name, Art, Epoche → 2) Gemeinde, Standort, Karte → 3) Foto & Wikipedia → 4) Baumeister/Architekten wählen → 5) Besitz & Zustimmung → 6) Prüfen & anlegen.
 * Reads: baumeister_und_architekten. Writes: denkmalobjekte (letzte_pruefung setzt der Flow selbst).
 * Composes: IntentWizardShell, Bound, Field, EntitySelectStep, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { Field } from '@/components/blocks/Field';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText } from '@/lib/journey';
import { useObjektErfassenFlow } from '@/lib/journey/flows/ObjektErfassen';
import { tx } from '@/i18n';

export default function ObjektErfassenPage() {
  const [step, setStep] = useState(1);
  const flow = useObjektErfassenFlow({
    steps: {
      objektname: 1, art: 1, epoche: 1,
      gemeinde: 2, standort: 2, geopos: 2,
      foto: 3, wikipedia_link: 3,
      baumeister_architekten: 4,
      privatbesitz: 5, eigentuemer_zustimmung: 5,
    },
    items: {
      baumeister_architekten: r => ({
        id: r.id,
        title: `${fieldText(r, 'vorname')} ${fieldText(r, 'nachname')}`.trim(),
        subtitle: fieldText(r, 'lebensdaten'),
      }),
    },
  });
  const f = flow.forms.denkmalobjekte;

  return (
    <IntentWizardShell
      title={tx('Objekt erfassen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Ein neues Denkmalobjekt mit Foto und Beteiligten anlegen.'),
        needs: [tx('Name und Gemeinde'), tx('Art und Stilepoche'), tx('Foto (optional)')],
      }}
    >
      <WizardStep label={tx('Objekt')} description={tx('Wie heißt das Objekt, was ist es und aus welcher Epoche stammt es?')}>
        <div className="space-y-4">
          <Bound form={f} name="objektname" />
          <Bound form={f} name="art" />
          <Bound form={f} name="epoche" />
          <StepNav onNext={() => flow.validateStep(1)} nextStepLabel={tx('Standort')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Standort')} description={tx('Wo steht das Objekt? Beschreibe den Ort und setze die Position auf der Karte.')}>
        <div className="space-y-4">
          <Bound form={f} name="gemeinde" />
          <Bound form={f} name="standort" rows={3} />
          <Bound form={f} name="geopos" />
          <StepNav onBack={() => setStep(1)} onNext={() => flow.validateStep(2)} nextStepLabel={tx('Foto')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Foto & Link')} description={tx('Lade ein Foto hoch und verlinke den Wikipedia-Artikel.')}>
        <div className="space-y-4">
          <Bound form={f} name="foto" />
          <Bound form={f} name="wikipedia_link" placeholder={tx('https://de.wikipedia.org/wiki/…')} />
          <StepNav onBack={() => setStep(2)} onNext={() => flow.validateStep(3)} nextStepLabel={tx('Beteiligte')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Beteiligte')} description={tx('Wähle die Baumeister und Architekten aus der Personenliste — auch mehrere.')}>
        <div className="space-y-4">
          <Field form={f} name="baumeister_architekten">
            <EntitySelectStep
              {...flow.picks.baumeister_architekten.select}
              {...flow.pickMany('baumeister_architekten')}
              searchPlaceholder={tx('Vor- oder Nachname …')}
              avatar="initials"
            />
          </Field>
          <StepNav onBack={() => setStep(3)} onNext={() => flow.validateStep(4)} nextStepLabel={tx('Besitz')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Besitz')} description={tx('Ist das Objekt in Privatbesitz und darf es veröffentlicht werden?')}>
        <div className="space-y-4">
          <Bound form={f} name="privatbesitz" />
          <Bound form={f} name="eigentuemer_zustimmung" />
          <StepNav onBack={() => setStep(4)} onNext={() => flow.validateStep(5)} nextStepLabel={tx('Prüfen')} />
        </div>
      </WizardStep>

      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            whatHappensNext={tx('Das Objekt wird angelegt und mit dem heutigen Datum als zuletzt geprüft vermerkt.')}
          />
        )}
      </WizardStep>

      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          whatHappensNext={tx('Im nächsten Schritt kannst du das Objekt prüfen.')}
          next={[
            { label: tx('Objekt prüfen'), href: '#/intents/objekt-pruefen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}

/**
 * Objekt prüfen — 3-Schritt-Wizard.
 * Steps: 1) Ein lange nicht geprüftes Objekt auswählen → 2) Wikipedia-Link, Privatbesitz und Zustimmung kontrollieren → 3) Prüfung bestätigen.
 * Reads: denkmalobjekte. Writes: denkmalobjekte (Update inkl. letzte_pruefung = jetzt).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldDate } from '@/lib/journey';
import { useObjektPruefenFlow } from '@/lib/journey/flows/ObjektPruefen';
import { tx } from '@/i18n';

function lastCheckText(iso: string | null): string {
  if (!iso) return tx('Noch nie geprüft');
  try {
    return tx`Zuletzt geprüft am ${format(parseISO(iso), 'dd.MM.yyyy')}`;
  } catch {
    return tx('Noch nie geprüft');
  }
}

export default function ObjektPruefenPage() {
  const [step, setStep] = useState(1);
  const flow = useObjektPruefenFlow({
    steps: { denkmalobjekte: 1, wikipedia_link: 2, privatbesitz: 2, eigentuemer_zustimmung: 2 },
    items: {
      denkmalobjekte: r => ({
        id: r.id,
        title: fieldText(r, 'objektname'),
        subtitle: [fieldText(r, 'gemeinde'), lastCheckText(fieldDate(r, 'letzte_pruefung'))].filter(Boolean).join(' · '),
      }),
    },
  });

  const picked = flow.forms.denkmalobjekte.get('denkmalobjekte') !== undefined;

  return (
    <IntentWizardShell
      title={tx('Objekt prüfen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Ein Objekt kontrollieren und den Prüfzeitpunkt festhalten.'),
        needs: [tx('Wikipedia-Link des Objekts'), tx('Angaben zu Privatbesitz und Zustimmung')],
      }}
    >
      <WizardStep label={tx('Objekt')} description={tx('Wähle das Objekt, das du prüfen möchtest.')}>
        <EntitySelectStep
          {...flow.picks.denkmalobjekte.select}
          {...flow.pick('denkmalobjekte')}
          searchPlaceholder={tx('Name oder Gemeinde …')}
        />
      </WizardStep>
      <WizardStep
        label={tx('Kontrolle')}
        description={tx('Link, Privatbesitz und Zustimmung kontrollieren und bei Bedarf ändern.')}
      >
        <div className="space-y-4">
          <Bound form={flow.forms.denkmalobjekte} name="wikipedia_link" />
          <Bound form={flow.forms.denkmalobjekte} name="privatbesitz" />
          <Bound form={flow.forms.denkmalobjekte} name="eigentuemer_zustimmung" />
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => flow.validateStep(2)}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>
      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            items={[{ key: 'letzte_pruefung', label: tx('Prüfzeitpunkt'), value: tx('Jetzt') }]}
            whatHappensNext={tx('Das Objekt gilt ab sofort als geprüft; der Prüfzeitpunkt wird gespeichert.')}
          />
        )}
      </WizardStep>
      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[
            { label: tx('Objekt erfassen'), href: '#/intents/objekt-erfassen' },
            { label: tx('Doppelte Erfassung zuordnen'), href: '#/intents/doppelerfassung-zuordnen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}

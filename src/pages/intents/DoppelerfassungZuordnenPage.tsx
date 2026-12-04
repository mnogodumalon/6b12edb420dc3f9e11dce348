/**
 * Doppelerfassung zuordnen — 3-Schritt-Wizard.
 * Steps: 1) Doppelt erfasstes Objekt wählen → 2) Führendes Objekt wählen → 3) Prüfen & speichern.
 * Reads: denkmalobjekte (objektname, art, epoche, gemeinde). Writes: denkmalobjekte (fuehrendes_objekt, update).
 * Composes: IntentWizardShell, WizardStep, EntitySelectStep, SummaryStep, SuccessStep.
 */
import { useRef } from 'react';
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldLookup, fieldText } from '@/lib/journey';
import { useDoppelerfassungZuordnenFlow } from '@/lib/journey/flows/DoppelerfassungZuordnen';
import { tx } from '@/i18n';

export default function DoppelerfassungZuordnenPage() {
  const [step, setStep] = useState(1);
  // the duplicate itself must not be offered as its own leading object
  const duplicateId = useRef<string | null>(null);

  const flow = useDoppelerfassungZuordnenFlow({
    steps: { denkmalobjekte: 1, fuehrendes_objekt: 2 },
    items: {
      denkmalobjekte: r => ({
        id: r.id,
        title: fieldText(r, 'objektname'),
        subtitle: [fieldText(r, 'gemeinde'), fieldLookup(r, 'art')?.label, fieldLookup(r, 'epoche')?.label]
          .filter(Boolean)
          .join(' · '),
      }),
      fuehrendes_objekt: r => ({
        id: r.id,
        title: fieldText(r, 'objektname'),
        subtitle: [fieldText(r, 'gemeinde'), fieldLookup(r, 'art')?.label, fieldLookup(r, 'epoche')?.label]
          .filter(Boolean)
          .join(' · '),
      }),
    },
    where: {
      fuehrendes_objekt: r => r.id !== duplicateId.current,
    },
  });

  duplicateId.current = flow.pick('denkmalobjekte').selectedId ?? null;

  return (
    <IntentWizardShell
      title={tx('Doppelte Erfassung zuordnen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Ordne ein doppelt erfasstes Objekt seinem führenden Objekt zu, damit es auf der Karte nur einmal erscheint.'),
        needs: [tx('Das doppelt erfasste Objekt'), tx('Das führende Objekt')],
      }}
    >
      <WizardStep label={tx('Doppelt erfasst')} description={tx('Welches Objekt wurde doppelt erfasst?')}>
        <EntitySelectStep
          {...flow.picks.denkmalobjekte.select}
          {...flow.pick('denkmalobjekte')}
          searchPlaceholder={tx('Objektname oder Gemeinde …')}
        />
      </WizardStep>
      <WizardStep
        label={tx('Führendes Objekt')}
        description={tx('Welches Objekt ist der führende Eintrag, der auf der Karte bleibt?')}
        needs={['denkmalobjekte']}
      >
        <EntitySelectStep
          {...flow.picks.fuehrendes_objekt.select}
          {...flow.pick('fuehrendes_objekt')}
          searchPlaceholder={tx('Objektname oder Gemeinde …')}
          emptyText={tx('Es gibt kein weiteres Objekt, dem du dieses zuordnen könntest.')}
        />
      </WizardStep>
      <WizardStep label={tx('Prüfen')} description={tx('Stimmt die Zuordnung?')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            whatHappensNext={tx('Das doppelte Objekt verweist danach auf das führende Objekt und erscheint auf der Karte nicht mehr extra.')}
          />
        )}
      </WizardStep>
      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          undo={flow.undo}
          whatHappensNext={tx('Du kannst die Zuordnung jederzeit zurücknehmen.')}
          next={[
            { label: tx('Objekt erfassen'), href: '#/intents/objekt-erfassen' },
            { label: tx('Objekt prüfen'), href: '#/intents/objekt-pruefen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}

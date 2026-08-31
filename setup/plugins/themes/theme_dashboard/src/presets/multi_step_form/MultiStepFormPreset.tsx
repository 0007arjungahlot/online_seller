import React, { useState, useRef } from 'react';
import type { MultiStepFormBlock } from '../../schema/presets';
import type { DynamicFormBlock } from '../../schema/presets';
import { Button } from '../../primitives/Button';
import { Card } from '../../primitives/Card';
import { DynamicFormPreset } from '../dynamic_form/DynamicFormPreset';
import { StepIndicator } from './StepIndicator';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface MultiStepFormPresetProps {
  block: MultiStepFormBlock;
  onAction: (action: string, payload: unknown) => void;
}

// ── MultiStepFormPreset ───────────────────────────────────────────────────────

/**
 * [FIX-2] Step data persists across Back navigation.
 * Each step's field values are captured in `stepValues` state.
 * When navigating Back, the previous step's saved values are passed as
 * `overrideInitialValues` to DynamicFormPreset so the user sees their data intact.
 */
export function MultiStepFormPreset({ block, onAction }: MultiStepFormPresetProps): React.JSX.Element {
  const [currentStep, setCurrentStep] = useState(0);
  const [stepValues, setStepValues] = useState<Record<string, Record<string, unknown>>>({});

  // Latest values snapshot from the currently displayed step form
  const currentValuesRef = useRef<Record<string, unknown>>({});

  function captureCurrentValues(values: Record<string, unknown>) {
    currentValuesRef.current = values;
  }

  function saveCurrentStep() {
    const step = block.steps[currentStep];
    setStepValues((prev) => ({
      ...prev,
      [step.id]: { ...currentValuesRef.current },
    }));
  }

  function handleNext(_action: string, payload: unknown) {
    // DynamicFormPreset calls onAction with the submitted values
    const step = block.steps[currentStep];
    setStepValues((prev) => ({
      ...prev,
      [step.id]: payload as Record<string, unknown>,
    }));

    if (currentStep < block.steps.length - 1) {
      setCurrentStep((s) => s + 1);
    } else {
      // Final step — merge all step values and emit onCompleteAction
      const merged = Object.values({ ...stepValues, [step.id]: payload as Record<string, unknown> })
        .reduce((acc, vals) => ({ ...acc, ...vals }), {});
      onAction(block.onCompleteAction, merged);
    }
  }

  function handleBack() {
    // Save current step values before going back [FIX-2]
    saveCurrentStep();
    setCurrentStep((s) => Math.max(0, s - 1));
  }

  function handleSkip() {
    if (currentStep < block.steps.length - 1) {
      setCurrentStep((s) => s + 1);
    }
  }

  function handleSaveAndExit(action: string) {
    saveCurrentStep();
    const merged = Object.values(stepValues)
      .reduce((acc, vals) => ({ ...acc, ...vals }), { ...currentValuesRef.current });
    onAction(action, merged);
  }

  const step = block.steps[currentStep];

  // Build a DynamicFormBlock for this step
  const stepFormBlock: DynamicFormBlock = {
    type: 'dynamic_form',
    id: `${block.id}_step_${step.id}`,
    title: step.title,
    subtitle: step.subtitle,
    layout: step.layout,
    fields: step.fields,
    validation: step.validation,
    actions: {
      buttons: [
        // Next / Submit button
        {
          label: currentStep === block.steps.length - 1
            ? 'Submit'
            : (step.nextLabel ?? 'Next'),
          action: `__step_next__`,
          variant: 'primary',
          isSubmit: true,
        },
      ],
      alignment: 'right',
    },
    initialValues: stepValues[step.id],
  };

  return (
    <Card>
      <div style={{ padding: 'var(--space-5)' }}>
        {/* Multi-step title */}
        {block.title && (
          <h2
            style={{
              fontSize: 'var(--text-xl)',
              fontWeight: 'var(--font-bold)',
              color: 'var(--foreground)',
              margin: '0 0 var(--space-5)',
            }}
          >
            {block.title}
          </h2>
        )}

        {/* Step indicator */}
        <StepIndicator
          steps={block.steps.map((s) => ({ id: s.id, title: s.title, icon: s.icon }))}
          currentStepIndex={currentStep}
          showNumbers={block.showStepNumbers ?? true}
          showProgressBar={block.showProgressBar ?? false}
        />

        {/* Step form — rendered without the Card wrapper (we already have one) */}
        <DynamicFormPreset
          block={{
            ...stepFormBlock,
            // Remove card styling from inner form — we're already in a card
          }}
          onAction={(action, payload) => {
            if (action === '__step_next__') {
              handleNext(action, payload);
            } else {
              onAction(action, payload);
            }
          }}
          overrideInitialValues={stepValues[step.id]}
          onValuesSnapshot={captureCurrentValues}
        />

        {/* Navigation footer — Back, Skip, Save & Exit */}
        {(currentStep > 0 || step.canSkip || step.canSaveAndExit) && (
          <div
            style={{
              display: 'flex',
              gap: 'var(--space-2)',
              justifyContent: 'space-between',
              marginTop: 'var(--space-4)',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
              {currentStep > 0 && (
                <Button variant="outline" onClick={handleBack}>
                  {step.backLabel ?? 'Back'}
                </Button>
              )}
              {step.canSkip && (
                <Button variant="ghost" onClick={handleSkip}>
                  {step.skipLabel ?? 'Skip'}
                </Button>
              )}
            </div>
            {step.canSaveAndExit && step.saveAndExitAction && (
              <Button variant="ghost" onClick={() => handleSaveAndExit(step.saveAndExitAction!)}>
                Save & Exit
              </Button>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}

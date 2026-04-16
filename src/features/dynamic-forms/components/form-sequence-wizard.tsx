'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Check, ChevronRight, Loader2 } from 'lucide-react';
import { DynamicForm } from './dynamic-form';
import { DynamicFormSchema } from '../types';

interface FormSequenceWizardProps {
  /** Title for the wizard */
  title: string;
  /** Description of what this sequence accomplishes */
  description?: string;
  /** Current form number (1, 2, or 3) */
  currentForm: number;
  /** Form schemas for each step */
  forms: {
    form1?: DynamicFormSchema;
    form2?: DynamicFormSchema;
    form3?: DynamicFormSchema;
  };
  /** Loading states for each form */
  loading?: {
    form1?: boolean;
    form2?: boolean;
    form3?: boolean;
  };
  /** Callback when a form is completed */
  onFormComplete: (formNumber: number, data: Record<string, any>) => Promise<void>;
  /** Callback when user navigates back */
  onNavigateBack?: () => void;
  /** Whether setup is complete */
  setupCompleted?: boolean;
}

const FORM_TITLES = {
  1: 'Step 1: Basics',
  2: 'Step 2: Deep Dive',
  3: 'Step 3: Final Details',
};

export function FormSequenceWizard({
  title,
  description,
  currentForm,
  forms,
  loading = {},
  onFormComplete,
  onNavigateBack,
  setupCompleted = false,
}: FormSequenceWizardProps) {
  const [submitting, setSubmitting] = useState(false);
  const progress = (currentForm / 3) * 100;

  const currentFormSchema = forms[`form${currentForm}` as keyof typeof forms];
  const isLoading = loading[`form${currentForm}` as keyof typeof loading];

  const handleFormSubmit = async (data: Record<string, any>) => {
    setSubmitting(true);
    try {
      await onFormComplete(currentForm, data);
    } finally {
      setSubmitting(false);
    }
  };

  if (setupCompleted) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2 text-green-600">
            <Check className="w-6 h-6" />
            <CardTitle>Setup Complete!</CardTitle>
          </div>
          <CardDescription>
            All forms have been completed. You can review or edit the information anytime.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={onNavigateBack}>
            Back to Overview
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">{title}</h2>
        {description && (
          <p className="text-muted-foreground mt-1">{description}</p>
        )}
      </div>

      {/* Progress */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">Progress</span>
          <span className="text-muted-foreground">
            Step {currentForm} of 3
          </span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      {/* Step Indicators */}
      <div className="flex items-center justify-between">
        {[1, 2, 3].map((step) => (
          <div
            key={step}
            className={`flex items-center gap-2 ${
              step < currentForm ? 'text-green-600' :
              step === currentForm ? 'text-primary' :
              'text-muted-foreground'
            }`}
          >
            <div
              className={`flex items-center justify-center w-8 h-8 rounded-full border-2 ${
                step < currentForm ? 'bg-green-600 border-green-600 text-white' :
                step === currentForm ? 'border-primary' :
                'border-muted-foreground/30'
              }`}
            >
              {step < currentForm ? (
                <Check className="w-4 h-4" />
              ) : (
                <span className="text-sm font-medium">{step}</span>
              )}
            </div>
            <span className="hidden sm:inline text-sm font-medium">
              {FORM_TITLES[step as keyof typeof FORM_TITLES]}
            </span>
          </div>
        ))}
      </div>

      {/* Current Form */}
      <Card>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center space-y-3">
                <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
                <p className="text-sm text-muted-foreground">
                  Generating form based on previous context...
                </p>
              </div>
            </div>
          ) : currentFormSchema ? (
            <DynamicForm
              schema={currentFormSchema}
              onSubmit={handleFormSubmit}
              isSubmitting={submitting}
            />
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground">
                Form not available. Please try again.
              </p>
              <Button onClick={onNavigateBack} className="mt-4">
                Go Back
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Helper Text */}
      <div className="flex items-start gap-2 p-4 bg-muted/50 rounded-lg">
        <div className="text-sm text-muted-foreground">
          <p className="font-medium mb-1">Why multiple forms?</p>
          <p>
            Each form builds on the previous one to create a comprehensive knowledgebase.
            This progressive approach ensures we capture all relevant information without overwhelming you.
          </p>
        </div>
      </div>
    </div>
  );
}

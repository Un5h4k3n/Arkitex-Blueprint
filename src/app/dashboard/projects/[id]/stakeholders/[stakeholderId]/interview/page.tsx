'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, Wand2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import { getStakeholderAction, updateStakeholderAction } from '@/features/stakeholders/actions/stakeholder-actions';
import { generateStakeholderForm1Action } from '@/features/stakeholders/actions/generate-stakeholder-forms';
import { saveDynamicFormAction, getDynamicFormAction } from '@/features/dynamic-forms/actions';
import { DynamicForm } from '@/features/dynamic-forms/components/dynamic-form';
import { Stakeholder } from '@/features/stakeholders/types';
import { DynamicFormSchema } from '@/features/dynamic-forms/types';

export default function StakeholderInterviewPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;
  const stakeholderId = params.stakeholderId as string;

  const [stakeholder, setStakeholder] = useState<Stakeholder | null>(null);
  const [schema, setSchema] = useState<DynamicFormSchema | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadStakeholder();
  }, [stakeholderId]);

  const loadStakeholder = async () => {
    setLoading(true);
    const result = await getStakeholderAction(stakeholderId);

    if (result.success && result.data) {
      setStakeholder(result.data);

      // If stakeholder already has a form, load it
      if (result.data.formId) {
        const formResult = await getDynamicFormAction(result.data.formId);
        if (formResult.success && formResult.data) {
          setSchema(formResult.data);
        }
      }
    } else {
      toast.error('Failed to load stakeholder');
      router.push(`/dashboard/projects/${projectId}/stakeholders`);
    }

    setLoading(false);
  };

  const handleGenerateQuestionnaire = async () => {
    if (!stakeholder) return;

    setGenerating(true);

    try {
      // Use the unified form generation action
      const result = await generateStakeholderForm1Action(stakeholder.id);

      if (result.success && result.data) {
        setSchema(result.data);
        toast.success('Questionnaire generated!');
        
        // Ensure stakeholder is loaded again or manually update state
        // Doing this so we don't have to trigger a full refresh
        setStakeholder({
          ...stakeholder,
          formId: result.data.id,
          interviewStatus: 'in_progress'
        });
      } else {
        toast.error(result.error || 'Failed to generate questionnaire');
      }
    } catch (error) {
      console.error(error);
      toast.error('Something went wrong');
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = async (formData: Record<string, unknown>) => {
    if (!stakeholder) return;

    setSubmitting(true);

    try {
      const result = await updateStakeholderAction(stakeholder.id, {
        formData,
        interviewStatus: 'completed',
      });

      if (result.success) {
        toast.success('Interview completed!');
        router.push(`/dashboard/projects/${projectId}/stakeholders`);
      } else {
        toast.error('Failed to save responses');
      }
    } catch (error) {
      console.error(error);
      toast.error('Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Loader2 className="w-8 h-8 mx-auto mb-4 animate-spin" />
            Loading...
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!stakeholder) {
    return null;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push(`/dashboard/projects/${projectId}/stakeholders`)}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Stakeholders
        </Button>
      </div>

      <div>
        <h1 className="text-3xl font-bold mb-2">Stakeholder Interview</h1>
        <p className="text-muted-foreground">
          {stakeholder.name} - {stakeholder.role}
        </p>
      </div>

      {!schema ? (
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle>Generate Interview Questionnaire</CardTitle>
            <CardDescription>
              We'll use AI to create a personalized interview questionnaire based on{' '}
              {stakeholder.name}'s role and the project context.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={handleGenerateQuestionnaire} disabled={generating} size="lg">
              {generating ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Generating Questionnaire...
                </>
              ) : (
                <>
                  <Wand2 className="w-5 h-5 mr-2" />
                  Generate Questionnaire
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent>
            <DynamicForm
              schema={schema}
              initialData={stakeholder.formData || undefined}
              onSubmit={handleSubmit}
              isSubmitting={submitting}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

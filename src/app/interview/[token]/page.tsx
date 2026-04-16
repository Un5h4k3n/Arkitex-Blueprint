'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Lock, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DynamicForm } from '@/features/dynamic-forms/components/dynamic-form';
import { DynamicFormSchema } from '@/features/dynamic-forms/types';

import {
  getStakeholderByTokenAction,
  verifyStakeholderPasswordAction,
  saveStakeholderForm1Action,
  saveStakeholderForm2Action,
  saveStakeholderForm3Action,
  trackStakeholderViewAction,
} from '@/features/stakeholders';

export default function StakeholderInterviewPage() {
  const params = useParams();
  const router = useRouter();
  const token = params.token as string;

  const [loading, setLoading] = useState(true);
  const [stakeholder, setStakeholder] = useState<any>(null);
  const [project, setProject] = useState<any>(null);

  // Password protection
  const [requiresPassword, setRequiresPassword] = useState(false);
  const [passwordVerified, setPasswordVerified] = useState(false);
  const [password, setPassword] = useState('');
  const [verifying, setVerifying] = useState(false);

  // Form progression
  const [currentForm, setCurrentForm] = useState(1);
  const [forms, setForms] = useState<{
    form1?: DynamicFormSchema;
    form2?: DynamicFormSchema;
    form3?: DynamicFormSchema;
  }>({});
  const [formLoading, setFormLoading] = useState(false);
  const [completed, setCompleted] = useState(false);

  // Load stakeholder on mount
  useEffect(() => {
    async function loadStakeholder() {
      setLoading(true);
      const result = await getStakeholderByTokenAction(token);

      if (!result.success || !result.data) {
        toast.error(result.error || 'Invalid or expired link');
        setLoading(false);
        return;
      }

      setStakeholder(result.data);
      setProject(result.data.projects);

      // Check if password required
      if (result.data.access_password) {
        setRequiresPassword(true);
      } else {
        setPasswordVerified(true);
        // Track view
        await trackStakeholderViewAction(result.data.id);
      }

      // Load forms and determine current step
      const formData = result.data.form_data || {};
      const initialForms: any = {};
      
      if (result.data.dynamic_forms) {
        initialForms.form1 = result.data.dynamic_forms.schema;
      }

      // Resume Logic
      if (formData.form2_completed) {
        setCurrentForm(3);
        if (formData.next_form_schema) initialForms.form3 = formData.next_form_schema;
      } else if (formData.form1_completed) {
        setCurrentForm(2);
        if (formData.next_form_schema) initialForms.form2 = formData.next_form_schema;
      } else if (result.data.interview_status === 'completed') {
        setCompleted(true);
      }

      setForms(initialForms);

      setLoading(false);
    }

    loadStakeholder();
  }, [token]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifying(true);

    const result = await verifyStakeholderPasswordAction(token, password);

    if (result.success) {
      setPasswordVerified(true);
      toast.success('Access granted');
      // Track view
      if (stakeholder) {
        await trackStakeholderViewAction(stakeholder.id);
      }
    } else {
      toast.error(result.error || 'Incorrect password');
    }

    setVerifying(false);
  };

  const handleForm1Submit = async (data: Record<string, any>) => {
    setFormLoading(true);
    const result = await saveStakeholderForm1Action(stakeholder.id, data);

    if (result.success && result.data) {
      setForms(prev => ({ ...prev, form2: result.data }));
      setCurrentForm(2);
      toast.success('Form 1 saved successfully');
    } else {
      toast.error('Failed to save form');
    }
    setFormLoading(false);
  };

  const handleForm2Submit = async (data: Record<string, any>) => {
    setFormLoading(true);
    const result = await saveStakeholderForm2Action(stakeholder.id, data);

    if (result.success && result.data) {
      setForms(prev => ({ ...prev, form3: result.data }));
      setCurrentForm(3);
      toast.success('Form 2 saved successfully');
    } else {
      toast.error('Failed to save form');
    }
    setFormLoading(false);
  };

  const handleForm3Submit = async (data: Record<string, any>) => {
    setFormLoading(true);
    const result = await saveStakeholderForm3Action(stakeholder.id, data);

    if (result.success) {
      setCompleted(true);
      toast.success('Interview completed successfully!');
    } else {
      toast.error('Failed to save form');
    }
    setFormLoading(false);
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
        <Card className="w-full max-w-2xl">
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">Loading interview...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Password prompt
  if (requiresPassword && !passwordVerified) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <div className="flex items-center justify-center mb-4">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                <Lock className="w-6 h-6 text-primary" />
              </div>
            </div>
            <CardTitle className="text-center">Password Required</CardTitle>
            <CardDescription className="text-center">
              This interview link is password protected. Please enter the password to continue.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  required
                  autoFocus
                />
              </div>
              <Button type="submit" className="w-full" disabled={verifying}>
                {verifying ? 'Verifying...' : 'Continue'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Completion screen
  if (completed) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
        <Card className="w-full max-w-2xl">
          <CardHeader>
            <div className="flex items-center justify-center mb-4">
              <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
                <CheckCircle className="w-10 h-10 text-green-600 dark:text-green-400" />
              </div>
            </div>
            <CardTitle className="text-center text-2xl">Thank You!</CardTitle>
            <CardDescription className="text-center text-base">
              Your interview responses have been submitted successfully
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-muted p-4 rounded-lg">
              <p className="text-sm text-muted-foreground">
                Thank you for taking the time to complete this interview for <strong>{project?.name}</strong>.
                Your insights are valuable and will help us better understand your requirements and goals.
              </p>
            </div>
            <div className="text-center">
              <p className="text-sm text-muted-foreground">
                The project team has been notified of your submission and will review your responses shortly.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Main interview form
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 py-12 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl">Stakeholder Interview</CardTitle>
                <CardDescription className="mt-1">
                  {project?.name} • {stakeholder?.name}
                </CardDescription>
              </div>
              <div className="text-sm text-muted-foreground">
                Step {currentForm} of 3
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Progress indicator */}
        <div className="flex items-center gap-2">
          {[1, 2, 3].map((step) => (
            <div
              key={step}
              className={`flex-1 h-2 rounded-full ${
                step < currentForm
                  ? 'bg-green-500'
                  : step === currentForm
                  ? 'bg-primary'
                  : 'bg-muted'
              }`}
            />
          ))}
        </div>

        {/* Form content */}
        <Card>
          <CardContent>
            {currentForm === 1 && forms.form1 && (
              <DynamicForm
                schema={forms.form1}
                onSubmit={handleForm1Submit}
                isSubmitting={formLoading}
              />
            )}
            {currentForm === 2 && forms.form2 && (
              <DynamicForm
                schema={forms.form2}
                onSubmit={handleForm2Submit}
                isSubmitting={formLoading}
              />
            )}
            {currentForm === 3 && forms.form3 && (
              <DynamicForm
                schema={forms.form3}
                onSubmit={handleForm3Submit}
                isSubmitting={formLoading}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

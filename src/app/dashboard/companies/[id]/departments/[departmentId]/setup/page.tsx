'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { FormSequenceWizard } from '@/features/dynamic-forms/components/form-sequence-wizard';
import { DynamicFormSchema } from '@/features/dynamic-forms/types';
import {
  generateDepartmentForm1Action,
  saveDepartmentForm1Action,
  saveDepartmentForm2Action,
  saveDepartmentForm3Action,
  getDepartmentSetupStatusAction,
  getDepartmentsAction,
} from '@/features/departments';
import { getCompanyAction } from '@/features/companies';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

export default function DepartmentSetupPage() {
  const params = useParams();
  const router = useRouter();
  const companyId = params.id as string;
  const departmentId = params.departmentId as string;

  const [companyName, setCompanyName] = useState<string>('');
  const [departmentName, setDepartmentName] = useState<string>('');
  const [currentForm, setCurrentForm] = useState(1);
  const [setupCompleted, setSetupCompleted] = useState(false);
  const [forms, setForms] = useState<{
    form1?: DynamicFormSchema;
    form2?: DynamicFormSchema;
    form3?: DynamicFormSchema;
  }>({});
  const [loading, setLoading] = useState<{
    form1?: boolean;
    form2?: boolean;
    form3?: boolean;
  }>({ form1: true });
  const [initializing, setInitializing] = useState(true);

  // Initialize: Load company, department, and setup status
  useEffect(() => {
    async function initialize() {
      try {
        // Fetch company
        const companyRes = await getCompanyAction(companyId);
        if (!companyRes.success || !companyRes.data) {
          toast.error('Company not found');
          router.push('/dashboard/companies');
          return;
        }
        setCompanyName(companyRes.data.name);

        // Fetch departments to get this one
        const deptsRes = await getDepartmentsAction(companyId);
        if (!deptsRes.success || !deptsRes.data) {
          toast.error('Failed to load department');
          return;
        }

        const dept = deptsRes.data.find(d => d.id === departmentId);
        if (!dept) {
          toast.error('Department not found');
          router.push(`/dashboard/companies/${companyId}`);
          return;
        }
        setDepartmentName(dept.name);

        // Fetch setup status
        const statusRes = await getDepartmentSetupStatusAction(departmentId);
        if (!statusRes.success || !statusRes.data) {
          toast.error('Failed to load setup status');
          return;
        }

        const { setupCompleted: completed, currentForm: form } = statusRes.data;
        setSetupCompleted(completed);
        setCurrentForm(form);

        // Generate initial form
        if (!completed) {
          await loadForm(form);
        }
      } catch (error) {
        console.error('Error initializing setup:', error);
        toast.error('Failed to initialize setup');
      } finally {
        setInitializing(false);
      }
    }

    if (companyId && departmentId) {
      initialize();
    }
  }, [companyId, departmentId]);

  const loadForm = async (formNumber: number) => {
    setLoading((prev) => ({ ...prev, [`form${formNumber}`]: true }));

    try {
      if (formNumber === 1) {
        const result = await generateDepartmentForm1Action(departmentId);
        if (result.success && result.data) {
          setForms((prev) => ({ ...prev, form1: result.data }));
        } else {
          toast.error(result.error || 'Failed to generate form');
        }
      }
      // Forms 2 and 3 are generated after submitting previous forms
    } catch (error) {
      console.error(`Error loading form ${formNumber}:`, error);
      toast.error('Failed to load form');
    } finally {
      setLoading((prev) => ({ ...prev, [`form${formNumber}`]: false }));
    }
  };

  const handleFormComplete = async (formNumber: number, data: Record<string, any>) => {
    try {
      if (formNumber === 1) {
        setLoading({ form2: true });
        const result = await saveDepartmentForm1Action(departmentId, data);
        setLoading({ form2: false });

        if (result.success && result.data) {
          setForms((prev) => ({ ...prev, form2: result.data }));
          setCurrentForm(2);
          toast.success('Progress saved! Moving to next step.');
        } else {
          toast.error(result.error || 'Failed to save form');
        }
      } else if (formNumber === 2) {
        setLoading({ form3: true });
        const result = await saveDepartmentForm2Action(departmentId, data);
        setLoading({ form3: false });

        if (result.success && result.data) {
          setForms((prev) => ({ ...prev, form3: result.data }));
          setCurrentForm(3);
          toast.success('Progress saved! Moving to final step.');
        } else {
          toast.error(result.error || 'Failed to save form');
        }
      } else if (formNumber === 3) {
        const result = await saveDepartmentForm3Action(departmentId, data);

        if (result.success) {
          setSetupCompleted(true);
          toast.success('Department setup completed successfully!');
        } else {
          toast.error(result.error || 'Failed to complete setup');
        }
      }
    } catch (error) {
      console.error(`Error completing form ${formNumber}:`, error);
      toast.error('An unexpected error occurred');
    }
  };

  const handleNavigateBack = () => {
    router.push(`/dashboard/companies/${companyId}`);
  };

  if (initializing) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-full max-w-2xl" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <Button
        variant="ghost"
        size="sm"
        onClick={handleNavigateBack}
        className="gap-2"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to {companyName}
      </Button>

      {/* Form Sequence Wizard */}
      <FormSequenceWizard
        title={`${departmentName} Setup`}
        description={`Complete this 3-step setup to build a comprehensive knowledgebase for ${departmentName}. Each form builds on the previous one to capture essential structure, capabilities, and technology information.`}
        currentForm={currentForm}
        forms={forms}
        loading={loading}
        onFormComplete={handleFormComplete}
        onNavigateBack={handleNavigateBack}
        setupCompleted={setupCompleted}
      />
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Loader2, ArrowRight, ArrowLeft, Wand2, Building2 } from 'lucide-react';
import { toast } from 'sonner';

import { 
  saveProjectStep1Action, 
  saveProjectStep2Action, 
  saveProjectStep3Action 
} from '@/features/projects/actions/project-discovery-actions';
import { getCompaniesAction } from '@/features/companies';
import { getDepartmentsAction } from '@/features/departments/actions/department-actions';
import { generateProjectFormAction } from '@/features/dynamic-forms/actions/generate-form';

import { CompanyLookupResult } from '@/features/companies/types';
import { DepartmentNode } from '@/features/departments/types';
import { DynamicFormSchema } from '@/features/dynamic-forms/types';
import { FormSequenceWizard } from '@/features/dynamic-forms/components/form-sequence-wizard';

interface CompanyOption extends CompanyLookupResult {
  id: string;
}

export default function NewProjectWizard() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1); // Step 1: Context, Step 2: Generation, Step 3: Discovery Wizard
  const [discoveryStep, setDiscoveryStep] = useState(1); // 1, 2, or 3
  const [loading, setLoading] = useState<{
      form1?: boolean;
      form2?: boolean;
      form3?: boolean;
      general?: boolean;
  }>({ form1: false });

  // Context Data
  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [departments, setDepartments] = useState<DepartmentNode[]>([]);
  const [projectId, setProjectId] = useState<string | null>(null);
  
  // Form State
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('');
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string>('');
  const [projectName, setProjectName] = useState('');
  const [projectDescription, setProjectDescription] = useState('');

  // Generated Schemas
  const [forms, setForms] = useState<{
    form1?: DynamicFormSchema;
    form2?: DynamicFormSchema;
    form3?: DynamicFormSchema;
  }>({});

  // Load Companies on Mount
  useEffect(() => {
    async function loadCompanies() {
      const result = await getCompaniesAction();
      if (result.success && result.data) {
        setCompanies(result.data as unknown as CompanyOption[]);
      }
    }
    loadCompanies();
  }, []);

  // Load Departments when Company Selected
  useEffect(() => {
    if (!selectedCompanyId) {
        setDepartments([]);
        return;
    }
    async function loadDepartments() {
      const result = await getDepartmentsAction(selectedCompanyId);
      if (result.success && result.data) {
        const nodes: DepartmentNode[] = result.data.map(dept => ({
          ...dept,
          children: [],
          level: 0,
        }));
        setDepartments(nodes);
      }
    }
    loadDepartments();
  }, [selectedCompanyId]);

  const handleInitialGenerate = async () => {
    if (!selectedCompanyId || !projectName) {
      toast.error('Please fill in required fields');
      return;
    }

    setLoading({ form1: true });
    setStep(2); // Show Initial Generation Loading Screen

    try {
      const company = companies.find(c => c.id === selectedCompanyId);
      const findDept = (nodes: DepartmentNode[], id: string): DepartmentNode | null => {
        for (const node of nodes) {
            if (node.id === id) return node;
            if (node.children) {
                const found = findDept(node.children, id);
                if (found) return found;
            }
        }
        return null;
      };
      
      const department = selectedDepartmentId ? findDept(departments, selectedDepartmentId) : null;

      const result = await generateProjectFormAction(
        company?.name || 'Unknown Company',
        company?.industry || 'General',
        department?.name,
        department?.type
      );

      if (result.success && result.data) {
        setForms({ form1: result.data });
        setStep(3); // Move to the Wizard
      } else {
        toast.error('Failed to generate form');
        setStep(1);
      }
    } catch (error) {
       console.error(error);
       toast.error('Something went wrong');
       setStep(1);
    } finally {
      setLoading({ form1: false });
    }
  };

  const handleDiscoveryComplete = async (formNumber: number, data: Record<string, any>) => {
      try {
          if (formNumber === 1) {
              setLoading(prev => ({ ...prev, form2: true }));
              const result = await saveProjectStep1Action({
                  companyId: selectedCompanyId,
                  departmentId: selectedDepartmentId || undefined,
                  name: projectName,
                  description: projectDescription,
              }, data);
              setLoading(prev => ({ ...prev, form2: false }));

              if (result.success && result.data) {
                  const resData = result.data;
                  setProjectId(resData.projectId);
                  setForms(prev => ({ ...prev, form2: resData.nextSchema }));
                  setDiscoveryStep(2);
                  toast.success('Step 1 complete! Diving deeper...');
              } else {
                  throw new Error(result.error);
              }

          } else if (formNumber === 2 && projectId) {
              setLoading(prev => ({ ...prev, form3: true }));
              const result = await saveProjectStep2Action(projectId, data);
              setLoading(prev => ({ ...prev, form3: false }));

              if (result.success && result.data) {
                  const resData = result.data;
                  setForms(prev => ({ ...prev, form3: resData }));
                  setDiscoveryStep(3);
                  toast.success('Step 2 complete! Finalizing details...');
              } else {
                  throw new Error(result.error);
              }

          } else if (formNumber === 3 && projectId) {
              setLoading(prev => ({ ...prev, general: true }));
              const result = await saveProjectStep3Action(projectId, data);
              setLoading(prev => ({ ...prev, general: false }));

              if (result.success) {
                  toast.success('Project created and blueprint generated!');
                  router.push(`/dashboard/projects/${projectId}`);
              } else {
                  throw new Error(result.error);
              }
          }
      } catch (error: any) {
          console.error(error);
          toast.error(error.message || 'Failed to save progress');
      }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in duration-500">
      <div className="mb-0">
        <h1 className="text-3xl font-bold mb-2">New Project</h1>
        <p className="text-muted-foreground">Define your project scope through our multi-stage discovery process.</p>
      </div>

      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Project Context</CardTitle>
            <CardDescription>Select the company and department for this project.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
                <Label>Company</Label>
                <Select value={selectedCompanyId} onValueChange={setSelectedCompanyId}>
                    <SelectTrigger>
                        <SelectValue placeholder="Select a company" />
                    </SelectTrigger>
                    <SelectContent>
                        {companies.map(c => (
                            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

             <div className="space-y-2">
                <Label>Department (Optional)</Label>
                <Select value={selectedDepartmentId} onValueChange={setSelectedDepartmentId} disabled={!selectedCompanyId}>
                    <SelectTrigger>
                        <SelectValue placeholder="Select a department" />
                    </SelectTrigger>
                    <SelectContent>
                        {departments.map((node) => (
                             [node, ...(node.children || [])].map(d => (
                                 <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                             ))
                        )).flat()}
                    </SelectContent>
                </Select>
            </div>
            
            <Separator className="my-4" />

            <div className="space-y-2">
                <Label>Project Name</Label>
                <Input placeholder="e.g. Website Redesign Q3" value={projectName} onChange={e => setProjectName(e.target.value)} />
            </div>

            <div className="space-y-2">
                <Label>Initial Description (Optional)</Label>
                <Input placeholder="Brief overview..." value={projectDescription} onChange={e => setProjectDescription(e.target.value)} />
            </div>

            <div className="pt-4 flex justify-end">
                <Button onClick={handleInitialGenerate} disabled={!selectedCompanyId || !projectName || loading.form1}>
                    {loading.form1 ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                    Start Discovery
                    <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
          <Card className="border-primary/20 bg-primary/5">
              <CardContent className="flex flex-col items-center justify-center py-20 text-center">
                  <div className="relative mb-6">
                      <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full" />
                      <Wand2 className="relative w-16 h-16 text-primary animate-pulse" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">Generating Discovery Round 1...</h3>
                  <p className="text-muted-foreground max-w-md">
                      Using context from <strong>{companies.find(c => c.id === selectedCompanyId)?.name}</strong> 
                      to tailor your requirements journey.
                  </p>
              </CardContent>
          </Card>
      )}

      {step === 3 && (
          <FormSequenceWizard 
              title={projectName}
              description="Each step focuses on a specific aspect of the project discovery."
              currentForm={discoveryStep}
              forms={forms}
              loading={loading}
              onFormComplete={handleDiscoveryComplete}
              onNavigateBack={() => setStep(1)}
          />
      )}
    </div>
  );
}

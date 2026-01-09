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

import { createProjectAction } from '@/features/projects/actions/create-project';
import { getCompaniesAction } from '@/features/companies';
import { getDepartmentsAction } from '@/features/departments/actions/department-actions';
import { generateProjectFormAction } from '@/features/dynamic-forms/actions/generate-form';
import { saveDynamicFormAction } from '@/features/dynamic-forms/actions/save-form';

import { CompanyLookupResult } from '@/features/companies/types';
import { DepartmentNode } from '@/features/departments/types';
import { DynamicFormSchema } from '@/features/dynamic-forms/types';
import { DynamicForm } from '@/features/dynamic-forms/components/dynamic-form';

interface CompanyOption extends CompanyLookupResult {
  id: string;
}

export default function NewProjectWizard() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [loading, setLoading] = useState(false);

  // Context Data
  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [departments, setDepartments] = useState<DepartmentNode[]>([]);
  
  // Form State
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('');
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string>('');
  const [projectName, setProjectName] = useState('');
  const [projectDescription, setProjectDescription] = useState(''); // Simplified: not sending to AI yet, maybe should?

  // Generated Schema
  const [schema, setSchema] = useState<DynamicFormSchema | null>(null);

  // Load Companies on Mount
  useEffect(() => {
    async function loadCompanies() {
      const result = await getCompaniesAction();
      if (result.success && result.data) {
        // Cast result.data to CompanyOption[] because we know it's compatible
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
        setDepartments(result.data);
      }
    }
    loadDepartments();
  }, [selectedCompanyId]);

  const handleGenerateForm = async () => {
    if (!selectedCompanyId || !projectName) {
      toast.error('Please fill in required fields');
      return;
    }

    setLoading(true);
    setStep(2); // Show Loading Screen

    try {
      const company = companies.find(c => c.id === selectedCompanyId);
      // Flatten department tree to find selected department if needed, or simple lookup if flat
      // getDepartmentsAction returns hierarchical nodes. We might need a utility to find the node.
      // For now, let's assume flat search or just pass name if found.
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
        setSchema(result.data);
        setStep(3);
      } else {
        toast.error('Failed to generate form');
        setStep(1);
      }
    } catch (error) {
       console.error(error);
       toast.error('Something went wrong');
       setStep(1);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProject = async (formData: any) => {
     if (!schema || !selectedCompanyId) return;
     setLoading(true);
     try {
         // 1. Save Schema
         // Note: In a real app we might optimize to only save if unique, but here we save every generation context.
         // Actually, if we generated it, it's transient until saved.
         const saveFormResult = await saveDynamicFormAction(schema);
         if (!saveFormResult.success || !saveFormResult.data) throw new Error(saveFormResult.error);
        
         const formId = saveFormResult.data.id;

         // 2. Create Project
         const createProjectResult = await createProjectAction({
            companyId: selectedCompanyId,
            departmentId: selectedDepartmentId || undefined,
            name: projectName,
            description: projectDescription,
            formId: formId,
            formData: formData,
         });

         if (createProjectResult.success && createProjectResult.data) {
             toast.success('Project created successfully!');
             router.push(`/dashboard/projects/${createProjectResult.data.id}`);
         } else {
             throw new Error(createProjectResult.error);
         }

     } catch (error) {
         console.error(error);
         toast.error('Failed to save project');
     } finally {
         setLoading(false);
     }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in duration-500">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">New Project</h1>
        <p className="text-muted-foreground">Define your project scope and requirements.</p>
        
        {/* Progress Steps */}
        <div className="flex items-center gap-4 mt-6 text-sm">
             <div className={`flex items-center gap-2 ${step >= 1 ? 'text-primary' : 'text-muted-foreground'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center border ${step >= 1 ? 'bg-primary text-primary-foreground border-primary' : 'border-muted-foreground'}`}>1</div>
                <span>Context</span>
             </div>
             <div className="w-12 h-[1px] bg-border" />
             <div className={`flex items-center gap-2 ${step >= 2 ? 'text-primary' : 'text-muted-foreground'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center border ${step >= 3 ? 'bg-primary text-primary-foreground border-primary' : 'border-muted-foreground'}`}>2</div>
                <span>Definition</span>
             </div>
        </div>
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
                             // Flattening tree for simple select - a real app might use the DepartmentSelector component with tree support
                             // For simplicity here, we just map top level, maybe we need recursion if deeply nested.
                             // Let's just flatten it for the select options.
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
                <Label>Description</Label>
                <Input placeholder="Brief overview..." value={projectDescription} onChange={e => setProjectDescription(e.target.value)} />
            </div>

            <div className="pt-4 flex justify-end">
                <Button onClick={handleGenerateForm} disabled={!selectedCompanyId || !projectName}>
                    Continue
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
                  <h3 className="text-xl font-semibold mb-2">Generating Project Scope...</h3>
                  <p className="text-muted-foreground max-w-md">
                      Using context from <strong>{companies.find(c => c.id === selectedCompanyId)?.name}</strong> 
                      {selectedDepartmentId && <span> and internal department data</span>} to generate a tailored requirements questionnaire.
                  </p>
              </CardContent>
          </Card>
      )}

      {step === 3 && schema && (
         <Card>
            <CardHeader>
                <CardTitle>Project Definition</CardTitle>
                <CardDescription>Please complete the generated questionnaire based on your requirements.</CardDescription>
            </CardHeader>
            <CardContent>
                <DynamicForm 
                    schema={schema}
                    onSubmit={handleCreateProject}
                    isSubmitting={loading}
                />
                 <div className="pt-6">
                    <Button variant="ghost" onClick={() => setStep(1)} disabled={loading} className="w-full">
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Back to Context
                    </Button>
                </div>
            </CardContent>
         </Card>
      )}
    </div>
  );
}

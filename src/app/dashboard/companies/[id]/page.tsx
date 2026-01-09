'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  ArrowLeft, 
  Building2, 
  Globe, 
  MapPin, 
  Users, 
  Pencil,
  Trash2,
  ExternalLink
} from 'lucide-react';
import { toast } from 'sonner';
import { 
  DepartmentListPanel, 
  DepartmentFormDialog, 
  Department,
  DepartmentInsert,
  getDepartmentsAction,
  createDepartmentAction,
  updateDepartmentAction,
  deleteDepartmentAction,
} from '@/features/departments';
import { getCompanyAction } from '@/features/companies/actions/company-actions';
import { CompanyLookupResult } from '@/features/companies/types';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export default function CompanyDetailPage() {
  const params = useParams();
  const router = useRouter();
  const companyId = params.id as string;

  const [company, setCompany] = useState<CompanyLookupResult | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);

  // Dialog states
  const [showDeptForm, setShowDeptForm] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [deletingDept, setDeletingDept] = useState<Department | null>(null);

  // Load company and departments
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [companyRes, deptsRes] = await Promise.all([
          getCompanyAction(companyId),
          getDepartmentsAction(companyId),
        ]);

        if (companyRes.success && companyRes.data) {
          setCompany(companyRes.data);
        }
        if (deptsRes.success && deptsRes.data) {
          setDepartments(deptsRes.data);
        }
      } catch (error) {
        console.error('Failed to load company data:', error);
        toast.error('Failed to load company');
      } finally {
        setLoading(false);
      }
    }

    if (companyId) {
      loadData();
    }
  }, [companyId]);

  const handleAddDepartment = () => {
    setEditingDept(null);
    setShowDeptForm(true);
  };

  const handleEditDepartment = (dept: Department) => {
    setEditingDept(dept);
    setShowDeptForm(true);
  };

  const handleDeleteDepartment = (dept: Department) => {
    setDeletingDept(dept);
  };

  const handleSaveDepartment = async (data: DepartmentInsert) => {
    if (editingDept) {
      // Update
      const result = await updateDepartmentAction(editingDept.id, data);
      if (result.success && result.data) {
        setDepartments(prev => prev.map(d => d.id === editingDept.id ? result.data! : d));
        toast.success('Department updated');
      } else {
        toast.error(result.error || 'Failed to update department');
        throw new Error(result.error);
      }
    } else {
      // Create
      const result = await createDepartmentAction(data);
      if (result.success && result.data) {
        setDepartments(prev => [...prev, result.data!]);
        toast.success('Department added');
      } else {
        toast.error(result.error || 'Failed to add department');
        throw new Error(result.error);
      }
    }
  };

  const confirmDeleteDepartment = async () => {
    if (!deletingDept) return;
    
    const result = await deleteDepartmentAction(deletingDept.id);
    if (result.success) {
      setDepartments(prev => prev.filter(d => d.id !== deletingDept.id));
      toast.success('Department deleted');
    } else {
      toast.error(result.error || 'Failed to delete department');
    }
    setDeletingDept(null);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!company) {
    return (
      <div className="text-center py-12">
        <Building2 className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
        <p className="text-muted-foreground">Company not found</p>
        <Button variant="link" onClick={() => router.push('/dashboard')}>
          Return to Dashboard
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{company.name}</h1>
          {company.industry && (
            <p className="text-muted-foreground">{company.industry}</p>
          )}
        </div>
        <Button variant="outline" size="sm">
          <Pencil className="w-4 h-4 mr-2" />
          Edit Company
        </Button>
      </div>

      {/* Company Info Card */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Company Details</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {company.location && (
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-primary mt-0.5" />
                <div>
                  <p className="text-sm text-muted-foreground">Headquarters</p>
                  <p className="font-medium">{company.location}</p>
                </div>
              </div>
            )}
            {company.size && (
              <div className="flex items-start gap-3">
                <Users className="w-5 h-5 text-primary mt-0.5" />
                <div>
                  <p className="text-sm text-muted-foreground">Company Size</p>
                  <p className="font-medium">{company.size} employees</p>
                </div>
              </div>
            )}
            {company.domain && (
              <div className="flex items-start gap-3">
                <Globe className="w-5 h-5 text-primary mt-0.5" />
                <div>
                  <p className="text-sm text-muted-foreground">Website</p>
                  <a 
                    href={`https://${company.domain}`} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="font-medium text-primary hover:underline flex items-center gap-1"
                  >
                    {company.domain}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            )}
            {company.industry && (
              <div className="flex items-start gap-3">
                <Building2 className="w-5 h-5 text-primary mt-0.5" />
                <div>
                  <p className="text-sm text-muted-foreground">Industry</p>
                  <Badge variant="secondary">{company.industry}</Badge>
                </div>
              </div>
            )}
          </div>
          
          {company.description && (
            <>
              <Separator className="my-4" />
              <p className="text-sm text-muted-foreground">{company.description}</p>
            </>
          )}
        </CardContent>
      </Card>

      {/* Departments Panel */}
      <DepartmentListPanel
        departments={departments}
        onAdd={handleAddDepartment}
        onEdit={handleEditDepartment}
        onDelete={handleDeleteDepartment}
      />

      {/* Department Form Dialog */}
      <DepartmentFormDialog
        open={showDeptForm}
        onOpenChange={setShowDeptForm}
        companyId={companyId}
        department={editingDept}
        departments={departments}
        onSave={handleSaveDepartment}
      />

      {/* Delete Confirmation */}
      <AlertDialog open={!!deletingDept} onOpenChange={() => setDeletingDept(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Department</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deletingDept?.name}"? This action cannot be undone.
              {departments.some(d => d.parentId === deletingDept?.id) && (
                <span className="block mt-2 text-destructive">
                  Warning: This department has child units that will become top-level.
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteDepartment} className="bg-destructive text-destructive-foreground">
              <Trash2 className="w-4 h-4 mr-2" />
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

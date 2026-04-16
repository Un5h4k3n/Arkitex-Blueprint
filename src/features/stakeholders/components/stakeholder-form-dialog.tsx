'use client';

import { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import {
  Stakeholder,
  StakeholderSeniority,
  StakeholderInvolvementLevel,
  COMMON_STAKEHOLDER_ROLES,
  SENIORITY_LABELS,
  INVOLVEMENT_LABELS,
} from '../types';
import { createStakeholderAction, updateStakeholderAction } from '../actions/stakeholder-actions';
import { Personnel } from '@/features/personnel/types';
import { getPersonnelForProjectAction, createPersonnelAction } from '@/features/personnel/actions/personnel-actions';
import { getProjectByIdAction } from '@/features/projects/actions/get-project';

const stakeholderFormSchema = z.object({
  personnelId: z.string().optional(),
  name: z.string().min(1, 'Name is required'),
  role: z.string().min(1, 'Role is required'),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  seniority: z.enum(['executive', 'senior', 'mid', 'junior', 'external']).optional(),
  involvementLevel: z.enum(['primary', 'secondary', 'advisory', 'reviewer']).optional(),
  notes: z.string().optional(),
});

type StakeholderFormData = z.infer<typeof stakeholderFormSchema>;

interface StakeholderFormDialogProps {
  projectId: string;
  stakeholder?: Stakeholder | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function StakeholderFormDialog({
  projectId,
  stakeholder,
  open,
  onOpenChange,
  onSuccess,
}: StakeholderFormDialogProps) {
  const [loading, setLoading] = useState(false);
  const [personnelList, setPersonnelList] = useState<Personnel[]>([]);
  const [loadingPersonnel, setLoadingPersonnel] = useState(false);
  const [creationMode, setCreationMode] = useState<'existing' | 'new'>('existing');
  const isEditing = !!stakeholder;
  const requiresLinking = !stakeholder?.personnelId;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
    reset,
  } = useForm<StakeholderFormData>({
    resolver: zodResolver(stakeholderFormSchema),
    defaultValues: stakeholder
      ? {
          personnelId: stakeholder.personnelId || undefined,
          name: stakeholder.name,
          role: stakeholder.role,
          email: stakeholder.email || '',
          seniority: stakeholder.seniority || undefined,
          involvementLevel: stakeholder.involvementLevel || undefined,
          notes: stakeholder.notes || '',
        }
      : {
          personnelId: undefined,
          name: '',
          role: '',
          email: '',
          notes: '',
        },
  });

  const selectedRole = watch('role');
  const selectedSeniority = watch('seniority');
  const selectedInvolvement = watch('involvementLevel');
  const selectedPersonnelId = watch('personnelId');

  // Load personnel options
  useEffect(() => {
    if (open) {
      const loadPersonnel = async () => {
        setLoadingPersonnel(true);
        const result = await getPersonnelForProjectAction(projectId);
        if (result.success && result.data) {
          setPersonnelList(result.data);
        }
        setLoadingPersonnel(false);
      };
      loadPersonnel();
    }
  }, [open, projectId]);

  // Reset form when stakeholder changes or dialog opens
  useEffect(() => {
    if (open) {
      if (stakeholder) {
        reset({
          personnelId: stakeholder.personnelId || undefined,
          name: stakeholder.name,
          role: stakeholder.role,
          email: stakeholder.email || '',
          seniority: stakeholder.seniority || undefined,
          involvementLevel: stakeholder.involvementLevel || undefined,
          notes: stakeholder.notes || '',
        });
      } else {
        reset({
          personnelId: undefined,
          name: '',
          role: '',
          email: '',
          seniority: undefined,
          involvementLevel: undefined,
          notes: '',
        });
      }
      setCreationMode('existing');
    }
  }, [open, stakeholder, reset]);

  const handlePersonnelChange = (val: string) => {
    setValue('personnelId', val);
    const person = personnelList.find(p => p.id === val);
    if (person) {
      setValue('name', person.name, { shouldValidate: true });
      setValue('role', person.role, { shouldValidate: true });
      if (person.email) setValue('email', person.email, { shouldValidate: true });
      if (person.seniority) setValue('seniority', person.seniority as StakeholderSeniority, { shouldValidate: true });
    }
  };

  const onSubmit = async (data: StakeholderFormData) => {
    setLoading(true);
    try {
      let result;
      let finalPersonnelId = data.personnelId || null;

      // Create Personnel if syncing to contact list
      if (requiresLinking && creationMode === 'new' && !finalPersonnelId) {
        const projectRes = await getProjectByIdAction(projectId);
        if (projectRes.success && projectRes.data) {
          const companyId = projectRes.data.companyId;

          // Duplicate check
          const dupePerson = personnelList.find(p => 
            (data.email && p.email?.toLowerCase() === data.email.toLowerCase()) || 
            (p.name.toLowerCase() === data.name.toLowerCase())
          );

          if (dupePerson) {
             finalPersonnelId = dupePerson.id;
             toast.info(`${data.name} matched an existing contact and was linked automatically.`);
          } else {
             const newPersonRes = await createPersonnelAction({
               company_id: companyId,
               name: data.name,
               role: data.role,
               email: data.email || null,
               seniority: data.seniority || null,
               expertise_notes: data.notes || null,
             });
             
             if (newPersonRes.success && newPersonRes.data) {
                finalPersonnelId = newPersonRes.data.id;
             }
          }
        }
      }
      
      if (requiresLinking && creationMode === 'existing' && !finalPersonnelId) {
         toast.error("Please select a personnel contact.");
         setLoading(false);
         return;
      }

      if (isEditing) {
        result = await updateStakeholderAction(stakeholder.id, {
          personnelId: finalPersonnelId,
          name: data.name,
          role: data.role,
          email: data.email || null,
          seniority: data.seniority || null,
          involvementLevel: data.involvementLevel || null,
          notes: data.notes || null,
        });
      } else {
        result = await createStakeholderAction({
          projectId,
          personnelId: finalPersonnelId,
          name: data.name,
          role: data.role,
          email: data.email || null,
          seniority: data.seniority || null,
          involvementLevel: data.involvementLevel || null,
          notes: data.notes || null,
        });
      }

      if (result.success) {
        toast.success(isEditing ? 'Stakeholder updated' : 'Stakeholder added');
        reset();
        onSuccess();
        onOpenChange(false);
      } else {
        toast.error(result.error || 'Failed to save stakeholder');
      }
    } catch (error) {
      console.error(error);
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit Stakeholder' : 'Add Stakeholder'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Update stakeholder information'
              : 'Add a new stakeholder to interview for this project'}
          </DialogDescription>
        </DialogHeader>

        {isEditing && stakeholder?.personnelId && (
          <div className="bg-amber-50 text-amber-800 p-3 rounded-md text-xs border border-amber-200">
            <strong>Editing Global Contact:</strong> Modifying the Name, Role, Email, or Seniority will synchronize changes across the company directory.
          </div>
        )}

        {requiresLinking && (
          <Tabs value={creationMode} onValueChange={(v) => {
            setCreationMode(v as 'existing' | 'new');
            if (v === 'new' && !isEditing) {
              setValue('personnelId', undefined);
              setValue('name', '');
              setValue('role', '');
              setValue('email', '');
              setValue('seniority', undefined);
            }
          }} className="mb-2">
            <TabsList className="w-full grid grid-cols-2">
              <TabsTrigger value="existing">Select Existing</TabsTrigger>
              <TabsTrigger value="new">Create New</TabsTrigger>
            </TabsList>
          </Tabs>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {(requiresLinking && creationMode === 'existing') && (
            <div className="space-y-2">
              <Label>Company Personnel *</Label>
            <Select
              value={selectedPersonnelId || 'none'}
              onValueChange={(val) => {
                if (val === 'none') {
                  setValue('personnelId', undefined);
                } else {
                  handlePersonnelChange(val);
                }
              }}
              disabled={loading || loadingPersonnel}
            >
              <SelectTrigger>
                <SelectValue placeholder={loadingPersonnel ? "Loading personnel..." : "Select personnel to autofill"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">-- Add Manually / Custom --</SelectItem>
                {personnelList.map((person) => (
                  <SelectItem key={person.id} value={person.id}>
                    {person.name} ({person.role})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="name">Name *</Label>
            <Input
              id="name"
              placeholder="John Doe"
              {...register('name')}
              disabled={loading || (requiresLinking && creationMode === 'existing')}
            />
            {errors.name && (
              <p className="text-sm text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="role">Role *</Label>
            <Select
              value={selectedRole}
              onValueChange={(value) => setValue('role', value)}
              disabled={loading}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select or type a role" />
              </SelectTrigger>
              <SelectContent>
                {COMMON_STAKEHOLDER_ROLES.map((role) => (
                  <SelectItem key={role} value={role}>
                    {role}
                  </SelectItem>
                ))}
                {selectedRole && !(COMMON_STAKEHOLDER_ROLES as readonly string[]).includes(selectedRole) && selectedRole !== 'custom' && (
                  <SelectItem key={`custom-${selectedRole}`} value={selectedRole}>
                    {selectedRole} {(requiresLinking && creationMode === 'existing') ? '' : '(Custom)'}
                  </SelectItem>
                )}
                <SelectItem key="custom" value="custom">
                  Custom Role...
                </SelectItem>
              </SelectContent>
            </Select>
            {(!selectedRole || !(COMMON_STAKEHOLDER_ROLES as readonly string[]).includes(selectedRole) || selectedRole === 'custom') && (
              <Input
                placeholder="Type a custom role"
                value={selectedRole === 'custom' ? '' : selectedRole}
                onChange={(e) => setValue('role', e.target.value, { shouldValidate: true })}
                disabled={loading || (requiresLinking && creationMode === 'existing')}
                className="mt-2"
              />
            )}
            {errors.role && (
              <p className="text-sm text-destructive">{errors.role.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="john@example.com"
              {...register('email')}
              disabled={loading || (requiresLinking && creationMode === 'existing')}
            />
            {errors.email && (
              <p className="text-sm text-destructive">{errors.email.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="seniority">Seniority</Label>
              <Select
                value={selectedSeniority}
                onValueChange={(value) =>
                  setValue('seniority', value as StakeholderSeniority)
                }
                disabled={loading || (requiresLinking && creationMode === 'existing')}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select seniority" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(SENIORITY_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="involvement">Involvement</Label>
              <Select
                value={selectedInvolvement}
                onValueChange={(value) =>
                  setValue('involvementLevel', value as StakeholderInvolvementLevel)
                }
                disabled={loading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select level" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(INVOLVEMENT_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              placeholder="Any additional context or notes..."
              {...register('notes')}
              disabled={loading}
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {isEditing ? 'Update' : 'Add'} Stakeholder
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

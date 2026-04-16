'use client';

import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';

import {
  System,
  SystemCategory,
  SystemDeployment,
  SystemStatus,
  SYSTEM_CATEGORY_LABELS,
  COMMON_SYSTEMS,
  DEPLOYMENT_LABELS,
  STATUS_LABELS,
} from '../types';
import { createSystemAction, updateSystemAction } from '../actions/system-actions';
import { verifySystemAction } from '../actions/verify-system';

const systemFormSchema = z.object({
  name: z.string().min(1, 'System name is required'),
  vendor: z.string().min(1, 'Vendor name is required'),
  category: z.enum(['crm', 'erp', 'hrms', 'identity', 'cloud', 'database', 'analytics', 'communication', 'productivity', 'security', 'ecm', 'custom', 'other']),
  version: z.string().optional(),
  deployment: z.enum(['cloud', 'on_premise', 'hybrid']).optional(),
  status: z.enum(['active', 'legacy', 'planned', 'sunset']),
  users: z.number().optional(),
  apiAvailable: z.boolean(),
  notes: z.string().optional(),
});

type SystemFormData = z.infer<typeof systemFormSchema>;

interface SystemFormDialogProps {
  companyId: string;
  system?: System | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function SystemFormDialog({
  companyId,
  system,
  open,
  onOpenChange,
  onSuccess,
}: SystemFormDialogProps) {
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [useCustomName, setUseCustomName] = useState(false);
  const isEditing = !!system;

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
    reset,
  } = useForm<SystemFormData>({
    resolver: zodResolver(systemFormSchema),
    defaultValues: system
      ? {
          name: system.name,
          vendor: system.vendor || '',
          category: system.category,
          version: system.version || '',
          deployment: system.deployment || undefined,
          status: system.status,
          users: system.users || undefined,
          apiAvailable: system.apiAvailable,
          notes: system.notes || '',
        }
      : {
          name: '',
          vendor: '',
          status: 'active',
          apiAvailable: false,
        },
  });

  const selectedCategory = watch('category');
  const selectedName = watch('name');
  const selectedVendor = watch('vendor');

  const availableSystems = selectedCategory ? COMMON_SYSTEMS[selectedCategory as SystemCategory] || [] : [];
  const showDropdown = availableSystems.length > 0 && !useCustomName && !isEditing;

  const onVerify = async () => {
    if (!selectedVendor || !selectedName) {
      toast.error('Please enter both Vendor and Product name to verify');
      return;
    }

    setVerifying(true);
    try {
      const result = await verifySystemAction(selectedVendor, selectedName);
      if (result.success && result.data) {
        const { suggestedCategory, apiAvailable, shortDescription } = result.data;
        
        setValue('category', suggestedCategory as SystemCategory);
        setValue('apiAvailable', apiAvailable);
        if (shortDescription) {
          const currentNotes = watch('notes') || '';
          setValue('notes', currentNotes ? `${currentNotes}\n\nAI Insights: ${shortDescription}` : `AI Insights: ${shortDescription}`);
        }
        
        toast.success('System verified and details updated!');
      } else {
        toast.error(result.error || 'Verification failed');
      }
    } catch (error) {
      toast.error('Failed to connect to AI service');
    } finally {
      setVerifying(false);
    }
  };

  const onSubmit = async (data: SystemFormData) => {
    setLoading(true);
    try {
      let result;

      if (isEditing) {
        result = await updateSystemAction(system.id, {
          name: data.name,
          category: data.category,
          vendor: data.vendor,
          version: data.version || null,
          deployment: data.deployment || null,
          status: data.status,
          users: data.users || null,
          apiAvailable: data.apiAvailable,
          notes: data.notes || null,
        });
      } else {
        result = await createSystemAction({
          companyId,
          name: data.name,
          category: data.category,
          vendor: data.vendor,
          version: data.version || null,
          deployment: data.deployment || null,
          status: data.status,
          users: data.users || null,
          apiAvailable: data.apiAvailable,
          notes: data.notes || null,
        });
      }

      if (result.success) {
        toast.success(isEditing ? 'System updated' : 'System added');
        reset();
        setUseCustomName(false);
        onSuccess();
        onOpenChange(false);
      } else {
        toast.error(result.error || 'Failed to save system');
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
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? 'Edit System' : 'Add System'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Update system information'
              : 'Add a system to the company technology inventory'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 col-span-2">
              <Label htmlFor="category">Category *</Label>
              <Controller
                name="category"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(val) => {
                      field.onChange(val);
                      // Reset the name/vendor when category changes
                      if (!isEditing) {
                        setValue('name', '');
                        setValue('vendor', '');
                        setUseCustomName(false);
                      }
                    }}
                    disabled={loading}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(SYSTEM_CATEGORY_LABELS).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.category && (
                <p className="text-sm text-destructive">{errors.category.message}</p>
              )}
            </div>

            <div className="space-y-4 col-span-2">
              {showDropdown ? (
                <div className="space-y-2">
                  <Label htmlFor="name">System / Product *</Label>
                  <Controller
                    name="name"
                    control={control}
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={(val) => {
                          if (val === '__custom__') {
                            setUseCustomName(true);
                            field.onChange('');
                            setValue('vendor', '');
                          } else {
                            field.onChange(val);
                            // Auto-set vendor to the same for common systems if not split
                            setValue('vendor', val);
                          }
                        }}
                        disabled={loading}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select system" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableSystems.map((name) => (
                            <SelectItem key={name} value={name}>
                              {name}
                            </SelectItem>
                          ))}
                          <SelectItem value="__custom__">Other (type manually)</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                  {errors.name && (
                    <p className="text-sm text-destructive">{errors.name.message}</p>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="vendor">Vendor *</Label>
                    <Input
                      id="vendor"
                      placeholder="e.g., Salesforce"
                      {...register('vendor')}
                      disabled={loading || verifying}
                    />
                    {errors.vendor && (
                      <p className="text-sm text-destructive">{errors.vendor.message}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="name">Product *</Label>
                    <div className="flex gap-2">
                      <Input
                        id="name"
                        placeholder="e.g., CRM"
                        {...register('name')}
                        disabled={loading || verifying}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={onVerify}
                        disabled={loading || verifying}
                        className="shrink-0"
                      >
                        {verifying ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Verify'}
                      </Button>
                    </div>
                    {errors.name && (
                      <p className="text-sm text-destructive">{errors.name.message}</p>
                    )}
                  </div>
                  {useCustomName && availableSystems.length > 0 && !isEditing && (
                    <div className="col-span-2">
                      <Button
                        type="button"
                        variant="link"
                        size="sm"
                        className="h-auto p-0"
                        onClick={() => {
                          setUseCustomName(false);
                          setValue('name', '');
                          setValue('vendor', '');
                        }}
                      >
                        Back to dropdown list
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="version">Version</Label>
              <Input
                id="version"
                placeholder="e.g., 2024.1"
                {...register('version')}
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="deployment">Deployment</Label>
              <Controller
                name="deployment"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange} disabled={loading}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select deployment" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(DEPLOYMENT_LABELS).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Status *</Label>
              <Controller
                name="status"
                control={control}
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange} disabled={loading}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(STATUS_LABELS).map(([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="users">Approximate Users</Label>
              <Input
                id="users"
                type="number"
                placeholder="e.g., 150"
                {...register('users', { valueAsNumber: true })}
                disabled={loading}
              />
            </div>

            <div className="space-y-2 col-span-2">
              <div className="flex items-center space-x-2">
                <Controller
                  name="apiAvailable"
                  control={control}
                  render={({ field }) => (
                    <Checkbox
                      id="apiAvailable"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={loading}
                    />
                  )}
                />
                <Label htmlFor="apiAvailable" className="cursor-pointer">
                  Has API Available for Integration
                </Label>
              </div>
            </div>

            <div className="space-y-2 col-span-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                placeholder="Additional information about this system..."
                {...register('notes')}
                disabled={loading}
                rows={3}
              />
            </div>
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
              {isEditing ? 'Update' : 'Add'} System
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

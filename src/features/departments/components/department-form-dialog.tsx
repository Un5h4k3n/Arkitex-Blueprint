'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Building2, Save } from 'lucide-react';
import { Department, DepartmentInsert, DepartmentType, DEPARTMENT_TYPE_LABELS } from '@/features/departments/types';

interface DepartmentFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyId: string;
  department?: Department | null; // If provided, we're editing
  departments?: Department[]; // For parent selection
  onSave: (data: DepartmentInsert) => Promise<void>;
}

export function DepartmentFormDialog({
  open,
  onOpenChange,
  companyId,
  department,
  departments = [],
  onSave,
}: DepartmentFormDialogProps) {
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<Partial<DepartmentInsert>>({
    companyId,
    name: '',
    type: 'department',
    parentId: null,
    contactName: '',
    contactEmail: '',
    headcount: undefined,
    description: '',
  });

  // Reset form when dialog opens/closes or department changes
  useEffect(() => {
    if (department) {
      setFormData({
        companyId: department.companyId,
        name: department.name,
        type: department.type,
        parentId: department.parentId,
        contactName: department.contactName || '',
        contactEmail: department.contactEmail || '',
        headcount: department.headcount || undefined,
        description: department.description || '',
      });
    } else {
      setFormData({
        companyId,
        name: '',
        type: 'department',
        parentId: null,
        contactName: '',
        contactEmail: '',
        headcount: undefined,
        description: '',
      });
    }
  }, [department, companyId, open]);

  const handleSave = async () => {
    if (!formData.name?.trim()) return;
    
    setSaving(true);
    try {
      await onSave({
        companyId: formData.companyId || companyId,
        name: formData.name.trim(),
        type: formData.type || 'department',
        parentId: formData.parentId || null,
        contactName: formData.contactName?.trim() || null,
        contactEmail: formData.contactEmail?.trim() || null,
        headcount: formData.headcount || null,
        description: formData.description?.trim() || null,
      });
      onOpenChange(false);
    } catch (error) {
      console.error('Failed to save department:', error);
    } finally {
      setSaving(false);
    }
  };

  const isEditing = !!department;
  
  // Filter out current department from parent options (can't be own parent)
  const parentOptions = departments.filter(d => d.id !== department?.id);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="w-5 h-5" />
            {isEditing ? 'Edit Department' : 'Add Department'}
          </DialogTitle>
          <DialogDescription>
            {isEditing 
              ? 'Update the department information below.' 
              : 'Add a new department, division, or agency to this company.'}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          {/* Name */}
          <div className="grid gap-2">
            <Label htmlFor="dept-name">Name *</Label>
            <Input
              id="dept-name"
              value={formData.name || ''}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="IT Operations"
              autoFocus
            />
          </div>

          {/* Type and Parent */}
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="dept-type">Type</Label>
              <Select 
                value={formData.type} 
                onValueChange={(v) => setFormData({ ...formData, type: v as DepartmentType })}
              >
                <SelectTrigger id="dept-type">
                  <SelectValue placeholder="Select type..." />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(DEPARTMENT_TYPE_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="dept-parent">Parent Unit</Label>
              <Select 
                value={formData.parentId || 'none'} 
                onValueChange={(v) => setFormData({ ...formData, parentId: v === 'none' ? null : v })}
              >
                <SelectTrigger id="dept-parent">
                  <SelectValue placeholder="None (top-level)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None (top-level)</SelectItem>
                  {parentOptions.map((d) => (
                    <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Contact Info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="dept-contact">Contact Name</Label>
              <Input
                id="dept-contact"
                value={formData.contactName || ''}
                onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
                placeholder="John Smith"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="dept-email">Contact Email</Label>
              <Input
                id="dept-email"
                type="email"
                value={formData.contactEmail || ''}
                onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                placeholder="john@company.com"
              />
            </div>
          </div>

          {/* Headcount */}
          <div className="grid gap-2">
            <Label htmlFor="dept-headcount">Headcount</Label>
            <Input
              id="dept-headcount"
              type="number"
              value={formData.headcount || ''}
              onChange={(e) => setFormData({ ...formData, headcount: e.target.value ? parseInt(e.target.value) : undefined })}
              placeholder="25"
            />
          </div>

          {/* Description */}
          <div className="grid gap-2">
            <Label htmlFor="dept-description">Description</Label>
            <Textarea
              id="dept-description"
              value={formData.description || ''}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Brief description of this department's responsibilities..."
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving || !formData.name?.trim()}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
            {saving ? 'Saving...' : isEditing ? 'Update' : 'Add Department'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

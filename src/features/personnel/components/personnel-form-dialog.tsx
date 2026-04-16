'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Users, Save } from 'lucide-react';
import { Personnel, PersonnelInsert } from '../types';
import { Department } from '@/features/departments';

interface PersonnelFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyId: string;
  personnel?: Personnel | null; // Edit mode if provided
  departments?: Department[]; // To assign personnel to a specific department
  onSave: (data: PersonnelInsert) => Promise<void>;
}

const SENIORITY_LEVELS = [
  { value: 'executive', label: 'Executive' },
  { value: 'senior', label: 'Senior' },
  { value: 'mid', label: 'Mid-Level' },
  { value: 'junior', label: 'Junior' },
  { value: 'external', label: 'External' },
] as const;

export function PersonnelFormDialog({
  open,
  onOpenChange,
  companyId,
  personnel,
  departments = [],
  onSave,
}: PersonnelFormDialogProps) {
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState<Partial<PersonnelInsert>>({
    company_id: companyId,
    department_id: null,
    name: '',
    role: '',
    seniority: null,
    email: '',
    expertise_notes: '',
  });

  // Reset form when dialog opens/closes or personnel changes
  useEffect(() => {
    if (personnel) {
      setFormData({
        company_id: personnel.company_id,
        department_id: personnel.department_id,
        name: personnel.name,
        role: personnel.role,
        seniority: personnel.seniority,
        email: personnel.email || '',
        expertise_notes: personnel.expertise_notes || '',
      });
    } else {
      setFormData({
        company_id: companyId,
        department_id: null,
        name: '',
        role: '',
        seniority: null,
        email: '',
        expertise_notes: '',
      });
    }
  }, [personnel, companyId, open]);

  const handleSave = async () => {
    if (!formData.name?.trim() || !formData.role?.trim()) return;
    
    setSaving(true);
    try {
      await onSave({
        company_id: formData.company_id || companyId,
        department_id: formData.department_id || null,
        name: formData.name.trim(),
        role: formData.role.trim(),
        seniority: formData.seniority || null,
        email: formData.email?.trim() || null,
        expertise_notes: formData.expertise_notes?.trim() || null,
      });
      onOpenChange(false);
    } catch (error) {
      console.error('Failed to save personnel:', error);
    } finally {
      setSaving(false);
    }
  };

  const isEditing = !!personnel;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            {isEditing ? 'Edit Personnel' : 'Add Personnel'}
          </DialogTitle>
          <DialogDescription>
            {isEditing 
              ? 'Update the employee information below.' 
              : 'Add an employee or team member to this company directory.'}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            {/* Name */}
            <div className="grid gap-2">
              <Label htmlFor="personnel-name">Full Name *</Label>
              <Input
                id="personnel-name"
                value={formData.name || ''}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Jane Doe"
                autoFocus
              />
            </div>

            {/* Role */}
            <div className="grid gap-2">
              <Label htmlFor="personnel-role">Role / Title *</Label>
              <Input
                id="personnel-role"
                value={formData.role || ''}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                placeholder="Chief Technology Officer"
              />
            </div>
          </div>

          {/* Seniority and Department */}
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="personnel-seniority">Seniority Level</Label>
              <Select 
                value={formData.seniority || 'none'} 
                onValueChange={(v) => setFormData({ ...formData, seniority: v === 'none' ? null : v as any })}
              >
                <SelectTrigger id="personnel-seniority">
                  <SelectValue placeholder="Select level..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None specified</SelectItem>
                  {SENIORITY_LEVELS.map((level) => (
                    <SelectItem key={level.value} value={level.value}>{level.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="personnel-department">Department / Unit</Label>
              <Select 
                value={formData.department_id || 'none'} 
                onValueChange={(v) => setFormData({ ...formData, department_id: v === 'none' ? null : v })}
              >
                <SelectTrigger id="personnel-department">
                  <SelectValue placeholder="Select department..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Unassigned</SelectItem>
                  {departments.map((d) => (
                    <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Email */}
          <div className="grid gap-2">
            <Label htmlFor="personnel-email">Corporate Email</Label>
            <Input
              id="personnel-email"
              type="email"
              value={formData.email || ''}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="jane.doe@company.com"
            />
          </div>

          {/* Expertise Notes */}
          <div className="grid gap-2">
            <Label htmlFor="personnel-expertise">Expertise & Context Notes</Label>
            <Textarea
              id="personnel-expertise"
              value={formData.expertise_notes || ''}
              onChange={(e) => setFormData({ ...formData, expertise_notes: e.target.value })}
              placeholder="Primary decision maker for IT infrastructure upgrades... Has a background in cloud architecture."
              rows={3}
            />
            <p className="text-xs text-muted-foreground">This helps AI systems understand the employee's relevancy to projects.</p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving || !formData.name?.trim() || !formData.role?.trim()}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
            {saving ? 'Saving...' : isEditing ? 'Update' : 'Add Personnel'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

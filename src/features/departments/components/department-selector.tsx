'use client';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Building2, GitBranch, Landmark, Briefcase, Building } from 'lucide-react';
import { Department, DepartmentType } from '@/features/departments/types';
import { cn } from '@/lib/utils';

interface DepartmentSelectorProps {
  departments: Department[];
  value: string | null;
  onChange: (departmentId: string | null) => void;
  label?: string;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  required?: boolean;
}

// Icon mapping for department types
const TypeIcon = ({ type, className }: { type: DepartmentType; className?: string }) => {
  const icons: Record<DepartmentType, typeof Building2> = {
    department: Building2,
    division: GitBranch,
    agency: Landmark,
    business_unit: Briefcase,
    subsidiary: Building,
  };
  const Icon = icons[type];
  return <Icon className={cn('w-4 h-4', className)} />;
};

// Build indented options based on hierarchy
function buildHierarchicalOptions(departments: Department[]): { dept: Department; indent: number }[] {
  const result: { dept: Department; indent: number }[] = [];
  const visited = new Set<string>();

  function addNode(dept: Department, indent: number) {
    if (visited.has(dept.id)) return;
    visited.add(dept.id);
    result.push({ dept, indent });
    
    // Add children
    departments
      .filter(d => d.parentId === dept.id)
      .forEach(child => addNode(child, indent + 1));
  }

  // Start with root nodes (no parent or parent not in list)
  departments
    .filter(d => !d.parentId || !departments.find(p => p.id === d.parentId))
    .forEach(root => addNode(root, 0));

  return result;
}

export function DepartmentSelector({
  departments,
  value,
  onChange,
  label = 'Department',
  placeholder = 'Select department...',
  className,
  disabled = false,
  required = false,
}: DepartmentSelectorProps) {
  const options = buildHierarchicalOptions(departments);

  return (
    <div className={cn('grid gap-2', className)}>
      {label && (
        <Label>
          {label}
          {required && <span className="text-destructive ml-1">*</span>}
        </Label>
      )}
      <Select 
        value={value || 'none'} 
        onValueChange={(v) => onChange(v === 'none' ? null : v)}
        disabled={disabled}
      >
        <SelectTrigger>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none">
            <span className="text-muted-foreground">No department</span>
          </SelectItem>
          {options.map(({ dept, indent }) => (
            <SelectItem key={dept.id} value={dept.id}>
              <div 
                className="flex items-center gap-2"
                style={{ paddingLeft: `${indent * 12}px` }}
              >
                <TypeIcon type={dept.type} className="text-muted-foreground shrink-0" />
                <span>{dept.name}</span>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

'use client';

import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Building2,
  GitBranch,
  Landmark,
  Briefcase,
  Building,
  Plus,
  ChevronRight,
  ChevronDown,
  MoreHorizontal,
  Pencil,
  Trash2,
  Users,
  Settings
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Department, DepartmentType, DepartmentNode, DEPARTMENT_TYPE_LABELS } from '@/features/departments/types';
import { cn } from '@/lib/utils';

interface DepartmentListPanelProps {
  departments: Department[];
  onAdd: () => void;
  onEdit: (department: Department) => void;
  onDelete: (department: Department) => void;
  onSetup?: (department: Department) => void;
  onSelect?: (department: Department) => void;
  selectedId?: string | null;
  className?: string;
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

// Build tree structure from flat list
function buildDepartmentTree(departments: Department[]): DepartmentNode[] {
  const nodeMap = new Map<string, DepartmentNode>();
  const roots: DepartmentNode[] = [];

  // Create nodes
  departments.forEach(dept => {
    nodeMap.set(dept.id, { ...dept, children: [], level: 0 });
  });

  // Build hierarchy
  departments.forEach(dept => {
    const node = nodeMap.get(dept.id)!;
    if (dept.parentId && nodeMap.has(dept.parentId)) {
      const parent = nodeMap.get(dept.parentId)!;
      node.level = parent.level + 1;
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
}

// Tree item component
function DepartmentTreeItem({
  node,
  onEdit,
  onDelete,
  onSetup,
  onSelect,
  selectedId,
  expandedIds,
  onToggle,
}: {
  node: DepartmentNode;
  onEdit: (department: Department) => void;
  onDelete: (department: Department) => void;
  onSetup?: (department: Department) => void;
  onSelect?: (department: Department) => void;
  selectedId?: string | null;
  expandedIds: Set<string>;
  onToggle: (id: string) => void;
}) {
  const hasChildren = node.children.length > 0;
  const isExpanded = expandedIds.has(node.id);
  const isSelected = selectedId === node.id;

  return (
    <div>
      <div 
        className={cn(
          'group flex items-center gap-2 px-2 py-2 rounded-lg transition-colors',
          'hover:bg-muted/60',
          isSelected && 'bg-primary/10 border border-primary/30',
          onSelect && 'cursor-pointer'
        )}
        style={{ paddingLeft: `${(node.level * 20) + 8}px` }}
        onClick={() => onSelect?.(node)}
      >
        {/* Expand toggle */}
        {hasChildren ? (
          <button 
            onClick={(e) => { e.stopPropagation(); onToggle(node.id); }}
            className="p-0.5 rounded hover:bg-muted"
          >
            {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
        ) : (
          <span className="w-5" />
        )}

        {/* Type icon */}
        <TypeIcon type={node.type} className="text-muted-foreground" />

        {/* Name and badge */}
        <div className="flex-1 min-w-0 flex items-center gap-2">
          <span className="font-medium truncate">{node.name}</span>
          <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
            {DEPARTMENT_TYPE_LABELS[node.type]}
          </Badge>
          {node.headcount && (
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Users className="w-3 h-3" />
              {node.headcount}
            </span>
          )}
        </div>

        {/* Actions */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
            <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100">
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {onSetup && !node.setup_completed && (
              <DropdownMenuItem onClick={() => onSetup(node)}>
                <Settings className="w-4 h-4 mr-2" />
                Complete Setup
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={() => onEdit(node)}>
              <Pencil className="w-4 h-4 mr-2" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onDelete(node)} className="text-destructive">
              <Trash2 className="w-4 h-4 mr-2" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Children */}
      {hasChildren && isExpanded && (
        <div>
          {node.children.map(child => (
            <DepartmentTreeItem
              key={child.id}
              node={child}
              onEdit={onEdit}
              onDelete={onDelete}
              onSetup={onSetup}
              onSelect={onSelect}
              selectedId={selectedId}
              expandedIds={expandedIds}
              onToggle={onToggle}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function DepartmentListPanel({
  departments,
  onAdd,
  onEdit,
  onDelete,
  onSetup,
  onSelect,
  selectedId,
  className,
}: DepartmentListPanelProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const tree = useMemo(() => buildDepartmentTree(departments), [departments]);

  const handleToggle = (id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Auto-expand all by default on first render
  useMemo(() => {
    if (departments.length > 0 && expandedIds.size === 0) {
      setExpandedIds(new Set(departments.map(d => d.id)));
    }
  }, [departments]);

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">Departments & Agencies</CardTitle>
            <CardDescription>Organizational units within this company</CardDescription>
          </div>
          <Button onClick={onAdd} size="sm">
            <Plus className="w-4 h-4 mr-1" />
            Add
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {departments.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Building2 className="w-10 h-10 mx-auto mb-3 opacity-40" />
            <p className="text-sm">No departments configured yet.</p>
            <Button variant="link" size="sm" onClick={onAdd} className="mt-2">
              Add your first department
            </Button>
          </div>
        ) : (
          <ScrollArea className="max-h-[400px]">
            <div className="space-y-0.5">
              {tree.map(node => (
                <DepartmentTreeItem
                  key={node.id}
                  node={node}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onSetup={onSetup}
                  onSelect={onSelect}
                  selectedId={selectedId}
                  expandedIds={expandedIds}
                  onToggle={handleToggle}
                />
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Server, Check, Link2, MonitorSmartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getSystemsAction } from '@/features/systems/actions/system-actions';
import { System } from '@/features/systems/types';
import { updateProjectSystemsAction } from '@/features/projects/actions/update-project-systems';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

interface ProjectSystemsPanelProps {
  projectId: string;
  companyId: string;
  intendedSystems: any[];
}

export function ProjectSystemsPanel({ projectId, companyId, intendedSystems }: ProjectSystemsPanelProps) {
  const router = useRouter();
  const [systems, setSystems] = useState<System[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set(intendedSystems?.map(s => s.id) || []));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchSystems = async () => {
      try {
        const result = await getSystemsAction(companyId);
        if (result.success && result.data) {
          setSystems(result.data);
        }
      } catch (e) {
        console.error('Failed to fetch company systems', e);
      } finally {
        setLoading(false);
      }
    };
    fetchSystems();
  }, [companyId]);

  const toggleSelection = (systemId: string) => {
    const newSelection = new Set(selectedIds);
    if (newSelection.has(systemId)) {
      newSelection.delete(systemId);
    } else {
      newSelection.add(systemId);
    }
    setSelectedIds(newSelection);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const selectedSystemsData = systems
        .filter(s => selectedIds.has(s.id))
        .map(s => ({
          id: s.id,
          name: s.name,
          category: s.category,
          vendor: s.vendor
        }));
        
      const result = await updateProjectSystemsAction(projectId, selectedSystemsData);
      
      if (result.success) {
        toast.success('Intended systems updated for project constraints');
        router.refresh();
      } else {
        toast.error('Failed to update systems');
      }
    } catch (e) {
      toast.error('An error occurred while saving intended systems');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-4 text-center text-sm text-muted-foreground animate-pulse">Loading available systems...</div>;
  }

  if (systems.length === 0) {
    return (
      <div className="text-sm text-muted-foreground italic p-4 text-center bg-muted/30 rounded-xl">
        No systems have been mapped for this company yet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 max-h-[300px] overflow-y-auto pr-2">
        {systems.map((system) => {
          const isSelected = selectedIds.has(system.id);
          return (
            <div 
              key={system.id} 
              className={`flex items-start space-x-3 p-3 rounded-lg border transition-all cursor-pointer ${
                isSelected ? 'bg-indigo-500/10 border-indigo-500/30' : 'bg-muted/20 border-border hover:bg-muted/40'
              }`}
              onClick={() => toggleSelection(system.id)}
            >
              <Checkbox 
                id={`sys-${system.id}`} 
                checked={isSelected}
                onCheckedChange={() => toggleSelection(system.id)}
                className="mt-0.5"
              />
              <div className="space-y-1 w-full">
                <Label htmlFor={`sys-${system.id}`} className="font-medium cursor-pointer flex items-center justify-between">
                  {system.name}
                  {isSelected && <Check className="w-3.5 h-3.5 text-indigo-500" />}
                </Label>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="capitalize">{system.category}</span>
                  <span>•</span>
                  <span>{system.vendor}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex justify-end pt-2">
        <Button onClick={handleSave} disabled={saving} size="sm" className="shadow-sm">
          {saving ? 'Saving...' : 'Save Target Systems'}
          <Server className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );
}

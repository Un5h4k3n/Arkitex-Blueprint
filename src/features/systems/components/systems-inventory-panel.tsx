'use client';

import { useState, useEffect } from 'react';
import { Plus, Trash2, Edit, Check, X, Shield, Cloud, Database } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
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

import {
  System,
  SystemCategory,
  SYSTEM_CATEGORY_LABELS,
  DEPLOYMENT_LABELS,
  STATUS_LABELS,
  STATUS_COLORS,
  INTEGRATION_PRIORITY,
} from '../types';
import { getSystemsAction, deleteSystemAction } from '../actions/system-actions';
import { SystemFormDialog } from './system-form-dialog';

interface SystemsInventoryPanelProps {
  companyId: string;
}

const CATEGORY_ICONS: Record<SystemCategory, React.ComponentType<{ className?: string }>> = {
  crm: Database,
  erp: Database,
  hrms: Database,
  identity: Shield,
  cloud: Cloud,
  database: Database,
  analytics: Database,
  communication: Database,
  productivity: Database,
  security: Shield,
  ecm: Database,
  custom: Database,
  other: Database,
};

export function SystemsInventoryPanel({ companyId }: SystemsInventoryPanelProps) {
  const [systems, setSystems] = useState<System[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSystem, setEditingSystem] = useState<System | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [filterCategory, setFilterCategory] = useState<SystemCategory | 'all'>('all');

  const loadSystems = async () => {
    setLoading(true);
    const result = await getSystemsAction(companyId);
    if (result.success && result.data) {
      setSystems(result.data);
    } else {
      toast.error('Failed to load systems');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadSystems();
  }, [companyId]);

  const handleAdd = () => {
    setEditingSystem(null);
    setDialogOpen(true);
  };

  const handleEdit = (system: System) => {
    setEditingSystem(system);
    setDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;

    const result = await deleteSystemAction(deletingId);
    if (result.success) {
      toast.success('System removed');
      loadSystems();
    } else {
      toast.error('Failed to remove system');
    }
    setDeleteDialogOpen(false);
    setDeletingId(null);
  };

  const handleDelete = (id: string) => {
    setDeletingId(id);
    setDeleteDialogOpen(true);
  };

  const filteredSystems = filterCategory === 'all'
    ? systems
    : systems.filter(s => s.category === filterCategory);

  const systemsByCategory = systems.reduce((acc, system) => {
    const cat = system.category;
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(system);
    return acc;
  }, {} as Record<SystemCategory, System[]>);

  const priorityStats = {
    critical: systems.filter(s => INTEGRATION_PRIORITY[s.category] === 'critical').length,
    high: systems.filter(s => INTEGRATION_PRIORITY[s.category] === 'high').length,
    medium: systems.filter(s => INTEGRATION_PRIORITY[s.category] === 'medium').length,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Systems Inventory</h2>
          <p className="text-muted-foreground">
            Technical infrastructure and platforms in use
          </p>
        </div>
        <Button onClick={handleAdd}>
          <Plus className="w-4 h-4 mr-2" />
          Add System
        </Button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Systems</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{systems.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Critical Priority</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{priorityStats.critical}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">High Priority</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{priorityStats.high}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">With API</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {systems.filter(s => s.apiAvailable).length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Systems List */}
      {loading ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Loading systems...
          </CardContent>
        </Card>
      ) : systems.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Database className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
            <h3 className="text-lg font-medium mb-2">No systems added yet</h3>
            <p className="text-muted-foreground mb-4">
              Add systems to track technical infrastructure and plan integrations
            </p>
            <Button onClick={handleAdd} variant="outline">
              <Plus className="w-4 h-4 mr-2" />
              Add First System
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredSystems.map((system) => {
            const Icon = CATEGORY_ICONS[system.category];
            const priority = INTEGRATION_PRIORITY[system.category];
            return (
              <Card key={system.id} className="relative">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Icon className="w-4 h-4 text-muted-foreground shrink-0" />
                        <CardTitle className="text-base truncate">{system.name}</CardTitle>
                      </div>
                      <CardDescription className="truncate">
                        {SYSTEM_CATEGORY_LABELS[system.category]}
                        {system.version && ` · v${system.version}`}
                      </CardDescription>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 p-0"
                        onClick={() => handleEdit(system)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 w-8 p-0"
                        onClick={() => handleDelete(system.id)}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline">
                      {SYSTEM_CATEGORY_LABELS[system.category]}
                    </Badge>
                    {system.deployment && (
                      <Badge variant="secondary">
                        {DEPLOYMENT_LABELS[system.deployment]}
                      </Badge>
                    )}
                    <Badge variant="outline" className={STATUS_COLORS[system.status]}>
                      {STATUS_LABELS[system.status]}
                    </Badge>
                  </div>

                  <div className="text-sm space-y-1">
                    {system.users && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <span>~{system.users} users</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      {system.apiAvailable ? (
                        <span className="flex items-center gap-1 text-green-600">
                          <Check className="w-3 h-3" />
                          <span className="text-xs">API Available</span>
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <X className="w-3 h-3" />
                          <span className="text-xs">No API</span>
                        </span>
                      )}
                    </div>
                    {priority === 'critical' && (
                      <Badge variant="destructive" className="text-xs">
                        Critical Integration Priority
                      </Badge>
                    )}
                  </div>

                  {system.notes && (
                    <div className="pt-2 border-t text-xs text-muted-foreground line-clamp-2">
                      {system.notes}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <SystemFormDialog
        companyId={companyId}
        system={editingSystem}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSuccess={loadSystems}
      />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove System?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove this system from the inventory.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm}>
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

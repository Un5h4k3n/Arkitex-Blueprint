'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, Edit, CheckCircle2, Circle, Clock, XCircle, Link as LinkIcon, Sparkles } from 'lucide-react';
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
  Stakeholder,
  StakeholderInterviewStatus,
  STATUS_LABELS,
  SENIORITY_LABELS,
  INVOLVEMENT_LABELS,
} from '../types';
import { getStakeholdersAction, deleteStakeholderAction } from '../actions/stakeholder-actions';
import { generateStakeholdersAction } from '../actions/generate-stakeholders';
import { StakeholderFormDialog } from './stakeholder-form-dialog';
import { GenerateLinkDialog } from './generate-link-dialog';

interface StakeholderManagerProps {
  projectId: string;
}

const STATUS_ICONS: Record<StakeholderInterviewStatus, React.ComponentType<{ className?: string }>> = {
  pending: Circle,
  in_progress: Clock,
  completed: CheckCircle2,
  skipped: XCircle,
};

const STATUS_COLORS: Record<StakeholderInterviewStatus, string> = {
  pending: 'border-muted-foreground/50 text-muted-foreground',
  in_progress: 'border-blue-500 text-blue-500 bg-blue-500/10',
  completed: 'border-green-500 text-green-500 bg-green-500/10',
  skipped: 'border-orange-500 text-orange-500 bg-orange-500/10',
};

export function StakeholderManager({ projectId }: StakeholderManagerProps) {
  const router = useRouter();
  const [stakeholders, setStakeholders] = useState<Stakeholder[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingStakeholder, setEditingStakeholder] = useState<Stakeholder | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [linkStakeholder, setLinkStakeholder] = useState<Stakeholder | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const loadStakeholders = async () => {
    setLoading(true);
    const result = await getStakeholdersAction(projectId);
    if (result.success && result.data) {
      setStakeholders(result.data);
    } else {
      toast.error('Failed to load stakeholders');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadStakeholders();
  }, [projectId]);

  const handleAdd = () => {
    setEditingStakeholder(null);
    setDialogOpen(true);
  };

  const handleGenerateAI = async () => {
    try {
      setIsGenerating(true);
      const result = await generateStakeholdersAction(projectId);
      if (result.success) {
        toast.success(`Successfully generated ${result.data?.length || 0} stakeholders!`);
        loadStakeholders();
      } else {
        toast.error(`Error generating stakeholders: ${result.error}`);
      }
    } catch (e: any) {
      toast.error('An unexpected error occurred during AI generation.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleEdit = (stakeholder: Stakeholder) => {
    setEditingStakeholder(stakeholder);
    setDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;

    const result = await deleteStakeholderAction(deletingId);
    if (result.success) {
      toast.success('Stakeholder removed');
      loadStakeholders();
    } else {
      toast.error('Failed to remove stakeholder');
    }
    setDeleteDialogOpen(false);
    setDeletingId(null);
  };

  const handleDelete = (id: string) => {
    setDeletingId(id);
    setDeleteDialogOpen(true);
  };


  const handleGenerateLink = (stakeholder: Stakeholder) => {
    setLinkStakeholder(stakeholder);
    setLinkDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Stakeholders</h2>
          <p className="text-muted-foreground">
            Manage stakeholders to interview for this project
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="secondary" 
            onClick={handleGenerateAI}
            disabled={isGenerating}
            className="bg-indigo-500/10 text-indigo-500 hover:bg-indigo-500/20"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            {isGenerating ? 'Generating...' : 'Auto-Generate with AI'}
          </Button>
          <Button onClick={handleAdd}>
            <Plus className="w-4 h-4 mr-2" />
            Add Stakeholder
          </Button>
        </div>
      </div>

      {loading ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Loading stakeholders...
          </CardContent>
        </Card>
      ) : stakeholders.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">No stakeholders added yet</p>
            <Button onClick={handleAdd} variant="outline">
              <Plus className="w-4 h-4 mr-2" />
              Add First Stakeholder
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {stakeholders.map((stakeholder) => {
            const StatusIcon = STATUS_ICONS[stakeholder.interviewStatus];
            return (
              <Card key={stakeholder.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <CardTitle>{stakeholder.name}</CardTitle>
                        <Badge variant="outline" className={STATUS_COLORS[stakeholder.interviewStatus]}>
                          <StatusIcon className="w-3 h-3 mr-1" />
                          {STATUS_LABELS[stakeholder.interviewStatus]}
                        </Badge>
                      </div>
                      <CardDescription className="mt-1">
                        {stakeholder.role}
                      </CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleEdit(stakeholder)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDelete(stakeholder.id)}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    {stakeholder.email && (
                      <div>
                        <span className="text-muted-foreground">Email:</span>{' '}
                        <span className="font-medium">{stakeholder.email}</span>
                      </div>
                    )}
                    {stakeholder.seniority && (
                      <div>
                        <span className="text-muted-foreground">Seniority:</span>{' '}
                        <span className="font-medium">
                          {SENIORITY_LABELS[stakeholder.seniority]}
                        </span>
                      </div>
                    )}
                    {stakeholder.involvementLevel && (
                      <div>
                        <span className="text-muted-foreground">Involvement:</span>{' '}
                        <span className="font-medium">
                          {INVOLVEMENT_LABELS[stakeholder.involvementLevel]}
                        </span>
                      </div>
                    )}
                  </div>
                  {stakeholder.notes && (
                    <div className="mt-3 pt-3 border-t text-sm text-muted-foreground">
                      {stakeholder.notes}
                    </div>
                  )}
                  {stakeholder.interviewStatus !== 'completed' && (
                    <div className="mt-4 pt-4 border-t space-y-2">
                      <Button
                        onClick={() => handleGenerateLink(stakeholder)}
                        variant={stakeholder.interviewStatus === 'pending' ? 'default' : 'outline'}
                        className="w-full"
                      >
                        <LinkIcon className="w-4 h-4 mr-2" />
                        Generate External Link
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <StakeholderFormDialog
        projectId={projectId}
        stakeholder={editingStakeholder}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSuccess={loadStakeholders}
      />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Stakeholder?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove this stakeholder and their interview responses.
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

      {linkStakeholder && (
        <GenerateLinkDialog
          stakeholderId={linkStakeholder.id}
          stakeholderName={linkStakeholder.name}
          open={linkDialogOpen}
          onOpenChange={setLinkDialogOpen}
        />
      )}
    </div>
  );
}

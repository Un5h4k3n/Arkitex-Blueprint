'use client';

import { useState } from 'react';
import { Estimations } from '../../types/synthesis';
import { updateProjectSynthesisDataAction } from '../../actions/synthesis-actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Save, Clock, CalendarDays } from 'lucide-react';
import { toast } from 'sonner';

interface EstimationsViewProps {
  estimations: Estimations;
  projectId: string;
}

export function EstimationsView({ estimations: initialEstimations, projectId }: EstimationsViewProps) {
  const [estimations, setEstimations] = useState(initialEstimations);
  const [isSaving, setIsSaving] = useState(false);

  const saveChanges = async () => {
    setIsSaving(true);
    try {
      const result = await updateProjectSynthesisDataAction(projectId, { estimations });
      if (result.success) {
        toast.success('Estimates updated successfully!');
      } else {
        toast.error('Failed to save estimates');
      }
    } catch (e) {
      toast.error('An unexpected error occurred');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Timeline Estimations</h2>
          <p className="text-muted-foreground">Adjust holistic hours and duration assumptions.</p>
        </div>
        <Button onClick={saveChanges} disabled={isSaving} className="shadow-sm">
          <Save className="w-4 h-4 mr-2" />
          {isSaving ? 'Saving...' : 'Save Adjustments'}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-border">
          <CardHeader className="bg-muted/10 border-b pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Clock className="w-5 h-5 text-indigo-500" />
              Total Hours Estimate
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
             <div className="flex items-center gap-4">
                <Input 
                  type="number"
                  className="text-3xl font-bold h-16 w-32 border-2 border-indigo-500/20 text-center"
                  value={estimations.totalHours}
                  onChange={e => {
                    const val = parseInt(e.target.value);
                    if (!isNaN(val)) {
                      setEstimations({ ...estimations, totalHours: val });
                    }
                  }}
                />
                <span className="text-muted-foreground font-medium">engineering hours</span>
             </div>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="bg-muted/10 border-b pb-4">
            <CardTitle className="flex items-center gap-2 text-lg">
              <CalendarDays className="w-5 h-5 text-indigo-500" />
              Project Duration
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
             <div className="flex items-center gap-4">
                <Input 
                  type="number"
                  className="text-3xl font-bold h-16 w-32 border-2 border-indigo-500/20 text-center"
                  value={estimations.estimatedDurationWeeks}
                  onChange={e => {
                    const val = parseInt(e.target.value);
                    if (!isNaN(val)) {
                      setEstimations({ ...estimations, estimatedDurationWeeks: val });
                    }
                  }}
                />
                <span className="text-muted-foreground font-medium">calendar weeks</span>
             </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border">
        <CardHeader className="bg-muted/10 border-b pb-4">
          <CardTitle className="text-lg">Estimation Assumptions</CardTitle>
          <CardDescription>Constraints and risks defining these estimates</CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          <ul className="list-disc list-inside space-y-3">
            {estimations.assumptions.map((assumption, i) => (
              <li key={i} className="text-sm leading-relaxed mt-2 text-foreground/80 pb-2 border-b border-border/40 last:border-0 pl-1">{assumption}</li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

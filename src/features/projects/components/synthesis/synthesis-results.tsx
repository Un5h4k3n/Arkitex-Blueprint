'use client';

import { useState } from 'react';
import { Project } from '../../types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProjectSynthesis } from '../../types/synthesis';
import { DiagramView } from './diagram-view';
import { AgileView } from './agile-view';
import { SystemsView } from './systems-view';
import { EstimationsView } from './estimations-view';
import { Button } from '@/components/ui/button';
import { Loader2, RefreshCw } from 'lucide-react';
import { useTransition } from 'react';
import { executeProjectSynthesisAction } from '../../actions/synthesis-actions';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

interface SynthesisResultsProps {
  project: Project;
  synthesisData: any; // Ideally typed to ProjectSynthesis
}

export function SynthesisResults({ project, synthesisData }: SynthesisResultsProps) {
  const [activeTab, setActiveTab] = useState('diagram');
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const data = synthesisData as ProjectSynthesis;

  const handleRegenerate = () => {
    startTransition(async () => {
      const result = await executeProjectSynthesisAction(project.id);
      if (result.success) {
        toast.success("Synthesis regenerated successfully!");
        router.refresh();
      } else {
        toast.error(result.error || "Failed to regenerate synthesis");
      }
    });
  };

  return (
    <div className="h-full flex flex-col pt-4">
      <div className="px-6 flex justify-between items-center">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="flex items-center justify-between w-full">
            <TabsList className="grid w-full grid-cols-4 max-w-2xl">
            <TabsTrigger value="diagram">Architecture Flow</TabsTrigger>
            <TabsTrigger value="agile">Epics & Stories</TabsTrigger>
            <TabsTrigger value="systems">Integrations</TabsTrigger>
            <TabsTrigger value="estimates">Estimations</TabsTrigger>
          </TabsList>
          
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleRegenerate} 
            disabled={isPending}
            className="ml-4 shrink-0 transition-all hover:bg-primary hover:text-primary-foreground hover:border-primary"
          >
            {isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <RefreshCw className="w-4 h-4 mr-2" />}
            {isPending ? 'Regenerating...' : 'Regenerate Requirements'}
          </Button>
          </div>
        </Tabs>
      </div>

      <div className="flex-1 mt-4 relative overflow-hidden bg-muted/10 border-t">
        {activeTab === 'diagram' && (
           <DiagramView nodes={data.flows.nodes} edges={data.flows.edges} />
        )}
        
        {activeTab === 'agile' && (
           <div className="absolute inset-0 overflow-y-auto p-6">
              <AgileView initialData={data} projectId={project.id} />
           </div>
        )}
        
        {activeTab === 'systems' && (
           <div className="absolute inset-0 overflow-y-auto p-6">
              <SystemsView systems={data.systems} />
           </div>
        )}
        
        {activeTab === 'estimates' && (
           <div className="absolute inset-0 overflow-y-auto p-6">
              <EstimationsView estimations={data.estimations} projectId={project.id} />
           </div>
        )}
      </div>
    </div>
  );
}

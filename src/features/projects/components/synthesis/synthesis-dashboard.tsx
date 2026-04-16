'use client';

import { useState } from 'react';
import { Project } from '../../types';
import { Button } from '@/components/ui/button';
import { Sparkles, Loader2, ArrowRight } from 'lucide-react';
import { executeProjectSynthesisAction } from '../../actions/synthesis-actions';
import { toast } from 'sonner';
import { SynthesisResults } from './synthesis-results';

interface SynthesisDashboardProps {
  project: Project;
}

export function SynthesisDashboard({ project }: SynthesisDashboardProps) {
  const [status, setStatus] = useState(project.synthesisStatus || 'pending');
  const [data, setData] = useState(project.synthesisData);
  const [isExecuting, setIsExecuting] = useState(false);

  const handleExecute = async () => {
    setIsExecuting(true);
    setStatus('processing');
    toast.info('Starting Requirements Synthesis...', { description: 'This may take a minute as AI analyzes the entire project.' });

    try {
      const result = await executeProjectSynthesisAction(project.id);
      if (result.success) {
         setStatus('completed');
         // A full reload or fetch might be better here to get the data, 
         // since we do a redirect or mutate in production. But for now, window reload is safest.
         window.location.reload(); 
      } else {
         setStatus('failed');
         toast.error('Synthesis failed', { description: result.error });
      }
    } catch (e) {
      setStatus('failed');
      toast.error('Synthesis failed', { description: 'An unexpected error occurred.' });
    } finally {
      setIsExecuting(false);
    }
  };

  if (status === 'completed' && data) {
    return <SynthesisResults project={project} synthesisData={data} />;
  }

  return (
    <div className="h-full flex flex-col items-center justify-center p-8 text-center max-w-2xl mx-auto">
      <div className="bg-indigo-500/10 p-4 rounded-full mb-6">
        <Sparkles className="w-12 h-12 text-indigo-500" />
      </div>
      <h2 className="text-2xl font-bold mb-2">Requirements Synthesis</h2>
      <p className="text-muted-foreground mb-8">
        We will formulate a holistic technical roadmap by analyzing everything uncovered thus far. This will generate Epics, User Stories, Integrations, and dynamic structural diagrams.
      </p>

      {status === 'processing' || isExecuting ? (
        <div className="space-y-4 flex flex-col items-center">
           <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
           <p className="font-medium animate-pulse text-indigo-500">Synthesizing project requirements...</p>
        </div>
      ) : (
        <div className="space-y-4">
           <Button onClick={handleExecute} size="lg" className="w-full sm:w-auto shadow-xl shadow-indigo-500/20">
             <Sparkles className="w-4 h-4 mr-2" />
             Execute Synthesis Engine
             <ArrowRight className="w-4 h-4 ml-2" />
           </Button>
           {status === 'failed' && (
             <p className="text-sm text-red-500 bg-red-500/10 p-3 rounded-md">
               The previous synthesis attempt failed. Please try again.
             </p>
           )}
        </div>
      )}
    </div>
  );
}

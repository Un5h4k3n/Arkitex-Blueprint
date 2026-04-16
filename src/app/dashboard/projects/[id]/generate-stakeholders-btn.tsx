'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Sparkles, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { generateStakeholdersAction } from '@/features/stakeholders/actions/generate-stakeholders';

export function GenerateStakeholdersButton({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerate = async () => {
    try {
      setIsGenerating(true);
      const result = await generateStakeholdersAction(projectId);
      if (result.success) {
        toast.success(`Successfully mapped ${result.data?.length} stakeholders!`);
        router.push(`/dashboard/projects/${projectId}/stakeholders`);
      } else {
        toast.error(`Error mapping stakeholders: ${result.error}`);
      }
    } catch (error) {
      toast.error('An unexpected error occurred during generation.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Button 
      onClick={handleGenerate} 
      disabled={isGenerating}
      className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-500/20"
    >
      <Sparkles className="w-4 h-4 mr-2" />
      {isGenerating ? 'Analyzing Requirements...' : 'Map Key Stakeholders'}
      {!isGenerating && <ArrowRight className="w-4 h-4 ml-2" />}
    </Button>
  );
}

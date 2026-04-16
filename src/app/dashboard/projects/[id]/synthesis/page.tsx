import { getProjectByIdAction } from '@/features/projects/actions/get-project';
import { notFound } from 'next/navigation';
import { SynthesisDashboard } from '@/features/projects/components/synthesis/synthesis-dashboard';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';

export default async function ProjectSynthesisPage({ params }: { params: { id: string } }) {
  const { id } = await params;
  const projectResult = await getProjectByIdAction(id);

  if (!projectResult.success || !projectResult.data) {
    notFound();
  }

  const project = projectResult.data;

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      {/* Header */}
      <div className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 p-4 sticky top-0 z-10">
        <div className="flex items-center justify-between max-w-[1600px] mx-auto">
          <div className="flex items-center gap-4">
            <Link href={`/dashboard/projects/${id}`}>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <ChevronLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Requirements Synthesis</h1>
              <p className="text-sm text-muted-foreground">{project.name}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Dashboard */}
      <div className="flex-1 overflow-hidden relative">
         <SynthesisDashboard project={project} />
      </div>
    </div>
  );
}

import { getProjectByIdAction } from '@/features/projects/actions/get-project';
import { getStakeholdersAction } from '@/features/stakeholders/actions/stakeholder-actions';
import { getInsightsAction } from '@/features/insights/actions/create-insight';
import { getCompanyAction } from '@/features/companies/actions/company-actions';
import { getBookmarksAction } from '@/features/teams/actions/bookmark-actions';
import { notFound } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Calendar, CheckCircle2, Circle, Clock, FileText, Activity, Users, Sparkles, ChevronRight, Library, MonitorSmartphone } from 'lucide-react';
import { GenerateStakeholdersButton } from './generate-stakeholders-btn';
import { ProjectSourcesPanel } from '@/features/projects/components/project-sources-panel';
import { ProjectSystemsPanel } from '@/features/projects/components/project-systems-panel';
import { BookmarkButton } from '@/features/teams/components/bookmark-button';


interface ProjectPageProps {
  params: {
    id: string;
  };
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { id } = await params;
  
  const [projectResult, stakeholdersResult, insightsResult, bookmarksResult] = await Promise.all([
    getProjectByIdAction(id),
    getStakeholdersAction(id),
    getInsightsAction(id),
    getBookmarksAction()
  ]);
  
  if (!projectResult.success || !projectResult.data) {
    notFound();
  }
  
  const project = projectResult.data;
  
  // Fetch company info for better transparency
  const companyResult = await getCompanyAction(project.companyId);
  const company = companyResult.data;
  const stakeholders = stakeholdersResult.data || [];
  const manualInsights = (insightsResult.data || []).filter(i => i.extracted_from === 'manual');
  
  const bookmarks = bookmarksResult.data || [];
  const isBookmarked = bookmarks.some(b => b.targetType === 'project' && b.targetId === id);
  
  // Try to parse formData into key-value pairs
  // Helper to render discovery values beautifully
  const renderValue = (key: string, value: any) => {
    if (value === null || value === undefined) return null;

    // Handle Booleans
    if (typeof value === 'boolean') {
      return (
        <Badge variant="outline" className={value ? 'border-green-500/30 text-green-500 bg-green-500/5' : 'border-red-500/30 text-red-500 bg-red-500/5'}>
          {value ? 'Yes' : 'No'}
        </Badge>
      );
    }

    // Handle Arrays (badges)
    if (Array.isArray(value)) {
      return (
        <div className="flex flex-wrap gap-1.5 mt-1">
          {value.map((item, idx) => (
            <Badge key={idx} variant="secondary" className="bg-indigo-500/10 text-indigo-600 border-indigo-500/20 px-2 py-0">
              {String(item)}
            </Badge>
          ))}
        </div>
      );
    }

    // Handle objects (skip or stringify if unavoidable)
    if (typeof value === 'object') {
      return <span className="text-xs font-mono opacity-50 italic">Structured Data</span>;
    }

    // Standard text/number
    return <span className="text-sm text-muted-foreground whitespace-pre-wrap">{String(value)}</span>;
  };

  const skipFields = ['next_form_schema', 'generated_at', 'step_status', 'step1_completed', 'version', 'context_used', 'form_id'];

  const formDataEntries = project.formData 
    ? Object.entries(project.formData).filter(([_, val]) => val !== undefined && val !== null && val !== '')
    : [];
    
  const completedInterviews = stakeholders.filter(s => s.interviewStatus === 'completed').length;
  const allReviewed = stakeholders.length > 0 && completedInterviews === stakeholders.length;

  return (
    <div className="flex-1 space-y-6 max-w-6xl mx-auto p-4 sm:p-8 pt-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between space-y-4 sm:space-y-0">
        <div>
           <div className="flex items-center gap-3">
             <h2 className="text-3xl font-bold tracking-tight">{project.name}</h2>
             <BookmarkButton targetId={id} targetType="project" initialBookmarked={isBookmarked} />
           </div>
           <p className="text-muted-foreground mt-1 flex items-center gap-2">
             <Badge variant={project.status === 'draft' ? 'outline' : 'default'} className="uppercase bg-indigo-500/10 text-indigo-500 border-indigo-500/20 hover:bg-indigo-500/20">
                {project.status}
             </Badge>
             <span>•</span>
             <span className="text-sm font-mono opacity-60">ID: {project.id.split('-')[0]}</span>
           </p>
        </div>
        <div className="flex items-center space-x-2">
           <Link href={`/dashboard/projects/${id}/stakeholders`}>
              <Button>
                <Users className="w-4 h-4 mr-2"/>
                Manage Stakeholders
              </Button>
           </Link>
        </div>
      </div>
      
      <div className="grid gap-6 md:grid-cols-3 xl:grid-cols-4">
         {/* Main Content Area */}
         <div className="md:col-span-2 xl:col-span-3 space-y-6">

            {stakeholders.length === 0 && (
              <Card className="border-indigo-500/20 bg-gradient-to-br from-indigo-500/5 via-transparent to-transparent">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-indigo-600">
                    <Sparkles className="w-5 h-5" />
                    AI Stakeholder Generation
                  </CardTitle>
                  <CardDescription className="text-base">
                    Based on your project discovery snapshot, our AI can automatically build a list of recommended stakeholders for interviews.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <GenerateStakeholdersButton projectId={id} />
                </CardContent>
              </Card>
            )}

            {stakeholders.length > 0 && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="p-6">
                    <div className="flex flex-col">
                      <span className="text-muted-foreground text-sm font-medium">Total Stakeholders</span>
                      <span className="text-3xl font-bold mt-2">{stakeholders.length}</span>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-6">
                    <div className="flex flex-col">
                      <span className="text-muted-foreground text-sm font-medium">Completed</span>
                      <span className="text-3xl font-bold mt-2 text-green-500">{completedInterviews}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-primary"/>
                  Discovery Snapshot
                </CardTitle>
                <CardDescription>
                  Key defining metrics and requirements for this project.
                </CardDescription>
              </CardHeader>
              <CardContent>
                 {formDataEntries.length > 0 ? (
                    <div className="grid gap-6 sm:grid-cols-2">
                      {formDataEntries
                        .filter(([key]) => !skipFields.includes(key.toLowerCase()))
                        .map(([key, value]) => {
                         const formattedKey = key
                            .replace(/_/g, ' ')
                            .replace(/\b\w/g, l => l.toUpperCase());
                            
                         return (
                           <div key={key} className="space-y-1.5 bg-muted/30 p-4 rounded-xl border border-muted/50">
                              <h4 className="font-semibold text-xs uppercase tracking-wider text-muted-foreground">{formattedKey}</h4>
                              <div className="text-foreground">
                                {renderValue(key, value)}
                              </div>
                           </div>
                         );
                      })}
                    </div>
                 ) : (
                    <div className="text-sm text-muted-foreground italic py-8 text-center bg-muted/30 rounded-xl">
                      No scoping data found for this project.
                    </div>
                 )}
              </CardContent>
            </Card>

             <Card className="border-border">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MonitorSmartphone className="w-5 h-5 text-primary"/>
                  Intended Systems
                </CardTitle>
                <CardDescription>
                  Select the existing functional systems to consider within the architectural boundaries.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ProjectSystemsPanel 
                  projectId={project.id} 
                  companyId={project.companyId}
                  intendedSystems={project.intendedSystems || []}
                />
              </CardContent>
            </Card>

            <Card className="border-border">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Library className="w-5 h-5 text-primary"/>
                  Project Sources & Notes
                </CardTitle>
                <CardDescription>
                  Upload research files, transcripts, or notes. These act as global guidelines mapped into future AI analyses.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ProjectSourcesPanel 
                  projectId={project.id} 
                  organizationId={project.companyId} 
                  initialSources={manualInsights} 
                />
              </CardContent>
            </Card>
         </div>

         {/* Sidebar Area */}
         <div className="md:col-span-1 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Orchestration Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                 <div className="flex items-start gap-4">
                   <div className="mt-1 bg-green-500/10 p-1.5 rounded-full border border-green-500/20">
                     <CheckCircle2 className="w-4 h-4 text-green-500" />
                   </div>
                   <div>
                     <p className="text-sm font-medium">Scoping Definition</p>
                     <p className="text-xs text-muted-foreground mt-0.5">Project formally scoped and initialized.</p>
                   </div>
                 </div>
                 
                 <div className="flex items-start gap-4 relative">
                   <div className="absolute left-[13px] top-[-24px] bottom-[28px] w-px bg-border/50"></div>
                   <div className={`mt-1 p-1.5 rounded-full border z-10 bg-background ${stakeholders.length > 0 ? (allReviewed ? 'border-green-500/20 bg-green-500/10' : 'border-blue-500/20 bg-blue-500/10') : 'border-muted-foreground/30'}`}>
                     {stakeholders.length > 0 && allReviewed ? (
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                     ) : stakeholders.length > 0 ? (
                        <Clock className="w-4 h-4 text-blue-500" />
                     ) : (
                        <Circle className="w-4 h-4 text-muted-foreground" />
                     )}
                   </div>
                   <div className="pb-2">
                     <p className={`text-sm font-medium ${stakeholders.length === 0 ? 'text-muted-foreground' : 'text-foreground'}`}>Stakeholder Analysis</p>
                     <p className="text-xs text-muted-foreground mt-0.5">
                       {stakeholders.length === 0 ? 'Pending stakeholder generation' : (allReviewed ? 'All interviews completed' : 'Interviews in progress')}
                     </p>
                     
                     {stakeholders.length > 0 && (
                        <Link href={`/dashboard/projects/${id}/stakeholders`} className="inline-flex mt-3 items-center text-xs text-primary font-medium hover:underline">
                          Go to Stakeholders <ChevronRight className="w-3 h-3 ml-0.5" />
                        </Link>
                     )}
                   </div>
                 </div>

                 <div className={`flex items-start gap-4 relative ${allReviewed ? '' : 'opacity-50'}`}>
                   <div className="absolute left-[13px] top-[-24px] bottom-[28px] w-px bg-border/50"></div>
                   <div className={`mt-1 p-1.5 rounded-full border z-10 ${project.synthesisStatus === 'completed' ? 'bg-green-500/10 border-green-500/20' : 'bg-muted border-transparent'}`}>
                     {project.synthesisStatus === 'completed' ? (
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                     ) : (
                        <Circle className="w-4 h-4 text-muted-foreground" />
                     )}
                   </div>
                   <div className="pb-2">
                     <p className="text-sm font-medium">Requirement Synthesis</p>
                     <p className="text-xs text-muted-foreground mt-0.5">
                        {project.synthesisStatus === 'completed' 
                           ? 'Synthesis engine completed successfully.'
                           : (allReviewed ? 'Ready for synthesis execution.' : 'Pending completion of interviews')
                        }
                     </p>
                     
                     {allReviewed && (
                        <Link href={`/dashboard/projects/${id}/synthesis`} className="inline-flex mt-3 items-center text-xs text-primary font-medium hover:underline">
                          {project.synthesisStatus === 'completed' ? 'View Synthesis Results' : 'Execute Synthesis'} <ChevronRight className="w-3 h-3 ml-0.5" />
                        </Link>
                     )}
                   </div>
                 </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-muted-foreground font-medium uppercase tracking-wider">Metadata</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                 <div className="flex flex-col border-b pb-3">
                    <span className="text-muted-foreground mb-1">Created</span>
                    <span className="font-medium flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-muted-foreground"/>
                      {new Date(project.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
                    </span>
                 </div>
                 <div className="flex flex-col border-b pb-3">
                    <span className="text-muted-foreground mb-1">Company</span>
                    {company ? (
                      <Link href={`/dashboard/companies/${project.companyId}`} className="font-medium text-primary hover:underline flex flex-col gap-0.5">
                        <span>{company.name}</span>
                        {company.domain && <span className="text-xs text-muted-foreground">{company.domain}</span>}
                      </Link>
                    ) : (
                      <span className="font-mono text-xs bg-muted p-1 px-2 rounded w-fit">{project.companyId.split('-')[0]}-{project.companyId.split('-')[1]}</span>
                    )}
                 </div>
              </CardContent>
            </Card>
         </div>
      </div>
    </div>
  );
}

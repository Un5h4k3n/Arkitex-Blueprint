import { getCompaniesAction } from '@/features/companies/actions/company-actions';
import { getProjectsAction } from '@/features/projects/actions/create-project';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Building2, Search, ArrowRight, FolderKanban, Calendar, Clock, Sparkles, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DashboardHeader } from './dashboard-header';
import { getBookmarksAction } from '@/features/teams/actions/bookmark-actions';

export default async function DashboardPage() {
  // 1. Fetch Companies
  const companiesRes = await getCompaniesAction();
  const companies = companiesRes.data || [];
  
  // 2. Fetch Projects associated with these companies
  const companyIds = companies.map(c => c.id).filter(Boolean) as string[];
  const projectsRes = await getProjectsAction(companyIds);
  const projects = projectsRes.data || [];

  // 3. Fetch Bookmarks to sort by favorites
  const bookmarksRes = await getBookmarksAction();
  const bookmarks = bookmarksRes.data || [];
  
  const bookmarkedCompanyIds = new Set(bookmarks.filter(b => b.targetType === 'company').map(b => b.targetId));
  const bookmarkedProjectIds = new Set(bookmarks.filter(b => b.targetType === 'project').map(b => b.targetId));

  // Sort companies: bookmarked first, then by name
  const sortedCompanies = [...companies].sort((a, b) => {
    const aBookmarked = a.id ? bookmarkedCompanyIds.has(a.id) : false;
    const bBookmarked = b.id ? bookmarkedCompanyIds.has(b.id) : false;
    if (aBookmarked && !bBookmarked) return -1;
    if (!aBookmarked && bBookmarked) return 1;
    return a.name.localeCompare(b.name);
  });

  // Sort projects: bookmarked first, then by name
  const sortedProjects = [...projects].sort((a, b) => {
    const aBookmarked = a.id ? bookmarkedProjectIds.has(a.id) : false;
    const bBookmarked = b.id ? bookmarkedProjectIds.has(b.id) : false;
    if (aBookmarked && !bBookmarked) return -1;
    if (!aBookmarked && bBookmarked) return 1;
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(); // Newest first for ties
  });

  const activeProjects = projects.filter(p => p.status !== 'completed');
  const completedDiscoveries = projects.filter(p => p.status === 'completed').length;

  return (
    <div className="flex min-h-screen flex-col">
      <main className="flex-1 px-4 md:px-6 lg:px-8 py-4 md:py-6 max-w-7xl mx-auto w-full space-y-8 animate-in fade-in duration-500">
        
        {/* Extracted Interactive Header */}
        <DashboardHeader />

        {/* Quick Stats */}
        <div className="grid gap-4 md:grid-cols-3">
           <Card className="bg-primary/5 border-primary/20">
             <CardHeader className="pb-2">
               <CardTitle className="text-sm font-medium text-muted-foreground">Active Companies</CardTitle>
             </CardHeader>
             <CardContent>
               <div className="text-2xl font-bold">{companies.length}</div>
             </CardContent>
           </Card>
           <Card className="bg-blue-500/5 border-blue-500/20">
             <CardHeader className="pb-2">
               <CardTitle className="text-sm font-medium text-muted-foreground">Active Projects</CardTitle>
             </CardHeader>
             <CardContent>
               <div className="text-2xl font-bold">{activeProjects.length}</div>
             </CardContent>
           </Card>
           <Card className="bg-green-500/5 border-green-500/20">
             <CardHeader className="pb-2">
               <CardTitle className="text-sm font-medium text-muted-foreground">Completed Discoveries</CardTitle>
             </CardHeader>
             <CardContent>
               <div className="text-2xl font-bold">{completedDiscoveries}</div>
             </CardContent>
           </Card>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          {/* Active Projects Panel */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <FolderKanban className="w-5 h-5 text-blue-500"/> 
                Active Projects
              </h3>
            </div>
            
            {sortedProjects.length === 0 ? (
               <Card className="border-dashed shadow-none bg-muted/30">
                 <CardContent className="flex flex-col items-center justify-center p-8 text-center space-y-3">
                   <div className="bg-background p-3 rounded-full shadow-sm">
                     <Search className="w-6 h-6 text-muted-foreground" />
                   </div>
                   <div>
                     <p className="font-medium text-foreground">No active projects</p>
                     <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                       Projects are created during the discovery process. Select a company to begin discovery.
                     </p>
                   </div>
                 </CardContent>
               </Card>
            ) : (
               <div className="flex flex-col gap-3">
                 {sortedProjects.slice(0, 5).map((project) => {
                   const company = companies.find(c => c.id === project.companyId);
                   const isBookmarked = bookmarkedProjectIds.has(project.id);
                   return (
                     <Link key={project.id} href={`/dashboard/projects/${project.id}`}>
                       <Card className="hover:border-primary/50 hover:shadow-sm transition-all group overflow-hidden">
                         <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                           <div className="space-y-1 relative z-10 w-full">
                             <div className="flex items-center justify-between w-full">
                               <h4 className="font-semibold text-foreground group-hover:text-primary transition-colors flex items-center gap-1.5">
                                 {isBookmarked && <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500 flex-shrink-0" />}
                                 <span className="truncate">{project.name}</span>
                               </h4>
                               <Badge variant={project.status === 'draft' ? 'outline' : 'default'} className="uppercase text-[10px]">
                                  {project.status}
                               </Badge>
                             </div>
                             <div className="flex items-center gap-2 text-sm text-muted-foreground">
                               <Building2 className="w-3.5 h-3.5" />
                               <span>{company?.name || 'Unknown Company'}</span>
                             </div>
                             <div className="flex items-center gap-2 text-xs text-muted-foreground/70 mt-2">
                               <Clock className="w-3.5 h-3.5" />
                               <span>Updated {new Date(project.updatedAt).toLocaleDateString()}</span>
                             </div>
                           </div>
                         </CardContent>
                       </Card>
                     </Link>
                   );
                 })}
                 {sortedProjects.length > 5 && (
                    <Button variant="ghost" className="w-full text-muted-foreground">View all projects</Button>
                 )}
               </div>
            )}
          </div>

          {/* Companies Panel */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Building2 className="w-5 h-5 text-indigo-500"/>
              My Companies
            </h3>
            
            {sortedCompanies.length === 0 ? (
               <Card className="border-dashed shadow-none bg-muted/30">
                 <CardContent className="flex flex-col items-center justify-center p-8 text-center space-y-3">
                   <div className="bg-background p-3 rounded-full shadow-sm">
                     <Building2 className="w-6 h-6 text-muted-foreground" />
                   </div>
                   <div>
                     <p className="font-medium text-foreground">No companies found</p>
                     <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                       Add your first company or client to start a discovery session.
                     </p>
                   </div>
                 </CardContent>
               </Card>
            ) : (
               <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                 {sortedCompanies.map((company) => {
                   const companyProjects = projects.filter(p => p.companyId === company.id);
                   const isBookmarkedCompany = company.id ? bookmarkedCompanyIds.has(company.id) : false;
                   
                   return (
                     <Card key={company.id} className="hover:border-primary/50 transition-all flex flex-col justify-between">
                       <CardHeader className="p-4 pb-2">
                         <CardTitle className="text-base truncate flex items-center gap-1.5" title={company.name}>
                           {isBookmarkedCompany && <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500 flex-shrink-0" />}
                           <span className="truncate">{company.name}</span>
                         </CardTitle>
                         {company.domain && (
                           <CardDescription className="truncate">{company.domain}</CardDescription>
                         )}
                       </CardHeader>
                       <CardFooter className="p-4 pt-0 mt-auto flex items-end justify-between">
                         <div className="text-sm text-muted-foreground">
                           <span className="font-medium text-foreground">{companyProjects.length}</span> {companyProjects.length === 1 ? 'project' : 'projects'}
                         </div>
                         <Link href={`/dashboard/companies/${company.id}`}>
                           <Button variant="secondary" size="sm" className="h-8 gap-1.5 rounded-full px-3">
                             View <ArrowRight className="w-3.5 h-3.5" />
                           </Button>
                         </Link>
                       </CardFooter>
                     </Card>
                   );
                 })}
               </div>
            )}
          </div>
        </div>

      </main>
    </div>
  )
}

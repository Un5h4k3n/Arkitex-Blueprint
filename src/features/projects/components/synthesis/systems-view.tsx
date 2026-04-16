'use client';

import { SystemIntegration } from '../../types/synthesis';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Server, Combine, ChevronRight } from 'lucide-react';

interface SystemsViewProps {
  systems: SystemIntegration[];
}

export function SystemsView({ systems }: SystemsViewProps) {
  if (!systems || systems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center max-w-xl mx-auto opacity-70">
        <Server className="w-12 h-12 mb-4 text-muted-foreground" />
        <h3 className="text-xl font-medium mb-2">No System Integrations</h3>
        <p className="text-sm text-muted-foreground">The synthesis engine did not identify any necessary system integrations for this project timeline.</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto pb-12">
      <div className="mb-8">
        <h2 className="text-2xl font-bold tracking-tight">System Integrations</h2>
        <p className="text-muted-foreground">Architectural recommendations and integration mechanics for targeted systems.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {systems.map(sys => (
          <Card key={sys.id} className="flex flex-col h-full border-border/50">
            <CardHeader className="pb-4 bg-muted/10 border-b">
              <div className="flex items-center justify-between">
                <div>
                   <CardTitle className="text-lg flex items-center gap-2">
                     <Combine className="w-4 h-4 text-indigo-500" />
                     {sys.name}
                   </CardTitle>
                   <CardDescription className="uppercase tracking-wider text-[10px] font-semibold mt-1.5 flex items-center gap-1.5">
                     <span>{sys.category}</span>
                     {sys.vendor && (
                       <>
                         <ChevronRight className="w-3 h-3" />
                         <span>{sys.vendor}</span>
                       </>
                     )}
                   </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6 space-y-6 flex-1">
              <div>
                 <h4 className="text-sm font-semibold mb-2 flex items-center text-foreground">
                   Integration Details
                 </h4>
                 <p className="text-sm text-muted-foreground leading-relaxed">
                   {sys.integrationDetails}
                 </p>
              </div>
              <div className="pt-4 border-t border-border/40">
                 <h4 className="text-sm font-semibold mb-2 flex items-center text-indigo-500">
                   Architectural Recommendations
                 </h4>
                 <p className="text-sm text-foreground/80 leading-relaxed italic border-l-2 border-indigo-500/30 pl-3">
                   "{sys.recommendations}"
                 </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

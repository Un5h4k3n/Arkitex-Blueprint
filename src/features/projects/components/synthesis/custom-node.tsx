import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { Database, User, Settings, Server, CheckCircle2, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface CustomNodeData {
  label: string;
  description?: string;
  nodeType: 'system' | 'database' | 'process' | 'actor';
  status: 'existing' | 'planned';
  technologies?: string[];
  capabilities?: string[];
}

function getNodeIcon(type: CustomNodeData['nodeType']) {
  switch (type) {
    case 'database': return <Database className="w-5 h-5 text-blue-500" />;
    case 'actor': return <User className="w-5 h-5 text-indigo-500" />;
    case 'process': return <Settings className="w-5 h-5 text-orange-500" />;
    case 'system': return <Server className="w-5 h-5 text-emerald-500" />;
    default: return <Server className="w-5 h-5 text-slate-500" />;
  }
}

function getNodeBorderAndGlow(type: CustomNodeData['nodeType']) {
  switch (type) {
    case 'database': return 'border-l-blue-500 shadow-blue-500/20';
    case 'actor': return 'border-l-indigo-500 shadow-indigo-500/20';
    case 'process': return 'border-l-orange-500 shadow-orange-500/20';
    case 'system': return 'border-l-emerald-500 shadow-emerald-500/20';
    default: return 'border-l-slate-500 shadow-slate-500/20';
  }
}

function getNodeGradient(type: CustomNodeData['nodeType']) {
  switch (type) {
    case 'database': return 'from-blue-500/25 via-blue-500/5 to-transparent';
    case 'actor': return 'from-indigo-500/25 via-indigo-500/5 to-transparent';
    case 'process': return 'from-orange-500/25 via-orange-500/5 to-transparent';
    case 'system': return 'from-emerald-500/25 via-emerald-500/5 to-transparent';
    default: return 'from-slate-500/25 via-slate-500/5 to-transparent';
  }
}

export const CustomNode = memo(({ data }: { data: CustomNodeData }) => {
  return (
    <div className={cn(
      "px-4 py-4 shadow-xl rounded-xl bg-background/95 backdrop-blur-md border-y-2 border-r-2 border-l-[6px] cursor-pointer transition-all hover:shadow-2xl hover:-translate-y-1 min-w-[240px] max-w-[300px] relative overflow-hidden group",
      getNodeBorderAndGlow(data.nodeType || 'system'),
      (data.status || 'planned') === 'existing' ? 'border-y-border/60 border-r-border/60' : 'border-y-indigo-500/40 border-r-indigo-500/40 border-dashed !border-l-solid'
    )}>
      {/* Absolute Dynamic Gradient Layer - guaranteed to render above background */}
      <div className={cn(
        "absolute inset-0 pointer-events-none opacity-60 group-hover:opacity-100 transition-opacity bg-gradient-to-r",
        getNodeGradient(data.nodeType || 'system')
      )} />

      {/* Target handle connecting from the left */}
      <Handle 
        type="target" 
        position={Position.Left} 
        className="w-3 h-3 bg-indigo-500 border-2 border-background opacity-0 group-hover:opacity-100 transition-opacity z-10" 
      />
      
      <div className="flex items-start gap-4 relative z-10">
        <div className="p-2 bg-background/80 rounded-lg shrink-0 shadow-sm border border-border/50">
          {getNodeIcon(data.nodeType || 'system')}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-sm leading-tight text-foreground truncate">{data.label || 'Unknown Node'}</h3>
          </div>
          {data.description && (
            <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
              {data.description}
            </p>
          )}

          {data.technologies && data.technologies.length > 0 && (
             <div className="mt-2 flex flex-wrap gap-1">
               {data.technologies.slice(0, 3).map((tech, i) => (
                  <span key={i} className="text-[9px] px-1.5 py-0.5 rounded bg-muted/50 text-muted-foreground font-medium border border-border/50 truncate max-w-[80px]">
                    {tech}
                  </span>
               ))}
               {data.technologies.length > 3 && (
                 <span className="text-[9px] px-1 py-0.5 rounded text-muted-foreground font-medium">
                   +{data.technologies.length - 3}
                 </span>
               )}
             </div>
          )}

          <div className="mt-3 flex items-center gap-1.5">
             <span className={cn(
               "text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-full flex items-center gap-1",
               data.status === 'existing' ? "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400" : "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400"
             )}>
                {data.status === 'existing' ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                {data.status}
             </span>
          </div>
        </div>
      </div>

      {/* Source handle connecting to the right */}
      <Handle 
        type="source" 
        position={Position.Right} 
        className="w-3 h-3 bg-indigo-500 border-2 border-background opacity-0 group-hover:opacity-100 transition-opacity z-10" 
      />
    </div>
  );
});

CustomNode.displayName = 'CustomNode';

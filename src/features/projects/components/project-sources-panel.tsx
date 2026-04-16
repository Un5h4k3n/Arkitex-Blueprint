'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Upload, FileText, PackagePlus, Clock, Image as ImageIcon, Sparkles, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createInsightAction } from '@/features/insights/actions/create-insight';
import { uploadProjectAssetAction } from '@/features/projects/actions/upload-project-asset';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';

interface ProjectSourcesPanelProps {
  projectId: string;
  organizationId: string;
  initialSources: any[];
}

export function ProjectSourcesPanel({ projectId, organizationId, initialSources }: ProjectSourcesPanelProps) {
  const router = useRouter();
  const [sources, setSources] = useState<any[]>(initialSources);
  const [newSourceContent, setNewSourceContent] = useState('');
  const [parsingFile, setParsingFile] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type.startsWith('image/')) {
        setParsingFile(true);
        setIsSubmitting(true);
        try {
            toast.loading(`Analyzing ${file.name} with AI...`, { id: 'vision-upload' });
            
            const formData = new FormData();
            formData.append('file', file);
            formData.append('projectId', projectId);
            formData.append('organizationId', organizationId);

            const result = await uploadProjectAssetAction(formData);

            if (result.success) {
                toast.success(`AI vision analysis complete for ${file.name}`, { id: 'vision-upload' });
                router.refresh(); // Refresh to get the new insight and asset
            } else {
                toast.error(result.error || 'Failed to process image', { id: 'vision-upload' });
            }
        } catch (error) {
            toast.error('An error occurred during vision analysis', { id: 'vision-upload' });
        } finally {
            setParsingFile(false);
            setIsSubmitting(false);
        }
    } else {
        // Handle text files as before
        setParsingFile(true);
        const reader = new FileReader();

        reader.onload = (event) => {
          try {
            const text = event.target?.result as string;
            setNewSourceContent((prev) => {
              const current = prev.trim();
              const separator = current.length > 0 ? '\n\n---\n\n' : '';
              return `${current}${separator}=== SOURCE: ${file.name} ===\n${text}`;
            });
            toast.success(`Appended content from ${file.name}`);
          } catch (error) {
            toast.error('Failed to read file. Make sure it is a valid text document.');
          } finally {
            setParsingFile(false);
          }
        };

        reader.onerror = () => {
          toast.error('Error reading the uploaded file.');
          setParsingFile(false);
        };

        reader.readAsText(file);
    }
    e.target.value = ''; // Reset input
  };

  const handleSubmit = async () => {
    if (!newSourceContent.trim()) {
      toast.error('Please enter or upload some content first.');
      return;
    }

    setIsSubmitting(true);
    try {
      // Create title from first line or generic
      const preview = newSourceContent.trim().split('\n')[0].replace(/=== SOURCE: /, '').replace(/ ===/, '');
      const title = preview.length > 50 ? preview.substring(0, 50) + '...' : preview;
      
      const contentJson = JSON.stringify({
        title: title || 'Manual Note',
        description: newSourceContent.trim()
      });

      const result = await createInsightAction({
        projectId,
        organizationId,
        content: contentJson,
        source: title || 'Manual Source',
        extractedFrom: 'manual',
        confidence: 1.0,
      });

      if (result.success && result.data) {
        toast.success('Source context saved successfully');
        setNewSourceContent('');
        
        // Optimistically update list
        setSources((prev) => [
          {
            id: result.data!.id,
            project_id: projectId,
            content: contentJson,
            source: title || 'Manual Source',
            extracted_from: 'manual',
            created_at: new Date().toISOString()
          },
          ...prev
        ]);
        
        // Refresh server components
        router.refresh();
      } else {
        toast.error(result.error || 'Failed to save source context');
      }
    } catch (error) {
      toast.error('An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="flex justify-between items-center text-sm font-medium">
          <Label htmlFor="source-content" className="flex items-center gap-2">
            Upload New Context
          </Label>
          <div className="relative">
            <Input 
              type="file" 
              accept=".txt,.csv,.md,image/*" 
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              onChange={handleFileUpload}
              disabled={parsingFile || isSubmitting}
            />
            <Button type="button" size="sm" variant="secondary" className="h-8 shadow-sm border-indigo-500/10 hover:border-indigo-500/30">
              {parsingFile ? (
                <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin text-indigo-500" />
              ) : (
                <Upload className="w-3.5 h-3.5 mr-2 text-indigo-500" />
              )}
              {parsingFile ? 'AI Analyzing...' : 'Upload Doc or Image'}
            </Button>
          </div>
        </div>
        
        <Textarea
          id="source-content"
          placeholder="Paste requirements, transcripts, notes, or use the Upload Button above..."
          className="h-32 resize-none text-sm placeholder:text-muted-foreground/50"
          value={newSourceContent}
          onChange={(e) => setNewSourceContent(e.target.value)}
          disabled={parsingFile || isSubmitting}
        />
        
        <div className="flex justify-end">
          <Button 
            onClick={handleSubmit} 
            disabled={parsingFile || isSubmitting || !newSourceContent.trim()}
          >
            {isSubmitting ? 'Saving...' : 'Attach to Project'}
          </Button>
        </div>
      </div>

      <div className="pt-4 border-t">
        <h4 className="text-sm font-medium mb-4 flex items-center gap-2">
          <PackagePlus className="w-4 h-4 text-muted-foreground" />
          Attached Project Sources
        </h4>
        
        {sources.length > 0 ? (
          <ScrollArea className="h-[250px] pr-4">
            <div className="space-y-3">
              {sources.map((source) => {
                let displayTitle = source.source;
                let displayDesc = '';
                try {
                  const parsed = JSON.parse(source.content);
                  displayTitle = parsed.title || source.source;
                  displayDesc = parsed.description || '';
                } catch (e) {
                  displayDesc = source.content;
                }

                const isVisual = displayTitle.toLowerCase().includes('visual analysis') || source.source.toLowerCase().includes('visual source');

                return (
                  <div key={source.id} className={`p-3 rounded-lg border text-sm transition-all duration-300 ${isVisual ? 'bg-indigo-500/5 border-indigo-500/20 shadow-sm' : 'bg-muted/30 border-muted/50'}`}>
                    <div className="flex justify-between items-start mb-1">
                      <div className="font-semibold text-foreground flex items-center gap-2">
                        {isVisual ? (
                           <ImageIcon className="w-3.5 h-3.5 text-indigo-500" />
                        ) : (
                          <FileText className="w-3.5 h-3.5 text-primary" />
                        )}
                        {displayTitle}
                      </div>
                      <Badge variant={isVisual ? "default" : "outline"} className={`text-[10px] uppercase h-5 font-mono ${isVisual ? 'bg-indigo-500 hover:bg-indigo-600' : ''}`}>
                        {isVisual ? (
                          <span className="flex items-center gap-1">
                            <Sparkles className="w-2.5 h-2.5" />
                            AI Visual Analysis
                          </span>
                        ) : 'Manual Context'}
                      </Badge>
                    </div>
                    <p className={`text-muted-foreground line-clamp-3 text-xs mb-2 leading-relaxed ${isVisual ? 'italic' : ''}`}>
                      {displayDesc}
                    </p>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground/70">
                      <Clock className="w-3 h-3" />
                      {new Date(source.created_at).toLocaleDateString()}
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        ) : (
          <div className="text-center py-8 bg-muted/20 border border-dashed rounded-lg">
            <p className="text-sm text-muted-foreground">No attached sources found.</p>
            <p className="text-xs text-muted-foreground/70 mt-1">Files and notes added here will inform all AI-generated questionnaires.</p>
          </div>
        )}
      </div>
    </div>
  );
}

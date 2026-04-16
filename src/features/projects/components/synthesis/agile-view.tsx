'use client';

import { useState } from 'react';
import { ProjectSynthesis, Epic, UserStory } from '../../types/synthesis';
import { updateProjectSynthesisDataAction } from '../../actions/synthesis-actions';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Save, Plus, Trash2, FileOutput, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface AgileViewProps {
  initialData: ProjectSynthesis;
  projectId: string;
}

export function AgileView({ initialData, projectId }: AgileViewProps) {
  const [epics, setEpics] = useState<Epic[]>(initialData.epics || []);
  const [risks, setRisks] = useState<string[]>(initialData.risks || []);
  const [exclusions, setExclusions] = useState<string[]>(initialData.exclusions || []);
  const [assumptions, setAssumptions] = useState<string[]>(initialData.estimations?.assumptions || []);
  const [milestones, setMilestones] = useState<{name: string, description: string}[]>(initialData.milestones || []);
  const [isSaving, setIsSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Epic Handlers
  const handleAddEpic = () => {
    const newEpic: Epic = {
      id: `epic-${Date.now()}`,
      title: 'New Epic',
      description: 'Description of the new epic...',
      userStories: []
    };
    setEpics([newEpic, ...epics]);
  };

  const handleRemoveEpic = (epicIndex: number) => {
    if (confirm('Are you sure you want to delete this Epic and all its stories?')) {
      const newEpics = [...epics];
      newEpics.splice(epicIndex, 1);
      setEpics(newEpics);
    }
  };

  const handleEpicChange = (epicIndex: number, field: keyof Epic, value: string) => {
    const newEpics = [...epics];
    if (field === 'title' || field === 'description') {
       newEpics[epicIndex][field] = value;
    }
    setEpics(newEpics);
  };

  // Story Handlers
  const handleAddStory = (epicIndex: number) => {
    const newStory: UserStory = {
      id: `story-${Date.now()}`,
      title: 'New User Story',
      asA: 'User',
      iWantTo: 'perform an action',
      soThat: 'I can achieve a goal',
      acceptanceCriteria: ['Given [context]', 'When [action]', 'Then [outcome]'],
      storyPoints: 3
    };
    const newEpics = [...epics];
    newEpics[epicIndex].userStories.push(newStory);
    setEpics(newEpics);
  };

  const handleRemoveStory = (epicIndex: number, storyIndex: number) => {
    if (confirm('Delete this user story?')) {
      const newEpics = [...epics];
      newEpics[epicIndex].userStories.splice(storyIndex, 1);
      setEpics(newEpics);
    }
  };

  const handleStoryChange = (epicIndex: number, storyIndex: number, field: keyof UserStory, value: string | number) => {
    const newEpics = [...epics];
    const story = newEpics[epicIndex].userStories[storyIndex];
    
    if (field === 'title' || field === 'asA' || field === 'iWantTo' || field === 'soThat') {
      story[field] = value as string;
    } else if (field === 'storyPoints') {
      story.storyPoints = isNaN(value as number) ? 0 : (value as number);
    }
    setEpics(newEpics);
  };

  const handleAcceptanceCriteriaChange = (epicIndex: number, storyIndex: number, acText: string) => {
    const newEpics = [...epics];
    // Split by newlines, trim, and remove empty lines to recreate array
    const criteriaArray = acText.split('\n').map(c => c.trim()).filter(c => c.length > 0);
    newEpics[epicIndex].userStories[storyIndex].acceptanceCriteria = criteriaArray;
    setEpics(newEpics);
  };

  const saveChanges = async () => {
    setIsSaving(true);
    try {
      const result = await updateProjectSynthesisDataAction(projectId, {
        epics: epics,
        risks: risks,
        exclusions: exclusions,
        milestones: milestones,
        estimations: {
          ...initialData.estimations,
          assumptions: assumptions
        }
      });
      if (result.success) {
        toast.success('Requirements saved successfully!');
      } else {
        toast.error('Failed to save stories');
      }
    } catch (e) {
      toast.error('An unexpected error occurred');
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportSOW = async () => {
    setIsExporting(true);
    toast.info('Generating Statement of Work...', { id: 'sow-gen' });
    try {
      // Create an API route specifically for SOW generation using docx which avoids 
      // Server Action Serialization limitations with buffers.
      const response = await fetch('/api/generate-sow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ projectId }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to generate document');
      }

      const data = await response.json();
      
      // Convert base64 to Blob
      const binaryString = window.atob(data.base64);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });

      // Trigger download
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = data.filename || `Statement_of_Work_${projectId}.docx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast.success('SOW downloaded successfully!', { id: 'sow-gen' });
    } catch (error) {
      console.error(error);
      toast.error('Failed to generate SOW. Ensure project synthesis data is saved.', { id: 'sow-gen' });
    } finally {
      setIsExporting(false);
    }
  };

  const ghostInputOptions = "bg-transparent border-transparent hover:border-input focus:border-input focus:bg-background transition-all";

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Epics & User Stories</h2>
          <p className="text-muted-foreground">Generated features decomposed into actionable agile items.</p>
        </div>
        <div className="flex space-x-3">
          <Button onClick={handleAddEpic} variant="outline" className="shadow-sm">
            <Plus className="w-4 h-4 mr-2" />
            Add Epic
          </Button>
          <Button onClick={saveChanges} disabled={isSaving} className="shadow-sm">
            {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            {isSaving ? 'Saving...' : 'Save Adjustments'}
          </Button>
          <Button onClick={handleExportSOW} disabled={isExporting} variant="default" className="shadow-sm bg-indigo-600 hover:bg-indigo-700 text-white">
            {isExporting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <FileOutput className="w-4 h-4 mr-2" />}
            Export SOW (DOCX)
          </Button>
        </div>
      </div>

      <div className="space-y-8">
        {epics.map((epic, epicIndex) => {
          const totalPoints = epic.userStories.reduce((acc, story) => acc + (story.storyPoints || 0), 0);

          return (
            <Card key={epic.id} className="overflow-hidden border-border/50 group/epic">
              <CardHeader className="bg-muted/20 border-b pb-4 relative">
                <Button 
                   variant="ghost" 
                   size="icon" 
                   onClick={() => handleRemoveEpic(epicIndex)}
                   className="absolute top-4 right-4 h-8 w-8 text-muted-foreground hover:text-destructive opacity-0 group-hover/epic:opacity-100 transition-opacity"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
                <div className="flex items-start justify-between pr-10">
                  <div className="w-full flex-1 mr-6">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="text-xs bg-background">EPIC</Badge>
                      <Input 
                        value={epic.title} 
                        onChange={(e) => handleEpicChange(epicIndex, 'title', e.target.value)}
                        className={`text-xl font-semibold h-auto py-1 px-2 -ml-2 w-full ${ghostInputOptions}`}
                      />
                    </div>
                    <Textarea 
                      value={epic.description}
                      onChange={(e) => handleEpicChange(epicIndex, 'description', e.target.value)}
                      className={`text-sm leading-relaxed mt-1 resize-none overflow-hidden min-h-[60px] w-full px-2 py-1 -ml-2 ${ghostInputOptions}`}
                    />
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs text-muted-foreground uppercase font-semibold tracking-wider">Total Points</span>
                    <p className="text-2xl font-bold text-indigo-500">{totalPoints}</p>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border/30">
                  {epic.userStories.map((story, storyIndex) => (
                    <div key={story.id} className="p-5 hover:bg-muted/10 transition-colors group/story relative">
                      <Button 
                         variant="ghost" 
                         size="icon" 
                         onClick={() => handleRemoveStory(epicIndex, storyIndex)}
                         className="absolute top-4 right-4 h-7 w-7 text-muted-foreground hover:text-destructive opacity-0 group-hover/story:opacity-100 transition-opacity"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      
                      <div className="flex gap-4 pr-10">
                        <div className="flex-1 space-y-3">
                          <Input 
                            value={story.title} 
                            onChange={(e) => handleStoryChange(epicIndex, storyIndex, 'title', e.target.value)}
                            className={`font-semibold text-foreground h-auto py-1 px-2 -ml-2 w-full ${ghostInputOptions}`}
                          />
                          
                          <div className="text-sm bg-muted/30 p-2 rounded-md border border-border/40 inline-block w-full">
                            <div className="flex items-center mb-1">
                              <span className="font-semibold text-indigo-500 w-20 shrink-0">As a</span> 
                              <Input 
                                value={story.asA}
                                onChange={(e) => handleStoryChange(epicIndex, storyIndex, 'asA', e.target.value)}
                                className={`h-7 px-2 flex-1 ${ghostInputOptions}`}
                              />
                            </div>
                            <div className="flex items-center mb-1">
                              <span className="font-semibold text-indigo-500 w-20 shrink-0">I want to</span> 
                              <Input 
                                value={story.iWantTo}
                                onChange={(e) => handleStoryChange(epicIndex, storyIndex, 'iWantTo', e.target.value)}
                                className={`h-7 px-2 flex-1 ${ghostInputOptions}`}
                              />
                            </div>
                            <div className="flex items-center">
                              <span className="font-semibold text-indigo-500 w-20 shrink-0">So that</span> 
                              <Input 
                                value={story.soThat}
                                onChange={(e) => handleStoryChange(epicIndex, storyIndex, 'soThat', e.target.value)}
                                className={`h-7 px-2 flex-1 ${ghostInputOptions}`}
                              />
                            </div>
                          </div>
                          
                          <div>
                            <span className="text-xs tracking-wider uppercase font-semibold text-muted-foreground mb-1 block">Acceptance Criteria (One per line)</span>
                            <Textarea 
                              value={story.acceptanceCriteria.join('\n')}
                              onChange={(e) => handleAcceptanceCriteriaChange(epicIndex, storyIndex, e.target.value)}
                              className={`text-sm text-foreground/80 min-h-[80px] w-full px-3 py-2 ${ghostInputOptions}`}
                            />
                          </div>
                        </div>
                        
                        <div className="w-24 shrink-0 flex flex-col items-end pt-1">
                           <span className="text-xs text-muted-foreground font-medium mb-1.5 block">Points</span>
                           <Input 
                             type="number" 
                             value={story.storyPoints} 
                             onChange={(e) => handleStoryChange(epicIndex, storyIndex, 'storyPoints', parseInt(e.target.value))}
                             className="w-16 text-center font-bold text-lg h-9 bg-background"
                             min={0}
                           />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                
                <div className="p-4 bg-muted/5 border-t border-border/30 flex justify-center">
                  <Button variant="ghost" size="sm" onClick={() => handleAddStory(epicIndex)} className="text-muted-foreground hover:text-foreground">
                    <Plus className="w-4 h-4 mr-2" />
                    Add User Story
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="space-y-8 mt-12 border-t pt-8">
         <div>
            <h3 className="text-xl font-bold mb-4">Milestones</h3>
            <div className="space-y-3">
               {milestones.map((m, idx) => (
                  <div key={idx} className="flex items-start gap-2 group relative">
                    <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => {
                           const nm = [...milestones];
                           nm.splice(idx, 1);
                           setMilestones(nm);
                        }}
                        className="h-8 w-8 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity absolute -left-10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                    <Input 
                      value={m.name} 
                      onChange={(e) => {
                         const nm = [...milestones];
                         nm[idx] = { ...nm[idx], name: e.target.value };
                         setMilestones(nm);
                      }} 
                      placeholder="Milestone Name"
                      className="w-1/3"
                    />
                    <Input 
                      value={m.description} 
                      onChange={(e) => {
                         const nm = [...milestones];
                         nm[idx] = { ...nm[idx], description: e.target.value };
                         setMilestones(nm);
                      }} 
                      placeholder="Milestone Description"
                      className="flex-1"
                    />
                  </div>
               ))}
               <Button variant="outline" size="sm" onClick={() => setMilestones([...milestones, { name: '', description: '' }])} className="mt-2">
                 <Plus className="w-4 h-4 mr-2" /> Add Milestone
               </Button>
            </div>
         </div>

         <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-3">
               <h3 className="text-xl font-bold">Risks</h3>
               <Textarea 
                 value={risks.join('\n')}
                 onChange={(e) => setRisks(e.target.value.split('\n').filter(r => r.length > 0))}
                 className="min-h-[200px]"
                 placeholder="Enter one risk per line..."
               />
               <p className="text-xs text-muted-foreground">List items separated by newlines.</p>
            </div>
            <div className="space-y-3">
               <h3 className="text-xl font-bold">Assumptions</h3>
               <Textarea 
                 value={assumptions.join('\n')}
                 onChange={(e) => setAssumptions(e.target.value.split('\n').filter(r => r.length > 0))}
                 className="min-h-[200px]"
                 placeholder="Enter one assumption per line..."
               />
               <p className="text-xs text-muted-foreground">List items separated by newlines.</p>
            </div>
            <div className="space-y-3">
               <h3 className="text-xl font-bold">Exclusions</h3>
               <Textarea 
                 value={exclusions.join('\n')}
                 onChange={(e) => setExclusions(e.target.value.split('\n').filter(r => r.length > 0))}
                 className="min-h-[200px]"
                 placeholder="Enter one exclusion per line..."
               />
               <p className="text-xs text-muted-foreground">List items separated by newlines.</p>
            </div>
         </div>
      </div>
    </div>
  );
}

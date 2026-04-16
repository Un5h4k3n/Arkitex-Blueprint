'use client';

import { useState } from 'react';
import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { UploadCloud, CheckCircle2, AlertCircle, FileType, Loader2, Download } from 'lucide-react';
import { toast } from 'sonner';
import { saveSowTemplate, getTemplateData } from './actions';
import { useRouter } from 'next/navigation';

const REQUIRED_TAGS = [
  'project_name',
  'project_description',
  'total_hours',
  'duration_weeks',
  'epics',
  'systems',
  'risks',
  'assumptions',
  'exclusions',
  'milestones'
];

export function TemplateUploader({ activeTemplate }: { activeTemplate: any }) {
  const [file, setFile] = useState<File | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const router = useRouter();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    
    if (!selected.name.endsWith('.docx')) {
      toast.error('Please upload a valid .docx document.');
      return;
    }

    setFile(selected);
    setValidationErrors([]);
    setIsValidating(true);

    try {
      // Read file
      const arrayBuffer = await selected.arrayBuffer();
      
      // Parse Zip
      const zip = new PizZip(arrayBuffer);
      
      // Attempt docxtemplater initialization to parse text
      const doc = new Docxtemplater(zip, { paragraphLoop: true, linebreaks: true });
      const text = doc.getFullText();
      
      // Validate tags
      const errors: string[] = [];
      REQUIRED_TAGS.forEach(tag => {
         if (!text.includes(tag)) {
            errors.push(`Missing required tag: {${tag}} or {#${tag}}`);
         }
      });

      if (errors.length > 0) {
        setValidationErrors(errors);
        toast.error('Template missing required placeholders.');
      } else {
        toast.success('Template validation successful!');
      }

    } catch (err: any) {
      console.error('Docx parsing error:', err);
      let errorList = ['Document parsing failed. Ensure it is a valid MS Word document.'];
      
      if (err.properties && err.properties.errors instanceof Array) {
         errorList = err.properties.errors.map((e: any) => e.properties?.explanation || e.message || JSON.stringify(e));
      } else if (err.message) {
         errorList.push(`Error: ${err.message}`);
      }

      setValidationErrors(errorList);
      toast.error('Failed to parse document.');
    } finally {
      setIsValidating(false);
    }
  };

  const toBase64 = (file: File): Promise<string> => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve((reader.result as string).split(',')[1]); // strip data url prefix
    reader.onerror = error => reject(error);
  });

  const handleUpload = async () => {
    if (!file || validationErrors.length > 0) return;
    setIsUploading(true);
    
    try {
      const base64Str = await toBase64(file);
      const res = await saveSowTemplate(file.name, base64Str);
      
      if (res.success) {
        toast.success('Template uploaded and set as active strategy!');
        setFile(null);
        router.refresh();
      } else {
        toast.error(res.error || 'Failed to upload template');
      }
    } catch(err) {
      toast.error('An unexpected error occurred during upload.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownload = async () => {
    if (!activeTemplate?.id) return;
    setIsDownloading(true);
    try {
      const res = await getTemplateData(activeTemplate.id);
      if (res.success && res.data) {
        const { file_data, name } = res.data;
        const byteCharacters = atob(file_data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
        
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = name || 'template.docx';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        toast.success('Template download started');
      } else {
        toast.error('Failed to fetch template data');
      }
    } catch (err) {
      toast.error('Error downloading template');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Current Active Template</CardTitle>
            <CardDescription>The template currently configured for SOW generation.</CardDescription>
          </CardHeader>
          <CardContent>
              {activeTemplate ? (
                <div className="flex items-center justify-between bg-indigo-50/50 dark:bg-indigo-950/30 p-4 rounded-xl border border-indigo-100 dark:border-indigo-900/50">
                  <div className="flex items-center gap-4">
                    <div className="bg-indigo-100 dark:bg-indigo-900/50 p-3 rounded-lg text-indigo-600 dark:text-indigo-400">
                       <FileType className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-gray-100">{activeTemplate.name}</p>
                      <p className="text-xs text-muted-foreground dark:text-gray-400">Activated: {new Date(activeTemplate.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={handleDownload} 
                    disabled={isDownloading}
                    className="border-indigo-200 dark:border-indigo-700 hover:bg-white dark:hover:bg-indigo-900/50 text-indigo-600 dark:text-indigo-300 hover:text-indigo-700 dark:hover:text-indigo-200"
                  >
                    {isDownloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}
                    Download
                  </Button>
                </div>
              ) : (
               <div className="text-sm text-muted-foreground p-4 bg-muted/20 border border-dashed rounded-xl text-center">
                 No template configured. Default API generation will fail until one is established.
               </div>
             )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upload New Template</CardTitle>
            <CardDescription>Upload a fresh .docx template.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className={`border-2 border-dashed rounded-xl p-8 text-center transition-colors ${file ? 'border-indigo-500 bg-indigo-50/30' : 'border-border hover:border-indigo-300 hover:bg-slate-50'}`}>
              <input 
                 type="file" 
                 accept=".docx"
                 onChange={handleFileChange}
                 className="hidden"
                 id="template-upload"
              />
              <label htmlFor="template-upload" className="cursor-pointer flex flex-col items-center">
                {file ? (
                  <>
                    <FileType className="w-10 h-10 text-indigo-500 mb-4" />
                    <p className="font-medium text-gray-900">{file.name}</p>
                    <p className="text-xs text-muted-foreground mt-1">{(file.size / 1024).toFixed(1)} KB</p>
                  </>
                ) : (
                  <>
                    <UploadCloud className="w-10 h-10 text-muted-foreground mb-4" />
                    <p className="font-medium text-gray-900">Click to browse or drag and drop</p>
                    <p className="text-xs text-muted-foreground mt-1">Word Documents (.docx) only</p>
                  </>
                )}
              </label>
            </div>

            {isValidating && (
              <div className="mt-4 flex items-center justify-center text-sm text-muted-foreground">
                <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Validating architecture...
              </div>
            )}

            {validationErrors.length > 0 && (
              <div className="mt-4 bg-destructive/10 border border-destructive/20 rounded-lg p-4">
                <div className="flex items-center gap-2 text-destructive font-medium mb-2 text-sm">
                  <AlertCircle className="w-4 h-4" /> Validation Failed
                </div>
                <ul className="text-xs text-destructive/80 space-y-1 list-disc list-inside">
                  {validationErrors.map((err, i) => <li key={i}>{err}</li>)}
                </ul>
              </div>
            )}

            {file && validationErrors.length === 0 && !isValidating && (
               <div className="mt-6">
                 <Button onClick={handleUpload} disabled={isUploading} className="w-full bg-indigo-600 hover:bg-indigo-700">
                   {isUploading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                   Activate Template
                 </Button>
               </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div>
        <Card className="h-full bg-slate-900 text-slate-50 border-slate-800">
          <CardHeader>
            <CardTitle className="text-slate-100">Required Placeholders</CardTitle>
            <CardDescription className="text-slate-400">Your template must include these exact tags.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h4 className="text-sm font-semibold uppercase tracking-wider text-indigo-400 mb-3">Core Information</h4>
              <div className="grid grid-cols-2 gap-2 text-sm font-mono bg-slate-800/50 p-3 rounded-lg border border-slate-700">
                 <div>{`{project_name}`}</div>
                 <div>{`{project_description}`}</div>
                 <div>{`{total_hours}`}</div>
                 <div>{`{duration_weeks}`}</div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold uppercase tracking-wider text-indigo-400 mb-3">Epics & Stories (Loop)</h4>
              <p className="text-xs text-slate-400 mb-2">Use {'{#epics}'} and {'{/epics}'} to wrap a table row or text block.</p>
              <div className="text-sm font-mono bg-slate-800/50 p-3 rounded-lg border border-slate-700 space-y-1 text-slate-300">
                 <div className="text-emerald-400">{`{#epics}`}</div>
                 <div className="pl-4">{`{title}`}</div>
                 <div className="pl-4">{`{description}`}</div>
                 <div className="pl-4 text-emerald-400">{`{#userStories}`}</div>
                 <div className="pl-8">{`{title} | {storyPoints}`}</div>
                 <div className="pl-8">{`As a {asA}...`}</div>
                 <div className="pl-8">{`{acceptanceCriteriaText}`}</div>
                 <div className="pl-4 text-emerald-400">{`{/userStories}`}</div>
                 <div className="text-emerald-400">{`{/epics}`}</div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold uppercase tracking-wider text-indigo-400 mb-3">Supplemental Lists (Loops)</h4>
              <div className="text-sm font-mono bg-slate-800/50 p-3 rounded-lg border border-slate-700 space-y-4 text-slate-300">
                 <div>
                   <div className="text-emerald-400">{`{#systems}`}</div>
                   <div className="pl-4">{`{name} | {category}`}</div>
                   <div className="text-emerald-400">{`{/systems}`}</div>
                 </div>
                 <div>
                   <div className="text-emerald-400">{`{#risks}`}</div>
                   <div className="pl-4">{`{description}`}</div>
                   <div className="text-emerald-400">{`{/risks}`}</div>
                 </div>
                 <div>
                   <div className="text-emerald-400">{`{#assumptions}`}</div>
                   <div className="pl-4">{`{description}`}</div>
                   <div className="text-emerald-400">{`{/assumptions}`}</div>
                 </div>
                 <div>
                   <div className="text-emerald-400">{`{#exclusions}`}</div>
                   <div className="pl-4">{`{description}`}</div>
                   <div className="text-emerald-400">{`{/exclusions}`}</div>
                 </div>
                 <div>
                   <div className="text-emerald-400">{`{#milestones}`}</div>
                   <div className="pl-4">{`{name} | {description}`}</div>
                   <div className="text-emerald-400">{`{/milestones}`}</div>
                 </div>
              </div>
            </div>
            
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

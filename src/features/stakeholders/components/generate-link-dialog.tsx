'use client';

import { useState } from 'react';
import { Copy, Check, Link as LinkIcon } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';

import { generateStakeholderAccessLinkAction } from '../actions/generate-stakeholder-forms';

interface GenerateLinkDialogProps {
  stakeholderId: string;
  stakeholderName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function GenerateLinkDialog({
  stakeholderId,
  stakeholderName,
  open,
  onOpenChange,
}: GenerateLinkDialogProps) {
  const [loading, setLoading] = useState(false);
  const [usePassword, setUsePassword] = useState(false);
  const [password, setPassword] = useState('');
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [generatedPassword, setGeneratedPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);


  const handleGenerate = async () => {
    setLoading(true);
    try {
      const result = await generateStakeholderAccessLinkAction(
        stakeholderId,
        usePassword ? password || undefined : undefined
      );

      if (result.success && result.data) {
        setGeneratedLink(result.data.link);
        setGeneratedPassword(result.data.password || null);
        toast.success('Interview link generated successfully');
      } else {
        toast.error(result.error || 'Failed to generate link');
      }
    } catch (error) {
      toast.error('Failed to generate link');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = () => {
    if (generatedLink) {
      navigator.clipboard.writeText(generatedLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success('Link copied to clipboard');
    }
  };

  const handleCopyAll = () => {
    if (generatedLink) {
      const text = generatedPassword
        ? `Interview Link: ${generatedLink}\nPassword: ${generatedPassword}`
        : generatedLink;
      navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success('Copied to clipboard');
    }
  };

  const handleClose = () => {
    setGeneratedLink(null);
    setGeneratedPassword(null);
    setPassword('');
    setUsePassword(false);
    setCopied(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Generate Interview Link</DialogTitle>
          <DialogDescription>
            Create a shareable link for {stakeholderName} to complete their interview externally.
          </DialogDescription>
        </DialogHeader>

        {!generatedLink ? (
          <div className="space-y-4 py-4">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="use-password"
                checked={usePassword}
                onCheckedChange={(checked) => setUsePassword(checked as boolean)}
              />
              <Label
                htmlFor="use-password"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                Password protect this link
              </Label>
            </div>

            {usePassword && (
              <div className="space-y-2">
                <Label htmlFor="password">Password (optional)</Label>
                <Input
                  id="password"
                  type="text"
                  placeholder="Leave blank to auto-generate"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  If left blank, a random password will be generated and displayed after creation.
                </p>
              </div>
            )}

            <div className="bg-muted p-3 rounded-lg text-sm">
              <p className="font-medium mb-2">What happens next:</p>
              <ul className="space-y-1 text-muted-foreground">
                <li>• A unique link will be generated for this stakeholder</li>
                <li>• The link expires in 30 days</li>
                <li>• They'll complete a 3-form interview sequence</li>
                <li>• You'll be notified when they submit their responses</li>
              </ul>
            </div>
          </div>
        ) : (
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Interview Link</Label>
              <div className="flex gap-2">
                <Input
                  readOnly
                  value={generatedLink}
                  className="font-mono text-sm"
                />
                <Button
                  size="icon"
                  variant="outline"
                  onClick={handleCopyLink}
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
            </div>

            {generatedPassword && (
              <div className="space-y-2">
                <Label>Password</Label>
                <div className="flex gap-2">
                  <Input
                    readOnly
                    value={generatedPassword}
                    className="font-mono text-sm font-bold"
                  />
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={handleCopyAll}
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Make sure to save this password - it won't be shown again.
                </p>
              </div>
            )}

            <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 p-3 rounded-lg">
              <p className="text-sm font-medium text-green-900 dark:text-green-100">
                Link generated successfully!
              </p>
              <p className="text-xs text-green-700 dark:text-green-300 mt-1">
                Send this link to {stakeholderName} to begin their interview. The link expires in 30 days.
              </p>
            </div>
          </div>
        )}

        <DialogFooter>
          {!generatedLink ? (
            <>
              <Button variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button onClick={handleGenerate} disabled={loading}>
                {loading ? 'Generating...' : 'Generate Link'}
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={handleCopyAll}>
                <Copy className="w-4 h-4 mr-2" />
                Copy {generatedPassword ? 'Link & Password' : 'Link'}
              </Button>
              <Button onClick={handleClose}>
                Done
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { useOrganization } from '@clerk/nextjs';
import { Users, Mail, Settings2, Key, Loader2, CheckCircle2, XCircle, RefreshCw, AlertCircle } from 'lucide-react';
import { fetchAvailableModels, type AIProvider, type AIModel } from '@/lib/ai/actions/fetch-models';

export default function SettingsPage() {
  return (
    <div className="w-full px-4 md:px-6 lg:px-8 py-4 md:py-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your organization settings and integrations.</p>
      </div>

      <Tabs defaultValue="general" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="general" className="gap-2">
            <Users className="w-4 h-4" />
            User Management
          </TabsTrigger>
          <TabsTrigger value="integrations" className="gap-2">
            <Settings2 className="w-4 h-4" />
            Integrations
          </TabsTrigger>
        </TabsList>

        <TabsContent value="general">
          <UserManagementTab />
        </TabsContent>

        <TabsContent value="integrations">
          <AIProviderTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function UserManagementTab() {
  const { organization, isLoaded } = useOrganization();
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviting, setInviting] = useState(false);
  const [members, setMembers] = useState<any[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(true);

  useEffect(() => {
    if (organization) {
      loadMembers();
    }
  }, [organization]);

  const loadMembers = async () => {
    if (!organization) return;
    setLoadingMembers(true);
    try {
      const memberList = await organization.getMemberships();
      setMembers(memberList.data || []);
    } catch (error) {
      console.error('Failed to load members:', error);
    } finally {
      setLoadingMembers(false);
    }
  };

  const handleInvite = async () => {
    if (!inviteEmail.trim() || !organization) return;
    setInviting(true);
    try {
      await organization.inviteMember({
        emailAddress: inviteEmail,
        role: 'org:member',
      });
      toast.success('Invitation sent!', { description: `Sent to ${inviteEmail}` });
      setInviteEmail('');
      loadMembers();
    } catch (error: any) {
      toast.error('Failed to send invite', { description: error?.message || 'Please try again.' });
    } finally {
      setInviting(false);
    }
  };

  if (!isLoaded) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!organization) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <Users className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold">No Organization</h3>
          <p className="text-muted-foreground mt-1">Create or join an organization to manage users.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Invite Section */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Invite Team Member</CardTitle>
          <CardDescription>Send an invitation to join your organization.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3">
            <div className="flex-1">
              <Label htmlFor="invite-email" className="sr-only">Email Address</Label>
              <Input
                id="invite-email"
                type="email"
                placeholder="colleague@company.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleInvite()}
              />
            </div>
            <Button onClick={handleInvite} disabled={inviting || !inviteEmail.trim()}>
              {inviting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4 mr-2" />}
              {inviting ? 'Sending...' : 'Send Invite'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Members List */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-lg">Team Members</CardTitle>
            <CardDescription>{members.length} member{members.length !== 1 ? 's' : ''} in your organization</CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={loadMembers} disabled={loadingMembers}>
            <RefreshCw className={`w-4 h-4 ${loadingMembers ? 'animate-spin' : ''}`} />
          </Button>
        </CardHeader>
        <CardContent>
          {loadingMembers ? (
            <div className="space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((member) => (
                  <TableRow key={member.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">
                          {member.publicUserData?.firstName} {member.publicUserData?.lastName}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {member.publicUserData?.identifier}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={member.role === 'org:admin' ? 'default' : 'secondary'}>
                        {member.role === 'org:admin' ? 'Admin' : 'Member'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="gap-1">
                        <CheckCircle2 className="w-3 h-3 text-green-500" />
                        Active
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function AIProviderTab() {
  const [provider, setProvider] = useState<AIProvider | ''>('');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('');
  const [fetchingModels, setFetchingModels] = useState(false);
  const [keyValid, setKeyValid] = useState<boolean | null>(null);
  const [availableModels, setAvailableModels] = useState<AIModel[]>([]);
  const [modelError, setModelError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Reset when provider changes
  useEffect(() => {
    setApiKey('');
    setModel('');
    setKeyValid(null);
    setAvailableModels([]);
    setModelError(null);
  }, [provider]);

  // Fetch models when API key changes (with debounce)
  useEffect(() => {
    if (provider && apiKey.length > 10) {
      const timer = setTimeout(() => {
        fetchModels();
      }, 800); // Debounce 800ms
      return () => clearTimeout(timer);
    }
  }, [provider, apiKey]);

  const fetchModels = async () => {
    if (!provider || !apiKey) return;
    
    setFetchingModels(true);
    setKeyValid(null);
    setModelError(null);
    setAvailableModels([]);
    setModel('');
    
    try {
      const result = await fetchAvailableModels(provider, apiKey);
      
      if (result.success && result.models) {
        setKeyValid(true);
        setAvailableModels(result.models);
        toast.success(`Found ${result.models.length} available models`);
      } else {
        setKeyValid(false);
        setModelError(result.error || 'Failed to fetch models');
      }
    } catch (error) {
      setKeyValid(false);
      setModelError('Failed to connect to provider');
    } finally {
      setFetchingModels(false);
    }
  };

  const handleSave = async () => {
    if (!provider || !apiKey || !model) return;
    
    setSaving(true);
    try {
      // In production, this would save to database via server action
      await new Promise((resolve) => setTimeout(resolve, 500));
      
      const selectedModel = availableModels.find(m => m.id === model);
      toast.success('AI Provider configured!', { 
        description: `Using ${selectedModel?.name || model}` 
      });
    } catch (error) {
      toast.error('Failed to save configuration');
    } finally {
      setSaving(false);
    }
  };

  const canSelectModel = provider && apiKey && keyValid === true && availableModels.length > 0;
  const canSave = canSelectModel && model;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Key className="w-5 h-5" />
          AI Provider Configuration
        </CardTitle>
        <CardDescription>
          Configure your preferred AI provider for company lookups and content generation.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Provider Select */}
        <div className="space-y-2">
          <Label htmlFor="provider">AI Provider</Label>
          <Select value={provider} onValueChange={(v) => setProvider(v as AIProvider)}>
            <SelectTrigger id="provider">
              <SelectValue placeholder="Select a provider..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="google">Google (Gemini)</SelectItem>
              <SelectItem value="openai">OpenAI (GPT)</SelectItem>
              <SelectItem value="anthropic">Anthropic (Claude)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* API Key */}
        <div className="space-y-2">
          <Label htmlFor="api-key">API Key</Label>
          <div className="relative">
            <Input
              id="api-key"
              type="password"
              placeholder={provider ? `Enter your ${provider} API key...` : 'Select a provider first'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              disabled={!provider}
              className="pr-10"
            />
            {fetchingModels && (
              <Loader2 className="w-4 h-4 animate-spin absolute right-3 top-3 text-muted-foreground" />
            )}
            {!fetchingModels && keyValid === true && (
              <CheckCircle2 className="w-4 h-4 absolute right-3 top-3 text-green-500" />
            )}
            {!fetchingModels && keyValid === false && (
              <XCircle className="w-4 h-4 absolute right-3 top-3 text-destructive" />
            )}
          </div>
          {modelError && (
            <p className="text-sm text-destructive flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              {modelError}
            </p>
          )}
          {provider && apiKey && apiKey.length <= 10 && (
            <p className="text-sm text-muted-foreground">
              Enter your full API key to fetch available models.
            </p>
          )}
        </div>

        {/* Model Select */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="model">Model</Label>
            {keyValid && availableModels.length > 0 && (
              <span className="text-xs text-muted-foreground">
                {availableModels.length} models available
              </span>
            )}
          </div>
          <Select value={model} onValueChange={setModel} disabled={!canSelectModel}>
            <SelectTrigger id="model" className={!canSelectModel ? 'opacity-50' : ''}>
              <SelectValue placeholder={
                fetchingModels ? 'Fetching models...' :
                canSelectModel ? 'Select a model...' : 
                'Enter valid API key first'
              } />
            </SelectTrigger>
            <SelectContent>
              {availableModels.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  <div className="flex flex-col">
                    <span>{m.name}</span>
                    {m.description && (
                      <span className="text-xs text-muted-foreground">{m.description}</span>
                    )}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {!canSelectModel && provider && !fetchingModels && keyValid !== false && (
            <p className="text-sm text-muted-foreground">
              Enter a valid API key to fetch available models dynamically.
            </p>
          )}
        </div>

        {/* Save Button */}
        <div className="pt-4 border-t">
          <Button onClick={handleSave} disabled={!canSave || saving} className="w-full sm:w-auto">
            {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            {saving ? 'Saving...' : 'Save Configuration'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}


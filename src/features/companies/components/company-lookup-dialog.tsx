'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Loader2, Search, Building2, MapPin, Globe, Users, ChevronRight, ArrowLeft, Check, ExternalLink, AlertCircle, RefreshCw } from 'lucide-react';
import { lookupCompanyAction } from '@/features/companies/actions/lookup-company';
import { CompanyLookupResult } from '@/features/companies/types';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';

interface CompanyLookupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCompanySelected: (company: CompanyLookupResult) => Promise<void> | void;
}

type DialogMode = 'search' | 'select' | 'notfound' | 'details' | 'manual';

export function CompanyLookupDialog({ open, onOpenChange, onCompanySelected }: CompanyLookupDialogProps) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [companies, setCompanies] = useState<CompanyLookupResult[]>([]);
  const [selectedCompany, setSelectedCompany] = useState<CompanyLookupResult | null>(null);
  const [mode, setMode] = useState<DialogMode>('search');
  const [searchError, setSearchError] = useState<string | null>(null);
  
  // Manual Entry State
  const [manualData, setManualData] = useState<Partial<CompanyLookupResult>>({});

  const handleSearch = async () => {
    if (!query.trim()) return;
    setLoading(true);
    setCompanies([]);
    setSearchError(null);
    
    try {
      const res = await lookupCompanyAction(query);
      if (res.success && res.data) {
        const allCompanies: CompanyLookupResult[] = [];
        if (res.data.match) allCompanies.push(res.data.match);
        allCompanies.push(...res.data.alternatives);
        
        if (allCompanies.length === 0) {
          setMode('notfound');
        } else {
          setCompanies(allCompanies);
          setMode('select');
        }
      } else {
        setSearchError(res.error || 'Search failed');
        setMode('notfound');
      }
    } catch (error) {
      setSearchError('Failed to connect to search service');
      setMode('notfound');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectCompany = (company: CompanyLookupResult) => {
    setSelectedCompany(company);
    setMode('details');
  };

  const handleConfirmSelection = async () => {
    if (selectedCompany) {
      setSubmitting(true);
      try {
        await onCompanySelected(selectedCompany);
        // Only reset if successful? Or let parent close it?
        // If parent closes via open={false}, this might unmount.
        // But if we want to reset for next time:
        resetState();
      } catch (error) {
        console.error('Failed to select company', error);
      } finally {
        setSubmitting(false);
      }
    }
  };

  const handleSearchAgain = () => {
    setMode('search');
    setSearchError(null);
  };

  const prepareManualEntry = () => {
    setManualData({ name: query });
    setMode('manual');
  };

  const submitManualEntry = () => {
    if (!manualData.name) return;
    onCompanySelected({
      name: manualData.name,
      domain: manualData.domain || '',
      industry: manualData.industry || null,
      size: manualData.size || null,
      location: manualData.location || null,
      description: manualData.description || '',
      confidence: 0,
    });
    resetState();
  };

  const resetState = () => {
    setMode('search');
    setQuery('');
    setCompanies([]);
    setSelectedCompany(null);
    setManualData({});
    setSearchError(null);
  };

  const goBack = () => {
    if (mode === 'details') {
      setSelectedCompany(null);
      setMode('select');
    } else if (mode === 'select' || mode === 'manual' || mode === 'notfound') {
      setMode('search');
      setCompanies([]);
      setSearchError(null);
    }
  };

  // Extract state from location (e.g., "San Francisco, CA" -> "CA")
  const getStateFromLocation = (location: string | null): string => {
    if (!location) return '';
    const parts = location.split(',').map(p => p.trim());
    return parts.length > 1 ? parts[parts.length - 1] : parts[0];
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px]">
        <DialogHeader>
          <DialogTitle>
            {mode === 'search' && 'Add a Company'}
            {mode === 'select' && 'Select a Company'}
            {mode === 'notfound' && 'No Results Found'}
            {mode === 'details' && 'Company Details'}
            {mode === 'manual' && 'Add Company Manually'}
          </DialogTitle>
          <DialogDescription>
            {mode === 'search' && 'Search for a US-operated company by name.'}
            {mode === 'select' && `Found ${companies.length} matching compan${companies.length === 1 ? 'y' : 'ies'}. Select one to view details.`}
            {mode === 'notfound' && `No companies found matching "${query}".`}
            {mode === 'details' && 'Review the company information below.'}
            {mode === 'manual' && 'Enter the company details manually.'}
          </DialogDescription>
        </DialogHeader>

        {/* SEARCH MODE */}
        {mode === 'search' && (
          <div className="space-y-4">
            <div className="flex gap-2">
              <Input 
                placeholder="Enter company name..." 
                value={query} 
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                disabled={loading}
                autoFocus
              />
              <Button onClick={handleSearch} disabled={loading || !query.trim()}>
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              </Button>
            </div>
            {loading && (
              <div className="space-y-2 pt-2">
                <Skeleton className="h-10 w-full rounded-lg" />
                <Skeleton className="h-10 w-full rounded-lg" />
                <Skeleton className="h-10 w-3/4 rounded-lg" />
              </div>
            )}
          </div>
        )}

        {/* SELECT MODE - Compact List with Legal Name + State */}
        {mode === 'select' && (
          <div className="space-y-3">
            <ScrollArea className="max-h-[300px] pr-3">
              <div className="space-y-1">
                {companies.map((company, i) => (
                  <button
                    key={i}
                    onClick={() => handleSelectCompany(company)}
                    className={cn(
                      "w-full flex items-center justify-between p-3 rounded-lg text-left",
                      "hover:bg-muted/80 transition-colors group border border-transparent hover:border-border"
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Building2 className="w-4 h-4 text-muted-foreground shrink-0" />
                      <div className="min-w-0">
                        <p className="font-medium truncate">{company.name}</p>
                        {company.location && (
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {getStateFromLocation(company.location)}
                            {company.industry && <span className="mx-1">•</span>}
                            {company.industry && <span>{company.industry}</span>}
                          </p>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </button>
                ))}
              </div>
            </ScrollArea>
            <div className="pt-2 border-t flex justify-between items-center">
              <Button variant="ghost" size="sm" onClick={goBack}>
                <ArrowLeft className="w-4 h-4 mr-2" /> Back
              </Button>
              <Button variant="ghost" size="sm" onClick={prepareManualEntry}>
                Not listed? Add manually
              </Button>
            </div>
          </div>
        )}

        {/* NOT FOUND MODE */}
        {mode === 'notfound' && (
          <div className="space-y-4">
            <div className="bg-muted/50 rounded-xl p-6 text-center space-y-3">
              <AlertCircle className="w-12 h-12 mx-auto text-muted-foreground" />
              <div className="space-y-1">
                <p className="font-medium">No companies found</p>
                <p className="text-sm text-muted-foreground">
                  We couldn't find any companies matching "<span className="font-medium">{query}</span>".
                </p>
                {searchError && (
                  <p className="text-sm text-destructive">{searchError}</p>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Button onClick={handleSearchAgain} variant="outline" className="w-full">
                <RefreshCw className="w-4 h-4 mr-2" />
                Search Again
              </Button>
              <Button onClick={prepareManualEntry} className="w-full">
                <Building2 className="w-4 h-4 mr-2" />
                Create Company Manually
              </Button>
            </div>

            <div className="pt-2 border-t">
              <Button variant="ghost" size="sm" onClick={goBack}>
                <ArrowLeft className="w-4 h-4 mr-2" /> Back
              </Button>
            </div>
          </div>
        )}

        {/* DETAILS MODE - Expanded View */}
        {mode === 'details' && selectedCompany && (
          <div className="space-y-4">
            <div className="bg-muted/50 rounded-xl p-4 space-y-3">
              <h3 className="text-xl font-semibold">{selectedCompany.name}</h3>
              
              {selectedCompany.description && (
                <p className="text-sm text-muted-foreground">{selectedCompany.description}</p>
              )}

              <div className="grid grid-cols-2 gap-3 pt-2">
                {selectedCompany.industry && (
                  <div className="flex items-center gap-2 text-sm">
                    <Building2 className="w-4 h-4 text-primary" />
                    <div>
                      <p className="text-xs text-muted-foreground">Industry</p>
                      <p className="font-medium">{selectedCompany.industry}</p>
                    </div>
                  </div>
                )}
                {selectedCompany.size && (
                  <div className="flex items-center gap-2 text-sm">
                    <Users className="w-4 h-4 text-primary" />
                    <div>
                      <p className="text-xs text-muted-foreground">Company Size</p>
                      <p className="font-medium">{selectedCompany.size} employees</p>
                    </div>
                  </div>
                )}
                {selectedCompany.location && (
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="w-4 h-4 text-primary" />
                    <div>
                      <p className="text-xs text-muted-foreground">Headquarters</p>
                      <p className="font-medium">{selectedCompany.location}</p>
                    </div>
                  </div>
                )}
                {selectedCompany.domain && (
                  <div className="flex items-center gap-2 text-sm">
                    <Globe className="w-4 h-4 text-primary" />
                    <div>
                      <p className="text-xs text-muted-foreground">Website</p>
                      <a 
                        href={`https://${selectedCompany.domain}`} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="font-medium text-primary hover:underline flex items-center gap-1"
                      >
                        {selectedCompany.domain}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <DialogFooter className="flex justify-between sm:justify-between">
              <Button variant="ghost" onClick={goBack}>
                <ArrowLeft className="w-4 h-4 mr-2" /> Back to List
              </Button>
              <Button onClick={handleConfirmSelection} disabled={submitting}>
                {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}
                Confirm Selection
              </Button>
            </DialogFooter>
          </div>
        )}

        {/* MANUAL MODE */}
        {mode === 'manual' && (
          <div className="space-y-4">
            <div className="grid gap-4">
              <div className="grid gap-2">
                <Label htmlFor="c-name">Legal Company Name *</Label>
                <Input 
                  id="c-name"
                  value={manualData.name || ''} 
                  onChange={(e) => setManualData({...manualData, name: e.target.value})}
                  placeholder="Acme Corporation"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="c-domain">Website Domain</Label>
                  <Input 
                    id="c-domain"
                    value={manualData.domain || ''} 
                    onChange={(e) => setManualData({...manualData, domain: e.target.value})}
                    placeholder="acme.com"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="c-industry">Industry</Label>
                  <Input 
                    id="c-industry"
                    value={manualData.industry || ''} 
                    onChange={(e) => setManualData({...manualData, industry: e.target.value})}
                    placeholder="Enterprise Software"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="c-location">Headquarters (City, State)</Label>
                  <Input 
                    id="c-location"
                    value={manualData.location || ''} 
                    onChange={(e) => setManualData({...manualData, location: e.target.value})}
                    placeholder="Austin, TX"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="c-size">Company Size</Label>
                  <Input 
                    id="c-size"
                    value={manualData.size || ''} 
                    onChange={(e) => setManualData({...manualData, size: e.target.value})}
                    placeholder="e.g. 201-500"
                  />
                </div>
              </div>
            </div>

            <DialogFooter className="flex justify-between sm:justify-between pt-2">
              <Button variant="ghost" onClick={goBack}>
                <ArrowLeft className="w-4 h-4 mr-2" /> Back
              </Button>
              <Button onClick={submitManualEntry} disabled={!manualData.name}>
                <Check className="w-4 h-4 mr-2" /> Add Company
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Building2, 
  MapPin, 
  Users, 
  Plus,
  ChevronRight,
  Globe
} from 'lucide-react';
import { toast } from 'sonner';
import { CompanyLookupDialog } from '@/features/companies/components/company-lookup-dialog';
import { createCompanyAction } from '@/features/companies/actions/create-company';
import { CompanyLookupResult } from '@/features/companies/types';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';

interface CompanyWithId extends CompanyLookupResult {
  id: string;
}

export default function CompaniesPage() {
  const router = useRouter();
  const [companies, setCompanies] = useState<CompanyWithId[]>([]);
  const [loading, setLoading] = useState(true);
  const [showLookupDialog, setShowLookupDialog] = useState(false);

  // Load companies
  useEffect(() => {
    async function loadCompanies() {
      setLoading(true);
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from('companies')
          .select('*')
          .order('name');

        if (error) throw error;

        const loaded: CompanyWithId[] = (data || []).map(row => ({
          id: row.id,
          name: row.name,
          domain: row.domain || '',
          industry: row.industry,
          size: row.size,
          location: row.location,
          description: row.description || '',
          confidence: 1,
        }));

        setCompanies(loaded);
      } catch (error) {
        console.error('Failed to load companies:', error);
        toast.error('Failed to load companies');
      } finally {
        setLoading(false);
      }
    }

    loadCompanies();
  }, []);

  const handleCompanySelected = async (company: CompanyLookupResult) => {
    const result = await createCompanyAction(company);
    if (result.success && result.data) {
      setCompanies(prev => [...prev, { ...company, id: result.data!.id }]);
      toast.success(`Added "${company.name}"`);
      setShowLookupDialog(false);
      // Navigate to new company
      router.push(`/dashboard/companies/${result.data.id}`);
    } else {
      toast.error(result.error || 'Failed to add company');
    }
  };

  const handleCompanyClick = (company: CompanyWithId) => {
    router.push(`/dashboard/companies/${company.id}`);
  };

  // Extract state from location
  const getStateFromLocation = (location: string | null): string => {
    if (!location) return '';
    const parts = location.split(',').map(p => p.trim());
    return parts.length > 1 ? parts[parts.length - 1] : parts[0];
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Companies</h1>
          <p className="text-muted-foreground">Manage your client companies and their departments</p>
        </div>
        <Button onClick={() => setShowLookupDialog(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Add Company
        </Button>
      </div>

      {/* Companies List */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : companies.length === 0 ? (
        <Card className="py-12">
          <CardContent className="text-center">
            <Building2 className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
            <h3 className="text-lg font-medium mb-2">No companies yet</h3>
            <p className="text-muted-foreground mb-4">
              Add your first client company to get started with discovery projects.
            </p>
            <Button onClick={() => setShowLookupDialog(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Company
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {companies.map(company => (
            <Card 
              key={company.id}
              className={cn(
                "cursor-pointer transition-all hover:shadow-md hover:border-primary/30",
                "group"
              )}
              onClick={() => handleCompanyClick(company)}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold truncate">{company.name}</h3>
                    {company.industry && (
                      <Badge variant="secondary" className="mt-1 text-xs">
                        {company.industry}
                      </Badge>
                    )}
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                </div>

                <div className="mt-3 space-y-1.5 text-sm text-muted-foreground">
                  {company.location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{getStateFromLocation(company.location)}</span>
                    </div>
                  )}
                  {company.size && (
                    <div className="flex items-center gap-2">
                      <Users className="w-3.5 h-3.5" />
                      <span>{company.size} employees</span>
                    </div>
                  )}
                  {company.domain && (
                    <div className="flex items-center gap-2">
                      <Globe className="w-3.5 h-3.5" />
                      <span className="truncate">{company.domain}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Company Lookup Dialog */}
      <CompanyLookupDialog
        open={showLookupDialog}
        onOpenChange={setShowLookupDialog}
        onCompanySelected={handleCompanySelected}
      />
    </div>
  );
}

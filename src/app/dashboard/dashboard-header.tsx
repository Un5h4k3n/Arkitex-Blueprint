'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CompanyLookupDialog } from '@/features/companies/components/company-lookup-dialog';
import { createCompanyAction } from '@/features/companies/actions/create-company';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';

export function DashboardHeader() {
  const [lookupOpen, setLookupOpen] = useState(false);
  const router = useRouter();

  return (
    <div className="flex items-center justify-between">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Overview</h2>
        <p className="text-muted-foreground mt-1">
          Manage your projects and discover new clients.
        </p>
      </div>
      <Button onClick={() => setLookupOpen(true)}>
        <Plus className="mr-2 h-4 w-4" /> New Company
      </Button>

      <CompanyLookupDialog 
        open={lookupOpen} 
        onOpenChange={setLookupOpen}
        onCompanySelected={async (company) => {
          const toastId = toast.loading('Creating company...');
          try {
            const res = await createCompanyAction({
              name: company.name,
              domain: company.domain,
              industry: company.industry,
              size: company.size,
              location: company.location,
            });
            
            if (res.success) {
              toast.success('Company created successfully!', { id: toastId });
              setLookupOpen(false);
              router.refresh();
            } else {
              toast.error(`Error: ${res.error}`, { id: toastId });
            }
          } catch (error) {
             toast.error('Failed to create company', { id: toastId });
          }
        }}
      />
    </div>
  );
}

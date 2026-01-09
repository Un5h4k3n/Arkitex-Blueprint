'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { CompanyLookupDialog } from '@/features/companies/components/company-lookup-dialog';
import { createCompanyAction } from '@/features/companies/actions/create-company';
import { Plus, Search } from 'lucide-react';
import { toast } from 'sonner';

export default function DashboardPage() {
  const [lookupOpen, setLookupOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      <main className="flex-1 px-4 md:px-6 lg:px-8 py-4 md:py-6">
        <div className="space-y-6">
          {/* Welcome Section */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">Overview</h2>
              <p className="text-muted-foreground mt-1">
                Manage your projects and discovery sessions.
              </p>
            </div>
            <Button onClick={() => setLookupOpen(true)}>
              <Plus className="mr-2 h-4 w-4" /> New Company
            </Button>
          </div>

          {/* Quick Actions / Stats */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
             <div className="p-6 rounded-xl border bg-card text-card-foreground shadow-sm hover:shadow-md transition-shadow cursor-pointer">
                <div className="flex items-center gap-2 mb-2">
                  <Search className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold">Discovery</h3>
                </div>
                <p className="text-sm text-muted-foreground">Start a new project discovery session.</p>
             </div>
          </div>
        </div>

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
              } else {
                toast.error(`Error: ${res.error}`, { id: toastId });
              }
            } catch (error) {
               toast.error('Failed to create company', { id: toastId });
            }
          }}
        />
      </main>
    </div>
  )
}


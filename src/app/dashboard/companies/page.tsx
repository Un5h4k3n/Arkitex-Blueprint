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
import { getCompaniesAction } from '@/features/companies/actions/company-actions';
import { CompanyLookupResult } from '@/features/companies/types';
import { CompanyEditDialog } from '@/features/companies/components/company-edit-dialog';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Pencil, Trash } from 'lucide-react';
import { deleteCompanyAction } from '@/features/companies/actions/company-actions';
import { cn } from '@/lib/utils';

interface CompanyWithId extends CompanyLookupResult {
  id: string;
}

export default function CompaniesPage() {
  const router = useRouter();
  const [companies, setCompanies] = useState<CompanyWithId[]>([]);
  const [loading, setLoading] = useState(true);
  const [showLookupDialog, setShowLookupDialog] = useState(false);
  const [editingCompany, setEditingCompany] = useState<CompanyWithId | null>(null);

  // Load companies
  useEffect(() => {
    async function loadCompanies() {
      setLoading(true);
      try {
        const result = await getCompaniesAction();
        
        if (result.success && result.data) {
          const loaded: CompanyWithId[] = result.data
            .filter(c => c.id) // Ensure ID exists
            .map(c => ({
              ...c,
              id: c.id!
            }));
          setCompanies(loaded);
        } else {
          toast.error(result.error || 'Failed to load companies');
        }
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
    // Extract only valid database fields (exclude description and confidence)
    const { name, domain, industry, size, location } = company;
    const result = await createCompanyAction({ name, domain, industry, size, location });
    if (result.success && result.data) {
      const companyData = result.data;
      setCompanies(prev => [...prev, { ...company, id: companyData.id }]);
      toast.success(`Added "${company.name}"`);
      setShowLookupDialog(false);
      // Navigate to new company
      router.push(`/dashboard/companies/${companyData.id}`);
    } else {
      toast.error(result.error || 'Failed to add company');
    }
  };

  const handleCompanyClick = (company: CompanyWithId) => {
    router.push(`/dashboard/companies/${company.id}`);
  };

  const handleCompanyUpdated = (updatedCompany: CompanyLookupResult) => {
    setCompanies(prev => prev.map(c => 
      c.id === updatedCompany.id ? { ...c, ...updatedCompany, id: c.id } : c
    ));
    setEditingCompany(null);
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
      <div className="border rounded-md">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Industry</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Size</TableHead>
              <TableHead className="w-[100px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              // Loading Skeleton Rows
              [1, 2, 3].map((i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-6 w-[150px]" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-[100px]" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-[120px]" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-[80px]" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-8 rounded-full" /></TableCell>
                </TableRow>
              ))
            ) : companies.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  No companies found. Add one to get started.
                </TableCell>
              </TableRow>
            ) : (
              companies.map((company) => (
                <TableRow 
                  key={company.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => handleCompanyClick(company)}
                >
                  <TableCell className="font-medium">
                    <div className="flex flex-col">
                      <span>{company.name}</span>
                      <span className="text-xs text-muted-foreground">{company.domain}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {company.industry && (
                      <Badge variant="secondary" className="font-normal">
                        {company.industry}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {company.location && (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{getStateFromLocation(company.location)}</span>
                      </div>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Users className="w-3.5 h-3.5" />
                      <span>{company.size}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => handleCompanyClick(company)}>
                          View Details
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={(e) => {
                          e.preventDefault();
                          setEditingCompany(company);
                        }}>
                          <Pencil className="mr-2 h-4 w-4" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem 
                          className="text-destructive focus:text-destructive"
                          onClick={async (e) => {
                            e.stopPropagation();
                            if (confirm('Are you sure you want to delete this company?')) {
                              const result = await deleteCompanyAction(company.id);
                              if (result.success) {
                                setCompanies(prev => prev.filter(c => c.id !== company.id));
                                toast.success('Company deleted');
                              } else {
                                toast.error('Failed to delete company');
                              }
                            }
                          }}
                        >
                          <Trash className="mr-2 h-4 w-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Company Lookup Dialog */}
      <CompanyLookupDialog
        open={showLookupDialog}
        onOpenChange={setShowLookupDialog}
        onCompanySelected={handleCompanySelected}
      />

      {/* Company Edit Dialog */}
      <CompanyEditDialog
        company={editingCompany}
        open={!!editingCompany}
        onOpenChange={(open) => !open && setEditingCompany(null)}
        onSuccess={handleCompanyUpdated}
      />
    </div>
  );
}

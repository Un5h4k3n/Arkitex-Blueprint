'use client';

import { OrganizationProfile, OrganizationList, useOrganization } from "@clerk/nextjs";
import { Skeleton } from "@/components/ui/skeleton";
import { useTheme } from "next-themes";
import { dark } from "@clerk/themes";
import { useState, useEffect } from "react";

export default function TeamPage() {
  const { isLoaded, organization } = useOrganization();
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = resolvedTheme === 'dark';

  if (!mounted) {
    return (
      <div className="flex-1 space-y-6 max-w-6xl mx-auto p-4 sm:p-8 pt-6 animate-in fade-in duration-500 w-full mb-12">
        <Skeleton className="h-10 w-48 mb-2" />
        <Skeleton className="h-4 w-96 mb-8" />
        <div className="flex justify-center w-full mt-8">
          <Skeleton className="w-full max-w-4xl h-[500px]" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-6 max-w-6xl mx-auto p-4 sm:p-8 pt-6 animate-in fade-in duration-500 w-full mb-12">
      <div className="flex flex-col space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Team Management</h2>
        <p className="text-muted-foreground">
          {organization 
            ? "Invite members, manage roles, and monitor active sessions within your organization."
            : "Select an existing team or create a new organization to manage members."}
        </p>
      </div>
      
      <div className="flex w-full mt-8">
        {!isLoaded ? (
          <div className="flex w-full h-[600px] justify-center items-center">
            <Skeleton className="w-full max-w-4xl h-[500px]" />
          </div>
        ) : organization ? (
          <div className="flex justify-center w-full">
            <OrganizationProfile 
              routing="hash"
              appearance={{
                baseTheme: isDark ? dark : undefined,
                elements: {
                  cardBox: 'shadow-md border border-border w-full max-w-none',
                  navbar: 'border-r border-border',
                  profileSectionTitleText: 'text-foreground',
                  headerTitle: 'text-foreground',
                  headerSubtitle: 'text-muted-foreground',
                  tableHead: 'text-muted-foreground',
                  badge: 'bg-primary/10 text-primary border-primary/20',
                }
              }} 
            />
          </div>
        ) : (
          <div className="flex justify-center w-full">
            <OrganizationList 
              hidePersonal
              afterSelectOrganizationUrl="/dashboard/team"
              afterCreateOrganizationUrl="/dashboard/team"
              appearance={{
                baseTheme: isDark ? dark : undefined,
                elements: {
                  cardBox: 'shadow-md border border-border',
                  headerTitle: 'text-foreground',
                  headerSubtitle: 'text-muted-foreground',
                }
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}

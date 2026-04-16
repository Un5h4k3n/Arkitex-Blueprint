'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { StakeholderManager } from '@/features/stakeholders/components/stakeholder-manager';

export default function ProjectStakeholdersPage() {
  const params = useParams();
  const projectId = params.id as string;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-500">
      <StakeholderManager projectId={projectId} />
    </div>
  );
}

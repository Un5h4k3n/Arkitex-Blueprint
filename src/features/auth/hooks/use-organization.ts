'use client'

import { useOrganization } from '@clerk/nextjs'

export function useCurrentOrganization() {
  const { organization, isLoaded } = useOrganization()

  return {
    organization: organization ? {
      id: organization.id,
      name: organization.name,
      slug: organization.slug,
      imageUrl: organization.imageUrl,
    } : null,
    isLoaded,
  }
}

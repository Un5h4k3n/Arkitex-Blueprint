'use client';

import { useChatStore } from '@/features/chat-agent/stores/chat-store';
import { useSidebarStore } from '@/stores/sidebar-store';
import { cn } from '@/lib/utils';

export function MainContentWrapper({ children }: { children: React.ReactNode }) {
  const { isOpen: isChatOpen } = useChatStore();
  const { isExpanded: isSidebarExpanded } = useSidebarStore();

  return (
    <div 
      className="min-h-screen relative z-0 transition-all duration-300 ease-in-out center-context-area p-8"
      style={{
        paddingLeft: isSidebarExpanded ? 'calc(15rem + 1.5rem)' : 'calc(4rem + 1.5rem)',
        paddingRight: isChatOpen ? 'calc(400px + 1.5rem)' : '1.5rem',
      }}
    >
      {children}
    </div>
  );
}

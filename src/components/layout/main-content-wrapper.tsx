'use client';

import { useChatStore } from '@/features/chat-agent/stores/chat-store';
import { useSidebarStore } from '@/stores/sidebar-store';
import { cn } from '@/lib/utils';

export function MainContentWrapper({ children }: { children: React.ReactNode }) {
  const { isOpen: isChatOpen } = useChatStore();
  const { isExpanded: isSidebarExpanded } = useSidebarStore();

  return (
    <div 
      className={cn(
        "min-h-screen w-full relative z-0 transition-all duration-300 ease-in-out",
        isSidebarExpanded ? "pl-60" : "pl-16",
        isChatOpen ? "pr-[400px]" : "pr-0"
      )}
    >
      {children}
    </div>
  );
}


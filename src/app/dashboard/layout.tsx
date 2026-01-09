import { ChatSidebar } from '@/features/chat-agent/components/chat-sidebar';
import { NavSidebar } from '@/components/layout/nav-sidebar';
import { MainContentWrapper } from '@/components/layout/main-content-wrapper';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-screen bg-background">
      {/* Left Navigation */}
      <NavSidebar />

      {/* Main Content - offset for sidebar */}
      <MainContentWrapper>
        {children}
      </MainContentWrapper>

      {/* Global Chat Agent */}
      <ChatSidebar />
    </div>
  );
}


'use client';

import { useChat } from '@ai-sdk/react';
import { usePathname } from 'next/navigation';
import { useChatStore } from '@/features/chat-agent/stores/chat-store';
import { BrandLogo } from '@/components/brand/brand-logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { X, Send, Bot, User, ChevronLeft, ChevronRight, MessageSquare, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useRef, useEffect, useState, useCallback } from 'react';

export function ChatSidebar() {
  const pathname = usePathname();
  const { isOpen, toggle } = useChatStore();
  
  // Use local state for input handling (to ensure responsive typing)
  const [localInput, setLocalInput] = useState('');

  const { messages, sendMessage, status } = useChat();

  const isLoading = status === 'submitted' || status === 'streaming';

  // Handle local input change
  const handleLocalInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setLocalInput(e.target.value);
  }, []);

  // Handle form submission
  const handleLocalSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!localInput.trim() || isLoading) return;

    const message = localInput;
    setLocalInput('');

    await sendMessage({
      role: 'user',
      parts: [{ type: 'text', text: message }],
    });
  }, [localInput, isLoading, sendMessage]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  return (
    <>
      {/* Toggle Button (when closed) */}
      {!isOpen && (
        <Button
          onClick={toggle}
          className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-2xl z-50 bg-primary hover:bg-primary/90 flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95 group"
          title="Open Assistant"
        >
          <MessageSquare className="h-6 w-6 text-primary-foreground group-hover:rotate-12 transition-transform" />
          <div className="absolute -top-1 -right-1 w-4 h-4 bg-amber-500 rounded-full border-2 border-background animate-pulse" />
        </Button>
      )}

      {/* Sidebar Panel */}
      <div
        className={cn(
          "fixed top-0 right-0 h-full w-[400px] bg-background border-l shadow-xl z-40 transition-transform duration-300 ease-in-out transform",
          isOpen ? "translate-x-0" : "translate-x-full"
        )}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-primary/10 rounded-lg">
                <BrandLogo variant="icon" width={24} height={24} />
              </div>
              <div>
                <h3 className="font-semibold text-sm">Arkitex AI</h3>
                <p className="text-xs text-muted-foreground">Always here to help</p>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={toggle}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Messages */}
          <ScrollArea className="flex-1 p-4" ref={scrollRef}>
            <div className="space-y-4">
              {messages.length === 0 && (
                <div className="text-center text-muted-foreground py-10">
                  <Sparkles className="h-10 w-10 mx-auto mb-3 opacity-20" />
                  <p className="text-sm">Hi! I'm your project assistant.</p>
                  <p className="text-xs mt-1">Ask me anything about company setup, project definition, or SOW generation.</p>
                </div>
              )}
              
              {messages.map((m) => {
                // Handle both content (standard) and parts (for tool calls) formats
                const textParts = m.parts?.filter((p: any) => p.type === 'text') || [];
                const toolParts = m.parts?.filter((p: any) => p.type === 'tool-invocation') || [];
                
                // Get text content from either content property or parts
                const textContent = (m as any).content || textParts.map((p: any) => p.text).join('');
                const hasToolCalls = toolParts.length > 0;

                // Skip empty messages
                if (!textContent && !hasToolCalls) return null;

                return (
                  <div key={m.id} className="space-y-2">
                    {/* Text content */}
                    {textContent && (
                      <div
                        className={cn(
                          "flex gap-3 text-sm",
                          m.role === 'user' ? "flex-row-reverse" : "flex-row"
                        )}
                      >
                        <div className={cn(
                          "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                          m.role === 'user' ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
                        )}>
                          {m.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                        </div>
                        <div className={cn(
                          "p-3 rounded-lg max-w-[80%]",
                          m.role === 'user' ? "bg-primary text-primary-foreground" : "bg-muted"
                        )}>
                          {textContent}
                        </div>
                      </div>
                    )}
                    
                    {/* Tool results */}
                    {toolParts.map((part: any, idx: number) => (
                      <div key={idx} className="flex gap-3 text-sm">
                        <div className="w-8 h-8 rounded-full bg-amber-500/20 text-amber-600 flex items-center justify-center shrink-0">
                          ⚡
                        </div>
                        <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-xs max-w-[80%]">
                          <div className="font-medium text-amber-700 dark:text-amber-400">
                            {part.toolInvocation?.toolName || 'Tool'}
                          </div>
                          {part.toolInvocation?.result && (
                            <pre className="mt-1 text-[10px] overflow-auto max-h-32 text-muted-foreground">
                              {typeof part.toolInvocation.result === 'string' 
                                ? part.toolInvocation.result 
                                : JSON.stringify(part.toolInvocation.result, null, 2)}
                            </pre>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
              
              {isLoading && (
                <div className="flex gap-3 text-sm">
                  <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                    <Bot className="h-4 w-4" />
                  </div>
                   <div className="bg-muted p-3 rounded-lg">
                    <span className="flex gap-1">
                      <span className="animate-bounce delay-0">.</span>
                      <span className="animate-bounce delay-100">.</span>
                      <span className="animate-bounce delay-200">.</span>
                    </span>
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>

          {/* Input */}
          <div className="p-4 border-t">
            <form onSubmit={handleLocalSubmit} className="flex gap-2">
              <Input
                value={localInput}
                onChange={handleLocalInputChange}
                placeholder="Type a message..."
              />
              <Button type="submit" size="icon" disabled={isLoading || !localInput.trim()}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}

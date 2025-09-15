"use client";
import LogoutButton from "../components/LogoutButton";
import { AssistantRuntimeProvider } from "@assistant-ui/react";
import {
  useChatRuntime,
  AssistantChatTransport,
} from "@assistant-ui/react-ai-sdk";
import { Thread } from "../components/assistant-ui/thread";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "../components/ui/sidebar";
import { ThreadListSidebar } from "../components/assistant-ui/threadlist-sidebar";
import { Separator } from "../components/ui/separator";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "../components/ui/breadcrumb";
import { Dispatch, SetStateAction, useState, useEffect } from 'react';
import jwt from 'jsonwebtoken';

interface AssistantProps {
  setIsLoggedIn: Dispatch<SetStateAction<boolean>>;
}

interface ThreadType {
  id: string;
  title: string;
  updatedAt: string;
}

interface DBMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

interface UIMessage {
  id: string;
  role: 'user' | 'assistant';
  content: Array<{ type: 'text'; text: string }>;
  createdAt: Date;
}

export const Assistant = ({ setIsLoggedIn }: AssistantProps) => {
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [threads, setThreads] = useState<ThreadType[]>([]);
  const [messages, setMessages] = useState<UIMessage[]>([]);
  const token = localStorage.getItem("token");
  const decoded = token ? (jwt.decode(token) as { userId: number } | null) : null;

  useEffect(() => {
    if (decoded?.userId) {
      fetchThreads();
    }
  }, [decoded?.userId]);

  // const fetchThreads = async () => {
  //   const res = await fetch("/api/threads", {
  //     headers: { Authorization: `Bearer ${token || ''}` },
  //   });
  //   const { threads } = await res.json();
  //   setThreads(threads);
  //   if (threads.length > 0 && !selectedThreadId) {
  //     setSelectedThreadId(threads[0].id);
  //   }
  // };
  const fetchThreads = async () => {
  try {
    const res = await fetch("/api/threads", {
      headers: { Authorization: `Bearer ${token || ''}` },
    });
    
    if (!res.ok) {
      // console.error('Failed to fetch threads:', res.status, res.statusText);
      setThreads([]);
      return;
    }
    
    const data = await res.json();
    
    // Handle different possible response structures
    const threadsData = data.threads || data || [];
    
    // Ensure threadsData is an array
    const threadsArray = Array.isArray(threadsData) ? threadsData : [];
    
    setThreads(threadsArray);
    
    if (threadsArray.length > 0 && !selectedThreadId) {
      setSelectedThreadId(threadsArray[0].id);
    }
  } catch (error) {
    console.error('Error fetching threads:', error);
    setThreads([]);
  }
};
  const handleThreadSelect = async (threadId: string) => {
    setSelectedThreadId(threadId);
    const res = await fetch(`/api/threads/${threadId}/messages`, {
      headers: { Authorization: `Bearer ${token || ''}` },
    });
    const { messages: dbMessages }: { messages: DBMessage[] } = await res.json();

    setMessages(dbMessages.map((msg: DBMessage) => ({
      id: msg.id,
      role: msg.role,
      content: [{ type: "text", text: msg.content }],
      createdAt: new Date(msg.createdAt),
    })));
  };

  const handleMessageSent = async () => {
    await fetchThreads(); // Refresh threads after new message
  };

  const runtime = useChatRuntime({
    transport: new AssistantChatTransport({
      api: "/api/chat",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token || ''}`,
      },
      body: {
        threadId: selectedThreadId,
        messages,
      },
    }),
  });

  useEffect(() => {
    if (selectedThreadId) {
      handleThreadSelect(selectedThreadId);
    } else {
      setMessages([]);
    }
  }, [selectedThreadId]);

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <SidebarProvider>
        <div className="flex h-dvh w-full pr-0.5">
          <ThreadListSidebar 
            threads={threads} 
            onThreadSelect={handleThreadSelect}
            selectedThreadId={selectedThreadId}
            onNewThread={() => {
              setSelectedThreadId(null);
              setMessages([]);
              fetchThreads();
            }}
          />
          <SidebarInset>
            <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b px-4">
              <div>
                <SidebarTrigger />
                <Separator orientation="horizontal" className="mr-2 h-4" />
                <Breadcrumb>
                  <BreadcrumbList>
                    <BreadcrumbItem className="hidden md:block">
                      <BreadcrumbLink
                        href="https://www.assistant-ui.com/docs/getting-started"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Build Your Own ChatGPT UX
                      </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator className="hidden md:block" />
                    <BreadcrumbItem>
                      <BreadcrumbPage>Starter Template</BreadcrumbPage>
                    </BreadcrumbItem>
                  </BreadcrumbList>
                </Breadcrumb>
              </div>
              <div>
                <LogoutButton setIsLoggedIn={setIsLoggedIn} runtime={runtime} />
              </div>
            </header>
            <div className="flex-1 overflow-hidden">
              <Thread onMessageSent={handleMessageSent} />
            </div>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </AssistantRuntimeProvider>
  );
};
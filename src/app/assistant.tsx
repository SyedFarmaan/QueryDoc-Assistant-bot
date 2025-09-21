"use client";
import HeaderProfileMenu from "../components/HeaderProfileMenu";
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
import { Dispatch, SetStateAction, useState, useEffect, useMemo } from "react";
import jwt from "jsonwebtoken";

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
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

interface UIMessage {
  id: string;
  role: "user" | "assistant";
  content: Array<{ type: "text"; text: string }>;
  createdAt: Date;
}

export const Assistant = ({ setIsLoggedIn }: AssistantProps) => {
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [threads, setThreads] = useState<ThreadType[]>([]);
  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isCreatingThread, setIsCreatingThread] = useState(false);
  // bump this to remount the runtime provider when needed (e.g., after delete)
  const [runtimeReset, setRuntimeReset] = useState(0);

  const token = localStorage.getItem("token");
  const decoded = token ? (jwt.decode(token) as { userId: number; exp?: number } | null) : null;

  // Initialize transport and runtime (keep transport stable across thread changes)
  const transport = useMemo(() => new AssistantChatTransport({
    api: "/api/chat",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token || ""}`,
    },
  }), [token]);

  const runtime = useChatRuntime({ transport });

  // Helper: perform logout and reset runtime
  const performLogout = async () => {
    try {
      localStorage.removeItem("token");
      setIsLoggedIn(false);
      await runtime.switchToNewThread();
    } catch {
      // no-op
    }
  };

  // Fetch threads on component mount
  useEffect(() => {
    if (decoded?.userId) {
      fetchThreads();
    }
  }, [decoded?.userId]);

  // Listen for global thread refresh events (e.g., after delete)
  useEffect(() => {
    const handler = () => { fetchThreads(); };
    window.addEventListener('threads:refresh', handler as EventListener);
    return () => window.removeEventListener('threads:refresh', handler as EventListener);
  }, []);

  // Listen for global auth logout events
  useEffect(() => {
    const onLogout = () => { performLogout(); };
    window.addEventListener('auth:logout', onLogout as EventListener);
    return () => window.removeEventListener('auth:logout', onLogout as EventListener);
  }, []);

  // Clear right panel if the currently selected thread was deleted
  useEffect(() => {
    const onThreadDeleted = (e: Event) => {
      const ce = e as CustomEvent<{ threadId: string }>;
      if (ce?.detail?.threadId && ce.detail.threadId === selectedThreadId) {
        setSelectedThreadId(null);
        setMessages([]);
        try { runtime.switchToNewThread?.(); } catch {}
        // Force remount the runtime context to drop any stale resources
        setRuntimeReset((v) => v + 1);
      }
    };
    window.addEventListener('thread:deleted', onThreadDeleted as EventListener);
    return () => window.removeEventListener('thread:deleted', onThreadDeleted as EventListener);
  }, [selectedThreadId, runtime]);

  // Auto logout when token is expired or reaches exp
  useEffect(() => {
    if (!decoded?.exp) return;
    const nowMs = Date.now();
    const expMs = decoded.exp * 1000;
    if (expMs <= nowMs) {
      // Token already expired
      performLogout();
      return;
    }
    const timeout = setTimeout(() => {
      performLogout();
    }, expMs - nowMs);
    return () => clearTimeout(timeout);
  // We intentionally only depend on decoded?.exp
  }, [decoded?.exp]);

  // Don't auto-load first thread on initial page load - show welcome screen instead
  // Users can click on threads in sidebar to load them

  const fetchThreads = async (): Promise<ThreadType[]> => {
    try {
      const res = await fetch("/api/threads", {
        headers: { Authorization: `Bearer ${token || ""}` },
        cache: "no-store",
      });

      if (res.status === 401) {
        await performLogout();
        return [];
      }
      if (!res.ok) {
        console.error("Failed to fetch threads:", res.status, res.statusText);
        setThreads([]);
        return [];
      }

      const data = await res.json();
      const threadsData = data.threads || data || [];
      const threadsArray = Array.isArray(threadsData) ? threadsData : [];

      setThreads(threadsArray);
      return threadsArray;
    } catch (error) {
      console.error("Error fetching threads:", error);
      setThreads([]);
      return [];
    }
  };

  const handleThreadSelect = async (threadId: string) => {
    if (threadId === selectedThreadId) return; // Prevent reloading same thread

    setIsLoadingMessages(true);
    setSelectedThreadId(threadId);
    setMessages([]); // Clear previous messages

    try {
      // Point runtime to this thread for subsequent sends
      try { await runtime.switchToThread?.(threadId); } catch {}

      const res = await fetch(`/api/threads/${threadId}/messages`, {
        headers: { Authorization: `Bearer ${token || ""}` },
        cache: "no-store",
      });

      if (res.status === 401) {
        await performLogout();
        return;
      }
      if (!res.ok) {
        console.error("Failed to fetch messages:", res.status);
        setMessages([]);
        return;
      }

      const { messages: dbMessages }: { messages: DBMessage[] } = await res.json();

      // Explicitly type uiMessages to match UIMessage
      const uiMessages: UIMessage[] = dbMessages.map((msg: DBMessage) => ({
        id: msg.id,
        role: msg.role,
        content: [{ type: "text" as const, text: msg.content }],
        createdAt: new Date(msg.createdAt),
      }));

      setMessages(uiMessages);

      // Do not reset runtime thread here; we want to keep sending into this selected thread
    } catch (error) {
      console.error("Error fetching messages:", error);
      setMessages([]);
    } finally {
      setIsLoadingMessages(false);
    }
  };

  const handleNewThread = async () => {
    try {
      // Switch runtime to a valid new thread context
      await runtime.switchToNewThread();
    } catch {}
    // Reset UI for a brand-new thread and let handleMessageSent update sidebar after first send
    setSelectedThreadId(null);
    setMessages([]);
    await fetchThreads();
  };

  const handleMessageSent = async (): Promise<void> => {
    // Refresh thread list; if no thread is selected yet, select the newest.
    const isNew = !selectedThreadId;
    await fetchThreads();
    if (!isNew) {
      return;
    }

    setIsCreatingThread(true);
    // Poll until the server-created thread appears (created before/around streaming)
    let attempts = 0;
    let newestId: string | null = null;
    while (attempts < 40 && !newestId) {
      // eslint-disable-next-line no-await-in-loop
      const list = await fetchThreads();
      if (Array.isArray(list) && list.length > 0) {
        newestId = list[0].id;
        break;
      }
      // eslint-disable-next-line no-await-in-loop
      await new Promise((r) => setTimeout(r, 250));
      attempts += 1;
    }
    setIsCreatingThread(false);
    if (!selectedThreadId && newestId) {
      setSelectedThreadId(newestId);
    }
  };

  // Note: Removed initialMessages and runtime.append logic
  // The runtime will fetch messages via the transport when needed

  return (
    <AssistantRuntimeProvider key={`rt-${runtimeReset}`} runtime={runtime}>
      <SidebarProvider>
        <div className="flex h-full w-full pr-0.5">
          <ThreadListSidebar
            threads={threads}
            onThreadSelect={handleThreadSelect}
            selectedThreadId={selectedThreadId}
            onNewThread={handleNewThread}
            isCreatingThread={isCreatingThread}
          />
          <SidebarInset>
            <div className="flex h-full min-h-0 flex-1 flex-col">
              <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between gap-2 border-b bg-background px-4">
                <div>
                  {/* <SidebarTrigger />                                 */}
                </div>
                <div>
                  <HeaderProfileMenu setIsLoggedIn={setIsLoggedIn} runtime={runtime} />
                </div>
              </header>
              <div className="flex-1 min-h-0">
                {isLoadingMessages ? (
                  <div className="flex h-full items-center justify-center">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <span className="inline-block size-4 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-muted-foreground" />
                      Loading messages...
                    </div>
                  </div>
                ) : (
                  <Thread
                    key={selectedThreadId ?? 'new'}
                    onMessageSent={handleMessageSent}
                    prefetchedMessages={messages}
                  />
                )}
              </div>
            </div>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </AssistantRuntimeProvider>
  );
};
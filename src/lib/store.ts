import { create } from 'zustand';

interface Source {
  filename: string;
  url: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: Source[];
}

interface Thread {
  id: string;
  messages: Message[];
}

interface ChatStore {
  threads: Thread[];
  currentThreadId: string | null;
  createThread: () => void;
  setCurrentThread: (threadId: string) => void;
  addMessage: (threadId: string, message: Message) => void;
}

export const useChatStore = create<ChatStore>((set) => ({
  threads: [],
  currentThreadId: null,
  createThread: () =>
    set((state) => {
      const newThread: Thread = { id: Date.now().toString(), messages: [] };
      return {
        threads: [...state.threads, newThread],
        currentThreadId: newThread.id,
      };
    }),
  setCurrentThread: (threadId: string) =>
    set({ currentThreadId: threadId }),
  addMessage: (threadId: string, message: Message) =>
    set((state) => ({
      threads: state.threads.map((thread) =>
        thread.id === threadId
          ? { ...thread, messages: [...thread.messages, message] }
          : thread
      ),
    })),
}));
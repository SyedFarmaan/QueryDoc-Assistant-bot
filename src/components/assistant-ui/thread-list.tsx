import type { FC } from "react";
import { ArchiveIcon, PlusIcon } from "lucide-react";
import { Button } from "../ui/button";
import { TooltipIconButton } from "./tooltip-icon-button";
import { Skeleton } from "../ui/skeleton";

interface ThreadListProps {
  threads: Array<{ id: string; title: string; updatedAt: string }>;
  onThreadSelect?: (id: string) => void;
  selectedThreadId?: string | null;
  onNewThread?: () => void;
  isCreatingThread?: boolean;
}

export const ThreadList: FC<ThreadListProps> = ({
  threads,
  onThreadSelect,
  selectedThreadId,
  onNewThread,
  isCreatingThread,
}) => {
  return (
    <div className="aui-thread-list-root flex flex-col items-stretch gap-1.5 border-border outline-ring/50">
      <ThreadListNew onNewThread={onNewThread} />
      {isCreatingThread && <ThreadListCreatingSkeleton />}
      <ThreadListItems 
        threads={threads} 
        onThreadSelect={onThreadSelect}
        selectedThreadId={selectedThreadId}
      />
    </div>
  );
};

const ThreadListNew: FC<{ onNewThread?: () => void }> = ({ onNewThread }) => {
  return (
    <Button
      onClick={onNewThread}
      className="aui-thread-list-new flex items-center justify-start gap-1 rounded-lg px-2.5 py-2 text-start hover:bg-muted data-active:bg-muted"
      variant="ghost"
    >
      <PlusIcon />
      New Thread
    </Button>
  );
};

const ThreadListItems: FC<{
  threads: Array<{ id: string; title: string; updatedAt: string }>;
  onThreadSelect?: (id: string) => void;
  selectedThreadId?: string | null;
}> = ({ threads, onThreadSelect, selectedThreadId }) => {
  return (
    <>
      {threads.map((thread) => (
        <ThreadListItem
          key={thread.id}
          thread={thread}
          isSelected={selectedThreadId === thread.id}
          onSelect={() => onThreadSelect?.(thread.id)}
        />
      ))}
    </>
  );
};

const ThreadListItem: FC<{
  thread: { id: string; title: string; updatedAt: string };
  isSelected?: boolean;
  onSelect?: () => void;
}> = ({ thread, isSelected, onSelect }) => {
  return (
    <div 
      className={`aui-thread-list-item flex items-center gap-2 rounded-lg transition-all hover:bg-muted focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none data-active:bg-muted ${isSelected ? 'bg-primary text-primary-foreground' : ''}`}
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onSelect?.(); }}
    >
      <div className="aui-thread-list-item-trigger flex-grow px-3 py-2 text-start">
        <span className="aui-thread-list-item-title text-sm">
          {thread.title}
          <span className="text-xs text-muted-foreground block">
            {new Date(thread.updatedAt).toLocaleDateString('en-IN', { 
              day: 'numeric', month: 'short', year: 'numeric', 
              timeZone: 'Asia/Kolkata'
            })}
          </span>
        </span>
      </div>
      <ThreadListItemArchive threadId={thread.id} />
    </div>
  );
};


const ThreadListItemArchive: FC<{ threadId: string }> = ({ threadId }) => {
  const handleArchive = async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    try {
      const token = localStorage.getItem("token");
      await fetch(`/api/threads/${threadId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token || ''}` },
      });
      // Notify app to refresh thread list
      window.dispatchEvent(new CustomEvent('threads:refresh'));
    } catch (error) {
      console.error("Failed to archive thread:", error);
    }
  };

  return (
    <TooltipIconButton
      className="aui-thread-list-item-archive mr-3 ml-auto size-4 p-0 text-foreground hover:text-primary"
      variant="ghost"
      tooltip="Archive thread"
      onClick={handleArchive}
    >
      <ArchiveIcon />
    </TooltipIconButton>
  );
};

const ThreadListCreatingSkeleton: FC = () => {
  return (
    <div className="flex items-center gap-2 rounded-lg px-3 py-2">
      <Skeleton className="h-4 w-5/12" />
      <div className="ml-auto">
        <Skeleton className="h-4 w-4" />
      </div>
    </div>
  );
};
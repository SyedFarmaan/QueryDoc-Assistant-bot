import {
  ActionBarPrimitive,
  BranchPickerPrimitive,
  ComposerPrimitive,
  ErrorPrimitive,
  MessagePrimitive,
  ThreadPrimitive,
} from "@assistant-ui/react";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CopyIcon,
  PencilIcon,
  RefreshCwIcon,
  Square,
  UserIcon,
} from "lucide-react";
import type { FC } from "react";
import { useState, useMemo, useCallback } from "react";

import { UserMessageAttachments } from "./attachment";
import { MarkdownText } from "./markdown-text";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ToolFallback } from "./tool-fallback";
import { TooltipIconButton } from "./tooltip-icon-button";
import { Button } from "../ui/button";
import { cn } from "@/lib/utils";
import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import * as m from "motion/react-m";
interface PrefetchedMessagePart {
  type: "text";
  text: string;
}

interface PrefetchedMessage {
  id: string;
  role: "user" | "assistant";
  content: PrefetchedMessagePart[];
  createdAt: Date;
}

interface ThreadProps {
  onMessageSent?: () => Promise<void>;
  prefetchedMessages?: PrefetchedMessage[];
}

interface ComposerProps {
  onMessageSent?: () => Promise<void>;
  
  onSubmitted?: () => void;
  showWelcomeSuggestions?: boolean;
}
interface ComposerActionProps {
  onMessageSent?: () => Promise<void>;
  onSubmitted?: () => void;
}
export const Thread: FC<ThreadProps> = ({ onMessageSent, prefetchedMessages }) => {
  const [hasInput, setHasInput] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const hasPrefetched = useMemo(() => (prefetchedMessages?.length || 0) > 0, [prefetchedMessages]);
  const showWelcome = useMemo(() => !hasPrefetched && !hasInput && !hasSubmitted, [hasPrefetched, hasInput, hasSubmitted]);


  const handleSubmitted = useCallback(() => {
    setHasSubmitted(true);
  }, []);

  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">
        <ThreadPrimitive.Root
          className="aui-root aui-thread-root @container relative flex h-full flex-col bg-background"
          style={{
            ["--thread-max-width" as string]: "44rem",
          }}
        >
          <ThreadPrimitive.Viewport className="aui-thread-viewport relative flex flex-1 min-h-0 flex-col overflow-y-auto mt-[140px] px-3 sm:px-4">
            {showWelcome && <ThreadWelcome />}
            {/* Render prefetched messages (from server) prior to live runtime messages */}
            {Array.isArray(prefetchedMessages) && prefetchedMessages.length > 0 && (
              <div className="aui-prefetched-messages mx-auto w-full max-w-[930px]">
                {prefetchedMessages.map((m) => (
                  m.role === "user" ? (
                    <div
                      key={m.id}
                      className="aui-user-message-root mx-auto w-full max-w-[var(--thread-max-width)] animate-in py-4 duration-200 fade-in slide-in-from-bottom-1 first:mt-3 last:mb-5 flex justify-end items-center"
                      data-role="user"
                    >
                      <div className="aui-user-message-content-wrapper relative min-w-0">
                        <div className="aui-user-message-content rounded-3xl bg-muted px-5 py-2.5 break-words text-foreground">
                          {m.content.map((p, idx) => (
                            <div key={idx}>{p.text}</div>
                          ))}
                        </div>
                      </div>
                      <div className="aui-user-avatar ml-2">
                        <UserIcon className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                      </div>
                    </div>
                  ) : (
                    <div
                      key={m.id}
                      className="aui-assistant-message-root relative w-full max-w-[var(--thread-max-width)] animate-in py-4 duration-200 fade-in slide-in-from-bottom-1 last:mb-24"
                      data-role="assistant"
                    >
                      <div className="flex items-start gap-2">
                        <img
                          src="/images/bala-pic.jpg"
                          alt="Balakrishnan"
                          className="h-5 w-5 rounded-md"
                        />
                        <div className="aui-assistant-message-content leading-7 break-words text-foreground">
                          {m.content.map((p, idx) => (
                            <ReactMarkdown key={idx} remarkPlugins={[remarkGfm]}>
                              {p.text}
                            </ReactMarkdown>
                          ))}
                        </div>
                      </div>
                    </div>
                  )
                ))}
              </div>
            )}
            <ThreadPrimitive.Messages
              components={{
                UserMessage,
                EditComposer,
                AssistantMessage,
              }}
            />
            <ThreadPrimitive.If empty={false}>
              <div className="aui-thread-viewport-spacer min-h-8 grow" />
            </ThreadPrimitive.If>
          </ThreadPrimitive.Viewport>
          <Composer 
            onMessageSent={onMessageSent}               
            onSubmitted={handleSubmitted}
            showWelcomeSuggestions={showWelcome}
          />
        </ThreadPrimitive.Root>
      </MotionConfig>
    </LazyMotion>
  );
};

const ThreadScrollToBottom: FC = () => {
  return (
    <ThreadPrimitive.ScrollToBottom asChild>
      <TooltipIconButton
        tooltip="Scroll to bottom"
        variant="outline"
        className="aui-thread-scroll-to-bottom absolute -top-12 z-10 self-center rounded-full p-4 disabled:invisible dark:bg-background dark:hover:bg-accent"
      >
        <ArrowDownIcon />
      </TooltipIconButton>
    </ThreadPrimitive.ScrollToBottom>
  );
};

const ThreadWelcome: FC = () => {
  return (
    <ThreadPrimitive.Empty>
      <div className="aui-thread-welcome-root mx-auto my-auto flex w-full max-w-[930px] flex-grow flex-col">
        <div className="aui-thread-welcome-center flex w-full flex-grow flex-col items-start justify-center">
          <div className="aui-thread-welcome-message flex size-full flex-col justify-center">
            <m.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="aui-thread-welcome-message-motion-1 text-2xl font-semibold"
            >
              Hello there!
            </m.div>
            <m.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ delay: 0.1 }}
              className="aui-thread-welcome-message-motion-2 text-2xl text-muted-foreground/65"
            >
              How can I help you today?
            </m.div>
          </div>
        </div>
      </div>
    </ThreadPrimitive.Empty>
  );
};

interface ThreadWelcomeSuggestionsProps {
  onMessageSent?: () => Promise<void>;
  onSubmitted?: () => void;
}

const ThreadWelcomeSuggestions: FC<ThreadWelcomeSuggestionsProps> = ({ onMessageSent, onSubmitted }) => {
  return (
    <div className="aui-thread-welcome-suggestions grid w-full gap-2 @md:grid-cols-2">
      {[
        {
          "title": "hello",
          "label": "hello",
          "action": "hello"
        },
        {
          "title": "What is his research focus ?",
          "label": "Dravidian origin & Indus Valley, etc.",
          "action": "What does R. Balakrishnan research?"
        },
        {
          "title": "What were his roles in public service ?",
          "label": "IAS, advisor, etc.",
          "action": "What official positions has R. Balakrishnan held?"
        },
        {
          "title": "What books has he written ?",
          "label": "Tamil & English works",
          "action": "List some works by R. Balakrishnan."
        }
      ]
      .map((suggestedAction, index) => (
        <m.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ delay: 0.05 * index }}
          key={`suggested-action-${suggestedAction.title}-${index}`}
          className="aui-thread-welcome-suggestion-display [&:nth-child(n+3)]:hidden @md:[&:nth-child(n+3)]:block"
        >
          <ThreadPrimitive.Suggestion
            prompt={suggestedAction.action}
            method="replace"
            autoSend
            asChild
          >
                        <Button
              variant="ghost"
              className="aui-thread-welcome-suggestion h-auto w-full flex-1 flex-wrap items-start justify-start gap-1 rounded-3xl border px-5 py-4 text-left text-sm @md:flex-col dark:hover:bg-accent/60"
              aria-label={suggestedAction.action}
              onClick={() => {
                onSubmitted?.();
                setTimeout(() => {
                  onMessageSent?.();
                }, 350);
              }}
            >
              <span className="aui-thread-welcome-suggestion-text-1 font-medium">
                {suggestedAction.title}
              </span>
              <span className="aui-thread-welcome-suggestion-text-2 text-muted-foreground">
                {suggestedAction.label}
              </span>
            </Button>
          </ThreadPrimitive.Suggestion>
        </m.div>
      ))}
    </div>
  );
};

const Composer: FC<ComposerProps> = ({ onMessageSent, onSubmitted, showWelcomeSuggestions }) => {
  return (
    <div className="aui-composer-wrapper pointer-events-none fixed bottom-[76px] left-0 right-0 z-40 mx-auto flex w-full max-w-[var(--thread-max-width)] flex-col gap-4 px-4">
      <ThreadScrollToBottom />
      {/* Hide suggestions when runtime has messages or when parent flags not to show */}
      {showWelcomeSuggestions && (
        <ThreadPrimitive.Empty>
          <ThreadWelcomeSuggestions onMessageSent={onMessageSent} onSubmitted={onSubmitted} />
        </ThreadPrimitive.Empty>
      )}
      <ComposerPrimitive.Root className="aui-composer-root pointer-events-auto relative flex w-full flex-col rounded-3xl border border-border bg-muted px-1 pt-2 shadow-[0_9px_9px_0px_rgba(0,0,0,0.01),0_2px_5px_0px_rgba(0,0,0,0.06)] dark:border-muted-foreground/15">
        <ComposerPrimitive.Input
          placeholder="Send a message..."
          className="aui-composer-input mb-1 max-h-32 min-h-16 w-full resize-none bg-transparent px-3.5 pt-1.5 pb-3 text-base outline-none placeholder:text-muted-foreground focus:outline-primary"
          rows={1}
          autoFocus
          aria-label="Message input"          
          onKeyDown={(e: React.KeyboardEvent<HTMLTextAreaElement>) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              onSubmitted?.();
              setTimeout(() => {
                onMessageSent?.();
              }, 150);
            }
          }}
        />
        <ComposerAction onMessageSent={onMessageSent} onSubmitted={onSubmitted} />
      </ComposerPrimitive.Root>
    </div>
  );
};

const ComposerAction: FC<ComposerActionProps> = ({ onMessageSent, onSubmitted }) => {
  const handleSend = async () => {
    onSubmitted?.();
    if (onMessageSent) {
      await onMessageSent();
    }
  };

  return (
    <div className="aui-composer-action-wrapper relative mx-1 mt-2 mb-2 flex items-center justify-end">
      <ComposerPrimitive.Send asChild>
        <TooltipIconButton
          tooltip="Send message"
          side="bottom"
          type="submit"
          variant="default"
          size="icon"
          className="aui-composer-send size-[34px] rounded-full p-1"
          aria-label="Send message"
          onClick={handleSend}
        >
          <ArrowUpIcon className="aui-composer-send-icon size-5" />
        </TooltipIconButton>
      </ComposerPrimitive.Send>

      <ThreadPrimitive.If running>
        <ComposerPrimitive.Cancel asChild>
          <Button
            type="button"
            variant="default"
            size="icon"
            className="aui-composer-cancel size-[34px] rounded-full border border-muted-foreground/60 hover:bg-primary/75 dark:border-muted-foreground/90"
            aria-label="Stop generating"
          >
            <Square className="aui-composer-cancel-icon size-3.5 fill-white dark:fill-black" />
          </Button>
        </ComposerPrimitive.Cancel>
      </ThreadPrimitive.If>
    </div>
  );
};

const MessageError: FC = () => {
  return (
    <MessagePrimitive.Error>
      <ErrorPrimitive.Root className="aui-message-error-root mt-2 rounded-md border border-destructive bg-destructive/10 p-3 text-sm text-destructive dark:bg-destructive/5 dark:text-red-200">
        <ErrorPrimitive.Message className="aui-message-error-message line-clamp-2" />
      </ErrorPrimitive.Root>
    </MessagePrimitive.Error>
  );
};

const AssistantMessage: FC = () => {
  return (
    <MessagePrimitive.Root asChild>
      <div
        className="aui-assistant-message-root relative mx-auto w-full max-w-[var(--thread-max-width)] animate-in py-4 duration-200 fade-in slide-in-from-bottom-1 last:mb-24"
        data-role="assistant"
      >
        <div className="flex items-start gap-2">
          <img
            src="/images/bala-pic.jpg"
            alt="Balakrishnan"
            className="h-5 w-5 rounded-md"
          />
          <div className="aui-assistant-message-content leading-7 break-words text-foreground">
            <MessagePrimitive.Parts
              components={{
                Text: MarkdownText,
                tools: { Fallback: ToolFallback },
              }}
            />
            <MessageError />
          </div>
        </div>

        <div className="aui-assistant-message-footer mt-2 ml-2 flex">
          <BranchPicker />
          <AssistantActionBar />
        </div>
      </div>
    </MessagePrimitive.Root>
  );
};

const AssistantActionBar: FC = () => {
  return (
    <ActionBarPrimitive.Root
      hideWhenRunning
      autohide="not-last"
      autohideFloat="single-branch"
      className="aui-assistant-action-bar-root col-start-3 row-start-2 -ml-1 flex gap-1 text-muted-foreground data-floating:absolute data-floating:rounded-md data-floating:border data-floating:bg-background data-floating:p-1 data-floating:shadow-sm"
    >
      <ActionBarPrimitive.Copy asChild>
        <TooltipIconButton tooltip="Copy">
          <MessagePrimitive.If copied>
            <CheckIcon />
          </MessagePrimitive.If>
          <MessagePrimitive.If copied={false}>
            <CopyIcon />
          </MessagePrimitive.If>
        </TooltipIconButton>
      </ActionBarPrimitive.Copy>
      <ActionBarPrimitive.Reload asChild>
        <TooltipIconButton tooltip="Refresh">
          <RefreshCwIcon />
        </TooltipIconButton>
      </ActionBarPrimitive.Reload>
    </ActionBarPrimitive.Root>
  );
};

const UserMessage: FC = () => {
  return (
    <MessagePrimitive.Root asChild>
      <div
        className="aui-user-message-root mx-auto w-full max-w-[var(--thread-max-width)] animate-in py-4 duration-200 fade-in slide-in-from-bottom-1 first:mt-3 last:mb-5 flex justify-end"
        data-role="user"
      >
        <UserMessageAttachments />

        <div className="aui-user-message-content-wrapper relative min-w-0">
          <div className="aui-user-message-content rounded-3xl bg-muted px-5 py-2.5 break-words text-foreground">
            <MessagePrimitive.Parts />
          </div>
          <div className="aui-user-action-bar-wrapper absolute top-1/2 left-0 -translate-x-full -translate-y-1/2 pr-2">
            <UserActionBar />
          </div>
        </div>

        <div className="aui-user-avatar ml-2">
          <UserIcon className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
        </div>

        <BranchPicker className="aui-user-branch-picker -mr-1 justify-end flex" />
      </div>
    </MessagePrimitive.Root>
  );
};

const UserActionBar: FC = () => {
  return (
    <ActionBarPrimitive.Root
      hideWhenRunning
      autohide="not-last"
      className="aui-user-action-bar-root flex flex-col items-end"
    >
      <ActionBarPrimitive.Edit asChild>
        <TooltipIconButton tooltip="Edit" className="aui-user-action-edit p-4">
          <PencilIcon />
        </TooltipIconButton>
      </ActionBarPrimitive.Edit>
    </ActionBarPrimitive.Root>
  );
};

const EditComposer: FC = () => {
  return (
    <div className="aui-edit-composer-wrapper mx-auto flex w-full max-w-[var(--thread-max-width)] flex-col gap-4 px-2 first:mt-4">
      <ComposerPrimitive.Root className="aui-edit-composer-root ml-auto flex w-full max-w-7/8 flex-col rounded-xl bg-muted">
        <ComposerPrimitive.Input
          className="aui-edit-composer-input flex min-h-[60px] w-full resize-none bg-transparent p-4 text-foreground outline-none"
          autoFocus
        />

        <div className="aui-edit-composer-footer mx-3 mb-3 flex items-center justify-center gap-2 self-end">
          <ComposerPrimitive.Cancel asChild>
            <Button variant="ghost" size="sm" aria-label="Cancel edit">
              Cancel
            </Button>
          </ComposerPrimitive.Cancel>
          <ComposerPrimitive.Send asChild>
            <Button size="sm" aria-label="Update message">
              Update
            </Button>
          </ComposerPrimitive.Send>
        </div>
      </ComposerPrimitive.Root>
    </div>
  );
};

const BranchPicker: FC<BranchPickerPrimitive.Root.Props> = ({
  className,
  ...rest
}) => {
  return (
    <BranchPickerPrimitive.Root
      hideWhenSingleBranch
      className={cn(
        "aui-branch-picker-root mr-2 -ml-2 inline-flex items-center text-xs text-muted-foreground",
        className,
      )}
      {...rest}
    >
      <BranchPickerPrimitive.Previous asChild>
        <TooltipIconButton tooltip="Previous">
          <ChevronLeftIcon />
        </TooltipIconButton>
      </BranchPickerPrimitive.Previous>
      <span className="aui-branch-picker-state font-medium">
        <BranchPickerPrimitive.Number /> / <BranchPickerPrimitive.Count />
      </span>
      <BranchPickerPrimitive.Next asChild>
        <TooltipIconButton tooltip="Next">
          <ChevronRightIcon />
        </TooltipIconButton>
      </BranchPickerPrimitive.Next>
    </BranchPickerPrimitive.Root>
  );
};

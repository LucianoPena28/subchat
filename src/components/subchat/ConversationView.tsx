import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { toast } from "sonner";
import {
  Bold,
  CheckCheck,
  Clock3,
  Code2,
  Copy,
  EyeOff,
  FileText,
  Hash,
  Italic,
  MessageSquareReply,
  MoreHorizontal,
  Paperclip,
  Plus,
  Send,
  Smile,
  X,
} from "lucide-react";
import type {
  Channel,
  ChatMessage,
  DirectMessage,
  MessageAttachment,
  WorkspaceUser,
} from "@/services/subchatClient";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import {
  Avatar,
  EmptyState,
  formatBytes,
  formatShortDate,
  formatTime,
  getUser,
  StatusDot,
} from "./Shared";

interface ConversationViewProps {
  conversationId: string;
  kind: "channel" | "dm";
  users: WorkspaceUser[];
  currentUser: WorkspaceUser;
  channels: Channel[];
  directMessages: DirectMessage[];
  messages: ChatMessage[];
  onSend: (body: string, attachments: MessageAttachment[]) => Promise<void>;
  onHide: (id: string) => Promise<void>;
  onUpload: (file: File) => Promise<MessageAttachment>;
  onOpenThread: (message: ChatMessage) => void;
  onOpenFiles: () => void;
}

export function ConversationView({
  conversationId,
  kind,
  users,
  currentUser,
  channels,
  directMessages,
  messages,
  onSend,
  onHide,
  onUpload,
  onOpenThread,
  onOpenFiles,
}: ConversationViewProps) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [attachments, setAttachments] = useState<MessageAttachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const channel = channels.find((item) => item.id === conversationId);
  const dm = directMessages.find((item) => item.id === conversationId);
  const dmUser = users.find((user) => user.id === dm?.userId);
  const title =
    kind === "channel" ? `#${channel?.name ?? "channel"}` : (dmUser?.name ?? "Direct message");
  const description = kind === "channel" ? channel?.description : dmUser?.title;
  const visibleMessages = useMemo(
    () =>
      messages.filter((message) => message.conversationId === conversationId && !message.hidden),
    [messages, conversationId],
  );

  useEffect(() => {
    const element = scrollRef.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [conversationId, visibleMessages.length]);

  useEffect(() => {
    setDraft("");
    setAttachments([]);
  }, [conversationId]);

  const send = async () => {
    if ((!draft.trim() && attachments.length === 0) || sending) return;
    setSending(true);
    try {
      await onSend(draft, attachments);
      setDraft("");
      setAttachments([]);
    } catch (reason) {
      toast.error(reason instanceof Error ? reason.message : "Message couldn’t be sent.");
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send();
    }
  };

  const addFile = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const attachment = await onUpload(file);
      setAttachments((current) => [...current, attachment]);
      toast.success(`${file.name} is ready to send`);
    } catch {
      toast.error("The file couldn’t be added.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const insertFormat = (marker: string) =>
    setDraft((value) => `${value}${value ? " " : ""}${marker}text${marker}`);

  return (
    <div className="flex h-full min-h-0 flex-col bg-transparent">
      <header className="flex min-h-[76px] shrink-0 items-center justify-between gap-4 border-b bg-card px-5 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {kind === "channel" ? (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Hash className="h-5 w-5" />
            </div>
          ) : dmUser ? (
            <Avatar user={dmUser} size="lg" showPresence />
          ) : null}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate text-sm font-semibold">{title}</h1>
              {kind === "channel" && (
                <span className="rounded bg-secondary px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-muted-foreground">
                  LAN
                </span>
              )}
            </div>
            <p className="mt-1 truncate text-[11px] text-muted-foreground">{description}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {kind === "channel" && channel && (
            <div className="hidden items-center -space-x-2 lg:flex">
              {channel.members.slice(0, 4).map((id) => {
                const user = getUser(users, id);
                return user ? (
                  <Avatar key={id} user={user} size="xs" className="ring-2 ring-card" />
                ) : null;
              })}
              <span className="pl-4 text-[11px] text-muted-foreground">
                {channel.members.length} members
              </span>
            </div>
          )}
          {kind === "dm" && dmUser && (
            <div className="hidden items-center gap-2 text-xs capitalize text-muted-foreground sm:flex">
              <StatusDot presence={dmUser.presence} />
              {dmUser.presence}
            </div>
          )}
          <button
            onClick={onOpenFiles}
            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            title="Conversation files"
            aria-label="Conversation files"
          >
            <FileText className="h-4 w-4" />
          </button>
          <button
            onClick={() => setDetailsOpen(true)}
            className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            title="More conversation options"
            aria-label="More conversation options"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        </div>
      </header>
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Conversation details</DialogTitle>
            <DialogDescription>
              {channel?.description ?? `Direct conversation with ${dmUser?.name ?? "a teammate"}`}
            </DialogDescription>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {kind === "channel"
              ? `${channel?.members.length ?? 0} members`
              : "Private local conversation"}{" "}
            · {visibleMessages.length} visible messages
          </p>
          <div className="space-y-3">
            {(kind === "channel"
              ? users.filter((user) => channel?.members.includes(user.id))
              : users.filter((user) => user.id === dmUser?.id || user.id === currentUser.id)
            ).map((user) => (
              <div key={user.id} className="flex items-center gap-3">
                <Avatar user={user} size="sm" showPresence />
                <span className="text-sm">
                  {user.name}
                  <span className="block text-xs text-muted-foreground">{user.title}</span>
                </span>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-5">
        <div className="mx-auto max-w-[960px]">
          <div className="mb-5 mt-2 flex items-center gap-3">
            <div className="h-px flex-1 bg-border" />
            <span className="rounded-full border bg-card px-3 py-1 text-[10px] font-semibold text-muted-foreground">
              {visibleMessages[0] ? formatShortDate(visibleMessages[0].sentAt) : "No messages"}
            </span>
            <div className="h-px flex-1 bg-border" />
          </div>
          {visibleMessages.length === 0 ? (
            <EmptyState
              icon={MessageSquareReply}
              title="Start the conversation"
              description="Messages are stored locally and sync with teammates on your LAN."
            />
          ) : (
            visibleMessages.map((message, index) => {
              const sender = getUser(users, message.senderId);
              if (!sender) return null;
              const previous = visibleMessages[index - 1];
              const grouped =
                previous?.senderId === message.senderId &&
                new Date(message.sentAt).getTime() - new Date(previous.sentAt).getTime() <
                  10 * 60 * 1000;
              return (
                <MessageRow
                  key={message.id}
                  message={message}
                  sender={sender}
                  grouped={grouped}
                  own={message.senderId === currentUser.id}
                  onHide={() => void onHide(message.id)}
                  onOpenThread={() => onOpenThread(message)}
                  onOpenFiles={onOpenFiles}
                />
              );
            })
          )}
        </div>
      </div>

      <div className="shrink-0 px-4 pb-4 sm:px-6 sm:pb-5">
        <div className="mx-auto max-w-[940px] rounded-xl border bg-card shadow-sm transition-shadow focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/10">
          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-2 border-b px-3 pt-3 pb-3">
              {attachments.map((attachment) => (
                <div
                  key={attachment.id}
                  className="flex items-center gap-2 rounded-lg bg-secondary px-2.5 py-2 text-xs"
                >
                  <FileText className="h-3.5 w-3.5 text-primary" />
                  <span className="max-w-40 truncate">{attachment.name}</span>
                  <span className="text-[10px] text-muted-foreground">
                    {formatBytes(attachment.size)}
                  </span>
                  <button
                    onClick={() =>
                      setAttachments((current) =>
                        current.filter((item) => item.id !== attachment.id),
                      )
                    }
                    className="rounded p-0.5 text-muted-foreground hover:text-foreground"
                    aria-label={`Remove ${attachment.name}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
            rows={2}
            placeholder={`Message ${title}`}
            aria-label={`Message ${title}`}
            className="block max-h-36 min-h-[64px] w-full resize-none bg-transparent px-4 py-3 text-sm leading-6 outline-hidden placeholder:text-muted-foreground"
          />
          <div className="flex items-center justify-between gap-3 px-2.5 pb-2.5">
            <div className="flex items-center gap-0.5">
              <input
                ref={fileRef}
                type="file"
                className="hidden"
                onChange={(event) => void addFile(event.target.files?.[0])}
              />
              <ComposerButton
                label="Attach file"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
              >
                <Paperclip className="h-4 w-4" />
              </ComposerButton>
              <div className="mx-1 h-5 w-px bg-border" />
              <ComposerButton label="Bold" onClick={() => insertFormat("**")}>
                <Bold className="h-3.5 w-3.5" />
              </ComposerButton>
              <ComposerButton label="Italic" onClick={() => insertFormat("_")}>
                <Italic className="h-3.5 w-3.5" />
              </ComposerButton>
              <ComposerButton label="Code" onClick={() => insertFormat("`")}>
                <Code2 className="h-3.5 w-3.5" />
              </ComposerButton>
              <ComposerButton
                label="Add reaction"
                onClick={() => setDraft((value) => `${value} :thumbsup:`)}
              >
                <Smile className="h-4 w-4" />
              </ComposerButton>
            </div>
            <div className="flex items-center gap-2">
              <span className="hidden text-[10px] text-muted-foreground md:block">
                {uploading ? "Uploading…" : "Enter to send"}
              </span>
              <button
                onClick={() => void send()}
                disabled={sending || uploading || (!draft.trim() && attachments.length === 0)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35"
                aria-label="Send message"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
        <p className="mt-2 text-center text-[10px] text-muted-foreground">
          Local-first messaging · Messages sync automatically across the LAN
        </p>
      </div>
    </div>
  );
}

function ComposerButton({
  children,
  label,
  onClick,
  disabled = false,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function MessageRow({
  message,
  sender,
  grouped,
  own,
  onHide,
  onOpenThread,
  onOpenFiles,
}: {
  message: ChatMessage;
  sender: WorkspaceUser;
  grouped: boolean;
  own: boolean;
  onHide: () => void;
  onOpenThread: () => void;
  onOpenFiles: () => void;
}) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.body);
      toast.success("Message copied");
    } catch {
      toast.error("Copy isn’t available in this WebView.");
    }
  };

  return (
    <article
      className={cn(
        "message-row group relative flex gap-3 rounded-lg px-2 transition-colors hover:bg-secondary/55 sm:px-3",
        grouped && "pt-0.5",
      )}
    >
      <div className="w-8 shrink-0 pt-0.5">{!grouped && <Avatar user={sender} size="sm" />}</div>
      <div className="min-w-0 flex-1">
        {!grouped && (
          <div className="mb-1 flex items-baseline gap-2">
            <span className="text-xs font-semibold">{sender.name}</span>
            {sender.role === "admin" && (
              <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wide text-primary">
                Admin
              </span>
            )}
            <time className="text-[10px] text-muted-foreground">{formatTime(message.sentAt)}</time>
          </div>
        )}
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            {message.body && (
              <p className="whitespace-pre-wrap text-[13px] leading-[1.65] text-foreground/90">
                {message.body}
              </p>
            )}
            {message.attachments.map((attachment) => (
              <AttachmentCard
                key={attachment.id}
                attachment={attachment}
                onOpenFiles={onOpenFiles}
              />
            ))}
            <div className="mt-1.5 flex flex-wrap items-center gap-3">
              {own && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 text-[10px]",
                    message.status === "pending" ? "text-warning" : "text-muted-foreground",
                  )}
                >
                  {message.status === "pending" ? (
                    <Clock3 className="h-3 w-3" />
                  ) : (
                    <CheckCheck className="h-3 w-3" />
                  )}
                  {message.status === "pending" ? "Pending sync ~10s" : "Synced"}
                </span>
              )}
              {message.replies.length > 0 && (
                <button
                  onClick={onOpenThread}
                  className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-primary hover:underline"
                >
                  <MessageSquareReply className="h-3 w-3" />
                  {message.replies.length} {message.replies.length === 1 ? "reply" : "replies"}
                </button>
              )}
            </div>
          </div>
          {grouped && (
            <time className="mt-1 hidden text-[9px] text-muted-foreground group-hover:block">
              {formatTime(message.sentAt)}
            </time>
          )}
        </div>
      </div>
      <div className="absolute right-3 top-1 z-10 flex items-center rounded-lg border bg-card p-0.5 opacity-0 shadow-sm transition-opacity group-hover:opacity-100 focus-within:opacity-100">
        <button
          onClick={onOpenThread}
          className="flex h-7 items-center gap-1 rounded-md px-2 text-[10px] font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
          title="Reply in thread"
        >
          <MessageSquareReply className="h-3 w-3" />
          <span className="hidden xl:inline">Reply</span>
        </button>
        <button
          onClick={() => void copy()}
          className="flex h-7 items-center gap-1 rounded-md px-2 text-[10px] font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
          title="Copy message"
        >
          <Copy className="h-3 w-3" />
          <span className="hidden xl:inline">Copy</span>
        </button>
        <button
          onClick={onHide}
          className="flex h-7 items-center gap-1 rounded-md px-2 text-[10px] font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          title="Hide from my view"
        >
          <EyeOff className="h-3 w-3" />
          <span className="hidden xl:inline">Hide</span>
        </button>
      </div>
    </article>
  );
}

function AttachmentCard({
  attachment,
  onOpenFiles,
}: {
  attachment: MessageAttachment;
  onOpenFiles: () => void;
}) {
  if (attachment.kind === "image" && attachment.previewUrl) {
    return (
      <button
        onClick={onOpenFiles}
        className="mt-2 block max-w-md overflow-hidden rounded-xl border bg-card text-left shadow-xs transition-colors hover:border-primary/40"
      >
        <img
          src={attachment.previewUrl}
          alt={attachment.name}
          className="max-h-56 w-full object-cover"
        />
        <div className="flex items-center gap-2 px-3 py-2.5">
          <FileText className="h-3.5 w-3.5 text-primary" />
          <span className="truncate text-xs font-medium">{attachment.name}</span>
          <span className="ml-auto text-[10px] text-muted-foreground">
            {formatBytes(attachment.size)}
          </span>
        </div>
      </button>
    );
  }
  return (
    <button
      onClick={onOpenFiles}
      className="mt-2 flex w-full max-w-sm items-center gap-3 rounded-xl border bg-card p-3 text-left transition-colors hover:border-primary/40 hover:bg-secondary/40"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <FileText className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-semibold">{attachment.name}</span>
        <span className="mt-1 block text-[10px] uppercase text-muted-foreground">
          {attachment.kind} · {formatBytes(attachment.size)}
        </span>
      </span>
      <Plus className="h-3.5 w-3.5 text-muted-foreground" />
    </button>
  );
}

export function ThreadDrawer({
  message,
  users,
  currentUser,
  onClose,
  onReply,
}: {
  message: ChatMessage;
  users: WorkspaceUser[];
  currentUser: WorkspaceUser;
  onClose: () => void;
  onReply: (body: string) => Promise<void>;
}) {
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const sender = getUser(users, message.senderId);
  if (!sender) return null;

  const submit = async () => {
    if (!reply.trim() || sending) return;
    setSending(true);
    try {
      await onReply(reply);
      setReply("");
    } finally {
      setSending(false);
    }
  };

  return (
    <aside
      className="flex w-[330px] max-w-[calc(100vw-68px)] shrink-0 animate-in slide-in-from-right-4 flex-col border-l bg-card max-lg:fixed max-lg:inset-y-0 max-lg:right-0 max-lg:z-40 max-lg:shadow-2xl"
      aria-label="Message thread"
    >
      <div className="flex h-16 shrink-0 items-center justify-between border-b px-5">
        <div>
          <h2 className="text-sm font-semibold">Thread</h2>
          <p className="mt-0.5 text-[10px] text-muted-foreground">
            {message.replies.length} {message.replies.length === 1 ? "reply" : "replies"}
          </p>
        </div>
        <button
          onClick={onClose}
          className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
          aria-label="Close thread"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        <div className="flex gap-3">
          <Avatar user={sender} size="sm" />
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <span className="text-xs font-semibold">{sender.name}</span>
              <span className="text-[10px] text-muted-foreground">
                {formatTime(message.sentAt)}
              </span>
            </div>
            <p className="mt-2 text-xs leading-6 text-foreground/90">{message.body}</p>
          </div>
        </div>
        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-border" />
          <span className="text-[10px] text-muted-foreground">
            {message.replies.length} {message.replies.length === 1 ? "reply" : "replies"}
          </span>
          <div className="h-px flex-1 bg-border" />
        </div>
        <div className="space-y-5">
          {message.replies.map((item) => {
            const replySender = getUser(users, item.senderId);
            if (!replySender) return null;
            return (
              <div key={item.id} className="flex gap-3">
                <Avatar user={replySender} size="sm" />
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xs font-semibold">{replySender.name}</span>
                    <span className="text-[10px] text-muted-foreground">
                      {formatTime(item.sentAt)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-6 text-foreground/90">{item.body}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="shrink-0 border-t p-4">
        <div className="rounded-xl border bg-background focus-within:border-primary/50">
          <textarea
            value={reply}
            onChange={(event) => setReply(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void submit();
              }
            }}
            rows={3}
            placeholder={`Reply as ${currentUser.name}`}
            aria-label="Thread reply"
            className="w-full resize-none bg-transparent p-3 text-xs leading-5 outline-hidden placeholder:text-muted-foreground"
          />
          <div className="flex justify-end p-2">
            <button
              onClick={() => void submit()}
              disabled={sending || !reply.trim()}
              className="flex h-8 items-center gap-2 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-40"
            >
              <Send className="h-3 w-3" />
              Reply
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}

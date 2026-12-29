import {
  ArrowRight,
  AtSign,
  FileText,
  Hash,
  MessageSquareText,
  NotebookPen,
  Pin,
  Upload,
  UsersRound,
} from "lucide-react";
import type {
  Channel,
  ActivityItem,
  FeedData,
  MediaBlob,
  SharedNote,
  ViewId,
  WorkspaceUser,
} from "@/services/subchatClient";
import { Avatar, formatTime, getUser } from "./Shared";

interface HomeViewProps {
  currentUser: WorkspaceUser;
  channels: Channel[];
  search: string;
  feed: FeedData;
  users: WorkspaceUser[];
  notes: SharedNote[];
  blobs: MediaBlob[];
  onOpenChannel: (id: string) => void;
  onOpenDm: (id: string) => void;
  onOpenFile: (id: string) => void;
  onOpenNote: (id: string) => void;
  onOpenFiles: () => void;
  onNavigate: (view: ViewId) => void;
}

export function HomeView({
  feed,
  currentUser,
  channels,
  search,
  users,
  notes,
  blobs,
  onOpenChannel,
  onOpenDm,
  onOpenFile,
  onOpenNote,
  onOpenFiles,
  onNavigate,
}: HomeViewProps) {
  const online = users.filter((user) => user.presence === "online").length;
  const activeNotes = notes.filter((note) => !note.hidden);
  const activeFiles = blobs.filter((blob) => !blob.hidden);
  const announcementAuthor = getUser(users, feed.announcement.authorId);
  if (!announcementAuthor) return null;

  const openActivity = (activity: ActivityItem) => {
    if (activity.target === "channels") onOpenChannel(activity.targetId);
    if (activity.target === "notes") onOpenNote(activity.targetId);
    if (activity.target === "files") onOpenFile(activity.targetId);
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-[1180px] px-6 py-7 lg:px-8 lg:py-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-muted-foreground">Tuesday, 29 December</p>
            <h1 className="mt-1.5 text-2xl font-semibold tracking-[-0.035em]">
              Welcome back, {currentUser.name.split(" ")[0]}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Here’s what’s happening across your LAN workspace.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={onOpenFiles}
              className="inline-flex h-9 items-center gap-2 rounded-lg border bg-card px-3.5 text-xs font-semibold shadow-xs transition-colors hover:bg-secondary"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload file
            </button>
            <button
              onClick={() => onOpenChannel("general")}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground shadow-xs transition-opacity hover:opacity-90"
            >
              <MessageSquareText className="h-3.5 w-3.5" />
              New message
            </button>
          </div>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard
            icon={AtSign}
            value={`${channels.filter((channel) => channel.unread > 0).length}`}
            label="Unread channels"
            onClick={() => onNavigate("channels")}
          />
          <StatCard
            icon={UsersRound}
            value={`${online} / ${users.length}`}
            label="Teammates online"
            onClick={() => onNavigate("dms")}
          />
          <StatCard
            icon={FileText}
            value={`${activeFiles.length}`}
            label="Shared files"
            onClick={onOpenFiles}
          />
        </div>

        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(280px,1fr)]">
          <div className="min-w-0 space-y-6">
            <section className="overflow-hidden rounded-2xl border bg-card shadow-xs">
              <div className="h-1 bg-primary" />
              <div className="p-5 sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                    <Pin className="h-3.5 w-3.5" />
                    Pinned announcement
                  </div>
                  <span className="text-[11px] text-muted-foreground">#it-ops</span>
                </div>
                <h2 className="mt-4 text-base font-semibold tracking-[-0.015em]">
                  {feed.announcement.title}
                </h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {feed.announcement.body}
                </p>
                <div className="mt-5 flex items-center justify-between border-t pt-4">
                  <div className="flex items-center gap-2.5">
                    <Avatar user={announcementAuthor} size="xs" />
                    <span className="text-xs font-medium">{announcementAuthor.name}</span>
                    <span className="text-[11px] text-muted-foreground">
                      · {formatTime(feed.announcement.publishedAt)}
                    </span>
                  </div>
                  <button
                    onClick={() => onOpenChannel(feed.announcement.channelId)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                  >
                    View channel
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </section>

            <section className="rounded-2xl border bg-card shadow-xs">
              <div className="flex items-center justify-between border-b px-5 py-4 sm:px-6">
                <div>
                  <h2 className="text-sm font-semibold">Recent activity</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Latest updates from your team
                  </p>
                </div>
                <span className="rounded-full bg-success/10 px-2.5 py-1 text-[10px] font-semibold text-success">
                  Live on LAN
                </span>
              </div>
              <div className="divide-y">
                {feed.activities
                  .filter((item) =>
                    `${item.title} ${item.detail}`.toLowerCase().includes(search.toLowerCase()),
                  )
                  .map((activity) => {
                    const actor = getUser(users, activity.actorId);
                    if (!actor) return null;
                    return (
                      <button
                        key={activity.id}
                        onClick={() => openActivity(activity)}
                        className="group flex w-full items-center gap-3.5 px-5 py-4 text-left transition-colors hover:bg-secondary/60 sm:px-6"
                      >
                        <Avatar user={actor} size="sm" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-semibold">
                            {activity.title}
                          </span>
                          <span className="mt-1 block truncate text-[11px] text-muted-foreground">
                            {actor.name} · {activity.detail}
                          </span>
                        </span>
                        <span className="hidden text-[11px] text-muted-foreground sm:block">
                          {formatTime(activity.timestamp)}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                      </button>
                    );
                  })}
              </div>
            </section>
          </div>

          <div className="min-w-0 space-y-6">
            <section className="rounded-2xl border bg-card shadow-xs">
              <div className="border-b px-5 py-4">
                <h2 className="text-sm font-semibold">Recent mentions</h2>
              </div>
              <div className="p-3">
                {feed.mentions.length > 0 ? (
                  feed.mentions
                    .filter((item) => item.body.toLowerCase().includes(search.toLowerCase()))
                    .map((mention) => {
                      const sender = getUser(users, mention.senderId);
                      if (!sender) return null;
                      return (
                        <button
                          key={mention.id}
                          onClick={() =>
                            mention.conversationId.startsWith("dm-")
                              ? onOpenDm(mention.conversationId)
                              : onOpenChannel(mention.conversationId)
                          }
                          className="w-full rounded-xl p-3 text-left transition-colors hover:bg-secondary/70"
                        >
                          <div className="flex items-center gap-2">
                            <Avatar user={sender} size="xs" />
                            <span className="text-xs font-semibold">{sender.name}</span>
                            <span className="text-[10px] text-muted-foreground">
                              {formatTime(mention.sentAt)}
                            </span>
                          </div>
                          <p className="mt-2.5 line-clamp-2 text-xs leading-5 text-muted-foreground">
                            {mention.body}
                          </p>
                          <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-primary">
                            <Hash className="h-3 w-3" />
                            {mention.conversationId}
                          </span>
                        </button>
                      );
                    })
                ) : (
                  <p className="p-4 text-xs text-muted-foreground">You’re all caught up.</p>
                )}
              </div>
            </section>

            <section className="rounded-2xl border bg-card p-5 shadow-xs">
              <h2 className="text-sm font-semibold">Quick jump</h2>
              <div className="mt-4 space-y-2">
                <QuickLink
                  icon={Hash}
                  title="#projects"
                  detail="Launch coordination"
                  onClick={() => onOpenChannel("projects")}
                />
                <QuickLink
                  icon={NotebookPen}
                  title={activeNotes[0]?.title ?? "Shared notepad"}
                  detail={`${activeNotes.length} active notes`}
                  onClick={() =>
                    activeNotes[0] ? onOpenNote(activeNotes[0].id) : onNavigate("notes")
                  }
                />
                <QuickLink
                  icon={FileText}
                  title="Media & files"
                  detail={`${activeFiles.length} items shared`}
                  onClick={onOpenFiles}
                />
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  value,
  label,
  onClick,
}: {
  icon: typeof AtSign;
  value: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="group rounded-2xl border bg-card p-4 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/30 sm:p-5"
    >
      <div className="flex items-center justify-between">
        <Icon className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
      </div>
      <p className="mt-4 text-xl font-semibold tracking-[-0.03em] sm:text-2xl">{value}</p>
      <p className="mt-1 truncate text-[11px] text-muted-foreground">{label}</p>
    </button>
  );
}

function QuickLink({
  icon: Icon,
  title,
  detail,
  onClick,
}: {
  icon: typeof Hash;
  title: string;
  detail: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl border border-transparent px-3 py-3 text-left transition-colors hover:border-border hover:bg-secondary/70"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-semibold">{title}</span>
        <span className="mt-1 block text-[10px] text-muted-foreground">{detail}</span>
      </span>
      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
    </button>
  );
}

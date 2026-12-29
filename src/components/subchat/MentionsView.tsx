import { useState } from "react";
import { ArrowRight, AtSign, Activity } from "lucide-react";
import type { FeedData, WorkspaceUser } from "@/services/subchatClient";
import { Avatar, formatDate, getUser } from "./Shared";
import { cn } from "@/lib/utils";

export function MentionsView({
  feed,
  users,
  search,
  onOpenChannel,
  onOpenDm,
  onOpenNote,
  onOpenFile,
}: {
  feed: FeedData;
  users: WorkspaceUser[];
  search: string;
  onOpenChannel: (id: string) => void;
  onOpenDm: (id: string) => void;
  onOpenNote: (id: string) => void;
  onOpenFile: (id: string) => void;
}) {
  const [filter, setFilter] = useState<"all" | "mentions" | "activity">("all");
  const entries = [
    ...feed.mentions.map((mention) => ({
      id: `mention-${mention.id}`,
      kind: "mentions" as const,
      userId: mention.senderId,
      title: mention.body,
      detail: mention.conversationId.startsWith("dm-")
        ? "Direct message mention"
        : `Mention in #${mention.conversationId}`,
      timestamp: mention.sentAt,
      open: () =>
        mention.conversationId.startsWith("dm-")
          ? onOpenDm(mention.conversationId)
          : onOpenChannel(mention.conversationId),
    })),
    ...feed.activities.map((activity) => ({
      id: activity.id,
      kind: "activity" as const,
      userId: activity.actorId,
      title: activity.title,
      detail: activity.detail,
      timestamp: activity.timestamp,
      open: () =>
        activity.target === "channels"
          ? onOpenChannel(activity.targetId)
          : activity.target === "notes"
            ? onOpenNote(activity.targetId)
            : onOpenFile(activity.targetId),
    })),
  ]
    .filter(
      (entry) =>
        (filter === "all" || entry.kind === filter) &&
        `${entry.title} ${entry.detail} ${getUser(users, entry.userId)?.name ?? ""}`
          .toLowerCase()
          .includes(search.toLowerCase()),
    )
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-5xl px-5 py-7 sm:px-8">
        <h1 className="text-xl font-semibold tracking-tight">Mentions & activity</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your mentions and the latest shared workspace updates.
        </p>
        <div className="my-6 flex gap-2" aria-label="Activity filters">
          {(
            [
              { id: "all", label: "All" },
              { id: "mentions", label: "Mentions" },
              { id: "activity", label: "Activity" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              aria-pressed={filter === item.id}
              onClick={() => setFilter(item.id)}
              className={cn(
                "rounded-lg px-4 py-2 text-xs font-semibold",
                filter === item.id
                  ? "bg-accent text-accent-foreground"
                  : "border bg-card hover:bg-secondary",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <p className="mb-3 text-xs text-muted-foreground">{entries.length} updates</p>
        <div className="divide-y overflow-hidden rounded-xl border bg-card">
          {entries.map((entry) => {
            const user = getUser(users, entry.userId);
            if (!user) return null;
            return (
              <button
                key={entry.id}
                onClick={entry.open}
                className="flex w-full items-start gap-3 p-4 text-left hover:bg-secondary/60 sm:p-5"
              >
                <Avatar user={user} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-xs text-muted-foreground">
                    {entry.kind === "mentions" ? (
                      <AtSign className="h-3.5 w-3.5" />
                    ) : (
                      <Activity className="h-3.5 w-3.5" />
                    )}
                    {user.name}
                  </span>
                  <span className="mt-2 block break-words text-sm font-medium">{entry.title}</span>
                  <span className="mt-2 block text-xs text-muted-foreground">
                    {entry.detail} · {formatDate(entry.timestamp)}
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </button>
            );
          })}
          {entries.length === 0 && (
            <p className="p-8 text-center text-sm text-muted-foreground">
              No updates match your filters. Try All or another search.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

import { MessageSquareMore, Wifi } from "lucide-react";
import type { Presence, WorkspaceUser } from "@/services/subchatClient";
import { cn } from "@/lib/utils";

export function SubChatLogo({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
        <svg viewBox="0 0 32 32" className="h-6 w-6" aria-hidden="true">
          <path
            d="M8 7v18M11 16 23 7M11 16l12 9"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="7" r="2.5" fill="currentColor" />
          <circle cx="24" cy="25" r="2.5" fill="currentColor" />
        </svg>
      </div>
      {!compact && <span className="text-[19px] font-bold tracking-[-0.035em]">SubChat</span>}
    </div>
  );
}

const avatarTones: Record<string, string> = {
  "u-alex": "bg-primary/10 text-primary",
  "u-maya": "bg-success/10 text-success",
  "u-jonas": "bg-warning/15 text-warning",
  "u-priya": "bg-info/10 text-info",
  "u-theo": "bg-secondary text-secondary-foreground",
};

export function Avatar({
  user,
  size = "md",
  showPresence = false,
  className,
}: {
  user: WorkspaceUser;
  size?: "xs" | "sm" | "md" | "lg";
  showPresence?: boolean;
  className?: string;
}) {
  const sizes = {
    xs: "h-6 w-6 text-[9px]",
    sm: "h-8 w-8 text-[11px]",
    md: "h-9 w-9 text-xs",
    lg: "h-11 w-11 text-sm",
  };
  return (
    <div className={cn("relative shrink-0", className)}>
      <div
        className={cn(
          "flex items-center justify-center rounded-full font-bold tracking-wide",
          sizes[size],
          avatarTones[user.id] ?? "bg-secondary text-secondary-foreground",
        )}
      >
        {user.initials}
      </div>
      {showPresence && (
        <StatusDot
          presence={user.presence}
          className="absolute -bottom-0.5 -right-0.5 ring-2 ring-card"
        />
      )}
    </div>
  );
}

export function StatusDot({ presence, className }: { presence: Presence; className?: string }) {
  return (
    <span
      aria-label={presence}
      className={cn(
        "block h-2.5 w-2.5 rounded-full",
        presence === "online" && "bg-success",
        presence === "away" && "bg-warning",
        presence === "offline" && "bg-muted-foreground/35",
        className,
      )}
    />
  );
}

export function LanStatus({
  dark = false,
  label = "LAN Workspace · Sync Ready",
}: {
  dark?: boolean;
  label?: string;
}) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 text-xs font-medium",
        dark ? "text-rail-muted" : "text-muted-foreground",
      )}
    >
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-40" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
      </span>
      {label}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Wifi;
  title: string;
  description: string;
}) {
  return (
    <div className="flex h-full min-h-56 flex-col items-center justify-center px-6 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-muted-foreground">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="mt-1.5 max-w-xs text-sm leading-6 text-muted-foreground">{description}</p>
    </div>
  );
}

export function formatTime(value: string) {
  return new Intl.DateTimeFormat("en", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value));
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(
    new Date(value),
  );
}

export function formatShortDate(value: string) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(value));
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getUser(users: WorkspaceUser[], id: string) {
  return users.find((user) => user.id === id) ?? users[0];
}

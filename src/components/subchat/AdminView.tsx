import { useState, type FormEvent, type ReactNode } from "react";
import {
  Activity,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleUserRound,
  FileStack,
  Hash,
  Info,
  MessageSquareText,
  Plus,
  ShieldCheck,
  UserRoundPlus,
  UsersRound,
} from "lucide-react";
import { KGIS_TEAMS } from "@/services/subchatClient";
import type {
  AddUserInput,
  AuditRecord,
  Channel,
  ChatMessage,
  MediaBlob,
  SharedNote,
  WorkspaceUser,
} from "@/services/subchatClient";
import { AuditView } from "./AuditView";
import { Avatar, LanStatus, StatusDot } from "./Shared";
import { cn } from "@/lib/utils";

export type AdminSection = "overview" | "users" | "audit";

const adminTabs: { id: AdminSection; label: string }[] = [
  { id: "overview", label: "Workspace overview" },
  { id: "users", label: "Users" },
  { id: "audit", label: "Audit & restore" },
];

export function AdminView({
  records,
  users,
  channels,
  messages,
  notes,
  blobs,
  currentUser,
  onRestore,
  onAddUser,
  section,
  onSectionChange: setSection,
}: {
  section: AdminSection;
  onSectionChange: (section: AdminSection) => void;
  records: AuditRecord[];
  users: WorkspaceUser[];
  channels: Channel[];
  messages: ChatMessage[];
  notes: SharedNote[];
  blobs: MediaBlob[];
  currentUser: WorkspaceUser;
  onRestore: (type: "message" | "note" | "media", id: string) => Promise<void>;
  onAddUser: (input: AddUserInput) => Promise<void>;
}) {
  if (currentUser.role !== "admin") {
    return (
      <div className="flex h-full items-center justify-center bg-background px-6">
        <div className="max-w-sm text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-muted-foreground">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-xl font-semibold tracking-tight">
            Administrator access required
          </h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            This local preview keeps administration tools separate from member conversations. Sign
            in with an administrator account to review the workspace.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-transparent">
      <header className="shrink-0 border-b bg-card px-5 py-4 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight">Administration</h1>
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                Admin
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Review workspace activity, manage local users, and restore hidden records.
            </p>
          </div>
          <LanStatus label="Local admin session" />
        </div>
        <div
          className="mt-4 flex gap-1 overflow-x-auto"
          role="tablist"
          aria-label="Administration sections"
        >
          {adminTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={section === tab.id}
              onClick={() => setSection(tab.id)}
              className={cn(
                "shrink-0 rounded-lg px-3 py-2 text-xs font-medium transition-colors",
                section === tab.id
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {section === "overview" && (
          <WorkspaceOverview
            users={users}
            channels={channels}
            messages={messages}
            notes={notes}
            blobs={blobs}
            records={records}
            onOpenUsers={() => setSection("users")}
            onOpenAudit={() => setSection("audit")}
          />
        )}
        {section === "users" && <UserManagement users={users} onAddUser={onAddUser} />}
        {section === "audit" && (
          <div className="p-5 sm:p-8">
            <AuditView records={records} users={users} onRestore={onRestore} embedded />
          </div>
        )}
      </div>
    </div>
  );
}

function WorkspaceOverview({
  users,
  channels,
  messages,
  notes,
  blobs,
  records,
  onOpenUsers,
  onOpenAudit,
}: {
  users: WorkspaceUser[];
  channels: Channel[];
  messages: ChatMessage[];
  notes: SharedNote[];
  blobs: MediaBlob[];
  records: AuditRecord[];
  onOpenUsers: () => void;
  onOpenAudit: () => void;
}) {
  const hiddenRecords = records.filter((record) => record.status === "hidden");
  const stats = [
    {
      label: "Workspace users",
      value: users.length,
      detail: `${users.filter((user) => user.role === "admin").length} administrators`,
      icon: UsersRound,
    },
    {
      label: "Active messages",
      value: messages.filter((message) => !message.hidden).length,
      detail: `${messages.filter((message) => message.status === "pending").length} pending sync`,
      icon: MessageSquareText,
    },
    {
      label: "Shared notes",
      value: notes.filter((note) => !note.hidden).length,
      detail: `${notes.filter((note) => note.hidden).length} hidden`,
      icon: FileStack,
    },
    {
      label: "Files in workspace",
      value: blobs.filter((blob) => !blob.hidden).length,
      detail: `${blobs.filter((blob) => blob.hidden).length} hidden`,
      icon: FileStack,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl px-5 py-6 sm:px-8">
      <section className="mb-6">
        <h2 className="mb-3 text-sm font-semibold">KGIS teams</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {KGIS_TEAMS.map((team) => (
            <div key={team.id} className="rounded-xl border bg-card p-4">
              <p className="font-semibold text-primary">{team.name}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                {channels.find((channel) => channel.id === team.id)?.members.length ?? 0} members ·
                #{team.id}-general
              </p>
            </div>
          ))}
        </div>
      </section>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-xl border bg-card p-4">
            <div className="flex items-center justify-between">
              <stat.icon className="h-4 w-4 text-muted-foreground" />
              <span className="text-2xl font-semibold tracking-tight">{stat.value}</span>
            </div>
            <p className="mt-3 text-xs font-medium">{stat.label}</p>
            <p className="mt-1 text-[11px] text-muted-foreground">{stat.detail}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <section className="rounded-xl border bg-card p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">Workspace health</h2>
              <p className="mt-1 text-[11px] text-muted-foreground">
                A quick review of local collaboration services.
              </p>
            </div>
            <Activity className="h-4 w-4 text-success" />
          </div>
          <div className="mt-5 space-y-3">
            <HealthRow label="LAN transport" detail="Connected · KGIS" />
            <HealthRow label="Message sync" detail="Ready · local queue available" />
            <HealthRow label="File storage" detail="Available · browser preview storage" />
            <HealthRow
              label="Audit records"
              detail={`${hiddenRecords.length} hidden records need review`}
              warning={hiddenRecords.length > 0}
            />
          </div>
          <button
            type="button"
            onClick={onOpenAudit}
            className="mt-5 flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
          >
            Review audit & restore <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </section>

        <section className="rounded-xl border bg-card p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold">People & access</h2>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Local accounts with workspace access.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenUsers}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary"
              aria-label="Manage users"
            >
              <UserRoundPlus className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-4 space-y-2">
            {users.slice(0, 4).map((user) => (
              <div key={user.id} className="flex items-center gap-2.5 rounded-lg px-1 py-1.5">
                <Avatar user={user} size="sm" showPresence />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium">{user.name}</p>
                  <p className="truncate text-[10px] text-muted-foreground">{user.title}</p>
                </div>
                {user.role === "admin" && <ShieldCheck className="h-3.5 w-3.5 text-primary" />}
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={onOpenUsers}
            className="mt-4 flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
          >
            Manage all users <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </section>
      </div>

      <section className="mt-5 rounded-xl border bg-card p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold">Channels & participation</h2>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Review membership and unread activity across the workspace.
            </p>
          </div>
          <Hash className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className="mt-4 overflow-hidden rounded-lg border">
          {channels.map((channel) => (
            <div
              key={channel.id}
              className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-4 border-b px-4 py-3 last:border-b-0"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold">#{channel.name}</p>
                <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                  {channel.description}
                </p>
              </div>
              <span className="text-[11px] text-muted-foreground">
                {channel.members.length} members
              </span>
              <span
                className={cn(
                  "text-[11px] font-medium",
                  channel.unread ? "text-primary" : "text-muted-foreground",
                )}
              >
                {channel.unread ? `${channel.unread} unread` : "Read"}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function HealthRow({
  label,
  detail,
  warning = false,
}: {
  label: string;
  detail: string;
  warning?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <span
        className={cn(
          "flex h-7 w-7 items-center justify-center rounded-full",
          warning ? "bg-warning/10 text-warning" : "bg-success/10 text-success",
        )}
      >
        {warning ? <Info className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
      </span>
      <div className="min-w-0">
        <p className="text-xs font-medium">{label}</p>
        <p className="text-[11px] text-muted-foreground">{detail}</p>
      </div>
    </div>
  );
}

function UserManagement({
  users,
  onAddUser,
}: {
  users: WorkspaceUser[];
  onAddUser: (input: AddUserInput) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [title, setTitle] = useState("");
  const [role, setRole] = useState<WorkspaceUser["role"]>("member");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onAddUser({ name, username, title, role });
      setName("");
      setUsername("");
      setTitle("");
      setRole("member");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not add this user.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-6 sm:px-8">
      <div className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
        <section className="h-fit rounded-xl border bg-card p-5">
          <div className="flex items-center gap-2">
            <UserRoundPlus className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold">Add a local user</h2>
          </div>
          <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
            Create a workspace account for a teammate. New users start offline and are added to
            #general.
          </p>
          <form onSubmit={submit} className="mt-5 space-y-3">
            <Field label="Full name">
              <input
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Riley Stone"
                className="h-9 w-full rounded-lg border bg-background px-3 text-xs outline-hidden placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/30"
              />
            </Field>
            <Field label="Username">
              <input
                required
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="e.g. riley"
                autoCapitalize="none"
                className="h-9 w-full rounded-lg border bg-background px-3 font-mono text-xs outline-hidden placeholder:font-sans placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/30"
              />
            </Field>
            <Field label="Role / title">
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. Support engineer"
                className="h-9 w-full rounded-lg border bg-background px-3 text-xs outline-hidden placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/30"
              />
            </Field>
            <Field label="Workspace access">
              <select
                value={role}
                onChange={(event) => setRole(event.target.value as WorkspaceUser["role"])}
                className="h-9 w-full rounded-lg border bg-background px-2.5 text-xs outline-hidden focus:ring-2 focus:ring-ring/30"
              >
                <option value="member">Member · standard collaboration</option>
                <option value="admin">Admin · full workspace review</option>
              </select>
            </Field>
            {error && (
              <p
                role="alert"
                className="rounded-lg bg-destructive/10 px-3 py-2 text-[11px] text-destructive"
              >
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={saving}
              className="flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-primary text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              {saving ? "Adding user…" : "Add user"}
            </button>
          </form>
        </section>

        <section className="overflow-hidden rounded-xl border bg-card">
          <div className="flex items-center justify-between border-b px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold">Workspace users</h2>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {users.length} local accounts · roles are preview data
              </p>
            </div>
            <CircleUserRound className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="divide-y">
            {users.map((user) => (
              <div
                key={user.id}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3.5 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto_auto]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar user={user} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">{user.name}</p>
                    <p className="truncate font-mono text-[10px] text-muted-foreground">
                      @{user.username}
                    </p>
                  </div>
                </div>
                <p className="hidden truncate text-[11px] text-muted-foreground sm:block">
                  {user.title}
                </p>
                <span className="hidden items-center gap-1.5 text-[10px] capitalize text-muted-foreground sm:flex">
                  <StatusDot presence={user.presence} />
                  {user.presence}
                </span>
                <span
                  className={cn(
                    "rounded-full px-2 py-1 text-[10px] font-medium",
                    user.role === "admin"
                      ? "bg-primary/10 text-primary"
                      : "bg-secondary text-muted-foreground",
                  )}
                >
                  {user.role}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

import type { ComponentType, ReactNode } from "react";
import {
  Bell,
  Files,
  Hash,
  Home,
  Info,
  LogOut,
  MessageCircle,
  NotebookPen,
  Palette,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UsersRound,
  X,
} from "lucide-react";
import { KGIS_TEAMS } from "@/services/subchatClient";
import type {
  Channel,
  DirectMessage,
  FileKind,
  MediaBlob,
  SharedNote,
  ViewId,
  WorkspaceUser,
  SettingsSection,
} from "@/services/subchatClient";
import type { AdminSection } from "./AdminView";
import { cn } from "@/lib/utils";
import { Avatar, LanStatus, StatusDot, SubChatLogo, formatShortDate, formatBytes } from "./Shared";

export const VIEW_LABELS: Record<ViewId, string> = {
  home: "Home feed",
  channels: "Channels",
  dms: "Direct messages",
  notes: "Shared notepad",
  files: "Media & files",
  audit: "Administration",
  settings: "Theme & settings",
};

const navItems: { id: ViewId; label: string; icon: ComponentType<{ className?: string }> }[] = [
  { id: "home", label: "Home feed", icon: Home },
  { id: "channels", label: "Channels", icon: Hash },
  { id: "dms", label: "Direct messages", icon: MessageCircle },
  { id: "notes", label: "Shared notepad", icon: NotebookPen },
  { id: "files", label: "Media & files", icon: Files },
  { id: "audit", label: "Administration", icon: ShieldCheck },
  { id: "settings", label: "Theme & settings", icon: Palette },
];

export function LeftRail({
  activeView,
  onNavigate,
  currentUser,
  isAdmin,
  onSignOut,
}: {
  activeView: ViewId;
  onNavigate: (view: ViewId) => void;
  currentUser: WorkspaceUser;
  isAdmin: boolean;
  onSignOut: () => void;
}) {
  return (
    <nav
      className="brand-grid z-40 flex w-[68px] shrink-0 flex-col items-center border-r border-rail-active bg-rail py-4"
      aria-label="Workspace navigation"
    >
      <button
        onClick={() => onNavigate("home")}
        className="mb-6 rounded-xl focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-rail-foreground"
        aria-label="SubChat home"
      >
        <SubChatLogo compact />
      </button>
      <div className="flex w-full flex-1 flex-col items-center gap-1.5">
        {navItems
          .filter((item) => item.id !== "audit" || isAdmin)
          .map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={item.label}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                onClick={() => onNavigate(item.id)}
                className={cn(
                  "group relative flex h-11 w-11 items-center justify-center rounded-xl transition-all duration-150",
                  active
                    ? "bg-rail-active text-rail-foreground"
                    : "text-rail-muted hover:bg-rail-active/60 hover:text-rail-foreground",
                )}
              >
                {active && <span className="absolute -left-3 h-5 w-1 rounded-r-full bg-primary" />}
                <Icon className="h-[19px] w-[19px]" />
              </button>
            );
          })}
      </div>
      <div className="flex flex-col items-center gap-3">
        <button
          type="button"
          title="Sign out"
          aria-label="Sign out"
          onClick={onSignOut}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-rail-muted transition-colors hover:bg-rail-active hover:text-rail-foreground"
        >
          <LogOut className="h-[18px] w-[18px]" />
        </button>
        <div className="h-px w-7 bg-rail-active" />
        <button
          type="button"
          onClick={() => onNavigate("settings")}
          title={`${currentUser.name} · ${currentUser.presence}`}
          aria-label="Your profile and settings"
        >
          <Avatar user={currentUser} size="sm" showPresence />
        </button>
      </div>
    </nav>
  );
}

interface SidebarProps {
  teamId: string;
  onTeamChange: (id: string) => void;
  homeSection: "overview" | "mentions";
  onHomeSectionChange: (section: "overview" | "mentions") => void;
  adminSection: AdminSection;
  onAdminSectionChange: (section: AdminSection) => void;
  view: ViewId;
  open: boolean;
  onClose: () => void;
  users: WorkspaceUser[];
  channels: Channel[];
  directMessages: DirectMessage[];
  notes: SharedNote[];
  blobs: MediaBlob[];
  activeChannelId: string;
  activeDmId: string;
  activeNoteId: string;
  noteFolder: string;
  fileFilter: "all" | FileKind;
  search: string;
  onSearchChange: (value: string) => void;
  onSelectChannel: (id: string) => void;
  onSelectDm: (id: string) => void;
  onSelectNote: (id: string) => void;
  onNoteFolderChange: (folder: string) => void;
  onFileFilterChange: (filter: "all" | FileKind) => void;
  onNewNote: () => void;
  onNavigate: (view: ViewId) => void;
  settingsSection: SettingsSection;
  onSettingsSectionChange: (section: SettingsSection) => void;
}

export function SecondarySidebar(props: SidebarProps) {
  const { view, open, onClose, search, onSearchChange } = props;
  const searchable = view !== "audit" && view !== "settings";
  const placeholders: Partial<Record<ViewId, string>> = {
    home: "Search workspace",
    channels: "Find a channel",
    dms: "Find a teammate",
    notes: "Search notes",
    files: "Search files",
  };

  return (
    <>
      {open && (
        <button
          aria-label="Close navigation"
          onClick={onClose}
          className="fixed inset-0 z-30 bg-foreground/25 md:hidden"
        />
      )}
      <aside
        className={cn(
          "z-30 flex w-[272px] shrink-0 flex-col border-r bg-sidebar transition-transform duration-200",
          "fixed inset-y-0 left-[68px] max-md:w-[min(272px,calc(100vw-68px))] md:static md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
        aria-label={`${VIEW_LABELS[view]} sidebar`}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b px-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              KGIS
            </p>
            <h2 className="mt-0.5 text-sm font-semibold">SubChat workspace</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary md:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {(view === "home" || view === "channels") && (
          <div className="border-b px-4 py-3">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Teams
            </p>
            <div className="flex flex-wrap gap-1">
              {[{ id: "all", name: "All" }, ...KGIS_TEAMS].map((team) => (
                <button
                  key={team.id}
                  onClick={() => props.onTeamChange(team.id)}
                  aria-pressed={props.teamId === team.id}
                  className={cn(
                    "rounded-md px-2 py-1.5 text-xs font-semibold",
                    props.teamId === team.id
                      ? "bg-accent text-accent-foreground"
                      : "hover:bg-secondary text-muted-foreground",
                  )}
                >
                  {team.name}
                </button>
              ))}
            </div>
          </div>
        )}
        {searchable && (
          <div className="px-4 pb-3 pt-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(event) => onSearchChange(event.target.value)}
                placeholder={placeholders[view] ?? "Search"}
                aria-label={placeholders[view] ?? "Search"}
                className="h-9 w-full rounded-lg border bg-background pl-9 pr-3 text-xs text-foreground outline-hidden transition-shadow placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/30"
              />
            </div>
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
          {view === "home" && <HomeSidebar {...props} />}
          {view === "channels" && <ChannelsSidebar {...props} />}
          {view === "dms" && <DirectMessagesSidebar {...props} />}
          {view === "notes" && <NotesSidebar {...props} />}
          {view === "files" && <FilesSidebar {...props} />}
          {view === "audit" && (
            <AuditSidebar
              notes={props.notes}
              section={props.adminSection}
              onSectionChange={props.onAdminSectionChange}
            />
          )}
          {view === "settings" && (
            <SettingsSidebar
              section={props.settingsSection}
              onSectionChange={props.onSettingsSectionChange}
            />
          )}
        </div>

        <div className="border-t p-4">
          <div className="rounded-xl bg-secondary/70 p-3.5">
            <div className="flex items-center justify-between">
              <LanStatus label="Sync ready" />
              <span className="text-[10px] font-semibold text-muted-foreground">10 ms</span>
            </div>
            <p className="mt-2 text-[11px] leading-4 text-muted-foreground">
              Connected to KGIS LAN
              <br />
              Last synced just now
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}

function SidebarHeading({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2 flex items-center justify-between px-2">
      <h3 className="text-[10px] font-bold uppercase tracking-[0.15em] text-muted-foreground">
        {children}
      </h3>
      {action}
    </div>
  );
}

function HomeSidebar(props: SidebarProps) {
  const query = props.search.toLowerCase();
  const channels = props.channels.filter((channel) => channel.name.includes(query));
  return (
    <div className="space-y-6 pt-2">
      <div>
        <SidebarHeading>Workspace</SidebarHeading>
        {(
          [
            { id: "overview", label: "Overview", icon: Home },
            { id: "mentions", label: "Mentions & activity", icon: Bell },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            aria-current={props.homeSection === item.id ? "page" : undefined}
            onClick={() => props.onHomeSectionChange(item.id)}
            className={cn(
              "mt-1 flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs",
              props.homeSection === item.id
                ? "bg-accent font-semibold text-accent-foreground"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </button>
        ))}
      </div>
      <div>
        <SidebarHeading>Jump back in</SidebarHeading>
        {channels.slice(0, 4).map((channel) => (
          <ChannelRow
            key={channel.id}
            channel={channel}
            active={false}
            onClick={() => props.onSelectChannel(channel.id)}
          />
        ))}
      </div>
      <div>
        <SidebarHeading>Online now</SidebarHeading>
        {props.users
          .filter((user) => user.id !== "u-alex" && user.presence === "online")
          .map((user) => (
            <div key={user.id} className="flex items-center gap-2.5 px-3 py-2">
              <Avatar user={user} size="xs" showPresence />
              <span className="truncate text-xs font-medium">{user.name}</span>
            </div>
          ))}
      </div>
    </div>
  );
}

function ChannelsSidebar(props: SidebarProps) {
  const channels = props.channels.filter((channel) =>
    channel.name.includes(props.search.toLowerCase()),
  );
  return (
    <div className="pt-2">
      <SidebarHeading>
        Channels{" "}
        <span className="text-[10px] font-medium normal-case tracking-normal">
          {channels.length}
        </span>
      </SidebarHeading>
      <div className="space-y-0.5">
        {channels.map((channel) => (
          <ChannelRow
            key={channel.id}
            channel={channel}
            active={props.activeChannelId === channel.id}
            onClick={() => props.onSelectChannel(channel.id)}
          />
        ))}
      </div>
      <button
        onClick={() => props.onSearchChange("")}
        className="mt-3 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs text-muted-foreground hover:bg-secondary hover:text-foreground"
      >
        <Plus className="h-3.5 w-3.5" />
        Browse channels
      </button>
      <div className="mt-7">
        <SidebarHeading>Your teammates</SidebarHeading>
        <button
          onClick={() => props.onNavigate("dms")}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <UsersRound className="h-4 w-4" />
          Start a direct message
        </button>
      </div>
    </div>
  );
}

function ChannelRow({
  channel,
  active,
  onClick,
}: {
  channel: Channel;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "group flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs transition-colors",
        active
          ? "bg-accent font-semibold text-accent-foreground"
          : "text-muted-foreground hover:bg-secondary hover:text-foreground",
      )}
    >
      <Hash
        className={cn("h-3.5 w-3.5 shrink-0", active ? "text-primary" : "text-muted-foreground/70")}
      />
      <span className="min-w-0 flex-1 truncate">{channel.name}</span>
      {channel.unread > 0 && (
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground">
          {channel.unread}
        </span>
      )}
    </button>
  );
}

function DirectMessagesSidebar(props: SidebarProps) {
  const query = props.search.toLowerCase();
  return (
    <div className="pt-2">
      <SidebarHeading>Direct messages</SidebarHeading>
      <div className="space-y-0.5">
        {props.directMessages.map((dm) => {
          const user = props.users.find((item) => item.id === dm.userId);
          if (!user || !user.name.toLowerCase().includes(query)) return null;
          const active = props.activeDmId === dm.id;
          return (
            <button
              key={dm.id}
              onClick={() => props.onSelectDm(dm.id)}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left transition-colors",
                active ? "bg-accent text-accent-foreground" : "hover:bg-secondary",
              )}
            >
              <Avatar user={user} size="sm" showPresence />
              <span className="min-w-0 flex-1">
                <span
                  className={cn("block truncate text-xs", active ? "font-semibold" : "font-medium")}
                >
                  {user.name}
                </span>
                <span className="mt-0.5 block text-[10px] capitalize text-muted-foreground">
                  {user.presence}
                </span>
              </span>
              {dm.unread > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground">
                  {dm.unread}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function NotesSidebar(props: SidebarProps) {
  const folders = [
    "All notes",
    ...Array.from(new Set(props.notes.filter((note) => !note.hidden).map((note) => note.folder))),
  ];
  const query = props.search.toLowerCase();
  const visibleNotes = props.notes.filter(
    (note) =>
      !note.hidden &&
      (props.noteFolder === "All notes" || note.folder === props.noteFolder) &&
      `${note.title} ${note.content}`.toLowerCase().includes(query),
  );
  return (
    <div className="pt-2">
      <SidebarHeading
        action={
          <button
            onClick={props.onNewNote}
            className="rounded-md p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
            aria-label="New note"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        }
      >
        Note folders
      </SidebarHeading>
      <div className="mb-5 space-y-0.5">
        {folders.map((folder) => (
          <button
            key={folder}
            onClick={() => props.onNoteFolderChange(folder)}
            className={cn(
              "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs",
              props.noteFolder === folder
                ? "bg-accent font-semibold text-accent-foreground"
                : "text-muted-foreground hover:bg-secondary",
            )}
          >
            <span>{folder}</span>
            <span className="text-[10px]">
              {folder === "All notes"
                ? props.notes.filter((note) => !note.hidden).length
                : props.notes.filter((note) => !note.hidden && note.folder === folder).length}
            </span>
          </button>
        ))}
      </div>
      <SidebarHeading>Notes</SidebarHeading>
      <div className="space-y-1">
        {visibleNotes.map((note) => (
          <button
            key={note.id}
            onClick={() => props.onSelectNote(note.id)}
            className={cn(
              "w-full rounded-lg border px-3 py-3 text-left transition-colors",
              props.activeNoteId === note.id
                ? "border-primary/25 bg-accent"
                : "border-transparent hover:bg-secondary",
            )}
          >
            <span className="block truncate text-xs font-semibold">{note.title}</span>
            <span className="mt-1.5 flex items-center justify-between text-[10px] text-muted-foreground">
              <span>{note.folder}</span>
              <span>{formatShortDate(note.updatedAt)}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function FilesSidebar(props: SidebarProps) {
  const filters: { id: "all" | FileKind; label: string }[] = [
    { id: "all", label: "All files" },
    { id: "image", label: "Images" },
    { id: "document", label: "Documents" },
    { id: "other", label: "Other" },
  ];
  return (
    <div className="pt-2">
      <SidebarHeading>File type</SidebarHeading>
      <div className="space-y-0.5">
        {filters.map((filter) => (
          <button
            key={filter.id}
            onClick={() => props.onFileFilterChange(filter.id)}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs",
              props.fileFilter === filter.id
                ? "bg-accent font-semibold text-accent-foreground"
                : "text-muted-foreground hover:bg-secondary",
            )}
          >
            {filter.id === "all" ? (
              <Files className="h-4 w-4" />
            ) : (
              <SlidersHorizontal className="h-4 w-4" />
            )}
            {filter.label}
          </button>
        ))}
      </div>
      <div className="mt-7 px-2">
        <SidebarHeading>Local storage</SidebarHeading>
        <div className="rounded-xl border bg-card p-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold">Workspace files</span>
            <span className="text-muted-foreground">
              {formatBytes(props.blobs.reduce((total, blob) => total + blob.size, 0))}
            </span>
          </div>

          <p className="mt-2.5 text-[10px] leading-4 text-muted-foreground">
            {props.blobs.length} files retained locally, including hidden files
          </p>
        </div>
      </div>
    </div>
  );
}

function AuditSidebar({
  notes,
  section,
  onSectionChange,
}: {
  notes: SharedNote[];
  section: AdminSection;
  onSectionChange: (section: AdminSection) => void;
}) {
  return (
    <div className="space-y-5 pt-4">
      <SidebarHeading>Administration</SidebarHeading>
      {(
        [
          { id: "overview", label: "Workspace overview" },
          { id: "users", label: "Users" },
          { id: "audit", label: "Audit & restore" },
        ] as const
      ).map((item) => (
        <button
          key={item.id}
          onClick={() => onSectionChange(item.id)}
          aria-current={section === item.id ? "page" : undefined}
          className={cn(
            "block w-full rounded-lg px-3 py-2.5 text-left text-xs",
            section === item.id
              ? "bg-accent font-semibold text-accent-foreground"
              : "text-muted-foreground hover:bg-secondary",
          )}
        >
          {item.label}
        </button>
      ))}
      <div className="rounded-xl border bg-card p-4">
        <ShieldCheck className="h-5 w-5 text-primary" />
        <h3 className="mt-3 text-xs font-semibold">Soft-delete protection</h3>
        <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
          Hidden messages, notes, and files stay recoverable. Nothing in this view is permanently
          deleted.
        </p>
      </div>
      <div className="px-2 text-[11px] leading-5 text-muted-foreground">
        {notes.filter((note) => note.hidden).length} hidden note currently retained in the local
        audit history.
      </div>
    </div>
  );
}

function SettingsSidebar({
  section,
  onSectionChange,
}: {
  section: SettingsSection;
  onSectionChange: (section: SettingsSection) => void;
}) {
  const items = [
    { id: "appearance" as const, label: "Appearance", icon: Palette },
    { id: "notifications" as const, label: "Notifications", icon: Bell },
    { id: "about" as const, label: "About", icon: Info },
  ];
  return (
    <div className="pt-4">
      <SidebarHeading>Preferences</SidebarHeading>
      <div className="space-y-1">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSectionChange(item.id)}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs",
              section === item.id
                ? "bg-accent font-semibold text-accent-foreground"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </button>
        ))}
      </div>
      <div className="mt-7 rounded-xl bg-secondary/70 p-4">
        <p className="text-xs font-semibold">Make it yours</p>
        <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
          Theme, accent, and message density are saved on this device. Open About for desktop and
          LAN details.
        </p>
      </div>
    </div>
  );
}

export function PresenceLegend({ user }: { user: WorkspaceUser }) {
  return (
    <div className="flex items-center gap-2 text-xs text-muted-foreground">
      <StatusDot presence={user.presence} />
      <span className="capitalize">{user.presence}</span>
    </div>
  );
}

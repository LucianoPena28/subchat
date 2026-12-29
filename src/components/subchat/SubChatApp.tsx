import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { PanelLeft } from "lucide-react";
import {
  subchatClient,
  KGIS_TEAMS,
  type AddUserInput,
  type AuditRecord,
  type Channel,
  type ChatMessage,
  type DirectMessage,
  type FeedData,
  type FileKind,
  type MediaBlob,
  type MessageAttachment,
  type Session,
  type SettingsSection,
  type SharedNote,
  type ViewId,
  type WorkspaceSettings,
  type WorkspaceUser,
} from "@/services/subchatClient";
import { LoginGate } from "./LoginGate";
import { LeftRail, SecondarySidebar, VIEW_LABELS } from "./Navigation";
import { HomeView } from "./HomeView";
import { ConversationView, ThreadDrawer } from "./ConversationView";
import { NotesView } from "./NotesView";
import { FilesView } from "./FilesView";
import { MentionsView } from "./MentionsView";
import { AdminView, type AdminSection } from "./AdminView";
import { SettingsView } from "./SettingsView";
import { LanStatus, SubChatLogo } from "./Shared";

const defaultSettings: WorkspaceSettings = {
  background: "aurora",
  motion: true,
  theme: "light",
  accent: "indigo",
  density: "comfortable",
  notifications: true,
  syncSounds: false,
};

export function SubChatApp() {
  const [booting, setBooting] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [users, setUsers] = useState<WorkspaceUser[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [directMessages, setDirectMessages] = useState<DirectMessage[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [notes, setNotes] = useState<SharedNote[]>([]);
  const [blobs, setBlobs] = useState<MediaBlob[]>([]);
  const [feed, setFeed] = useState<FeedData | null>(null);
  const [auditRecords, setAuditRecords] = useState<AuditRecord[]>([]);
  const [settings, setSettings] = useState<WorkspaceSettings>(defaultSettings);
  const [view, setView] = useState<ViewId>("home");
  const [homeSection, setHomeSection] = useState<"overview" | "mentions">("overview");
  const [adminSection, setAdminSection] = useState<AdminSection>("overview");
  const [selectedBlobId, setSelectedBlobId] = useState<string | null>(null);
  const [settingsSection, setSettingsSection] = useState<SettingsSection>("appearance");
  const [teamId, setTeamId] = useState("all");
  const [activeChannelId, setActiveChannelId] = useState("general");
  const [activeDmId, setActiveDmId] = useState("dm-maya");
  const [activeNoteId, setActiveNoteId] = useState("note-runbook");
  const [noteFolder, setNoteFolder] = useState("All notes");
  const [fileFilter, setFileFilter] = useState<"all" | FileKind>("all");
  const [search, setSearch] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [threadMessageId, setThreadMessageId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const [
      nextUsers,
      nextChannels,
      nextDms,
      nextMessages,
      nextNotes,
      nextBlobs,
      nextFeed,
      nextSettings,
      nextAudit,
    ] = await Promise.all([
      subchatClient.listUsers(),
      subchatClient.listChannels(),
      subchatClient.listDirectMessages(),
      subchatClient.listMessages(),
      subchatClient.listNotes(),
      subchatClient.listBlobs(),
      subchatClient.listFeed(),
      subchatClient.getSettings(),
      subchatClient.listAuditRecords(),
    ]);
    setUsers(nextUsers);
    setChannels(nextChannels);
    setDirectMessages(nextDms);
    setMessages(nextMessages);
    setNotes(nextNotes);
    setBlobs(nextBlobs);
    setFeed(nextFeed);
    setSettings(nextSettings);
    setAuditRecords(nextAudit);
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const existing = await subchatClient.getSession();
        if (!active) return;
        setSession(existing);
        setSettings(await subchatClient.getSettings());
        if (existing) await loadData();
      } finally {
        if (active) setBooting(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadData]);

  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = settings.theme === "dark" || (settings.theme === "system" && media.matches);
      root.classList.toggle("dark", dark);
      root.dataset["accent"] = settings.accent;
      root.dataset["density"] = settings.density;
      root.dataset["background"] = settings.background;
      root.dataset["motion"] = settings.motion ? "on" : "off";
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [settings]);

  const currentUser = useMemo(
    () => users.find((user) => user.id === session?.userId),
    [users, session],
  );
  const activeNote = notes.find((note) => note.id === activeNoteId && !note.hidden);
  const threadMessage = messages.find((message) => message.id === threadMessageId) ?? null;

  const navigate = (nextView: ViewId) => {
    setView(nextView);
    if (nextView === "files") setSelectedBlobId(null);
    setSearch("");
    setSidebarOpen(false);
    setThreadMessageId(null);
  };

  const openChannel = (id: string) => {
    setTeamId(KGIS_TEAMS.find((team) => team.channelIds.includes(id))?.id ?? "all");
    setActiveChannelId(id);
    setChannels((current) =>
      current.map((channel) => (channel.id === id ? { ...channel, unread: 0 } : channel)),
    );
    navigate("channels");
  };

  const openDm = (id: string) => {
    setActiveDmId(id);
    setDirectMessages((current) => current.map((dm) => (dm.id === id ? { ...dm, unread: 0 } : dm)));
    navigate("dms");
  };

  const openFile = (id: string) => {
    setFileFilter("all");
    navigate("files");
    setSelectedBlobId(id);
  };

  const openNote = (id: string) => {
    setActiveNoteId(id);
    setNoteFolder("All notes");
    navigate("notes");
  };

  const login = async (username: string, password: string) => {
    const nextSession = await subchatClient.login(username, password);
    setSession(nextSession);
    await loadData();
    toast.success("Welcome back", { description: "Your LAN workspace is synced and ready." });
  };

  const logout = async () => {
    await subchatClient.logout();
    setSession(null);
    setThreadMessageId(null);
    setView("home");
  };

  const refreshAudit = async () => {
    setAuditRecords(await subchatClient.listAuditRecords());
    setFeed(await subchatClient.listFeed());
  };

  const sendMessage = async (body: string, attachments: MessageAttachment[]) => {
    if (!currentUser) return;
    const conversationId = view === "dms" ? activeDmId : activeChannelId;
    const message = await subchatClient.sendMessage(
      conversationId,
      currentUser.id,
      body,
      attachments,
    );
    setMessages((current) => [...current, message]);
    await refreshAudit();
    window.setTimeout(() => {
      void subchatClient.syncMessage(message.id).then((synced) => {
        setMessages((current) => current.map((item) => (item.id === synced.id ? synced : item)));
      });
    }, 2200);
  };

  const hideMessage = async (id: string) => {
    await subchatClient.hideMessage(id);
    setMessages((current) =>
      current.map((message) =>
        message.id === id
          ? { ...message, hidden: true, hiddenReason: "Hidden from my view" }
          : message,
      ),
    );
    setThreadMessageId(null);
    await refreshAudit();
    toast.success("Message hidden", {
      description: "Hidden from your view — restore it anytime from Admin audit.",
    });
  };

  const uploadFile = async (file: File): Promise<MessageAttachment> => {
    if (!currentUser) throw new Error("Sign in first");
    const blob = await subchatClient.uploadBlob(file, currentUser.id);
    setBlobs((current) => [blob, ...current]);
    await refreshAudit();
    return {
      id: blob.id,
      name: blob.name,
      kind: blob.kind,
      size: blob.size,
      ...(blob.previewUrl ? { previewUrl: blob.previewUrl } : {}),
    };
  };

  const saveNote = async (id: string, title: string, content: string) => {
    if (!currentUser) return;
    const existing = notes.find((note) => note.id === id);
    const updated = await subchatClient.saveNote({
      id,
      title,
      content,
      folder: existing?.folder ?? "Projects",
      updatedBy: currentUser.id,
    });
    setNotes((current) => current.map((note) => (note.id === id ? updated : note)));
    await refreshAudit();
  };

  const newNote = async () => {
    if (!currentUser) return;
    const folder = noteFolder === "All notes" ? "Projects" : noteFolder;
    const note = await subchatClient.saveNote({
      id: null,
      title: "Untitled note",
      folder,
      content: "# Untitled note\n\nStart writing…",
      updatedBy: currentUser.id,
    });
    setNotes((current) => [note, ...current]);
    setActiveNoteId(note.id);
    navigate("notes");
    toast.success("New note created");
  };

  const hideNote = async (id: string) => {
    await subchatClient.hideNote(id);
    setNotes((current) =>
      current.map((note) =>
        note.id === id
          ? { ...note, hidden: true, hiddenReason: "Hidden from shared notepad" }
          : note,
      ),
    );
    const next = notes.find((note) => note.id !== id && !note.hidden);
    if (next) setActiveNoteId(next.id);
    await refreshAudit();
    toast.success("Note hidden", { description: "Restore it anytime from Admin audit." });
  };

  const hideBlob = async (id: string) => {
    await subchatClient.hideBlob(id);
    setBlobs((current) =>
      current.map((blob) =>
        blob.id === id
          ? { ...blob, hidden: true, hiddenReason: "Hidden from media browser" }
          : blob,
      ),
    );
    await refreshAudit();
    toast.success("File hidden", { description: "Restore it anytime from Admin audit." });
  };

  const restoreRecord = async (type: "message" | "note" | "media", id: string) => {
    await subchatClient.restoreRecord(type, id);
    await loadData();
  };

  const reply = async (body: string) => {
    if (!threadMessageId || !currentUser) return;
    const updated = await subchatClient.replyToMessage(threadMessageId, currentUser.id, body);
    setMessages((current) =>
      current.map((message) => (message.id === updated.id ? updated : message)),
    );
    toast.success("Reply synced");
  };

  const addUser = async (input: AddUserInput) => {
    if (!currentUser) return;
    const user = await subchatClient.addUser(currentUser.id, input);
    setUsers((current) => [...current, user]);
    setDirectMessages((current) => [
      ...current,
      { id: `dm-${user.id}`, userId: user.id, unread: 0 },
    ]);
    setChannels((current) =>
      current.map((channel) =>
        channel.id === "general" && !channel.members.includes(user.id)
          ? { ...channel, members: [...channel.members, user.id] }
          : channel,
      ),
    );
    toast.success("User added", {
      description: `${user.name} is now part of the local workspace.`,
    });
  };

  const changeSettings = (next: WorkspaceSettings) => {
    setSettings(next);
    void subchatClient.saveSettings(next);
  };

  if (booting) return <LoadingWorkspace />;
  if (!session)
    return <LoginGate onLogin={login} settings={settings} onSettingsChange={changeSettings} />;
  if (!currentUser || !feed) return <LoadingWorkspace />;

  const conversationId = view === "dms" ? activeDmId : activeChannelId;

  return (
    <div className="h-dvh min-h-[560px] w-full overflow-hidden bg-background text-foreground">
      <div className="flex h-full">
        <LeftRail
          activeView={view}
          onNavigate={navigate}
          currentUser={currentUser}
          isAdmin={currentUser.role === "admin"}
          onSignOut={() => void logout()}
        />
        <SecondarySidebar
          homeSection={homeSection}
          onHomeSectionChange={(section) => {
            setHomeSection(section);
            setSidebarOpen(false);
          }}
          adminSection={adminSection}
          onAdminSectionChange={(section) => {
            setAdminSection(section);
            setSidebarOpen(false);
          }}
          view={view}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          users={users}
          channels={
            teamId === "all"
              ? channels
              : channels.filter((channel) =>
                  KGIS_TEAMS.find((team) => team.id === teamId)?.channelIds.includes(channel.id),
                )
          }
          teamId={teamId}
          onTeamChange={(id) => {
            setTeamId(id);
            setSearch("");
            if (id !== "all") openChannel(id);
          }}
          directMessages={directMessages}
          notes={notes}
          blobs={blobs}
          activeChannelId={activeChannelId}
          activeDmId={activeDmId}
          activeNoteId={activeNoteId}
          noteFolder={noteFolder}
          fileFilter={fileFilter}
          search={search}
          onSearchChange={setSearch}
          onSelectChannel={openChannel}
          onSelectDm={openDm}
          onSelectNote={openNote}
          onNoteFolderChange={setNoteFolder}
          onFileFilterChange={setFileFilter}
          onNewNote={() => void newNote()}
          onNavigate={navigate}
          settingsSection={settingsSection}
          onSettingsSectionChange={setSettingsSection}
        />

        <section className="relative isolate flex min-w-0 flex-1 flex-col">
          <div
            aria-hidden="true"
            className="workspace-atmosphere pointer-events-none absolute inset-0 -z-10"
          />
          <header className="flex h-12 shrink-0 items-center justify-between border-b bg-card px-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-2">
              <button
                onClick={() => setSidebarOpen(true)}
                className="rounded-lg p-2 text-muted-foreground hover:bg-secondary md:hidden"
                aria-label="Open navigation"
              >
                <PanelLeft className="h-4 w-4" />
              </button>
              <span className="hidden text-[11px] text-muted-foreground sm:inline">KGIS</span>
              <span className="hidden text-[11px] text-muted-foreground/60 sm:inline">/</span>
              <span className="truncate text-[11px] font-semibold">{VIEW_LABELS[view]}</span>
            </div>
            <div className="flex items-center gap-3">
              <LanStatus label="LAN sync ready" />
              <span className="hidden rounded-md bg-secondary px-2 py-1 font-mono text-[9px] text-muted-foreground lg:inline">
                LOCAL · 10ms
              </span>
            </div>
          </header>

          <div className="flex min-h-0 flex-1">
            <main className="min-w-0 flex-1">
              {view === "home" && homeSection === "mentions" && (
                <MentionsView
                  feed={feed}
                  users={users}
                  search={search}
                  onOpenChannel={openChannel}
                  onOpenDm={openDm}
                  onOpenNote={openNote}
                  onOpenFile={openFile}
                />
              )}
              {view === "home" && homeSection === "overview" && (
                <HomeView
                  currentUser={currentUser}
                  channels={channels}
                  search={search}
                  feed={feed}
                  users={users}
                  notes={notes}
                  blobs={blobs}
                  onOpenChannel={openChannel}
                  onOpenDm={openDm}
                  onOpenFile={openFile}
                  onOpenNote={openNote}
                  onOpenFiles={() => {
                    setSelectedBlobId(null);
                    navigate("files");
                  }}
                  onNavigate={navigate}
                />
              )}
              {(view === "channels" || view === "dms") && (
                <ConversationView
                  conversationId={conversationId}
                  kind={view === "dms" ? "dm" : "channel"}
                  users={users}
                  currentUser={currentUser}
                  channels={channels}
                  directMessages={directMessages}
                  messages={messages}
                  onSend={sendMessage}
                  onHide={hideMessage}
                  onUpload={uploadFile}
                  onOpenThread={(message) => setThreadMessageId(message.id)}
                  onOpenFiles={() => navigate("files")}
                />
              )}
              {view === "notes" && (
                <NotesView
                  note={activeNote}
                  users={users}
                  currentUser={currentUser}
                  onSave={saveNote}
                  onHide={hideNote}
                />
              )}
              {view === "files" && (
                <FilesView
                  initialBlobId={selectedBlobId}
                  blobs={blobs}
                  users={users}
                  filter={fileFilter}
                  search={search}
                  onUpload={async (file) => {
                    await uploadFile(file);
                  }}
                  onHide={hideBlob}
                />
              )}
              {view === "audit" && (
                <AdminView
                  section={adminSection}
                  onSectionChange={setAdminSection}
                  records={auditRecords}
                  users={users}
                  channels={channels}
                  messages={messages}
                  notes={notes}
                  blobs={blobs}
                  currentUser={currentUser}
                  onRestore={restoreRecord}
                  onAddUser={addUser}
                />
              )}
              {view === "settings" && (
                <SettingsView
                  settings={settings}
                  currentUser={currentUser}
                  section={settingsSection}
                  onSectionChange={setSettingsSection}
                  onChange={changeSettings}
                />
              )}
            </main>
            {threadMessage && (view === "channels" || view === "dms") && (
              <ThreadDrawer
                message={threadMessage}
                users={users}
                currentUser={currentUser}
                onClose={() => setThreadMessageId(null)}
                onReply={reply}
              />
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function LoadingWorkspace() {
  return (
    <div className="flex h-dvh flex-col items-center justify-center gap-5 bg-background">
      <SubChatLogo className="animate-pulse" />
      <LanStatus label="Connecting to LAN workspace…" />
    </div>
  );
}

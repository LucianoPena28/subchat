/**
 * SubChat's local-first client.
 *
 * Every function is async and returns plain data so a future Rust/LAN transport can
 * replace this module without changing the UI. Preview data lives in localStorage;
 * no network, cloud account, or server function is used.
 */

export type Presence = "online" | "away" | "offline";
export type ViewId = "home" | "channels" | "dms" | "notes" | "files" | "audit" | "settings";
export type FileKind = "image" | "document" | "other";
export type ThemeMode = "light" | "dark" | "system";
export type AccentName = "indigo" | "emerald" | "amber" | "rose" | "slate";
export type MessageDensity = "comfortable" | "compact";
export type AuditRecordType = "message" | "note" | "media";
export type BackgroundStyle = "none" | "aurora" | "waves" | "grid";
export interface WorkspaceTeam {
  id: string;
  name: string;
  channelIds: string[];
}
export const KGIS_TEAMS: WorkspaceTeam[] = [
  { id: "cit", name: "CIT", channelIds: ["cit"] },
  { id: "tib", name: "TIB", channelIds: ["tib"] },
  { id: "dos", name: "DOS", channelIds: ["dos"] },
];
export type SettingsSection = "appearance" | "notifications" | "about";

export interface WorkspaceUser {
  id: string;
  name: string;
  username: string;
  initials: string;
  role: "admin" | "member";
  title: string;
  presence: Presence;
}

export interface Channel {
  id: string;
  name: string;
  description: string;
  unread: number;
  members: string[];
}

export interface DirectMessage {
  id: string;
  userId: string;
  unread: number;
}

export interface MessageReply {
  id: string;
  senderId: string;
  body: string;
  sentAt: string;
}

export interface MessageAttachment {
  id: string;
  name: string;
  kind: FileKind;
  size: number;
  previewUrl?: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  sentAt: string;
  status: "synced" | "pending";
  hidden: boolean;
  hiddenReason?: string;
  hiddenAt?: string;
  attachments: MessageAttachment[];
  replies: MessageReply[];
}

export interface SharedNote {
  id: string;
  title: string;
  folder: string;
  content: string;
  updatedAt: string;
  updatedBy: string;
  version: number;
  hidden: boolean;
  hiddenReason?: string;
}

export interface MediaBlob {
  id: string;
  name: string;
  kind: FileKind;
  mime: string;
  size: number;
  senderId: string;
  uploadedAt: string;
  hash: string;
  hidden: boolean;
  hiddenReason?: string;
  previewUrl?: string;
}

export interface AuditRecord {
  id: string;
  recordId: string;
  type: AuditRecordType;
  title: string;
  preview: string;
  userId: string;
  status: "active" | "hidden";
  reason: string;
  updatedAt: string;
}

export interface WorkspaceSettings {
  background: BackgroundStyle;
  motion: boolean;
  theme: ThemeMode;
  accent: AccentName;
  density: MessageDensity;
  notifications: boolean;
  syncSounds: boolean;
}

export interface Session {
  userId: string;
  username: string;
  signedInAt: string;
}

export interface FeedMention {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  sentAt: string;
}

export interface ActivityItem {
  id: string;
  actorId: string;
  title: string;
  detail: string;
  timestamp: string;
  target: "channels" | "notes" | "files";
  targetId: string;
}

export interface FeedData {
  announcement: {
    id: string;
    title: string;
    body: string;
    authorId: string;
    publishedAt: string;
    channelId: string;
  };
  mentions: FeedMention[];
  activities: ActivityItem[];
}

export interface AddUserInput {
  name: string;
  username: string;
  title: string;
  role: WorkspaceUser["role"];
}

export interface SaveNoteInput {
  id: string | null;
  title: string;
  folder: string;
  content: string;
  updatedBy: string;
}

interface WorkspaceState {
  session: Session | null;
  users: WorkspaceUser[];
  channels: Channel[];
  directMessages: DirectMessage[];
  messages: ChatMessage[];
  notes: SharedNote[];
  blobs: MediaBlob[];
  settings: WorkspaceSettings;
}

const STORAGE_KEY = "subchat.workspace.v1";
const MOCK_LATENCY = 90;
let memoryState: WorkspaceState | null = null;

const wait = async () => {
  await new Promise<void>((resolve) => setTimeout(resolve, MOCK_LATENCY));
};

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const makeId = (prefix: string) => {
  const random = globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2);
  return `${prefix}-${random}`;
};

const timestamp = () => new Date().toISOString();

function seedState(): WorkspaceState {
  const users: WorkspaceUser[] = [
    {
      id: "u-alex",
      name: "Alex Morgan",
      username: "alex",
      initials: "AM",
      role: "admin",
      title: "Workspace administrator",
      presence: "online",
    },
    {
      id: "u-maya",
      name: "Maya Chen",
      username: "maya",
      initials: "MC",
      role: "member",
      title: "Systems engineer",
      presence: "online",
    },
    {
      id: "u-jonas",
      name: "Jonas Berg",
      username: "jonas",
      initials: "JB",
      role: "member",
      title: "IT operations",
      presence: "away",
    },
    {
      id: "u-priya",
      name: "Priya Nair",
      username: "priya",
      initials: "PN",
      role: "member",
      title: "Project lead",
      presence: "online",
    },
    {
      id: "u-theo",
      name: "Theo Martin",
      username: "theo",
      initials: "TM",
      role: "member",
      title: "Product designer",
      presence: "offline",
    },
  ];

  const channels: Channel[] = [
    {
      id: "general",
      name: "general",
      description: "Company-wide updates and everyday coordination",
      unread: 3,
      members: users.map((user) => user.id),
    },
    {
      id: "it-ops",
      name: "it-ops",
      description: "Network, devices, and LAN infrastructure",
      unread: 1,
      members: ["u-alex", "u-maya", "u-jonas"],
    },
    {
      id: "projects",
      name: "projects",
      description: "Cross-team project plans and launch updates",
      unread: 0,
      members: ["u-alex", "u-priya", "u-theo", "u-maya"],
    },
    {
      id: "release-room",
      name: "release-room",
      description: "Release coordination and final checks",
      unread: 0,
      members: ["u-alex", "u-maya", "u-priya"],
    },
  ];

  const directMessages: DirectMessage[] = [
    { id: "dm-maya", userId: "u-maya", unread: 2 },
    { id: "dm-jonas", userId: "u-jonas", unread: 0 },
    { id: "dm-priya", userId: "u-priya", unread: 0 },
    { id: "dm-theo", userId: "u-theo", unread: 0 },
  ];

  const messages: ChatMessage[] = [
    {
      id: "m-general-1",
      conversationId: "general",
      senderId: "u-maya",
      sentAt: "2026-12-29T09:12:00.000Z",
      status: "synced",
      hidden: false,
      attachments: [],
      replies: [],
      body: "Morning, team. The new workstation images are ready for testing. I’ve kept the previous build available in case we need to roll back.",
    },
    {
      id: "m-general-2",
      conversationId: "general",
      senderId: "u-jonas",
      sentAt: "2026-12-29T09:18:00.000Z",
      status: "synced",
      hidden: false,
      body: "I’ll run the first pass on the east-side devices. The preflight checklist is attached — please add anything I missed.",
      attachments: [
        { id: "att-checklist", name: "workstation-preflight.pdf", kind: "document", size: 248000 },
      ],
      replies: [],
    },
    {
      id: "m-general-3",
      conversationId: "general",
      senderId: "u-alex",
      sentAt: "2026-12-29T09:24:00.000Z",
      status: "synced",
      hidden: false,
      attachments: [],
      body: "Thanks, both. @Alex will keep the release room updated as results come in.",
      replies: [
        {
          id: "r-1",
          senderId: "u-priya",
          body: "I’ll check the design machines after lunch.",
          sentAt: "2026-12-29T09:31:00.000Z",
        },
      ],
    },
    {
      id: "m-general-4",
      conversationId: "general",
      senderId: "u-priya",
      sentAt: "2026-12-29T09:42:00.000Z",
      status: "synced",
      hidden: false,
      attachments: [],
      replies: [],
      body: "Quick reminder: our project sync moves to 14:30 today. Agenda is in the shared notepad.",
    },
    {
      id: "m-hidden-1",
      conversationId: "general",
      senderId: "u-jonas",
      sentAt: "2026-12-28T16:08:00.000Z",
      status: "synced",
      hidden: true,
      hiddenReason: "Outdated instructions",
      hiddenAt: "2026-12-29T08:05:00.000Z",
      attachments: [],
      replies: [],
      body: "Use the old gateway at 192.168.1.4 for the update.",
    },
    {
      id: "m-ops-1",
      conversationId: "it-ops",
      senderId: "u-maya",
      sentAt: "2026-12-29T08:46:00.000Z",
      status: "synced",
      hidden: false,
      body: "The switch replacement is complete. Here’s the current topology for the studio floor.",
      attachments: [
        {
          id: "att-topology",
          name: "studio-network.svg",
          kind: "image",
          size: 182000,
          previewUrl: "/media/studio-network.svg",
        },
      ],
      replies: [],
    },
    {
      id: "m-ops-2",
      conversationId: "it-ops",
      senderId: "u-alex",
      sentAt: "2026-12-29T08:52:00.000Z",
      status: "synced",
      hidden: false,
      attachments: [],
      replies: [],
      body: "Looks good. Are all access points back on the main controller?",
    },
    {
      id: "m-ops-3",
      conversationId: "it-ops",
      senderId: "u-maya",
      sentAt: "2026-12-29T08:55:00.000Z",
      status: "synced",
      hidden: false,
      attachments: [],
      replies: [],
      body: "Yes — all six are online. Signal strength is better in the meeting rooms too.",
    },
    {
      id: "m-ops-hidden",
      conversationId: "it-ops",
      senderId: "u-maya",
      sentAt: "2026-12-28T11:20:00.000Z",
      status: "synced",
      hidden: true,
      hiddenReason: "Duplicate diagnostic",
      hiddenAt: "2026-12-29T08:12:00.000Z",
      attachments: [],
      replies: [],
      body: "Gateway diagnostic export attached.",
    },
    {
      id: "m-projects-1",
      conversationId: "projects",
      senderId: "u-priya",
      sentAt: "2026-12-29T10:02:00.000Z",
      status: "synced",
      hidden: false,
      body: "The January rollout brief is ready for review. I’ve called out the two decisions we need before Friday.",
      attachments: [
        { id: "att-brief", name: "january-rollout-brief.pdf", kind: "document", size: 1240000 },
      ],
      replies: [],
    },
    {
      id: "m-projects-2",
      conversationId: "projects",
      senderId: "u-theo",
      sentAt: "2026-12-29T10:18:00.000Z",
      status: "synced",
      hidden: false,
      attachments: [],
      replies: [],
      body: "I’ve reviewed the journey maps. One small change to the onboarding flow, otherwise this is good to go.",
    },
    {
      id: "m-release-1",
      conversationId: "release-room",
      senderId: "u-maya",
      sentAt: "2026-12-29T11:05:00.000Z",
      status: "synced",
      hidden: false,
      attachments: [],
      replies: [],
      body: "Build 0.8.4 is on the LAN share. Smoke tests are green on Windows 11.",
    },
    {
      id: "m-dm-maya-1",
      conversationId: "dm-maya",
      senderId: "u-maya",
      sentAt: "2026-12-29T10:42:00.000Z",
      status: "synced",
      hidden: false,
      attachments: [],
      replies: [],
      body: "Could you check the gateway settings when you have a minute?",
    },
    {
      id: "m-dm-maya-2",
      conversationId: "dm-maya",
      senderId: "u-alex",
      sentAt: "2026-12-29T10:45:00.000Z",
      status: "synced",
      hidden: false,
      attachments: [],
      replies: [],
      body: "Sure — I’ll take a look after the project sync.",
    },
    {
      id: "m-dm-maya-3",
      conversationId: "dm-maya",
      senderId: "u-maya",
      sentAt: "2026-12-29T10:47:00.000Z",
      status: "synced",
      hidden: false,
      attachments: [],
      replies: [],
      body: "Perfect, thanks. No rush — everything is stable right now.",
    },
    {
      id: "m-dm-jonas-1",
      conversationId: "dm-jonas",
      senderId: "u-jonas",
      sentAt: "2026-12-29T09:04:00.000Z",
      status: "synced",
      hidden: false,
      attachments: [],
      replies: [],
      body: "The replacement laptops are labelled and ready in the IT room.",
    },
    {
      id: "m-dm-priya-1",
      conversationId: "dm-priya",
      senderId: "u-priya",
      sentAt: "2026-12-29T08:20:00.000Z",
      status: "synced",
      hidden: false,
      attachments: [],
      replies: [],
      body: "I added your notes to Friday’s agenda. Let me know if the timing works.",
    },
    {
      id: "m-dm-theo-1",
      conversationId: "dm-theo",
      senderId: "u-alex",
      sentAt: "2026-12-28T15:30:00.000Z",
      status: "synced",
      hidden: false,
      attachments: [],
      replies: [],
      body: "The new empty-state illustrations look great. Nice work.",
    },
  ];

  const notes: SharedNote[] = [
    {
      id: "note-runbook",
      title: "Operations runbook",
      folder: "Operations",
      version: 12,
      updatedBy: "u-maya",
      updatedAt: "2026-12-29T10:32:00.000Z",
      hidden: false,
      content:
        "# Daily operations\n\n## Morning checks\n- Confirm the LAN gateway is reachable\n- Review overnight sync warnings\n- Check backup completion in the admin console\n\n## Escalation\nFor network-wide issues, message **#it-ops** and include the affected device names.\n\n> Keep local copies of diagnostics before restarting a gateway.",
    },
    {
      id: "note-launch",
      title: "January rollout checklist",
      folder: "Projects",
      version: 8,
      updatedBy: "u-priya",
      updatedAt: "2026-12-29T09:58:00.000Z",
      hidden: false,
      content:
        "# January rollout\n\n- [x] Confirm device inventory\n- [x] Prepare rollback images\n- [ ] Complete east-side workstation tests\n- [ ] Publish final release notes\n\n## Owners\n**IT:** Jonas and Maya\n**Projects:** Priya\n**Release:** Alex",
    },
    {
      id: "note-meeting",
      title: "Project sync — 29 Dec",
      folder: "Meetings",
      version: 3,
      updatedBy: "u-alex",
      updatedAt: "2026-12-29T09:20:00.000Z",
      hidden: false,
      content:
        "# Project sync\n\n**Time:** 14:30–15:00\n\n## Agenda\n1. Workstation test results\n2. Release-room readiness\n3. January launch decisions\n\n## Parking lot\n- Shared storage retention policy",
    },
    {
      id: "note-inventory",
      title: "Hardware inventory notes",
      folder: "Operations",
      version: 5,
      updatedBy: "u-jonas",
      updatedAt: "2026-12-28T16:45:00.000Z",
      hidden: false,
      content:
        "# Hardware inventory\n\nSix replacement laptops are labelled **WS-041** through **WS-046**.\n\n- Two devices need updated docking firmware\n- Spare power supplies are in cabinet B\n- Asset labels are already registered",
    },
    {
      id: "note-hidden",
      title: "Old VPN instructions",
      folder: "Operations",
      version: 2,
      updatedBy: "u-jonas",
      updatedAt: "2026-12-20T12:00:00.000Z",
      hidden: true,
      hiddenReason: "Superseded by Operations runbook",
      content: "# Legacy VPN\n\nThese instructions are no longer in use.",
    },
  ];

  const blobs: MediaBlob[] = [
    {
      id: "blob-topology",
      name: "studio-network.svg",
      kind: "image",
      mime: "image/svg+xml",
      size: 182000,
      senderId: "u-maya",
      uploadedAt: "2026-12-29T08:46:00.000Z",
      hash: "sha256:7f3a…c21e",
      hidden: false,
      previewUrl: "/media/studio-network.svg",
    },
    {
      id: "blob-brief",
      name: "january-rollout-brief.pdf",
      kind: "document",
      mime: "application/pdf",
      size: 1240000,
      senderId: "u-priya",
      uploadedAt: "2026-12-29T10:02:00.000Z",
      hash: "sha256:92bd…a804",
      hidden: false,
    },
    {
      id: "blob-office",
      name: "office-refresh.svg",
      kind: "image",
      mime: "image/svg+xml",
      size: 214000,
      senderId: "u-theo",
      uploadedAt: "2026-12-28T14:24:00.000Z",
      hash: "sha256:0a42…fd90",
      hidden: false,
      previewUrl: "/media/office-refresh.svg",
    },
    {
      id: "blob-budget",
      name: "device-budget-2027.xlsx",
      kind: "document",
      mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      size: 486000,
      senderId: "u-alex",
      uploadedAt: "2026-12-28T11:15:00.000Z",
      hash: "sha256:bb10…8e33",
      hidden: false,
    },
    {
      id: "blob-log",
      name: "gateway-diagnostics.log",
      kind: "other",
      mime: "text/plain",
      size: 84000,
      senderId: "u-maya",
      uploadedAt: "2026-12-29T08:40:00.000Z",
      hash: "sha256:4c99…11af",
      hidden: false,
    },
    {
      id: "blob-checklist",
      name: "workstation-preflight.pdf",
      kind: "document",
      mime: "application/pdf",
      size: 248000,
      senderId: "u-jonas",
      uploadedAt: "2026-12-29T09:18:00.000Z",
      hash: "sha256:1de4…72bc",
      hidden: false,
    },
    {
      id: "blob-hidden",
      name: "legacy-vpn-config.pdf",
      kind: "document",
      mime: "application/pdf",
      size: 318000,
      senderId: "u-jonas",
      uploadedAt: "2026-12-20T12:02:00.000Z",
      hash: "sha256:aa01…c9d2",
      hidden: true,
      hiddenReason: "Superseded configuration",
    },
  ];

  return {
    session: null,
    users,
    channels,
    directMessages,
    messages,
    notes,
    blobs,
    settings: {
      background: "aurora",
      motion: true,
      theme: "light",
      accent: "indigo",
      density: "comfortable",
      notifications: true,
      syncSounds: false,
    },
  };
}

function upgradeWorkspace(state: WorkspaceState): WorkspaceState {
  state.settings.background ??= "aurora";
  state.settings.motion ??= true;
  for (const team of KGIS_TEAMS) {
    if (!state.channels.some((channel) => channel.id === team.id))
      state.channels.push({
        id: team.id,
        name: `${team.id}-general`,
        description: `${team.name} team conversations and coordination`,
        unread: 0,
        members: state.users.map((user) => user.id),
      });
  }
  return state;
}

function readState(): WorkspaceState {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (raw) return upgradeWorkspace(JSON.parse(raw) as WorkspaceState);
  } catch {
    // WebView privacy modes can disable storage; the in-memory fallback still works.
  }
  memoryState ??= seedState();
  return upgradeWorkspace(memoryState);
}

function writeState(state: WorkspaceState) {
  memoryState = state;
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Keep the session usable even when persistent storage is unavailable.
  }
}

function requireMessage(state: WorkspaceState, id: string) {
  const message = state.messages.find((item) => item.id === id);
  if (!message) throw new Error("Message not found");
  return message;
}

function conversationTitle(state: WorkspaceState, conversationId: string) {
  const channel = state.channels.find((item) => item.id === conversationId);
  if (channel) return `#${channel.name}`;
  const dm = state.directMessages.find((item) => item.id === conversationId);
  const user = state.users.find((item) => item.id === dm?.userId);
  return user?.name ?? "Direct message";
}

export const subchatClient = {
  async listTeams(): Promise<WorkspaceTeam[]> {
    await wait();
    return clone(KGIS_TEAMS);
  },
  async login(username: string, password: string): Promise<Session> {
    await wait();
    const state = readState();
    const user = state.users.find(
      (item) => item.username.toLowerCase() === username.trim().toLowerCase(),
    );
    if (!user || password !== "subchat") {
      throw new Error("Those credentials don’t match a local workspace account.");
    }
    state.session = { userId: user.id, username: user.username, signedInAt: timestamp() };
    writeState(state);
    return clone(state.session);
  },

  async logout(): Promise<void> {
    await wait();
    const state = readState();
    state.session = null;
    writeState(state);
  },

  async getSession(): Promise<Session | null> {
    await wait();
    return clone(readState().session);
  },

  async listUsers(): Promise<WorkspaceUser[]> {
    await wait();
    return clone(readState().users);
  },

  // Preview-only role enforcement. The future Rust transport must authorize this
  // operation again on the trusted LAN service; localStorage is not a security boundary.
  async addUser(requestedBy: string, input: AddUserInput): Promise<WorkspaceUser> {
    await wait();
    const state = readState();
    const requester = state.users.find((user) => user.id === requestedBy);
    if (requester?.role !== "admin") throw new Error("Administrator access required.");
    const name = input.name.trim();
    const username = input.username.trim().toLowerCase();
    if (!name || !username) throw new Error("Name and username are required.");
    if (!/^[a-z0-9._-]+$/.test(username)) {
      throw new Error("Username can only use letters, numbers, dots, dashes, and underscores.");
    }
    if (state.users.some((user) => user.username.toLowerCase() === username)) {
      throw new Error("That username is already in use.");
    }
    const initials = name
      .split(/\s+/)
      .map((part) => part[0] ?? "")
      .join("")
      .slice(0, 2)
      .toUpperCase();
    const user: WorkspaceUser = {
      id: makeId("user"),
      name,
      username,
      initials: initials || "U",
      role: input.role,
      title: input.title.trim() || "Team member",
      presence: "offline",
    };
    state.users.push(user);
    state.directMessages.push({ id: `dm-${user.id}`, userId: user.id, unread: 0 });
    const general = state.channels.find((channel) => channel.id === "general");
    if (general && !general.members.includes(user.id)) general.members.push(user.id);
    writeState(state);
    return clone(user);
  },

  async listChannels(): Promise<Channel[]> {
    await wait();
    return clone(readState().channels);
  },

  async listDirectMessages(): Promise<DirectMessage[]> {
    await wait();
    return clone(readState().directMessages);
  },

  async listFeed(): Promise<FeedData> {
    await wait();
    const state = readState();
    const viewer = state.users.find((user) => user.id === state.session?.userId);
    const mentionNames = viewer
      ? [viewer.username, viewer.name.split(" ")[0] ?? viewer.username].map((name) =>
          name.toLowerCase(),
        )
      : [];
    const mentions = state.messages
      .filter(
        (message) =>
          !message.hidden &&
          (message.body.match(/@([\w-]+)/g) ?? []).some((token) =>
            mentionNames.includes(token.slice(1).toLowerCase()),
          ),
      )
      .map((message) => ({
        id: message.id,
        conversationId: message.conversationId,
        senderId: message.senderId,
        body: message.body,
        sentAt: message.sentAt,
      }));
    return clone({
      announcement: {
        id: "announcement-gateway",
        title: "LAN gateway maintenance this Saturday",
        body: "The gateway restarts at 02:00. Messages will queue locally and sync automatically when the connection returns.",
        authorId: "u-maya",
        publishedAt: "2026-12-29T08:30:00.000Z",
        channelId: "it-ops",
      },
      mentions,
      activities: [
        ...state.notes
          .filter((note) => !note.hidden)
          .map((note): ActivityItem => ({
            id: `activity-${note.id}`,
            actorId: note.updatedBy,
            title: `Updated ${note.title}`,
            detail: `Version ${note.version} · ${note.folder} folder`,
            timestamp: note.updatedAt,
            target: "notes",
            targetId: note.id,
          })),
        ...state.blobs
          .filter((blob) => !blob.hidden)
          .map((blob): ActivityItem => ({
            id: `activity-${blob.id}`,
            actorId: blob.senderId,
            title: `Shared ${blob.name}`,
            detail: "Media & files",
            timestamp: blob.uploadedAt,
            target: "files",
            targetId: blob.id,
          })),
        ...state.messages
          .filter(
            (message) =>
              !message.hidden &&
              state.channels.some((channel) => channel.id === message.conversationId),
          )
          .map((message): ActivityItem => ({
            id: `activity-${message.id}`,
            actorId: message.senderId,
            title: `Posted in #${message.conversationId}`,
            detail: message.body || "Shared an attachment",
            timestamp: message.sentAt,
            target: "channels",
            targetId: message.conversationId,
          })),
      ].sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    });
  },

  async listMessages(conversationId?: string): Promise<ChatMessage[]> {
    await wait();
    const messages = readState().messages.filter(
      (message) => !conversationId || message.conversationId === conversationId,
    );
    return clone(messages.sort((a, b) => a.sentAt.localeCompare(b.sentAt)));
  },

  async sendMessage(
    conversationId: string,
    senderId: string,
    body: string,
    attachments: MessageAttachment[] = [],
  ): Promise<ChatMessage> {
    await wait();
    const trimmed = body.trim();
    if (!trimmed && attachments.length === 0)
      throw new Error("Write a message or attach a file first.");
    const state = readState();
    const message: ChatMessage = {
      id: makeId("message"),
      conversationId,
      senderId,
      body: trimmed,
      sentAt: timestamp(),
      status: "pending",
      hidden: false,
      attachments: clone(attachments),
      replies: [],
    };
    state.messages.push(message);
    const channel = state.channels.find((item) => item.id === conversationId);
    if (channel) channel.unread = 0;
    const dm = state.directMessages.find((item) => item.id === conversationId);
    if (dm) dm.unread = 0;
    writeState(state);
    return clone(message);
  },

  async syncMessage(id: string): Promise<ChatMessage> {
    await wait();
    const state = readState();
    const message = requireMessage(state, id);
    message.status = "synced";
    writeState(state);
    return clone(message);
  },

  async hideMessage(id: string, reason = "Hidden from my view"): Promise<void> {
    await wait();
    const state = readState();
    const message = requireMessage(state, id);
    message.hidden = true;
    message.hiddenReason = reason;
    message.hiddenAt = timestamp();
    writeState(state);
  },

  async replyToMessage(id: string, senderId: string, body: string): Promise<ChatMessage> {
    await wait();
    const trimmed = body.trim();
    if (!trimmed) throw new Error("Write a reply first.");
    const state = readState();
    const message = requireMessage(state, id);
    message.replies.push({ id: makeId("reply"), senderId, body: trimmed, sentAt: timestamp() });
    writeState(state);
    return clone(message);
  },

  async listNotes(): Promise<SharedNote[]> {
    await wait();
    return clone(readState().notes.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
  },

  async saveNote(input: SaveNoteInput): Promise<SharedNote> {
    await wait();
    const state = readState();
    const existing = input.id ? state.notes.find((note) => note.id === input.id) : undefined;
    if (existing) {
      existing.title = input.title.trim() || "Untitled note";
      existing.folder = input.folder;
      existing.content = input.content;
      existing.updatedBy = input.updatedBy;
      existing.updatedAt = timestamp();
      existing.version += 1;
      existing.hidden = false;
      delete existing.hiddenReason;
      writeState(state);
      return clone(existing);
    }
    const note: SharedNote = {
      id: makeId("note"),
      title: input.title.trim() || "Untitled note",
      folder: input.folder,
      content: input.content,
      updatedAt: timestamp(),
      updatedBy: input.updatedBy,
      version: 1,
      hidden: false,
    };
    state.notes.push(note);
    writeState(state);
    return clone(note);
  },

  async hideNote(id: string, reason = "Hidden from shared notepad"): Promise<void> {
    await wait();
    const state = readState();
    const note = state.notes.find((item) => item.id === id);
    if (!note) throw new Error("Note not found");
    note.hidden = true;
    note.hiddenReason = reason;
    note.updatedAt = timestamp();
    writeState(state);
  },

  async uploadBlob(file: File, senderId: string): Promise<MediaBlob> {
    await wait();
    const state = readState();
    const kind: FileKind = file.type.startsWith("image/")
      ? "image"
      : file.type.includes("pdf") || file.type.includes("document") || file.type.includes("sheet")
        ? "document"
        : "other";
    const blob: MediaBlob = {
      id: makeId("blob"),
      name: file.name,
      kind,
      mime: file.type || "application/octet-stream",
      size: file.size,
      senderId,
      uploadedAt: timestamp(),
      hash: `local:${makeId("hash").slice(-12)}`,
      hidden: false,
    };
    state.blobs.unshift(blob);
    writeState(state);
    return clone(blob);
  },

  async listBlobs(): Promise<MediaBlob[]> {
    await wait();
    return clone(readState().blobs.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt)));
  },

  async hideBlob(id: string, reason = "Hidden from media browser"): Promise<void> {
    await wait();
    const state = readState();
    const blob = state.blobs.find((item) => item.id === id);
    if (!blob) throw new Error("File not found");
    blob.hidden = true;
    blob.hiddenReason = reason;
    blob.uploadedAt = timestamp();
    writeState(state);
  },

  async listAuditRecords(): Promise<AuditRecord[]> {
    await wait();
    const state = readState();
    const messageRecords: AuditRecord[] = state.messages.map((message) => ({
      id: `audit-${message.id}`,
      recordId: message.id,
      type: "message",
      title: conversationTitle(state, message.conversationId),
      preview: message.body || message.attachments[0]?.name || "Attachment",
      userId: message.senderId,
      status: message.hidden ? "hidden" : "active",
      reason: message.hiddenReason ?? "Visible in conversation",
      updatedAt: message.hiddenAt ?? message.sentAt,
    }));
    const noteRecords: AuditRecord[] = state.notes.map((note) => ({
      id: `audit-${note.id}`,
      recordId: note.id,
      type: "note",
      title: note.title,
      preview: `${note.folder} · Version ${note.version}`,
      userId: note.updatedBy,
      status: note.hidden ? "hidden" : "active",
      reason: note.hiddenReason ?? "Visible in shared notepad",
      updatedAt: note.updatedAt,
    }));
    const mediaRecords: AuditRecord[] = state.blobs.map((blob) => ({
      id: `audit-${blob.id}`,
      recordId: blob.id,
      type: "media",
      title: blob.name,
      preview: `${blob.kind} · ${blob.mime}`,
      userId: blob.senderId,
      status: blob.hidden ? "hidden" : "active",
      reason: blob.hiddenReason ?? "Visible in media browser",
      updatedAt: blob.uploadedAt,
    }));
    return clone(
      [...messageRecords, ...noteRecords, ...mediaRecords].sort((a, b) => {
        if (a.status !== b.status) return a.status === "hidden" ? -1 : 1;
        return b.updatedAt.localeCompare(a.updatedAt);
      }),
    );
  },

  async restoreRecord(type: AuditRecordType, recordId: string): Promise<void> {
    await wait();
    const state = readState();
    if (type === "message") {
      const message = requireMessage(state, recordId);
      message.hidden = false;
      delete message.hiddenReason;
      delete message.hiddenAt;
    } else if (type === "note") {
      const note = state.notes.find((item) => item.id === recordId);
      if (!note) throw new Error("Note not found");
      note.hidden = false;
      delete note.hiddenReason;
      note.updatedAt = timestamp();
    } else {
      const blob = state.blobs.find((item) => item.id === recordId);
      if (!blob) throw new Error("File not found");
      blob.hidden = false;
      delete blob.hiddenReason;
      blob.uploadedAt = timestamp();
    }
    writeState(state);
  },

  async getSettings(): Promise<WorkspaceSettings> {
    await wait();
    return clone(readState().settings);
  },

  async saveSettings(settings: WorkspaceSettings): Promise<WorkspaceSettings> {
    await wait();
    const state = readState();
    state.settings = clone(settings);
    writeState(state);
    return clone(state.settings);
  },

  async resetWorkspace(): Promise<void> {
    await wait();
    writeState(seedState());
  },
};

export type SubchatClient = typeof subchatClient;

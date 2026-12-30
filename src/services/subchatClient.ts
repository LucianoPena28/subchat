/**
 * SubChat's local-first client.
 *
 * Every function is async and returns plain data so a future Rust/LAN transport can
 * replace this module without changing the UI. Preview data lives in localStorage;
 * no network, cloud account, database, or server function is used.
 */
import { KGIS_ROSTER } from "@/data/kgisRoster";
import {
  buyMonopolyProperty,
  createMonopolyGame,
  createPlayer,
  endMonopolyTurn,
  rollMonopolyDice,
  runMonopolyBotTurn,
  type GameOutcome,
  type MonopolyGame,
  type MonopolyPlayer,
} from "./monopoly";

export { MONOPOLY_SPACES } from "./monopoly";
export type {
  GameEvent,
  MonopolyGame,
  MonopolyPhase,
  MonopolyPlayer,
  MonopolySpace,
  PlayerTone,
  PropertyState,
} from "./monopoly";

export type Presence = "online" | "away" | "offline";
export type AccountStatus = "active" | "suspended";
export type ViewId = "home" | "channels" | "dms" | "games" | "notes" | "files" | "audit" | "settings";
export type FileKind = "image" | "document" | "other";
export type ThemeMode = "light" | "dark" | "system";
export type AccentName = "indigo" | "emerald" | "amber" | "rose" | "slate";
export type MessageDensity = "comfortable" | "compact";
export type AuditRecordType = "message" | "note" | "media";
export type BackgroundStyle = "none" | "aurora" | "waves" | "grid";
export type SettingsSection = "profile" | "appearance" | "notifications" | "about";
export type ConversationKind = "direct" | "group" | "game";

export interface WorkspaceTeam {
  id: string;
  name: string;
  channelIds: string[];
}

export const KGIS_TEAMS: WorkspaceTeam[] = [
  { id: "cit", name: "CIT", channelIds: ["cit"] },
  { id: "tib", name: "TIB", channelIds: ["tib"] },
];

export interface WorkspaceUser {
  id: string;
  employeeId: string;
  name: string;
  username: string;
  initials: string;
  role: "admin" | "member";
  teamId: "admins" | "cit" | "tib";
  title: string;
  presence: Presence;
  accountStatus: AccountStatus;
  bio: string;
  hobbies: string[];
  birthDate: string;
  favoriteColor: string;
  location: string;
  lastActiveAt: string;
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
  kind: ConversationKind;
  userId: string;
  name: string | null;
  memberIds: string[];
  createdBy: string;
  createdAt: string;
  gameLobbyId: string | null;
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
  kind: "chat" | "activity" | "game";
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
  teamId?: WorkspaceUser["teamId"];
  employeeId?: string;
  bio?: string;
  hobbies?: string[];
  birthDate?: string;
  favoriteColor?: string;
  location?: string;
}

export type UpdateUserInput = Partial<AddUserInput> & {
  accountStatus?: AccountStatus;
  presence?: Presence;
};

export interface ProfileInput {
  bio: string;
  hobbies: string[];
  birthDate: string;
  favoriteColor: string;
  location: string;
}

export interface LoginActivity {
  id: string;
  userId: string;
  timestamp: string;
  status: "success" | "blocked";
  device: string;
  ipAddress: string;
  detail: string;
}

export interface UserActivity {
  id: string;
  actorId: string;
  type: "message" | "note" | "file" | "login" | "profile" | "user" | "game" | "conversation";
  description: string;
  metadata: string;
  timestamp: string;
}

export interface GameLobby {
  id: string;
  name: string;
  hostId: string;
  conversationId: string;
  status: "open" | "playing" | "closed";
  maxPlayers: number;
  createdAt: string;
  players: MonopolyPlayer[];
  game: MonopolyGame | null;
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
  loginActivity: LoginActivity[];
  activity: UserActivity[];
  gameLobbies: GameLobby[];
}

const STORAGE_KEY = "subchat.workspace.v2";
const MOCK_LATENCY = 60;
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
const at = (minutes: number) => new Date(Date.parse("2026-12-30T09:00:00.000Z") + minutes * 60000).toISOString();

function usernameFor(name: string, team: string) {
  const normalized = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, "");
  const parts = normalized.split(/\s+/).filter(Boolean);
  const first = parts[0] ?? "user";
  if (team === "admins") return first;
  return `${first}.${parts[parts.length - 1] ?? "member"}`;
}

function initialsFor(name: string) {
  return (
    name
      .split(/\s+/)
      .map((part) => part[0] ?? "")
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U"
  );
}

function seedState(): WorkspaceState {
  const users: WorkspaceUser[] = KGIS_ROSTER.map((entry, index) => ({
    id: `u-${entry.employeeId.toLowerCase()}`,
    employeeId: entry.employeeId,
    name: entry.name,
    username: usernameFor(entry.name, entry.team),
    initials: initialsFor(entry.name),
    role: entry.team === "admins" ? "admin" : "member",
    teamId: entry.team,
    title: entry.team === "admins" ? "KGIS administrator" : `${entry.team.toUpperCase()} team member`,
    presence: entry.team === "admins" ? "online" : index % 7 === 0 ? "offline" : index % 5 === 0 ? "away" : "online",
    accountStatus: "active",
    bio: `${entry.team === "admins" ? "KGIS administrator" : `${entry.team.toUpperCase()} teammate`} collaborating through SubChat.`,
    hobbies: [],
    birthDate: "",
    favoriteColor: "",
    location: "KGIS · Local workspace",
    lastActiveAt: at(index),
  }));
  const admin = users.find((user) => user.role === "admin");
  if (!admin) throw new Error("KGIS roster needs an administrator");
  const otherAdmin = users.find((user) => user.role === "admin" && user.id !== admin.id) ?? admin;
  const cit = users.filter((user) => user.teamId === "cit");
  const tib = users.filter((user) => user.teamId === "tib");
  const teamMembers = (team: "cit" | "tib") => [
    ...users.filter((user) => user.role === "admin" || user.teamId === team).map((user) => user.id),
  ];
  const channels: Channel[] = [
    { id: "general", name: "general", description: "Company-wide updates and everyday coordination", unread: 3, members: users.map((user) => user.id) },
    { id: "cit", name: "cit-general", description: "CIT team conversations and coordination", unread: 2, members: teamMembers("cit") },
    { id: "tib", name: "tib-general", description: "TIB team conversations and coordination", unread: 1, members: teamMembers("tib") },
    { id: "projects", name: "projects", description: "Cross-team project plans and launch updates", unread: 0, members: [...users.filter((user) => user.role === "admin"), ...cit.slice(0, 3), ...tib.slice(0, 3)].map((user) => user.id) },
  ];

  const directMessages: DirectMessage[] = [otherAdmin, cit[0], cit[1], tib[0], tib[1], cit[2]]
    .filter((user): user is WorkspaceUser => Boolean(user))
    .map((user, index) => ({
      id: `dm-${admin.id}-${user.id}`,
      kind: "direct",
      userId: user.id,
      name: null,
      memberIds: [admin.id, user.id],
      createdBy: admin.id,
      createdAt: at(-index),
      gameLobbyId: null,
      unread: index === 0 ? 2 : 0,
    }));

  const message = (
    id: string,
    conversationId: string,
    senderId: string,
    body: string,
    minute: number,
    hidden = false,
    kind: ChatMessage["kind"] = "chat",
  ): ChatMessage => ({
    id,
    conversationId,
    senderId,
    body,
    sentAt: at(minute),
    status: "synced",
    hidden,
    ...(hidden ? { hiddenReason: "Superseded during workspace review", hiddenAt: at(minute + 2) } : {}),
    attachments: [],
    replies: [],
    kind,
  });
  const cit0 = cit[0] ?? admin;
  const cit1 = cit[1] ?? admin;
  const cit2 = cit[2] ?? admin;
  const tib0 = tib[0] ?? admin;
  const tib1 = tib[1] ?? admin;
  const messages: ChatMessage[] = [
    message("m-general-1", "general", cit0.id, "Morning, KGIS. The CIT workstation checklist is ready for review in the shared notepad.", 0),
    message("m-general-2", "general", tib0.id, "TIB has completed the first inventory pass. I added the remaining questions to #projects.", 6),
    message("m-general-3", "general", admin.id, "Thanks, everyone. @luciano will keep the release notes updated as the checks come in.", 12),
    message("m-general-4", "general", cit1.id, "The two devices on the east side are back online. Signal and sync both look healthy.", 19),
    message("m-general-hidden", "general", tib1.id, "Use the previous gateway instructions until further notice.", -80, true),
    message("m-cit-1", "cit", cit0.id, "CIT morning check: please confirm your assigned device count before 10:30.", 4),
    message("m-cit-2", "cit", cit1.id, "Confirmed. I have eight devices checked and one waiting for a replacement cable.", 10),
    message("m-cit-3", "cit", cit2.id, "I can take the remaining device after the project sync.", 15),
    message("m-cit-4", "cit", admin.id, "Great. Keep the notes in this channel so the handoff is easy to review.", 22),
    message("m-tib-1", "tib", tib0.id, "TIB inventory is ready. The updated sheet is in Media & files.", 8),
    message("m-tib-2", "tib", tib1.id, "I reviewed the first section and left two comments in the shared note.", 14),
    message("m-tib-3", "tib", otherAdmin.id, "Thanks. I will review the open items during the afternoon admin pass.", 20),
    message("m-projects-1", "projects", admin.id, "January rollout decisions are due Friday. Please add blockers here rather than in separate threads.", 26),
    message("m-projects-2", "projects", tib0.id, "The inventory dependency is resolved. We are ready for the next review.", 34),
    message("m-projects-3", "projects", cit0.id, "CIT is ready as well. I attached the preflight checklist to the channel.", 41),
    message("m-dm-admin-1", directMessages[0]?.id ?? "dm-admin", otherAdmin.id, "Could you review the new user activity section when you have a minute?", 30),
    message("m-dm-admin-2", directMessages[0]?.id ?? "dm-admin", admin.id, "Yes. I will check the message history and login review together.", 33),
    message("m-dm-cit-1", directMessages[1]?.id ?? "dm-cit", cit0.id, "The CIT checklist is updated. Let me know if you need a second pair of eyes.", 37),
    message("m-dm-cit-2", directMessages[1]?.id ?? "dm-cit", admin.id, "Thanks — I will look after the admin review.", 40),
    message("m-dm-tib-1", directMessages[3]?.id ?? "dm-tib", tib0.id, "The TIB handoff is ready for your review.", 44),
    message("m-dm-tib-2", directMessages[3]?.id ?? "dm-tib", admin.id, "Received. I will follow up in the team channel.", 47),
  ];

  const notes: SharedNote[] = [
    { id: "note-runbook", title: "KGIS operations runbook", folder: "Operations", version: 12, updatedBy: cit0.id, updatedAt: at(32), hidden: false, content: "# Daily operations\n\n## Morning checks\n- Confirm the LAN gateway is reachable\n- Review overnight sync warnings\n- Check backup completion in the admin console\n\n## Escalation\nFor network-wide issues, message **#general** and include the affected device names.\n\n> Keep local copies of diagnostics before restarting a gateway." },
    { id: "note-rollout", title: "January rollout checklist", folder: "Projects", version: 8, updatedBy: admin.id, updatedAt: at(28), hidden: false, content: "# January rollout\n\n- [x] Confirm device inventory\n- [x] Prepare rollback images\n- [ ] Complete east-side workstation tests\n- [ ] Publish final release notes\n\n## Owners\n**CIT:** Workstation checks\n**TIB:** Inventory review\n**Admins:** Release coordination" },
    { id: "note-meeting", title: "KGIS project sync", folder: "Meetings", version: 3, updatedBy: otherAdmin.id, updatedAt: at(20), hidden: false, content: "# Project sync\n\n**Time:** 14:30–15:00\n\n## Agenda\n1. CIT workstation results\n2. TIB inventory readiness\n3. January launch decisions\n\n## Parking lot\n- Shared storage retention policy" },
    { id: "note-inventory", title: "Hardware inventory notes", folder: "Operations", version: 5, updatedBy: tib0.id, updatedAt: at(-20), hidden: false, content: "# Hardware inventory\n\nSix replacement laptops are labelled **WS-041** through **WS-046**.\n\n- Two devices need updated docking firmware\n- Spare power supplies are in cabinet B\n- Asset labels are already registered" },
    { id: "note-hidden", title: "Old VPN instructions", folder: "Operations", version: 2, updatedBy: cit1.id, updatedAt: at(-200), hidden: true, hiddenReason: "Superseded by KGIS operations runbook", content: "# Legacy VPN\n\nThese instructions are no longer in use." },
  ];
  const blobs: MediaBlob[] = [
    { id: "blob-topology", name: "studio-network.svg", kind: "image", mime: "image/svg+xml", size: 182000, senderId: cit0.id, uploadedAt: at(7), hash: "sha256:7f3a…c21e", hidden: false, previewUrl: "/media/studio-network.svg" },
    { id: "blob-brief", name: "january-rollout-brief.pdf", kind: "document", mime: "application/pdf", size: 1240000, senderId: admin.id, uploadedAt: at(27), hash: "sha256:92bd…a804", hidden: false },
    { id: "blob-office", name: "office-refresh.svg", kind: "image", mime: "image/svg+xml", size: 214000, senderId: tib0.id, uploadedAt: at(-40), hash: "sha256:0a42…fd90", hidden: false, previewUrl: "/media/office-refresh.svg" },
    { id: "blob-budget", name: "device-budget-2027.xlsx", kind: "document", mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", size: 486000, senderId: otherAdmin.id, uploadedAt: at(-70), hash: "sha256:bb10…8e33", hidden: false },
    { id: "blob-log", name: "gateway-diagnostics.log", kind: "other", mime: "text/plain", size: 84000, senderId: cit1.id, uploadedAt: at(5), hash: "sha256:4c99…11af", hidden: false },
    { id: "blob-checklist", name: "workstation-preflight.pdf", kind: "document", mime: "application/pdf", size: 248000, senderId: cit0.id, uploadedAt: at(9), hash: "sha256:1de4…72bc", hidden: false },
    { id: "blob-hidden", name: "legacy-vpn-config.pdf", kind: "document", mime: "application/pdf", size: 318000, senderId: tib1.id, uploadedAt: at(-180), hash: "sha256:aa01…c9d2", hidden: true, hiddenReason: "Superseded configuration" },
  ];

  const gameLobbyId = "lobby-lunch-monopoly";
  const gameConversationId = `dm-game-${gameLobbyId}`;
  const gamePlayers = [
    createPlayer(`player-${admin.id}`, admin.name, admin.id, false, 0),
    createPlayer(`player-${cit0.id}`, cit0.name, cit0.id, false, 1),
    createPlayer("bot-captain", "Captain Bot", null, true, 2),
  ];
  directMessages.push({
    id: gameConversationId,
    kind: "game",
    userId: admin.id,
    name: "Lunch break Monopoly",
    memberIds: [admin.id, cit0.id],
    createdBy: admin.id,
    createdAt: at(48),
    gameLobbyId,
    unread: 0,
  });
  messages.push(message("m-game-lobby", gameConversationId, admin.id, "Game lobby created. Add a teammate or bot, then start when everyone is ready.", 48, false, "game"));
  const gameLobbies: GameLobby[] = [{ id: gameLobbyId, name: "Lunch break Monopoly", hostId: admin.id, conversationId: gameConversationId, status: "open", maxPlayers: 6, createdAt: at(48), players: gamePlayers, game: null }];

  const loginActivity: LoginActivity[] = users.slice(0, 14).map((user, index) => ({
    id: `login-seed-${index}`,
    userId: user.id,
    timestamp: at(-index * 11),
    status: index === 5 ? "blocked" : "success",
    device: index % 2 === 0 ? "Desktop · WebView2" : "Desktop · Browser preview",
    ipAddress: `192.168.10.${20 + index}`,
    detail: index === 5 ? "Simulated blocked sign-in" : "Simulated local sign-in",
  }));
  const activity: UserActivity[] = messages.slice(0, 12).map((item, index) => ({
    id: `activity-seed-${index}`,
    actorId: item.senderId,
    type: "message",
    description: `Posted in ${item.conversationId}`,
    metadata: item.body,
    timestamp: item.sentAt,
  }));

  return {
    session: null,
    users,
    channels,
    directMessages,
    messages,
    notes,
    blobs,
    settings: { background: "aurora", motion: true, theme: "light", accent: "indigo", density: "comfortable", notifications: true, syncSounds: false },
    loginActivity,
    activity,
    gameLobbies,
  };
}

function upgradeWorkspace(state: WorkspaceState): WorkspaceState {
  state.settings.background ??= "aurora";
  state.settings.motion ??= true;
  state.loginActivity ??= [];
  state.activity ??= [];
  state.gameLobbies ??= [];
  for (const user of state.users) {
    user.employeeId ??= "";
    user.teamId ??= user.role === "admin" ? "admins" : "cit";
    user.accountStatus ??= "active";
    user.bio ??= "";
    user.hobbies ??= [];
    user.birthDate ??= "";
    user.favoriteColor ??= "";
    user.location ??= "KGIS · Local workspace";
    user.lastActiveAt ??= timestamp();
  }
  for (const dm of state.directMessages) {
    dm.kind ??= "direct";
    dm.name ??= null;
    dm.memberIds ??= [dm.userId];
    dm.createdBy ??= dm.userId;
    dm.createdAt ??= timestamp();
    dm.gameLobbyId ??= null;
  }
  for (const message of state.messages) message.kind ??= "chat";
  for (const team of KGIS_TEAMS) {
    if (!state.channels.some((channel) => channel.id === team.id)) {
      state.channels.push({ id: team.id, name: `${team.id}-general`, description: `${team.name} team conversations and coordination`, unread: 0, members: state.users.filter((user) => user.role === "admin" || user.teamId === team.id).map((user) => user.id) });
    }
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

function requireUser(state: WorkspaceState, id: string) {
  const user = state.users.find((item) => item.id === id);
  if (!user) throw new Error("User not found");
  return user;
}
function requireAdmin(state: WorkspaceState, id: string) {
  const user = requireUser(state, id);
  if (user.role !== "admin") throw new Error("Administrator access required.");
  return user;
}
function requireMessage(state: WorkspaceState, id: string) {
  const message = state.messages.find((item) => item.id === id);
  if (!message) throw new Error("Message not found");
  return message;
}
function requireLobby(state: WorkspaceState, id: string) {
  const lobby = state.gameLobbies.find((item) => item.id === id);
  if (!lobby) throw new Error("Game lobby not found");
  return lobby;
}
function recordActivity(state: WorkspaceState, actorId: string, type: UserActivity["type"], description: string, metadata = "") {
  state.activity.unshift({ id: makeId("activity"), actorId, type, description, metadata, timestamp: timestamp() });
  state.activity = state.activity.slice(0, 250);
}
function conversationTitle(state: WorkspaceState, conversationId: string) {
  const channel = state.channels.find((item) => item.id === conversationId);
  if (channel) return `#${channel.name}`;
  const dm = state.directMessages.find((item) => item.id === conversationId);
  if (dm?.name) return dm.name;
  const user = state.users.find((item) => item.id === dm?.userId);
  return user?.name ?? "Direct message";
}
function presentDm(state: WorkspaceState, dm: DirectMessage): DirectMessage {
  const viewerId = state.session?.userId;
  if (dm.kind !== "direct" || !viewerId) return clone(dm);
  return { ...clone(dm), userId: dm.memberIds.find((id) => id !== viewerId) ?? dm.userId };
}
function appendGameMessage(state: WorkspaceState, lobby: GameLobby, actorId: string, body: string) {
  state.messages.push({ id: makeId("message"), conversationId: lobby.conversationId, senderId: actorId, body, sentAt: timestamp(), status: "synced", hidden: false, attachments: [], replies: [], kind: "game" });
  recordActivity(state, actorId, "game", `${lobby.name}: ${body}`, lobby.id);
}
function applyGameOutcome(state: WorkspaceState, lobby: GameLobby, outcome: GameOutcome, actorId: string) {
  lobby.game = outcome.game;
  const body = outcome.events.map((event) => event.text).join(" ");
  if (body) appendGameMessage(state, lobby, actorId, body);
}

export const subchatClient = {
  async listTeams(): Promise<WorkspaceTeam[]> {
    await wait();
    return clone(KGIS_TEAMS);
  },

  async login(username: string, password: string): Promise<Session> {
    await wait();
    const state = readState();
    const user = state.users.find((item) => item.username.toLowerCase() === username.trim().toLowerCase());
    if (!user || !password.trim()) throw new Error("Enter a workspace username and password.");
    if (user.accountStatus === "suspended") throw new Error("This local account is suspended. Ask an administrator to reactivate it.");
    // Preview sign-in deliberately stores no passwords or credentials for roster users.
    state.session = { userId: user.id, username: user.username, signedInAt: timestamp() };
    user.presence = "online";
    user.lastActiveAt = timestamp();
    state.loginActivity.unshift({ id: makeId("login"), userId: user.id, timestamp: timestamp(), status: "success", device: "Desktop · Local preview", ipAddress: "192.168.10.10", detail: "Local preview sign-in" });
    recordActivity(state, user.id, "login", "Signed in to the local workspace", user.username);
    writeState(state);
    return clone(state.session);
  },

  async logout(): Promise<void> {
    await wait();
    const state = readState();
    if (state.session) {
      const user = state.users.find((item) => item.id === state.session?.userId);
      if (user) user.presence = "offline";
    }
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
    requireAdmin(state, requestedBy);
    const name = input.name.trim();
    const username = input.username.trim().toLowerCase();
    if (!name || !username) throw new Error("Name and username are required.");
    if (!/^[a-z0-9._-]+$/.test(username)) throw new Error("Username can only use letters, numbers, dots, dashes, and underscores.");
    if (state.users.some((user) => user.username.toLowerCase() === username)) throw new Error("That username is already in use.");
    const user: WorkspaceUser = {
      id: makeId("user"),
      employeeId: input.employeeId?.trim() ?? "",
      name,
      username,
      initials: initialsFor(name),
      role: input.role,
      teamId: input.teamId ?? "cit",
      title: input.title.trim() || "Team member",
      presence: "offline",
      accountStatus: "active",
      bio: input.bio?.trim() ?? "",
      hobbies: clone(input.hobbies ?? []),
      birthDate: input.birthDate ?? "",
      favoriteColor: input.favoriteColor?.trim() ?? "",
      location: input.location?.trim() ?? "KGIS · Local workspace",
      lastActiveAt: timestamp(),
    };
    state.users.push(user);
    state.directMessages.push({ id: `dm-${requestedBy}-${user.id}`, kind: "direct", userId: user.id, name: null, memberIds: [requestedBy, user.id], createdBy: requestedBy, createdAt: timestamp(), gameLobbyId: null, unread: 0 });
    for (const channel of state.channels) {
      if (channel.id === "general" || channel.id === user.teamId) {
        if (!channel.members.includes(user.id)) channel.members.push(user.id);
      }
    }
    recordActivity(state, requestedBy, "user", `Added ${user.name} to the workspace`, user.username);
    writeState(state);
    return clone(user);
  },

  async updateUser(requestedBy: string, userId: string, input: UpdateUserInput): Promise<WorkspaceUser> {
    await wait();
    const state = readState();
    requireAdmin(state, requestedBy);
    const user = requireUser(state, userId);
    if (input.username !== undefined) {
      const username = input.username.trim().toLowerCase();
      if (!/^[a-z0-9._-]+$/.test(username)) throw new Error("Username can only use letters, numbers, dots, dashes, and underscores.");
      if (state.users.some((item) => item.id !== userId && item.username.toLowerCase() === username)) throw new Error("That username is already in use.");
      user.username = username;
    }
    if (input.name !== undefined) {
      user.name = input.name.trim() || user.name;
      user.initials = initialsFor(user.name);
    }
    if (input.title !== undefined) user.title = input.title.trim() || "Team member";
    if (input.role !== undefined) user.role = input.role;
    if (input.teamId !== undefined) user.teamId = input.teamId;
    if (input.employeeId !== undefined) user.employeeId = input.employeeId.trim();
    if (input.bio !== undefined) user.bio = input.bio;
    if (input.hobbies !== undefined) user.hobbies = clone(input.hobbies);
    if (input.birthDate !== undefined) user.birthDate = input.birthDate;
    if (input.favoriteColor !== undefined) user.favoriteColor = input.favoriteColor;
    if (input.location !== undefined) user.location = input.location;
    if (input.accountStatus !== undefined) user.accountStatus = input.accountStatus;
    if (input.presence !== undefined) user.presence = input.presence;
    user.lastActiveAt = timestamp();
    for (const channel of state.channels) {
      const shouldBelong = channel.id === "general" || channel.id === user.teamId || channel.id === "projects";
      if (shouldBelong && !channel.members.includes(user.id)) channel.members.push(user.id);
    }
    recordActivity(state, requestedBy, "user", `Updated ${user.name}`, `Role: ${user.role} · Team: ${user.teamId.toUpperCase()} · ${user.accountStatus}`);
    writeState(state);
    return clone(user);
  },

  async updateProfile(userId: string, input: ProfileInput): Promise<WorkspaceUser> {
    await wait();
    const state = readState();
    const user = requireUser(state, userId);
    user.bio = input.bio.trim();
    user.hobbies = clone(input.hobbies);
    user.birthDate = input.birthDate;
    user.favoriteColor = input.favoriteColor.trim();
    user.location = input.location.trim();
    user.lastActiveAt = timestamp();
    recordActivity(state, userId, "profile", "Updated their profile", `${user.hobbies.length} hobbies · ${user.favoriteColor || "No favorite color"}`);
    writeState(state);
    return clone(user);
  },

  async listChannels(): Promise<Channel[]> {
    await wait();
    return clone(readState().channels);
  },

  async listDirectMessages(): Promise<DirectMessage[]> {
    await wait();
    const state = readState();
    const viewerId = state.session?.userId;
    return clone(state.directMessages.filter((dm) => !viewerId || dm.memberIds.includes(viewerId)).map((dm) => presentDm(state, dm)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  },

  async createDirectMessage(creatorId: string, otherUserId: string): Promise<DirectMessage> {
    await wait();
    const state = readState();
    requireUser(state, creatorId);
    requireUser(state, otherUserId);
    if (creatorId === otherUserId) throw new Error("Choose a teammate for a direct message.");
    const existing = state.directMessages.find((dm) => dm.kind === "direct" && dm.memberIds.length === 2 && dm.memberIds.includes(creatorId) && dm.memberIds.includes(otherUserId));
    if (existing) return presentDm(state, existing);
    const dm: DirectMessage = { id: makeId("dm"), kind: "direct", userId: otherUserId, name: null, memberIds: [creatorId, otherUserId], createdBy: creatorId, createdAt: timestamp(), gameLobbyId: null, unread: 0 };
    state.directMessages.push(dm);
    recordActivity(state, creatorId, "conversation", "Started a direct message", otherUserId);
    writeState(state);
    return presentDm(state, dm);
  },

  async createGroupConversation(creatorId: string, name: string, memberIds: string[]): Promise<DirectMessage> {
    await wait();
    const state = readState();
    requireUser(state, creatorId);
    const invited = Array.from(new Set(memberIds.filter((id) => id !== creatorId)));
    if (invited.length < 2) throw new Error("Choose at least two teammates for a group chat.");
    invited.forEach((id) => requireUser(state, id));
    const dm: DirectMessage = { id: makeId("dm-group"), kind: "group", userId: creatorId, name: name.trim() || "KGIS group chat", memberIds: [creatorId, ...invited], createdBy: creatorId, createdAt: timestamp(), gameLobbyId: null, unread: 0 };
    state.directMessages.push(dm);
    state.messages.push({ id: makeId("message"), conversationId: dm.id, senderId: creatorId, body: `Group chat created with ${invited.length + 1} members.`, sentAt: timestamp(), status: "synced", hidden: false, attachments: [], replies: [], kind: "activity" });
    recordActivity(state, creatorId, "conversation", `Created group chat ${dm.name ?? ""}`, `${invited.length + 1} members`);
    writeState(state);
    return clone(dm);
  },

  async listFeed(): Promise<FeedData> {
    await wait();
    const state = readState();
    const viewer = state.users.find((user) => user.id === state.session?.userId);
    const mentionNames = viewer ? [viewer.username, viewer.name.split(" ")[0] ?? viewer.username].map((name) => name.toLowerCase()) : [];
    const mentions = state.messages.filter((message) => !message.hidden && (message.body.match(/@([\w-]+)/g) ?? []).some((token) => mentionNames.includes(token.slice(1).toLowerCase()))).map((message) => ({ id: message.id, conversationId: message.conversationId, senderId: message.senderId, body: message.body, sentAt: message.sentAt }));
    const admin = state.users.find((user) => user.role === "admin");
    return clone({
      announcement: { id: "announcement-gateway", title: "KGIS LAN maintenance this Saturday", body: "The gateway restarts at 02:00. Messages will queue locally and sync automatically when the connection returns.", authorId: admin?.id ?? state.users[0]?.id ?? "", publishedAt: at(-10), channelId: "general" },
      mentions,
      activities: [
        ...state.notes.filter((note) => !note.hidden).map((note): ActivityItem => ({ id: `activity-${note.id}`, actorId: note.updatedBy, title: `Updated ${note.title}`, detail: `Version ${note.version} · ${note.folder} folder`, timestamp: note.updatedAt, target: "notes", targetId: note.id })),
        ...state.blobs.filter((blob) => !blob.hidden).map((blob): ActivityItem => ({ id: `activity-${blob.id}`, actorId: blob.senderId, title: `Shared ${blob.name}`, detail: "Media & files", timestamp: blob.uploadedAt, target: "files", targetId: blob.id })),
        ...state.messages.filter((message) => !message.hidden && state.channels.some((channel) => channel.id === message.conversationId)).map((message): ActivityItem => ({ id: `activity-${message.id}`, actorId: message.senderId, title: `Posted in #${message.conversationId}`, detail: message.body || "Shared an attachment", timestamp: message.sentAt, target: "channels", targetId: message.conversationId })),
      ].sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    });
  },

  async listMessages(conversationId?: string): Promise<ChatMessage[]> {
    await wait();
    const messages = readState().messages.filter((message) => !conversationId || message.conversationId === conversationId);
    return clone(messages.sort((a, b) => a.sentAt.localeCompare(b.sentAt)));
  },

  async sendMessage(conversationId: string, senderId: string, body: string, attachments: MessageAttachment[] = []): Promise<ChatMessage> {
    await wait();
    const trimmed = body.trim();
    if (!trimmed && attachments.length === 0) throw new Error("Write a message or attach a file first.");
    const state = readState();
    requireUser(state, senderId);
    const channel = state.channels.find((item) => item.id === conversationId);
    const dm = state.directMessages.find((item) => item.id === conversationId);
    if (!channel && !dm) throw new Error("Choose a conversation first.");
    if (dm && !dm.memberIds.includes(senderId)) throw new Error("You are not a member of this conversation.");
    const message: ChatMessage = { id: makeId("message"), conversationId, senderId, body: trimmed, sentAt: timestamp(), status: "pending", hidden: false, attachments: clone(attachments), replies: [], kind: "chat" };
    state.messages.push(message);
    if (channel) channel.unread = 0;
    if (dm) dm.unread = 0;
    recordActivity(state, senderId, "message", `Posted in ${conversationTitle(state, conversationId)}`, trimmed || attachments[0]?.name || "Attachment");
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
    recordActivity(state, message.senderId, "message", "A message was hidden", reason);
    writeState(state);
  },

  async replyToMessage(id: string, senderId: string, body: string): Promise<ChatMessage> {
    await wait();
    const trimmed = body.trim();
    if (!trimmed) throw new Error("Write a reply first.");
    const state = readState();
    const message = requireMessage(state, id);
    message.replies.push({ id: makeId("reply"), senderId, body: trimmed, sentAt: timestamp() });
    recordActivity(state, senderId, "message", "Replied in a thread", trimmed);
    writeState(state);
    return clone(message);
  },

  async listNotes(): Promise<SharedNote[]> {
    await wait();
    return clone(readState().notes.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
  },

  async saveNote(input: { id: string | null; title: string; folder: string; content: string; updatedBy: string }): Promise<SharedNote> {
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
      recordActivity(state, input.updatedBy, "note", `Updated ${existing.title}`, `Version ${existing.version}`);
      writeState(state);
      return clone(existing);
    }
    const note: SharedNote = { id: makeId("note"), title: input.title.trim() || "Untitled note", folder: input.folder, content: input.content, updatedAt: timestamp(), updatedBy: input.updatedBy, version: 1, hidden: false };
    state.notes.push(note);
    recordActivity(state, input.updatedBy, "note", `Created ${note.title}`, note.folder);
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
    const kind: FileKind = file.type.startsWith("image/") ? "image" : file.type.includes("pdf") || file.type.includes("document") || file.type.includes("sheet") ? "document" : "other";
    const blob: MediaBlob = { id: makeId("blob"), name: file.name, kind, mime: file.type || "application/octet-stream", size: file.size, senderId, uploadedAt: timestamp(), hash: `local:${makeId("hash").slice(-12)}`, hidden: false };
    state.blobs.unshift(blob);
    recordActivity(state, senderId, "file", `Shared ${file.name}`, `${kind} · ${file.size} bytes`);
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
    const messageRecords: AuditRecord[] = state.messages.map((message) => ({ id: `audit-${message.id}`, recordId: message.id, type: "message", title: conversationTitle(state, message.conversationId), preview: message.body || message.attachments[0]?.name || "Attachment", userId: message.senderId, status: message.hidden ? "hidden" : "active", reason: message.hiddenReason ?? "Visible in conversation", updatedAt: message.hiddenAt ?? message.sentAt }));
    const noteRecords: AuditRecord[] = state.notes.map((note) => ({ id: `audit-${note.id}`, recordId: note.id, type: "note", title: note.title, preview: `${note.folder} · Version ${note.version}`, userId: note.updatedBy, status: note.hidden ? "hidden" : "active", reason: note.hiddenReason ?? "Visible in shared notepad", updatedAt: note.updatedAt }));
    const mediaRecords: AuditRecord[] = state.blobs.map((blob) => ({ id: `audit-${blob.id}`, recordId: blob.id, type: "media", title: blob.name, preview: `${blob.kind} · ${blob.mime}`, userId: blob.senderId, status: blob.hidden ? "hidden" : "active", reason: blob.hiddenReason ?? "Visible in media browser", updatedAt: blob.uploadedAt }));
    return clone([...messageRecords, ...noteRecords, ...mediaRecords].sort((a, b) => a.status !== b.status ? (a.status === "hidden" ? -1 : 1) : b.updatedAt.localeCompare(a.updatedAt)));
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

  async listLoginActivity(): Promise<LoginActivity[]> {
    await wait();
    return clone(readState().loginActivity.sort((a, b) => b.timestamp.localeCompare(a.timestamp)));
  },

  async listUserActivity(): Promise<UserActivity[]> {
    await wait();
    return clone(readState().activity.sort((a, b) => b.timestamp.localeCompare(a.timestamp)));
  },

  async listGameLobbies(): Promise<GameLobby[]> {
    await wait();
    return clone(readState().gameLobbies.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
  },

  async createGameLobby(hostId: string, name: string, memberIds: string[], botCount: number): Promise<GameLobby> {
    await wait();
    const state = readState();
    requireUser(state, hostId);
    const invited = Array.from(new Set(memberIds.filter((id) => id !== hostId))).slice(0, 5);
    invited.forEach((id) => requireUser(state, id));
    const players = [createPlayer(`player-${hostId}`, requireUser(state, hostId).name, hostId, false, 0)];
    invited.forEach((id, index) => {
      const user = requireUser(state, id);
      players.push(createPlayer(`player-${id}`, user.name, id, false, index + 1));
    });
    const bots = Math.max(0, Math.min(3, Math.floor(botCount)));
    for (let index = 0; index < bots && players.length < 6; index += 1) {
      players.push(createPlayer(makeId("bot"), `Bot ${index + 1}`, null, true, players.length));
    }
    if (players.length < 2) throw new Error("Add a teammate or at least one bot to start a lobby.");
    const id = makeId("lobby");
    const conversationId = `dm-game-${id}`;
    const lobby: GameLobby = { id, name: name.trim() || "KGIS Monopoly lobby", hostId, conversationId, status: "open", maxPlayers: 6, createdAt: timestamp(), players, game: null };
    state.gameLobbies.push(lobby);
    state.directMessages.push({ id: conversationId, kind: "game", userId: hostId, name: lobby.name, memberIds: [hostId, ...invited], createdBy: hostId, createdAt: timestamp(), gameLobbyId: id, unread: 0 });
    appendGameMessage(state, lobby, hostId, `Lobby created with ${players.length} players. Invite teammates or start when ready.`);
    writeState(state);
    return clone(lobby);
  },

  async joinGameLobby(lobbyId: string, userId: string): Promise<GameLobby> {
    await wait();
    const state = readState();
    const lobby = requireLobby(state, lobbyId);
    const user = requireUser(state, userId);
    if (lobby.status !== "open") throw new Error("This lobby is not accepting players.");
    if (lobby.players.some((player) => player.userId === userId)) return clone(lobby);
    if (lobby.players.length >= lobby.maxPlayers) throw new Error("This lobby is full.");
    lobby.players.push(createPlayer(`player-${userId}`, user.name, userId, false, lobby.players.length));
    const dm = state.directMessages.find((item) => item.id === lobby.conversationId);
    if (dm && !dm.memberIds.includes(userId)) dm.memberIds.push(userId);
    appendGameMessage(state, lobby, userId, `${user.name} joined the lobby.`);
    writeState(state);
    return clone(lobby);
  },

  async addGameBot(lobbyId: string, hostId: string): Promise<GameLobby> {
    await wait();
    const state = readState();
    const lobby = requireLobby(state, lobbyId);
    requireAdmin(state, hostId);
    if (lobby.hostId !== hostId) throw new Error("Only the lobby host can add bots.");
    if (lobby.status !== "open") throw new Error("Bots can only join before the game starts.");
    if (lobby.players.length >= lobby.maxPlayers) throw new Error("This lobby is full.");
    const botNumber = lobby.players.filter((player) => player.isBot).length + 1;
    lobby.players.push(createPlayer(makeId("bot"), `Bot ${botNumber}`, null, true, lobby.players.length));
    appendGameMessage(state, lobby, hostId, `Bot ${botNumber} joined the lobby.`);
    writeState(state);
    return clone(lobby);
  },

  async startGameLobby(lobbyId: string, hostId: string): Promise<GameLobby> {
    await wait();
    const state = readState();
    const lobby = requireLobby(state, lobbyId);
    requireUser(state, hostId);
    if (lobby.hostId !== hostId) throw new Error("Only the lobby host can start the game.");
    if (lobby.status !== "open") throw new Error("This game has already started or closed.");
    if (lobby.players.length < 2) throw new Error("At least two players are needed.");
    lobby.game = createMonopolyGame(lobby.players);
    lobby.status = "playing";
    appendGameMessage(state, lobby, hostId, "The Monopoly game has started. Roll the dice to begin.");
    writeState(state);
    return clone(lobby);
  },

  async closeGameLobby(lobbyId: string, hostId: string): Promise<GameLobby> {
    await wait();
    const state = readState();
    const lobby = requireLobby(state, lobbyId);
    requireUser(state, hostId);
    if (lobby.hostId !== hostId) throw new Error("Only the lobby host can close this lobby.");
    lobby.status = "closed";
    appendGameMessage(state, lobby, hostId, "The lobby was closed by its host.");
    writeState(state);
    return clone(lobby);
  },

  async rollMonopolyDice(lobbyId: string, playerId: string): Promise<GameLobby> {
    await wait();
    const state = readState();
    const lobby = requireLobby(state, lobbyId);
    if (!lobby.game) throw new Error("Start the game first.");
    const outcome = rollMonopolyDice(lobby.game, playerId);
    applyGameOutcome(state, lobby, outcome, lobby.game.currentPlayerIndex >= 0 ? (lobby.game.players[lobby.game.currentPlayerIndex]?.userId ?? lobby.hostId) : lobby.hostId);
    writeState(state);
    return clone(lobby);
  },

  async buyMonopolyProperty(lobbyId: string, playerId: string): Promise<GameLobby> {
    await wait();
    const state = readState();
    const lobby = requireLobby(state, lobbyId);
    if (!lobby.game) throw new Error("Start the game first.");
    const actorId = lobby.game.players.find((player) => player.id === playerId)?.userId ?? lobby.hostId;
    const outcome = buyMonopolyProperty(lobby.game, playerId);
    applyGameOutcome(state, lobby, outcome, actorId);
    writeState(state);
    return clone(lobby);
  },

  async endMonopolyTurn(lobbyId: string, playerId: string): Promise<GameLobby> {
    await wait();
    const state = readState();
    const lobby = requireLobby(state, lobbyId);
    if (!lobby.game) throw new Error("Start the game first.");
    const actorId = lobby.game.players.find((player) => player.id === playerId)?.userId ?? lobby.hostId;
    const outcome = endMonopolyTurn(lobby.game, playerId);
    applyGameOutcome(state, lobby, outcome, actorId);
    writeState(state);
    return clone(lobby);
  },

  async runMonopolyBotTurn(lobbyId: string): Promise<GameLobby> {
    await wait();
    const state = readState();
    const lobby = requireLobby(state, lobbyId);
    if (!lobby.game) throw new Error("Start the game first.");
    const outcome = runMonopolyBotTurn(lobby.game);
    applyGameOutcome(state, lobby, outcome, lobby.hostId);
    writeState(state);
    return clone(lobby);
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

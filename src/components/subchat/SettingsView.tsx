import {
  Bell,
  Check,
  HardDrive,
  Laptop,
  MessageSquareText,
  Moon,
  ShieldCheck,
  Sun,
  Wifi,
} from "lucide-react";
import type {
  AccentName,
  MessageDensity,
  ThemeMode,
  WorkspaceSettings,
  WorkspaceUser,
} from "@/services/subchatClient";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { Avatar } from "./Shared";

const accentClasses: Record<AccentName, string> = {
  indigo: "bg-preset-indigo",
  emerald: "bg-preset-emerald",
  amber: "bg-preset-amber",
  rose: "bg-preset-rose",
  slate: "bg-preset-slate",
};

export function SettingsView({
  settings,
  currentUser,
  onChange,
}: {
  settings: WorkspaceSettings;
  currentUser: WorkspaceUser;
  onChange: (settings: WorkspaceSettings) => void;
}) {
  const update = <K extends keyof WorkspaceSettings>(key: K, value: WorkspaceSettings[K]) =>
    onChange({ ...settings, [key]: value });
  const themes: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
    { id: "light", label: "Light", icon: Sun },
    { id: "dark", label: "Dark", icon: Moon },
    { id: "system", label: "System", icon: Laptop },
  ];
  const accents: { id: AccentName; label: string }[] = [
    { id: "indigo", label: "Indigo" },
    { id: "emerald", label: "Emerald" },
    { id: "amber", label: "Amber" },
    { id: "rose", label: "Rose" },
    { id: "slate", label: "Slate" },
  ];

  return (
    <div className="h-full overflow-y-auto bg-background">
      <div className="mx-auto max-w-[940px] px-6 py-7 lg:px-8 lg:py-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-[-0.03em]">Theme & appearance</h1>
            <p className="mt-1.5 text-xs text-muted-foreground">
              Tune SubChat for your screen and your way of working.
            </p>
          </div>
          <span className="hidden items-center gap-1.5 text-[11px] text-muted-foreground sm:flex">
            <Check className="h-3.5 w-3.5 text-success" />
            Saved automatically
          </span>
        </div>

        <section className="mt-7 rounded-2xl border bg-card shadow-xs">
          <div className="border-b px-5 py-4 sm:px-6">
            <h2 className="text-sm font-semibold">Color mode</h2>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Switch instantly, or follow your desktop setting.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 p-5 sm:p-6">
            {themes.map((theme) => {
              const Icon = theme.icon;
              const active = settings.theme === theme.id;
              return (
                <button
                  key={theme.id}
                  onClick={() => update("theme", theme.id)}
                  className={cn(
                    "relative flex flex-col items-center justify-center rounded-xl border py-5 transition-all",
                    active
                      ? "border-primary bg-primary/5 text-primary ring-1 ring-primary/20"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  )}
                >
                  <Icon className="h-5 w-5" />
                  <span className="mt-2.5 text-xs font-semibold">{theme.label}</span>
                  {active && (
                    <span className="absolute right-2.5 top-2.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                      <Check className="h-2.5 w-2.5" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-5 rounded-2xl border bg-card shadow-xs">
          <div className="border-b px-5 py-4 sm:px-6">
            <h2 className="text-sm font-semibold">Accent color</h2>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Used for buttons, active navigation, and workspace highlights.
            </p>
          </div>
          <div className="grid grid-cols-5 gap-2 p-5 sm:p-6">
            {accents.map((accent) => {
              const active = settings.accent === accent.id;
              return (
                <button
                  key={accent.id}
                  onClick={() => update("accent", accent.id)}
                  className={cn(
                    "flex flex-col items-center gap-2.5 rounded-xl border px-2 py-4 transition-colors",
                    active
                      ? "border-primary bg-primary/5"
                      : "border-transparent hover:bg-secondary",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-full text-primary-foreground shadow-sm",
                      accentClasses[accent.id],
                    )}
                  >
                    {active && <Check className="h-4 w-4 text-primary-foreground" />}
                  </span>
                  <span
                    className={cn(
                      "text-[11px] font-medium",
                      active ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {accent.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-5 rounded-2xl border bg-card shadow-xs">
          <div className="border-b px-5 py-4 sm:px-6">
            <h2 className="text-sm font-semibold">Message density</h2>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Choose how much conversation fits on screen.
            </p>
          </div>
          <div className="grid gap-3 p-5 sm:grid-cols-2 sm:p-6">
            <DensityOption
              active={settings.density === "comfortable"}
              title="Comfortable"
              description="More space between messages"
              onClick={() => update("density", "comfortable" as MessageDensity)}
              compact={false}
            />
            <DensityOption
              active={settings.density === "compact"}
              title="Compact"
              description="More messages at a glance"
              onClick={() => update("density", "compact" as MessageDensity)}
              compact
            />
          </div>
        </section>

        <section className="mt-5 overflow-hidden rounded-2xl border bg-card shadow-xs">
          <div className="border-b px-5 py-4 sm:px-6">
            <h2 className="text-sm font-semibold">Notifications</h2>
          </div>
          <div className="divide-y">
            <div className="flex items-center gap-4 px-5 py-4 sm:px-6">
              <Bell className="h-4 w-4 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold">Desktop notifications</p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Show new mentions and direct messages.
                </p>
              </div>
              <Switch
                checked={settings.notifications}
                onCheckedChange={(checked) => update("notifications", checked)}
                aria-label="Desktop notifications"
              />
            </div>
            <div className="flex items-center gap-4 px-5 py-4 sm:px-6">
              <MessageSquareText className="h-4 w-4 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold">Sync sounds</p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Play a subtle sound when queued messages sync.
                </p>
              </div>
              <Switch
                checked={settings.syncSounds}
                onCheckedChange={(checked) => update("syncSounds", checked)}
                aria-label="Sync sounds"
              />
            </div>
          </div>
        </section>

        <section className="mt-5 rounded-2xl border bg-card p-5 shadow-xs sm:p-6">
          <div className="flex items-center gap-3 border-b pb-5">
            <Avatar user={currentUser} size="lg" showPresence />
            <div>
              <h2 className="text-sm font-semibold">{currentUser.name}</h2>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {currentUser.title} · @{currentUser.username}
              </p>
            </div>
            <span className="ml-auto rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-semibold capitalize text-primary">
              {currentUser.role}
            </span>
          </div>
          <div className="grid gap-4 pt-5 sm:grid-cols-3">
            <WorkspaceFact icon={Wifi} title="LAN connected" detail="192.168.10.0/24" />
            <WorkspaceFact icon={HardDrive} title="Local storage" detail="2.4 GB of 6 GB" />
            <WorkspaceFact icon={ShieldCheck} title="Data location" detail="This device only" />
          </div>
        </section>
        <p className="mt-5 text-center text-[10px] text-muted-foreground">
          SubChat Desktop 0.8.4 · Local-first workspace
        </p>
      </div>
    </div>
  );
}

function DensityOption({
  active,
  title,
  description,
  onClick,
  compact,
}: {
  active: boolean;
  title: string;
  description: string;
  onClick: () => void;
  compact: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-xl border p-4 text-left transition-colors",
        active ? "border-primary bg-primary/5" : "hover:bg-secondary",
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold">{title}</span>
        {active && <Check className="h-4 w-4 text-primary" />}
      </div>
      <p className="mt-1 text-[10px] text-muted-foreground">{description}</p>
      <div
        className={cn(
          "mt-4 rounded-lg bg-secondary/70 p-3",
          compact ? "space-y-1.5" : "space-y-2.5",
        )}
      >
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded-full bg-primary/30" />
          <span className="h-1.5 w-20 rounded-full bg-muted-foreground/25" />
        </div>
        <div className="ml-6 h-1.5 w-3/4 rounded-full bg-muted-foreground/20" />
        <div className="ml-6 h-1.5 w-1/2 rounded-full bg-muted-foreground/20" />
      </div>
    </button>
  );
}

function WorkspaceFact({
  icon: Icon,
  title,
  detail,
}: {
  icon: typeof Wifi;
  title: string;
  detail: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
        <Icon className="h-4 w-4" />
      </span>
      <div>
        <p className="text-[11px] font-semibold">{title}</p>
        <p className="mt-1 text-[10px] text-muted-foreground">{detail}</p>
      </div>
    </div>
  );
}

import type { ComponentType, ReactNode } from "react";
import {
  Bell,
  Check,
  Code2,
  HardDrive,
  Info,
  Monitor,
  Moon,
  Network,
  ShieldCheck,
  Sun,
  Wifi,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import type { SettingsSection, WorkspaceSettings, WorkspaceUser } from "@/services/subchatClient";
import { cn } from "@/lib/utils";
import { Avatar, LanStatus, SubChatLogo } from "./Shared";

const sectionCopy: Record<SettingsSection, { title: string; description: string }> = {
  appearance: {
    title: "Theme & appearance",
    description: "Make your local workspace comfortable for long sessions.",
  },
  notifications: {
    title: "Notifications",
    description: "Choose which local activity should get your attention.",
  },
  about: {
    title: "About SubChat",
    description: "Workspace details, desktop runtime, and local data information.",
  },
};

export function SettingsView({
  settings,
  currentUser,
  section,
  onSectionChange,
  onChange,
}: {
  settings: WorkspaceSettings;
  currentUser: WorkspaceUser;
  section: SettingsSection;
  onSectionChange: (section: SettingsSection) => void;
  onChange: (settings: WorkspaceSettings) => void;
}) {
  const update = <K extends keyof WorkspaceSettings>(key: K, value: WorkspaceSettings[K]) =>
    onChange({ ...settings, [key]: value });
  const copy = sectionCopy[section];

  return (
    <div className="h-full overflow-y-auto bg-background">
      <div className="mx-auto max-w-3xl px-5 py-7 sm:px-8 sm:py-9">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">{copy.title}</h1>
            <p className="mt-1.5 text-xs text-muted-foreground">{copy.description}</p>
          </div>
          <LanStatus />
        </div>

        <div
          className="mt-6 flex flex-wrap gap-1 rounded-xl border bg-secondary/35 p-1"
          role="tablist"
          aria-label="Settings sections"
        >
          <SettingsTab
            active={section === "appearance"}
            onClick={() => onSectionChange("appearance")}
            icon={Sun}
            label="Appearance"
          />
          <SettingsTab
            active={section === "notifications"}
            onClick={() => onSectionChange("notifications")}
            icon={Bell}
            label="Notifications"
          />
          <SettingsTab
            active={section === "about"}
            onClick={() => onSectionChange("about")}
            icon={Info}
            label="About"
          />
        </div>

        {section === "appearance" && (
          <>
            <section className="mt-6">
              <h2 className="text-xs font-semibold">Theme</h2>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Choose how SubChat looks on this device.
              </p>
              <div className="mt-3 grid grid-cols-3 gap-3">
                {(["light", "dark", "system"] as const).map((theme) => (
                  <button
                    key={theme}
                    onClick={() => update("theme", theme)}
                    className={cn(
                      "group rounded-xl border p-3 text-left transition-all",
                      settings.theme === theme
                        ? "border-primary bg-accent ring-1 ring-primary/20"
                        : "bg-card hover:border-muted-foreground/30",
                    )}
                  >
                    <div
                      className={cn(
                        "flex h-16 items-center justify-center rounded-lg border",
                        theme === "dark" ? "bg-slate-900" : "bg-slate-100",
                      )}
                    >
                      <div
                        className={cn(
                          "w-16 space-y-1.5 rounded-md border p-1.5",
                          theme === "dark"
                            ? "border-slate-700 bg-slate-800"
                            : "border-slate-200 bg-white",
                        )}
                      >
                        <div
                          className={cn(
                            "h-1.5 w-7 rounded-full",
                            theme === "dark" ? "bg-slate-600" : "bg-slate-300",
                          )}
                        />
                        <div className="flex gap-1">
                          <div
                            className={cn(
                              "h-5 w-2 rounded-sm",
                              theme === "dark" ? "bg-slate-700" : "bg-slate-200",
                            )}
                          />
                          <div className="flex-1 space-y-1">
                            <div
                              className={cn(
                                "h-1 rounded-full",
                                theme === "dark" ? "bg-slate-600" : "bg-slate-200",
                              )}
                            />
                            <div
                              className={cn(
                                "h-1 w-2/3 rounded-full",
                                theme === "dark" ? "bg-slate-700" : "bg-slate-200",
                              )}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-medium capitalize">
                        {theme === "light" && <Sun className="h-3 w-3" />}
                        {theme === "dark" && <Moon className="h-3 w-3" />}
                        {theme === "system" && <Monitor className="h-3 w-3" />}
                        {theme}
                      </span>
                      {settings.theme === theme && <Check className="h-3.5 w-3.5 text-primary" />}
                    </div>
                  </button>
                ))}
              </div>
            </section>

            <section className="mt-8">
              <h2 className="text-xs font-semibold">Accent color</h2>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Used for active states, buttons, and your workspace identity.
              </p>
              <div className="mt-3 flex flex-wrap gap-3 rounded-xl border bg-card p-4">
                {(["indigo", "emerald", "amber", "rose", "slate"] as const).map((accent) => (
                  <button
                    key={accent}
                    onClick={() => update("accent", accent)}
                    className={cn(
                      "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs capitalize transition-colors",
                      settings.accent === accent
                        ? "border-primary bg-accent"
                        : "bg-background hover:bg-secondary",
                    )}
                  >
                    <span className={cn("h-3.5 w-3.5 rounded-full", `accent-dot-${accent}`)} />
                    {accent}
                    {settings.accent === accent && <Check className="h-3 w-3 text-primary" />}
                  </button>
                ))}
              </div>
            </section>

            <section className="mt-8">
              <h2 className="text-xs font-semibold">Message density</h2>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Adjust spacing in conversations and lists.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-3">
                {(["comfortable", "compact"] as const).map((density) => (
                  <button
                    key={density}
                    onClick={() => update("density", density)}
                    className={cn(
                      "rounded-xl border p-4 text-left transition-colors",
                      settings.density === density
                        ? "border-primary bg-accent"
                        : "bg-card hover:bg-secondary/50",
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium capitalize">{density}</span>
                      {settings.density === density && (
                        <Check className="h-3.5 w-3.5 text-primary" />
                      )}
                    </div>
                    <p className="mt-1.5 text-[11px] leading-4 text-muted-foreground">
                      {density === "comfortable"
                        ? "More breathing room between messages."
                        : "Fit more conversation on screen."}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          </>
        )}

        {section === "notifications" && (
          <>
            <section className="mt-6 rounded-xl border bg-card">
              <SettingRow
                title="Workspace notifications"
                description="Show alerts for mentions and direct messages."
              >
                <Switch
                  checked={settings.notifications}
                  onCheckedChange={(checked) => update("notifications", checked)}
                />
              </SettingRow>
              <SettingRow
                title="Sync sounds"
                description="Play a subtle sound when pending messages finish syncing."
              >
                <Switch
                  checked={settings.syncSounds}
                  onCheckedChange={(checked) => update("syncSounds", checked)}
                />
              </SettingRow>
            </section>
            <section className="mt-5 rounded-xl border bg-card p-5">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-primary" />
                <h2 className="text-xs font-semibold">Local notification behavior</h2>
              </div>
              <p className="mt-3 text-xs leading-6 text-muted-foreground">
                Notifications in this preview are visual only. They stay on this device and do not
                use a cloud push service. The desktop shell can connect these preferences to native
                notifications later.
              </p>
            </section>
          </>
        )}

        {section === "about" && <AboutPanel currentUser={currentUser} />}

        <p className="mt-8 text-center text-[10px] text-muted-foreground">
          Preferences are saved locally on this device.
        </p>
      </div>
    </div>
  );
}

function SettingsTab({
  active,
  onClick,
  icon: Icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors",
        active
          ? "bg-card text-foreground shadow-sm"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

function AboutPanel({ currentUser }: { currentUser: WorkspaceUser }) {
  return (
    <>
      <section className="mt-6 overflow-hidden rounded-2xl border bg-card">
        <div className="brand-grid border-b bg-secondary/35 p-6">
          <SubChatLogo />
          <h2 className="mt-5 max-w-md text-lg font-semibold tracking-tight">
            Local-first collaboration for teams that work side by side.
          </h2>
          <p className="mt-2 max-w-lg text-xs leading-6 text-muted-foreground">
            SubChat brings conversations, shared notes, files, and workspace history into one
            lightweight desktop workspace. This preview runs entirely on your device with no cloud
            account or internet connection.
          </p>
        </div>
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <WorkspaceFact icon={Monitor} title="Desktop version" detail="SubChat Desktop 0.8.4" />
          <WorkspaceFact icon={Network} title="LAN subnet" detail="192.168.10.0/24" />
          <WorkspaceFact icon={Wifi} title="Connection" detail="LAN Workspace · Sync Ready" />
          <WorkspaceFact
            icon={HardDrive}
            title="Data location"
            detail="This device · local preview storage"
          />
        </div>
      </section>

      <section className="mt-5 rounded-xl border bg-card p-5">
        <div className="flex items-center gap-2">
          <Code2 className="h-4 w-4 text-primary" />
          <h2 className="text-xs font-semibold">Desktop runtime</h2>
        </div>
        <div className="mt-4 space-y-3">
          <WorkspaceFact
            icon={Monitor}
            title="Shell"
            detail="WebView2-ready static desktop client"
          />
          <WorkspaceFact
            icon={ShieldCheck}
            title="Service layer"
            detail="Local mock transport · ready for a Rust LAN backend"
          />
          <WorkspaceFact
            icon={HardDrive}
            title="Network dependency"
            detail="None · no remote fonts, assets, or cloud services"
          />
        </div>
      </section>

      <section className="mt-5 rounded-xl border bg-card p-5">
        <h2 className="text-xs font-semibold">Signed-in profile</h2>
        <div className="mt-4 flex items-center gap-3 rounded-xl bg-secondary/60 p-4">
          <Avatar user={currentUser} size="md" showPresence />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{currentUser.name}</p>
            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
              @{currentUser.username} · {currentUser.title}
            </p>
          </div>
          <span className="ml-auto rounded-full bg-primary/10 px-2 py-1 text-[10px] font-medium capitalize text-primary">
            {currentUser.role}
          </span>
        </div>
      </section>
    </>
  );
}

function SettingRow({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b px-4 py-4 last:border-b-0">
      <div className="min-w-0">
        <p className="text-xs font-medium">{title}</p>
        <p className="mt-1 text-[11px] leading-4 text-muted-foreground">{description}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function WorkspaceFact({
  icon: Icon,
  title,
  detail,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  detail: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium">{title}</p>
        <p className="mt-0.5 text-[11px] text-muted-foreground">{detail}</p>
      </div>
    </div>
  );
}

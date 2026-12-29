import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  LockKeyhole,
  UserRound,
  Sun,
  Moon,
  Monitor,
  Pause,
  Play,
} from "lucide-react";
import type { WorkspaceSettings } from "@/services/subchatClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LanStatus, SubChatLogo } from "./Shared";

export function LoginGate({
  onLogin,
  settings,
  onSettingsChange,
}: {
  settings: WorkspaceSettings;
  onSettingsChange: (settings: WorkspaceSettings) => void;
  onLogin: (username: string, password: string) => Promise<void>;
}) {
  const [username, setUsername] = useState("alex");
  const [password, setPassword] = useState("subchat");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await onLogin(username, password);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to sign in to this workspace.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-backdrop relative isolate flex min-h-dvh items-center justify-center overflow-hidden px-5 py-10">
      <div
        className="absolute right-4 top-4 z-20 flex gap-1 rounded-xl border bg-card/90 p-1"
        aria-label="Login appearance"
      >
        {(
          [
            { id: "light", icon: Sun },
            { id: "dark", icon: Moon },
            { id: "system", icon: Monitor },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            aria-label={`Use ${item.id} theme`}
            aria-pressed={settings.theme === item.id}
            onClick={() => onSettingsChange({ ...settings, theme: item.id })}
            className="rounded-lg p-2 text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          >
            <item.icon className="h-4 w-4" />
          </button>
        ))}
        <button
          aria-label={settings.motion ? "Pause background animation" : "Play background animation"}
          onClick={() => onSettingsChange({ ...settings, motion: !settings.motion })}
          className="rounded-lg p-2 text-muted-foreground hover:bg-accent"
        >
          {settings.motion ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
      </div>
      <main className="relative z-10 w-full max-w-[430px]">
        <div className="mb-7 flex flex-col items-center text-center">
          <SubChatLogo className="mb-5 scale-110" />
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.24em] text-primary">
            KGIS workspace
          </p>
          <p className="max-w-xs text-sm leading-6 text-muted-foreground">
            Your teams, connected through SubChat.
          </p>
        </div>

        <section
          className="rounded-2xl border bg-card p-6 shadow-[0_24px_70px_-30px_color-mix(in_oklab,var(--foreground)_25%,transparent)] sm:p-8"
          aria-labelledby="login-title"
        >
          <div className="mb-7">
            <h1 id="login-title" className="text-xl font-semibold tracking-[-0.025em]">
              Welcome back
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Sign in to your existing workspace account.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="username" className="text-xs font-semibold">
                Username
              </Label>
              <div className="relative">
                <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  autoComplete="username"
                  className="h-11 bg-background pl-10"
                  placeholder="Your username"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-xs font-semibold">
                Password
              </Label>
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  className="h-11 bg-background pl-10 pr-11"
                  placeholder="Your password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex gap-2.5 rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-xs leading-5 text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <Button type="submit" size="lg" className="h-11 w-full gap-2" disabled={submitting}>
              {submitting ? "Connecting…" : "Sign in to workspace"}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </Button>
          </form>
        </section>

        <div className="mt-6 flex justify-center">
          <LanStatus />
        </div>
        <p className="mt-3 text-center text-[11px] text-muted-foreground">
          No cloud account required · Data stays on this device
        </p>
      </main>
    </div>
  );
}

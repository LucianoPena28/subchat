import { useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Check, Clock3, Eye, EyeOff, FileText, Pencil, Save, Trash2 } from "lucide-react";
import type { SharedNote, WorkspaceUser } from "@/services/subchatClient";
import { cn } from "@/lib/utils";
import { Avatar, EmptyState, formatDate, formatTime, getUser } from "./Shared";

interface NotesViewProps {
  note: SharedNote | undefined;
  users: WorkspaceUser[];
  currentUser: WorkspaceUser;
  onSave: (id: string, title: string, content: string) => Promise<void>;
  onHide: (id: string) => Promise<void>;
}

export function NotesView({ note, users, currentUser, onSave, onHide }: NotesViewProps) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setTitle(note?.title ?? "");
    setContent(note?.content ?? "");
    setDirty(false);
  }, [note?.id, note?.version, note?.title, note?.content]);

  const editor = getUser(users, note?.updatedBy ?? currentUser.id);
  const words = useMemo(() => (content.trim() ? content.trim().split(/\s+/).length : 0), [content]);

  if (!note || !editor) {
    return (
      <EmptyState
        icon={FileText}
        title="No note selected"
        description="Choose a note from the sidebar or create a new one to start writing."
      />
    );
  }

  const save = async () => {
    setSaving(true);
    try {
      await onSave(note.id, title, content);
      setDirty(false);
      toast.success("Note saved", {
        description: `Version ${note.version + 1} is available to your team.`,
      });
    } catch {
      toast.error("The note couldn’t be saved.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <header className="shrink-0 border-b bg-card px-5 py-4 sm:px-7">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex items-center gap-2 text-[10px] font-semibold text-muted-foreground">
              <span className="rounded bg-secondary px-2 py-1">{note.folder}</span>
              <span>Version {note.version}</span>
            </div>
            <input
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                setDirty(true);
              }}
              aria-label="Note title"
              className="w-full bg-transparent text-xl font-semibold tracking-[-0.03em] outline-hidden placeholder:text-muted-foreground"
              placeholder="Untitled note"
            />
            <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Avatar user={editor} size="xs" />
                Last edited by <span className="font-semibold text-foreground">{editor.name}</span>
              </span>
              <span className="flex items-center gap-1">
                <Clock3 className="h-3 w-3" />
                {formatDate(note.updatedAt)} · {formatTime(note.updatedAt)}
              </span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={() => void onHide(note.id)}
              className="flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-medium text-muted-foreground transition-colors hover:border-destructive/30 hover:bg-destructive/5 hover:text-destructive"
              title="Hide note"
            >
              <EyeOff className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Hide note</span>
            </button>
            <button
              onClick={() => void save()}
              disabled={saving || !dirty}
              className="flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      </header>

      <div className="flex h-12 shrink-0 items-center justify-between border-b px-5 sm:px-7">
        <div className="flex items-center gap-1 rounded-lg bg-secondary p-1">
          <button
            onClick={() => setMode("edit")}
            className={cn(
              "flex h-7 items-center gap-1.5 rounded-md px-3 text-[11px] font-semibold",
              mode === "edit" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground",
            )}
          >
            <Pencil className="h-3 w-3" />
            Edit
          </button>
          <button
            onClick={() => setMode("preview")}
            className={cn(
              "flex h-7 items-center gap-1.5 rounded-md px-3 text-[11px] font-semibold",
              mode === "preview" ? "bg-card text-foreground shadow-xs" : "text-muted-foreground",
            )}
          >
            <Eye className="h-3 w-3" />
            Preview
          </button>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
          {dirty ? (
            <>
              <span className="h-1.5 w-1.5 rounded-full bg-warning" />
              Unsaved changes
            </>
          ) : (
            <>
              <Check className="h-3 w-3 text-success" />
              All changes saved
            </>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto h-full max-w-[850px] px-6 py-7 sm:px-10">
          {mode === "edit" ? (
            <textarea
              value={content}
              onChange={(event) => {
                setContent(event.target.value);
                setDirty(true);
              }}
              aria-label="Note content"
              placeholder="Start writing… Markdown is supported."
              className="h-full min-h-[420px] w-full resize-none bg-transparent font-mono text-[13px] leading-7 text-foreground/90 outline-hidden placeholder:text-muted-foreground"
            />
          ) : (
            <NotePreview content={content} />
          )}
        </div>
      </div>
      <footer className="flex h-9 shrink-0 items-center justify-between border-t bg-card px-5 text-[10px] text-muted-foreground sm:px-7">
        <span>Markdown supported</span>
        <span>
          {words} words · {content.length} characters
        </span>
      </footer>
    </div>
  );
}

function inlineMarkdown(text: string): ReactNode {
  return text
    .split(/(\*\*[^*]+\*\*)/g)
    .map((part, index) =>
      part.startsWith("**") && part.endsWith("**") ? (
        <strong key={index}>{part.slice(2, -2)}</strong>
      ) : (
        part
      ),
    );
}

function NotePreview({ content }: { content: string }) {
  const lines = content.split("\n");
  return (
    <article className="note-preview text-sm text-foreground/85">
      {lines.map((line, index) => {
        if (line.startsWith("# ")) return <h1 key={index}>{inlineMarkdown(line.slice(2))}</h1>;
        if (line.startsWith("## ")) return <h2 key={index}>{inlineMarkdown(line.slice(3))}</h2>;
        if (line.startsWith("> "))
          return <blockquote key={index}>{inlineMarkdown(line.slice(2))}</blockquote>;
        if (line.startsWith("- [x] "))
          return (
            <div key={index} className="my-2 flex items-center gap-2.5">
              <span className="flex h-4 w-4 items-center justify-center rounded bg-primary text-primary-foreground">
                <Check className="h-3 w-3" />
              </span>
              <span className="text-muted-foreground line-through">
                {inlineMarkdown(line.slice(6))}
              </span>
            </div>
          );
        if (line.startsWith("- [ ] "))
          return (
            <div key={index} className="my-2 flex items-center gap-2.5">
              <span className="h-4 w-4 rounded border border-input" />
              <span>{inlineMarkdown(line.slice(6))}</span>
            </div>
          );
        if (line.startsWith("- "))
          return (
            <div key={index} className="my-2 flex gap-2.5">
              <span className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-muted-foreground" />
              <span>{inlineMarkdown(line.slice(2))}</span>
            </div>
          );
        if (/^\d+\. /.test(line)) return <p key={index}>{inlineMarkdown(line)}</p>;
        if (!line.trim()) return <div key={index} className="h-2" />;
        return <p key={index}>{inlineMarkdown(line)}</p>;
      })}
    </article>
  );
}

import { useRef, useState, type DragEvent } from "react";
import { toast } from "sonner";
import {
  CloudUpload,
  Download,
  Eye,
  EyeOff,
  File,
  FileImage,
  FileText,
  Grid2X2,
  Hash,
  List,
  MoreHorizontal,
  SearchX,
  Upload,
  X,
} from "lucide-react";
import type { FileKind, MediaBlob, WorkspaceUser } from "@/services/subchatClient";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { Avatar, formatBytes, formatDate, formatShortDate, getUser } from "./Shared";

interface FilesViewProps {
  initialBlobId: string | null;
  blobs: MediaBlob[];
  users: WorkspaceUser[];
  filter: "all" | FileKind;
  search: string;
  onUpload: (file: File) => Promise<void>;
  onHide: (id: string) => Promise<void>;
}

export function FilesView({
  blobs,
  users,
  filter,
  search,
  onUpload,
  onHide,
  initialBlobId,
}: FilesViewProps) {
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selected, setSelected] = useState<MediaBlob | null>(
    () => blobs.find((blob) => blob.id === initialBlobId && !blob.hidden) ?? null,
  );
  const inputRef = useRef<HTMLInputElement>(null);

  const files = blobs.filter(
    (blob) =>
      !blob.hidden &&
      (filter === "all" || blob.kind === filter) &&
      blob.name.toLowerCase().includes(search.toLowerCase()),
  );

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      await onUpload(file);
      toast.success("File uploaded", { description: `${file.name} is now available on the LAN.` });
    } catch {
      toast.error("The file couldn’t be uploaded.");
    } finally {
      setUploading(false);
      setDragging(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const drop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    void upload(event.dataTransfer.files[0]);
  };

  return (
    <div className="h-full overflow-y-auto bg-transparent">
      <div className="mx-auto max-w-[1180px] px-6 py-7 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-semibold tracking-[-0.03em]">Media & files</h1>
            <p className="mt-1.5 text-xs text-muted-foreground">
              Everything your team has shared, stored on the local network.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border bg-card p-1">
              <button
                onClick={() => setLayout("grid")}
                aria-label="Grid view"
                aria-pressed={layout === "grid"}
                className={cn(
                  "flex h-7 w-8 items-center justify-center rounded-md",
                  layout === "grid" ? "bg-secondary text-foreground" : "text-muted-foreground",
                )}
              >
                <Grid2X2 className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setLayout("list")}
                aria-label="List view"
                aria-pressed={layout === "list"}
                className={cn(
                  "flex h-7 w-8 items-center justify-center rounded-md",
                  layout === "list" ? "bg-secondary text-foreground" : "text-muted-foreground",
                )}
              >
                <List className="h-4 w-4" />
              </button>
            </div>
            <button
              onClick={() => inputRef.current?.click()}
              className="flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload file
            </button>
          </div>
        </div>

        <input
          ref={inputRef}
          type="file"
          className="hidden"
          onChange={(event) => void upload(event.target.files?.[0])}
        />
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={drop}
          className={cn(
            "mt-6 flex items-center justify-center gap-4 rounded-2xl border border-dashed bg-card px-6 py-5 transition-colors",
            dragging ? "border-primary bg-primary/5" : "border-input",
          )}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <CloudUpload className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold">
              {uploading
                ? "Uploading to local storage…"
                : "Drop files here to share with your team"}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              or{" "}
              <button
                onClick={() => inputRef.current?.click()}
                className="font-semibold text-primary hover:underline"
              >
                browse this device
              </button>{" "}
              · Up to 250 MB per file
            </p>
          </div>
          <span className="ml-auto hidden rounded-full bg-secondary px-2.5 py-1 text-[10px] font-medium text-muted-foreground md:block">
            LAN only
          </span>
        </div>

        <div className="mt-7 flex items-center justify-between">
          <h2 className="text-xs font-semibold">
            {filter === "all" ? "All files" : `${filter} files`}{" "}
            <span className="ml-1 font-normal text-muted-foreground">{files.length}</span>
          </h2>
          <span className="text-[10px] text-muted-foreground">Sorted by newest</span>
        </div>

        {files.length === 0 ? (
          <div className="mt-4 rounded-2xl border bg-card py-16 text-center">
            <SearchX className="mx-auto h-6 w-6 text-muted-foreground" />
            <h3 className="mt-3 text-sm font-semibold">No files found</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Try another filter or upload something new.
            </p>
          </div>
        ) : layout === "grid" ? (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {files.map((blob) => (
              <FileCard
                key={blob.id}
                blob={blob}
                users={users}
                onPreview={() => setSelected(blob)}
                onHide={() => void onHide(blob.id)}
              />
            ))}
          </div>
        ) : (
          <div className="mt-4 overflow-hidden rounded-2xl border bg-card">
            {files.map((blob) => (
              <FileRow
                key={blob.id}
                blob={blob}
                users={users}
                onPreview={() => setSelected(blob)}
                onHide={() => void onHide(blob.id)}
              />
            ))}
          </div>
        )}
      </div>

      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className="max-w-2xl gap-0 overflow-hidden p-0">
          {selected && (
            <FilePreview
              blob={selected}
              users={users}
              onHide={async () => {
                await onHide(selected.id);
                setSelected(null);
                toast.success("File hidden", {
                  description: "Restore it anytime from Admin audit.",
                });
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function FileArtwork({ blob, large = false }: { blob: MediaBlob; large?: boolean }) {
  if (blob.kind === "image" && blob.previewUrl)
    return (
      <img
        src={blob.previewUrl}
        alt=""
        className={cn("w-full object-cover", large ? "max-h-80" : "h-36")}
        loading="lazy"
      />
    );
  const Icon = blob.kind === "image" ? FileImage : blob.kind === "document" ? FileText : File;
  return (
    <div
      className={cn("flex items-center justify-center bg-secondary/70", large ? "h-64" : "h-36")}
    >
      <div
        className={cn(
          "flex items-center justify-center rounded-2xl bg-card text-primary shadow-xs",
          large ? "h-20 w-20" : "h-14 w-14",
        )}
      >
        <Icon className={large ? "h-8 w-8" : "h-6 w-6"} />
      </div>
    </div>
  );
}

function FileCard({
  blob,
  users,
  onPreview,
  onHide,
}: {
  blob: MediaBlob;
  users: WorkspaceUser[];
  onPreview: () => void;
  onHide: () => void;
}) {
  const sender = getUser(users, blob.senderId);
  return (
    <article className="group overflow-hidden rounded-2xl border bg-card shadow-xs transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
      <button onClick={onPreview} className="block w-full text-left">
        <FileArtwork blob={blob} />
      </button>
      <div className="p-4">
        <div className="flex items-start gap-2">
          <button onClick={onPreview} className="min-w-0 flex-1 text-left">
            <h3 className="truncate text-xs font-semibold">{blob.name}</h3>
            <p className="mt-1.5 text-[10px] text-muted-foreground">
              {formatBytes(blob.size)} · {formatShortDate(blob.uploadedAt)}
            </p>
          </button>
          <button
            onClick={onPreview}
            className="rounded-md p-1.5 text-muted-foreground opacity-0 hover:bg-secondary group-hover:opacity-100"
            aria-label={`Preview ${blob.name}`}
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-4 flex items-center justify-between border-t pt-3">
          {sender && (
            <div className="flex items-center gap-2">
              <Avatar user={sender} size="xs" />
              <span className="text-[10px] text-muted-foreground">{sender.name}</span>
            </div>
          )}
          <button
            onClick={onHide}
            className="rounded p-1 text-muted-foreground opacity-0 hover:text-destructive group-hover:opacity-100"
            title="Hide file"
            aria-label={`Hide ${blob.name}`}
          >
            <EyeOff className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}

function FileRow({
  blob,
  users,
  onPreview,
  onHide,
}: {
  blob: MediaBlob;
  users: WorkspaceUser[];
  onPreview: () => void;
  onHide: () => void;
}) {
  const sender = getUser(users, blob.senderId);
  const Icon = blob.kind === "image" ? FileImage : blob.kind === "document" ? FileText : File;
  return (
    <div className="group flex items-center gap-3 border-b px-4 py-3 last:border-0 hover:bg-secondary/50">
      <button
        onClick={onPreview}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
      >
        <Icon className="h-4 w-4" />
      </button>
      <button onClick={onPreview} className="min-w-0 flex-1 text-left">
        <span className="block truncate text-xs font-semibold">{blob.name}</span>
        <span className="mt-1 block text-[10px] text-muted-foreground">
          {formatBytes(blob.size)} · {sender?.name}
        </span>
      </button>
      <span className="hidden text-[11px] text-muted-foreground sm:block">
        {formatShortDate(blob.uploadedAt)}
      </span>
      <button
        onClick={onPreview}
        className="rounded-lg p-2 text-muted-foreground hover:bg-secondary hover:text-foreground"
        aria-label={`Preview ${blob.name}`}
      >
        <Eye className="h-4 w-4" />
      </button>
      <button
        onClick={onHide}
        className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        aria-label={`Hide ${blob.name}`}
      >
        <EyeOff className="h-4 w-4" />
      </button>
    </div>
  );
}

function FilePreview({
  blob,
  users,
  onHide,
}: {
  blob: MediaBlob;
  users: WorkspaceUser[];
  onHide: () => Promise<void>;
}) {
  const sender = getUser(users, blob.senderId);
  return (
    <div>
      <div className="border-b bg-secondary/40">
        <FileArtwork blob={blob} large />
      </div>
      <DialogHeader className="border-b px-6 py-5 text-left">
        <DialogTitle className="pr-8 text-base">{blob.name}</DialogTitle>
        <DialogDescription className="mt-1">
          Shared locally by {sender?.name ?? "Unknown"}
        </DialogDescription>
      </DialogHeader>
      <div className="grid grid-cols-2 gap-5 px-6 py-5 sm:grid-cols-4">
        <Metadata label="Size" value={formatBytes(blob.size)} />
        <Metadata label="Type" value={blob.kind} />
        <Metadata label="Uploaded" value={formatShortDate(blob.uploadedAt)} />
        <Metadata label="Sender" value={sender?.name ?? "Unknown"} />
      </div>
      <div className="mx-6 mb-5 flex items-center gap-2 rounded-lg bg-secondary px-3 py-2.5">
        <Hash className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="font-mono text-[11px] text-muted-foreground">{blob.hash}</span>
        <span className="ml-auto text-[10px] text-muted-foreground">
          {formatDate(blob.uploadedAt)}
        </span>
      </div>
      <div className="flex items-center justify-between border-t px-6 py-4">
        <button
          onClick={() => void onHide()}
          className="flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-medium text-muted-foreground hover:border-destructive/30 hover:text-destructive"
        >
          <EyeOff className="h-3.5 w-3.5" />
          Hide file
        </button>
        <button
          onClick={() =>
            toast.success("Download queued", {
              description: "The Rust LAN transport will handle local downloads.",
            })
          }
          className="flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground"
        >
          <Download className="h-3.5 w-3.5" />
          Download
        </button>
      </div>
    </div>
  );
}

function Metadata({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1.5 truncate text-xs font-semibold capitalize">{value}</p>
    </div>
  );
}

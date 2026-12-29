import { useState } from "react";
import { toast } from "sonner";
import {
  ArchiveRestore,
  CheckCircle2,
  EyeOff,
  FileText,
  MessageSquareText,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import type { AuditRecord, AuditRecordType, WorkspaceUser } from "@/services/subchatClient";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { Avatar, formatDate, formatTime, getUser } from "./Shared";

export function AuditView({
  records,
  users,
  onRestore,
  embedded = false,
}: {
  records: AuditRecord[];
  users: WorkspaceUser[];
  onRestore: (type: AuditRecordType, id: string) => Promise<void>;
  embedded?: boolean;
}) {
  const [userFilter, setUserFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("hidden");
  const [restoring, setRestoring] = useState("");
  const [restoredCount, setRestoredCount] = useState(0);

  const visible = records.filter(
    (record) =>
      (userFilter === "all" || record.userId === userFilter) &&
      (typeFilter === "all" || record.type === typeFilter) &&
      (statusFilter === "all" || record.status === statusFilter),
  );
  const hiddenCount = records.filter((record) => record.status === "hidden").length;

  const restore = async (record: AuditRecord) => {
    setRestoring(record.id);
    try {
      await onRestore(record.type, record.recordId);
      setRestoredCount((count) => count + 1);
      toast.success("Item restored", { description: `${record.title} is visible again.` });
    } catch {
      toast.error("The item couldn’t be restored.");
    } finally {
      setRestoring("");
    }
  };

  return (
    <div className={embedded ? "h-full bg-background" : "h-full overflow-y-auto bg-background"}>
      <div className={embedded ? "p-0" : "mx-auto max-w-[1240px] px-6 py-7 lg:px-8"}>
        {!embedded && (
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-semibold tracking-[-0.03em]">Admin audit & restore</h1>
                <span className="rounded-full bg-primary/10 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-primary">
                  Admin
                </span>
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                Review hidden content and restore it without losing its history.
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-[11px] text-muted-foreground">
              <ShieldCheck className="h-4 w-4 text-success" />
              Soft-delete protection is on
            </div>
          </div>
        )}

        <div className="mt-6 grid grid-cols-3 gap-3">
          <AuditStat icon={EyeOff} value={hiddenCount} label="Hidden items" />
          <AuditStat
            icon={CheckCircle2}
            value={records.length - hiddenCount}
            label="Active items"
          />
          <AuditStat icon={ArchiveRestore} value={restoredCount} label="Restored this session" />
        </div>

        <section className="mt-6 overflow-hidden rounded-2xl border bg-card shadow-xs">
          <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center">
            <div className="min-w-0 flex-1">
              <h2 className="text-xs font-semibold">Content history</h2>
              <p className="mt-1 text-[10px] text-muted-foreground">
                Hidden items remain in local storage until you choose to restore them.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Select value={userFilter} onValueChange={setUserFilter}>
                <SelectTrigger size="sm" className="w-full text-xs lg:w-36">
                  <SelectValue placeholder="All users" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All users</SelectItem>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger size="sm" className="w-full text-xs lg:w-32">
                  <SelectValue placeholder="All types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All types</SelectItem>
                  <SelectItem value="message">Messages</SelectItem>
                  <SelectItem value="note">Notes</SelectItem>
                  <SelectItem value="media">Media</SelectItem>
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger size="sm" className="w-full text-xs lg:w-32">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="hidden">Hidden</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-xs">
              <thead>
                <tr className="border-b bg-secondary/45 text-[10px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-5 py-3 font-semibold">Item</th>
                  <th className="px-4 py-3 font-semibold">User</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Reason</th>
                  <th className="px-4 py-3 font-semibold">Updated</th>
                  <th className="px-5 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {visible.map((record) => {
                  const user = getUser(users, record.userId);
                  const TypeIcon =
                    record.type === "message"
                      ? MessageSquareText
                      : record.type === "note"
                        ? FileText
                        : ArchiveRestore;
                  return (
                    <tr key={record.id} className="transition-colors hover:bg-secondary/35">
                      <td className="max-w-64 px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
                            <TypeIcon className="h-3.5 w-3.5" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold">{record.title}</p>
                            <p className="mt-1 truncate text-[10px] text-muted-foreground">
                              {record.preview}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        {user && (
                          <div className="flex items-center gap-2">
                            <Avatar user={user} size="xs" />
                            <span className="whitespace-nowrap text-[11px]">{user.name}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-4 capitalize text-muted-foreground">{record.type}</td>
                      <td className="px-4 py-4">
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2 py-1 text-[10px] font-semibold",
                            record.status === "hidden"
                              ? "bg-warning/15 text-warning"
                              : "bg-success/10 text-success",
                          )}
                        >
                          {record.status === "hidden" ? "Hidden" : "Active"}
                        </span>
                      </td>
                      <td className="max-w-48 px-4 py-4">
                        <p
                          className="truncate text-[11px] text-muted-foreground"
                          title={record.reason}
                        >
                          {record.reason}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-[10px] text-muted-foreground">
                        {formatDate(record.updatedAt)}
                        <br />
                        <span className="text-muted-foreground/70">
                          {formatTime(record.updatedAt)}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        {record.status === "hidden" ? (
                          <button
                            onClick={() => void restore(record)}
                            disabled={restoring === record.id}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[11px] font-semibold text-primary transition-colors hover:bg-primary/5 disabled:opacity-50"
                          >
                            <RotateCcw className="h-3 w-3" />
                            {restoring === record.id ? "Restoring…" : "Restore"}
                          </button>
                        ) : (
                          <span className="text-[10px] text-muted-foreground">No action</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {visible.length === 0 && (
              <div className="py-16 text-center">
                <CheckCircle2 className="mx-auto h-6 w-6 text-success" />
                <h3 className="mt-3 text-sm font-semibold">Nothing to review</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  No records match these filters.
                </p>
              </div>
            )}
          </div>
          <div className="flex items-center justify-between border-t bg-secondary/30 px-5 py-3 text-[10px] text-muted-foreground">
            <span>{visible.length} records shown</span>
            <span>Local retention · No permanent deletion</span>
          </div>
        </section>
      </div>
    </div>
  );
}

function AuditStat({
  icon: Icon,
  value,
  label,
}: {
  icon: typeof EyeOff;
  value: number;
  label: string;
}) {
  return (
    <div className="rounded-2xl border bg-card p-4 shadow-xs sm:p-5">
      <Icon className="h-4 w-4 text-muted-foreground" />
      <p className="mt-3 text-2xl font-semibold tracking-[-0.03em]">{value}</p>
      <p className="mt-1 truncate text-[11px] text-muted-foreground">{label}</p>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  Send,
  Paperclip,
  Loader2,
  Download,
  FileText,
  X,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar } from "@/components/ui/avatar";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import {
  sendMessageAction,
  getMessageFileSignedUrlAction,
} from "../actions";

type Message = {
  id: string;
  job_id: string;
  sender_id: string;
  body: string | null;
  file_path: string | null;
  file_name: string | null;
  file_mime: string | null;
  created_at: string;
};

type Party = {
  id: string;
  full_name: string;
  avatar_url: string | null;
};

const MAX_FILE = 10 * 1024 * 1024;
const ALLOWED_FILE = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

export function Chat({
  jobId,
  initialMessages,
  me,
  counterparty,
}: {
  jobId: string;
  initialMessages: Message[];
  me: Party;
  counterparty: Party | null;
}) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Realtime subscription — Supabase opens a WebSocket and pushes
  // INSERTs for this job to all parties. The realtime server applies
  // RLS using the JWT on the WebSocket; if the JWT isn't set yet,
  // auth.uid() is NULL and our SELECT policy drops the broadcast.
  // We explicitly setAuth before subscribing to avoid that race.
  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;
    let channel: ReturnType<typeof supabase.channel> | null = null;

    (async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (cancelled) return;
      if (session) supabase.realtime.setAuth(session.access_token);

      channel = supabase
        .channel(`messages-${jobId}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "messages",
            filter: `job_id=eq.${jobId}`,
          },
          (payload) => {
            const next = payload.new as Message;
            setMessages((prev) =>
              prev.some((m) => m.id === next.id) ? prev : [...prev, next],
            );
          },
        )
        .subscribe();
    })();

    return () => {
      cancelled = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, [jobId]);

  // Auto-scroll to newest message.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  async function send(opts?: {
    file?: { path: string; name: string; mime: string };
  }) {
    const body = text.trim();
    if (!body && !opts?.file) return;
    setError(null);

    start(async () => {
      const r = await sendMessageAction({
        jobId,
        body: body || undefined,
        filePath: opts?.file?.path,
        fileName: opts?.file?.name,
        fileMime: opts?.file?.mime,
      });
      if ("error" in r && r.error) {
        setError(r.error);
        return;
      }
      // Optimistic update — append the inserted row locally so the
      // sender sees it immediately, even if realtime hasn't connected
      // yet. The realtime echo will be deduped by id below.
      if ("message" in r && r.message) {
        const m = r.message;
        setMessages((prev) =>
          prev.some((x) => x.id === m.id) ? prev : [...prev, m],
        );
      }
      setText("");
    });
  }

  async function uploadAndSend(file: File) {
    setError(null);
    if (!ALLOWED_FILE.includes(file.type)) {
      setError("Sadece JPG, PNG, WebP veya PDF yükleyebilirsiniz.");
      return;
    }
    if (file.size > MAX_FILE) {
      setError("Dosya 10 MB'ı geçemez.");
      return;
    }

    start(async () => {
      const supabase = createClient();
      const ext = file.name.split(".").pop() || "bin";
      const path = `${jobId}/messages/${Date.now()}-${crypto.randomUUID()}.${ext}`;

      const { error: upErr } = await supabase.storage
        .from("job-documents")
        .upload(path, file, { contentType: file.type, upsert: false });

      if (upErr) {
        setError("Yükleme başarısız: " + upErr.message);
        return;
      }

      // Send as a separate message with file payload.
      const r = await sendMessageAction({
        jobId,
        filePath: path,
        fileName: file.name,
        fileMime: file.type,
      });
      if ("error" in r && r.error) {
        setError(r.error);
        return;
      }
      if ("message" in r && r.message) {
        const m = r.message;
        setMessages((prev) =>
          prev.some((x) => x.id === m.id) ? prev : [...prev, m],
        );
      }
    });
  }

  const partiesById: Record<string, Party> = {};
  partiesById[me.id] = me;
  if (counterparty) partiesById[counterparty.id] = counterparty;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Mesajlar</CardTitle>
        <CardDescription>
          {counterparty ? (
            <span className="inline-flex items-center gap-1">
              <Link
                href={`/profil/${counterparty.id}`}
                className="inline-flex items-center gap-1.5 hover:underline"
              >
                <Avatar
                  src={counterparty.avatar_url}
                  name={counterparty.full_name}
                  size="sm"
                />
                <span className="font-medium">{counterparty.full_name}</span>
              </Link>{" "}
              ile iletişim. Mesajlar gerçek zamanlı iletilir.
            </span>
          ) : (
            "Karşı tarafla iletişim. Mesajlar gerçek zamanlı iletilir."
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div
          ref={scrollRef}
          className="rounded-md border bg-muted/20 p-3 max-h-96 min-h-48 overflow-y-auto space-y-3"
        >
          {messages.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              Henüz mesaj yok. İlk mesajı gönderin.
            </p>
          ) : (
            messages.map((m) => (
              <MessageRow
                key={m.id}
                message={m}
                isMine={m.sender_id === me.id}
                sender={partiesById[m.sender_id]}
                jobId={jobId}
              />
            ))
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-end gap-2">
            <Textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Mesajınızı yazın..."
              rows={2}
              maxLength={4000}
              className="resize-none"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              disabled={pending}
            />
            <div className="flex flex-col gap-1">
              <label>
                <input
                  type="file"
                  className="hidden"
                  accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                  disabled={pending}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadAndSend(f);
                    e.target.value = "";
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={pending}
                  asChild
                >
                  <span
                    className="cursor-pointer"
                    aria-label="Dosya ekle"
                  >
                    <Paperclip className="h-4 w-4" />
                  </span>
                </Button>
              </label>
              <Button
                type="button"
                size="icon"
                onClick={() => send()}
                disabled={pending || !text.trim()}
                aria-label="Gönder"
              >
                {pending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Enter ile gönder · Shift+Enter satır atla · Dosya: JPG, PNG,
            WebP, PDF (maks. 10 MB)
          </p>
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

function MessageRow({
  message,
  isMine,
  sender,
  jobId,
}: {
  message: Message;
  isMine: boolean;
  sender: Party | undefined;
  jobId: string;
}) {
  const dt = new Date(message.created_at);
  const isImage = message.file_mime?.startsWith("image/");

  return (
    <div
      className={cn(
        "flex items-end gap-2",
        isMine ? "justify-end" : "justify-start",
      )}
    >
      {!isMine && sender ? (
        <Link href={`/profil/${sender.id}`} className="shrink-0">
          <Avatar src={sender.avatar_url} name={sender.full_name} size="sm" />
        </Link>
      ) : null}
      <div
        className={cn(
          "max-w-[75%] rounded-2xl px-3 py-2 text-sm space-y-1",
          isMine
            ? "bg-primary text-primary-foreground rounded-br-sm"
            : "bg-background border rounded-bl-sm",
        )}
      >
        {!isMine && sender ? (
          <div className="text-xs font-medium opacity-80">
            {sender.full_name}
          </div>
        ) : null}
        {message.file_path && message.file_name ? (
          <FileBlock
            jobId={jobId}
            filePath={message.file_path}
            fileName={message.file_name}
            isImage={!!isImage}
            onDarkBg={isMine}
          />
        ) : null}
        {message.body ? (
          <p className="whitespace-pre-wrap break-words">{message.body}</p>
        ) : null}
        <div
          className={cn(
            "text-[10px]",
            isMine
              ? "text-primary-foreground/70"
              : "text-muted-foreground",
          )}
        >
          {dt.toLocaleString("tr-TR", {
            dateStyle: "short",
            timeStyle: "short",
          })}
        </div>
      </div>
    </div>
  );
}

function FileBlock({
  jobId,
  filePath,
  fileName,
  isImage,
  onDarkBg,
}: {
  jobId: string;
  filePath: string;
  fileName: string;
  isImage: boolean;
  onDarkBg: boolean;
}) {
  const [pending, start] = useTransition();
  const [imgUrl, setImgUrl] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // For images, fetch a signed URL on mount so we can render inline.
  useEffect(() => {
    if (!isImage) return;
    let cancelled = false;
    (async () => {
      const r = await getMessageFileSignedUrlAction(jobId, filePath);
      if (cancelled) return;
      if ("error" in r) setErr(r.error);
      else setImgUrl(r.url);
    })();
    return () => {
      cancelled = true;
    };
  }, [isImage, jobId, filePath]);

  function download() {
    setErr(null);
    start(async () => {
      const r = await getMessageFileSignedUrlAction(jobId, filePath);
      if ("error" in r) {
        setErr(r.error);
        return;
      }
      window.open(r.url, "_blank", "noopener,noreferrer");
    });
  }

  if (isImage) {
    return imgUrl ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={imgUrl}
        alt={fileName}
        className="rounded max-h-60 max-w-full cursor-pointer"
        onClick={() => window.open(imgUrl, "_blank", "noopener,noreferrer")}
      />
    ) : (
      <div
        className={cn(
          "text-xs",
          onDarkBg ? "text-primary-foreground/80" : "text-muted-foreground",
        )}
      >
        {err ?? "Görsel yükleniyor…"}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={download}
      disabled={pending}
      className={cn(
        "flex items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium border",
        onDarkBg
          ? "bg-primary-foreground/10 border-primary-foreground/20 hover:bg-primary-foreground/20"
          : "bg-muted/50 hover:bg-muted",
      )}
    >
      {pending ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <FileText className="h-3.5 w-3.5" />
      )}
      <span className="max-w-[200px] truncate">{fileName}</span>
      <Download className="h-3.5 w-3.5 opacity-70" />
    </button>
  );
}

// Unused but exported to keep types tidy if future iterations need it.
export type { Message, Party };
export { X };

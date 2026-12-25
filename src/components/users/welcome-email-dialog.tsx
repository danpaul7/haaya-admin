"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Mail } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import type { EmailPreview } from "@/types/api";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function WelcomeEmailDialog({
  accessToken,
  userId,
  email,
  displayName,
}: {
  accessToken: string;
  userId: string;
  email: string;
  displayName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<EmailPreview | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [sending, setSending] = useState(false);

  const openDialog = async () => {
    setOpen(true);
    if (preview) return;
    setLoadingPreview(true);
    try {
      setPreview(await apiClient.getWelcomeEmailPreview(accessToken, displayName));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load the email preview");
    } finally {
      setLoadingPreview(false);
    }
  };

  const send = async () => {
    setSending(true);
    try {
      const result = await apiClient.sendWelcomeEmail(accessToken, userId);
      if (result.delivered) {
        toast.success(`Welcome email sent to ${email}`);
        setOpen(false);
      } else {
        toast.warning("Email delivery isn't configured on this server (RESEND_API_KEY missing)");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send the welcome email");
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => void openDialog()}>
        <Mail className="mr-1.5 h-3.5 w-3.5" />
        Welcome email
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Welcome email</DialogTitle>
            <DialogDescription>
              {preview ? `Subject: ${preview.subject}` : "Sent automatically after signup. Preview it or send it again."}
            </DialogDescription>
          </DialogHeader>
          <div className="h-[60vh] overflow-hidden rounded-lg border border-border bg-muted">
            {loadingPreview ? (
              <p className="p-6 text-sm text-muted-foreground">Loading preview…</p>
            ) : preview ? (
              <iframe
                title="Welcome email preview"
                srcDoc={preview.html}
                sandbox=""
                className="h-full w-full bg-white"
              />
            ) : (
              <p className="p-6 text-sm text-muted-foreground">Preview unavailable.</p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Close
            </Button>
            <Button variant="teal" disabled={sending} onClick={() => void send()}>
              {sending ? "Sending…" : `Send to ${email}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

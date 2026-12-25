"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Ban, Eye, EyeOff, KeyRound, Pencil, Trash2 } from "lucide-react";
import type { User } from "@/types/api";
import { apiClient } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Mode = "edit" | "password" | "delete" | null;

export function AdminActions({
  admin,
  accessToken,
  currentUserId,
}: {
  admin: User;
  accessToken: string;
  currentUserId?: string;
}) {
  const router = useRouter();
  const isSelf = currentUserId === admin.id;
  const [mode, setMode] = useState<Mode>(null);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState(admin.displayName ?? "");
  const [email, setEmail] = useState(admin.email ?? "");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  const close = () => {
    setMode(null);
    setPassword("");
    setConfirm("");
    setName(admin.displayName ?? "");
    setEmail(admin.email ?? "");
  };

  const run = async (fn: () => Promise<unknown>, success: string) => {
    setLoading(true);
    try {
      await fn();
      toast.success(success);
      close();
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed");
    } finally {
      setLoading(false);
    }
  };

  const toggleStatus = () => {
    const next = admin.status === "active" ? "suspended" : "active";
    return run(
      () => apiClient.updateAdmin(accessToken, admin.id, { status: next }),
      next === "suspended" ? "Admin suspended" : "Admin reactivated",
    );
  };

  const canViewPayloads = (admin.adminPermissions ?? []).includes("ai_payloads");
  const canHoldPayloadAccess = admin.role !== "ai_admin";
  const togglePayloadAccess = () =>
    run(
      () =>
        apiClient.updateAdmin(accessToken, admin.id, {
          adminPermissions: canViewPayloads
            ? (admin.adminPermissions ?? []).filter((p) => p !== "ai_payloads")
            : [...(admin.adminPermissions ?? []), "ai_payloads"],
        }),
      canViewPayloads ? "AI payload access revoked" : "AI payload access granted",
    );

  return (
    <>
      <div className="flex items-center justify-end gap-1">
        {canHoldPayloadAccess ? (
          <ActionIcon
            label={canViewPayloads ? "Revoke AI payload access" : "Grant AI payload access"}
            onClick={togglePayloadAccess}
          >
            {canViewPayloads ? <EyeOff /> : <Eye />}
          </ActionIcon>
        ) : null}
        <ActionIcon label="Edit details" onClick={() => setMode("edit")}>
          <Pencil />
        </ActionIcon>
        {admin.role === "ai_admin" ? null : (
          <ActionIcon label="Set password" onClick={() => setMode("password")}>
            <KeyRound />
          </ActionIcon>
        )}
        <ActionIcon
          label={admin.status === "active" ? "Suspend" : "Reactivate"}
          disabled={isSelf}
          onClick={toggleStatus}
        >
          <Ban />
        </ActionIcon>
        <ActionIcon
          label="Delete"
          disabled={isSelf}
          destructive
          onClick={() => setMode("delete")}
        >
          <Trash2 />
        </ActionIcon>
      </div>

      <Dialog open={mode === "edit"} onOpenChange={(o) => !o && close()}>
        <DialogContent>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              run(
                () =>
                  apiClient.updateAdmin(accessToken, admin.id, {
                    displayName: name.trim(),
                    email: email.trim(),
                  }),
                "Admin updated",
              );
            }}
          >
            <DialogHeader>
              <DialogTitle>Edit admin</DialogTitle>
              <DialogDescription>Update the name and login email for this account.</DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor={`edit-name-${admin.id}`}>Full name</Label>
              <Input
                id={`edit-name-${admin.id}`}
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`edit-email-${admin.id}`}>Email</Label>
              <Input
                id={`edit-email-${admin.id}`}
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={close}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "Saving…" : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={mode === "password"} onOpenChange={(o) => !o && close()}>
        <DialogContent>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (password !== confirm) {
                toast.error("Passwords do not match");
                return;
              }
              run(
                () => apiClient.updateAdmin(accessToken, admin.id, { password }),
                "Password updated",
              );
            }}
          >
            <DialogHeader>
              <DialogTitle>Set password</DialogTitle>
              <DialogDescription>
                Give {admin.displayName ?? admin.email} a new password they can use at sign-in.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor={`pw-${admin.id}`}>New password</Label>
              <Input
                id={`pw-${admin.id}`}
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`pw2-${admin.id}`}>Confirm password</Label>
              <Input
                id={`pw2-${admin.id}`}
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={close}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "Saving…" : "Update password"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={mode === "delete"} onOpenChange={(o) => !o && close()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this admin?</DialogTitle>
            <DialogDescription>
              {admin.displayName ?? admin.email} will no longer be able to sign in to Haaya Nutrition Admin.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={loading}
              onClick={() =>
                run(
                  () => apiClient.deleteAdmin(accessToken, admin.id),
                  "Admin deleted",
                )
              }
            >
              {loading ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function ActionIcon({
  label,
  onClick,
  disabled,
  destructive,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  destructive?: boolean;
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          disabled={disabled}
          className={destructive ? "text-destructive hover:text-destructive" : ""}
          onClick={onClick}
        >
          {children}
          <span className="sr-only">{label}</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

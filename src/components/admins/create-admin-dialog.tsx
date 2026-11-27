"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Copy, Plus } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function CreateAdminDialog({ accessToken }: { accessToken: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [created, setCreated] = useState<{ email: string; password: string; name: string } | null>(
    null,
  );
  const [form, setForm] = useState({
    displayName: "",
    email: "",
    password: "",
    confirm: "",
  });

  const reset = () => {
    setForm({ displayName: "", email: "", password: "", confirm: "" });
    setCreated(null);
    setLoading(false);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirm) {
      toast.error("Passwords do not match");
      return;
    }
    if (form.password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }

    setLoading(true);
    try {
      await apiClient.createAdmin(accessToken, {
        displayName: form.displayName.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      setCreated({
        name: form.displayName.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      toast.success("Admin account created");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create admin");
    } finally {
      setLoading(false);
    }
  };

  const copyCredentials = async () => {
    if (!created) return;
    await navigator.clipboard.writeText(
      `Haaya Nutrition Admin\nEmail: ${created.email}\nPassword: ${created.password}`,
    );
    toast.success("Credentials copied");
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="teal">
          <Plus className="h-4 w-4" />
          Add admin
        </Button>
      </DialogTrigger>
      <DialogContent>
        {created ? (
          <>
            <DialogHeader>
              <DialogTitle>Share these credentials</DialogTitle>
              <DialogDescription>
                {created.name} can sign in at the admin login with the email and password below.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 rounded-lg border border-white/10 bg-white/[0.03] p-4 text-sm">
              <p>
                <span className="text-muted-foreground">Name</span>
                <br />
                {created.name}
              </p>
              <p>
                <span className="text-muted-foreground">Email</span>
                <br />
                {created.email}
              </p>
              <p>
                <span className="text-muted-foreground">Password</span>
                <br />
                <span className="font-mono">{created.password}</span>
              </p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={copyCredentials}>
                <Copy className="h-4 w-4" />
                Copy
              </Button>
              <Button onClick={() => setOpen(false)}>Done</Button>
            </DialogFooter>
          </>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Add admin</DialogTitle>
              <DialogDescription>
                Create a console login. They will use this email and password on the sign-in page.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="admin-name">Full name</Label>
              <Input
                id="admin-name"
                required
                value={form.displayName}
                onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))}
                placeholder="Jordan Lee"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-email">Email</Label>
              <Input
                id="admin-email"
                type="email"
                required
                autoComplete="off"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="jordan@haaya.nutrition"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-password">Password</Label>
              <Input
                id="admin-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                placeholder="At least 8 characters"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-confirm">Confirm password</Label>
              <Input
                id="admin-confirm"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={form.confirm}
                onChange={(e) => setForm((f) => ({ ...f, confirm: e.target.value }))}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="teal" disabled={loading}>
                {loading ? "Creating…" : "Create account"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

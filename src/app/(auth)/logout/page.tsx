"use client";

import { signOut } from "next-auth/react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function LogoutPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const confirm = async () => {
    setLoading(true);
    await signOut({ callbackUrl: "/login" });
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md"
      >
        <Card>
          <CardHeader className="items-center text-center">
            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/15 text-destructive">
              <LogOut className="h-5 w-5" />
            </div>
            <CardTitle>Sign out of Haaya Nutrition Admin?</CardTitle>
            <CardDescription>
              You will need your admin credentials to come back to the command center.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => router.back()} disabled={loading}>
              Stay
            </Button>
            <Button variant="destructive" className="flex-1" onClick={confirm} disabled={loading}>
              {loading ? "Signing out…" : "Sign out"}
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}

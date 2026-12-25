import Link from "next/link";
import { Header } from "@/components/layout/header";
import { PageMotion } from "@/components/motion/page-motion";
import { Button } from "@/components/ui/button";

export default function ForbiddenPage() {
  return (
    <>
      <Header title="Not available" description="This console area is limited to full admin accounts." />
      <PageMotion>
        <div className="flex flex-1 items-center justify-center p-6">
          <div className="max-w-md rounded-xl border border-border bg-white p-6 text-center">
            <p className="text-sm text-muted-foreground">
              Your AI Admin role can view aggregate analytics only. User records, billing changes,
              and account management stay with full admins.
            </p>
            <Button asChild className="mt-4" variant="teal">
              <Link href="/">Back to dashboard</Link>
            </Button>
          </div>
        </div>
      </PageMotion>
    </>
  );
}

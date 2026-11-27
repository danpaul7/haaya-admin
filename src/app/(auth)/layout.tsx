export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(900px_500px_at_0%_0%,rgba(45,212,191,0.1),transparent_50%),radial-gradient(800px_400px_at_100%_100%,rgba(56,189,248,0.08),transparent_50%)]" />
      <div className="relative">{children}</div>
    </div>
  );
}

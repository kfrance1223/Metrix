import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 text-center">
      <h1 className="text-lg font-semibold text-foreground">Page not found</h1>
      <p className="mt-1 text-sm text-muted-foreground">The link may be old or mistyped.</p>
      <Link href="/" className="mt-4 text-sm font-medium text-foreground underline">
        Go to your dashboard
      </Link>
    </main>
  );
}

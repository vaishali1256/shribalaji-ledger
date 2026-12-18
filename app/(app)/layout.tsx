import Link from "next/link";
import { logout } from "@/app/actions";
import { requireUser } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-hairline bg-canvas/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-5 sm:px-8">
          <Link href="/" className="text-[17px] font-semibold tracking-tight">
            Ledger
          </Link>
          <div className="flex items-center gap-4">
            <span className="hidden text-[14px] text-muted sm:inline">{user.username}</span>
            <form action={logout}>
              <button type="submit" className="text-[14px] font-medium text-accent">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 pb-20 pt-8 sm:px-8">{children}</main>
    </div>
  );
}

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "@/components/LoginForm";

export const metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");
  return (
    <main className="flex min-h-dvh items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-10 text-center">
          <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl bg-accent text-2xl font-semibold text-accent-ink">
            ₹
          </div>
          <h1 className="text-[28px] font-semibold tracking-tight">Ledger</h1>
          <p className="mt-1.5 text-[15px] text-muted">Sign in to continue.</p>
        </div>
        <div className="rounded-3xl bg-surface p-7 shadow-card">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}

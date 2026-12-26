import type { Metadata } from "next";
import { Suspense } from "react";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { Logo } from "@/components/Logo";
import { safeNextPath } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Sign in · Summit" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="grid min-h-[calc(100dvh/var(--zoom))] place-items-center px-4 py-10">
      <div className="flex w-full max-w-sm flex-col gap-6 rounded-hero bg-card p-8 shadow-[0_8px_24px_-12px_rgb(0_0_0/0.18)]">
        <div className="flex items-center gap-2.5">
          <Logo className="size-9" />
          <h1 className="text-3xl font-bold">Summit</h1>
        </div>
        <p className="text-mute">
          A calm daily planner. Tick off habits and tasks, and climb to the summit of your day.
        </p>
        <Suspense fallback={<GoogleSignInButton />}>
          <SignInOptions searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function SignInOptions({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const next = safeNextPath(typeof params.next === "string" ? params.next : null);
  const failed = typeof params.error === "string";

  return (
    <>
      {failed ? (
        <p role="alert" className="rounded-xl bg-bg px-4 py-3 text-sm font-semibold">
          Sign-in didn&apos;t finish. Please try again.
        </p>
      ) : null}
      <GoogleSignInButton next={next} />
    </>
  );
}

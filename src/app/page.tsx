import { Suspense } from "react";
import { Logo } from "@/components/Logo";
import { TodayList, TodayListSkeleton } from "@/components/today/TodayList";

export default function TodayPage() {
  return (
    <div className="mx-auto max-w-[1240px] px-[clamp(16px,3vw,32px)] pt-4 pb-28">
      <header className="flex items-center gap-2.5 pt-2 pb-[18px]">
        <Logo className="size-[34px]" />
        <p className="flex-1 font-heading text-[22px] font-bold">Summit</p>
        <form action="/auth/signout" method="post">
          <button
            type="submit"
            className="h-11 rounded-2xl border border-line bg-card px-4 font-semibold hover:border-acc"
          >
            Sign out
          </button>
        </form>
      </header>

      <main className="flex flex-col gap-4">
        <Suspense fallback={<TodayListSkeleton />}>
          <TodayList />
        </Suspense>
      </main>
    </div>
  );
}

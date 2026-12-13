"use client";

import { useSyncExternalStore } from "react";
import { formatLongDate, greeting } from "@/lib/greeting";

// The greeting and date depend on the viewer's local clock, so they are
// rendered in the browser only. The snapshot changes at most once a minute.
function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 60_000);
  return () => clearInterval(id);
}

function getSnapshot(): string {
  const now = new Date();
  return `${greeting(now.getHours())}|${formatLongDate(now)}`;
}

function getServerSnapshot(): null {
  return null;
}

export function TodayGreeting({ name }: { name?: string }) {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [hello, date] = snapshot ? snapshot.split("|") : [null, null];

  return (
    <div className="min-h-[4.5rem]">
      <h2 className="text-2xl font-bold sm:text-3xl">
        {hello ? (name ? `${hello}, ${name}` : hello) : " "}
      </h2>
      <p className="mt-1 text-mute">{date ?? " "}</p>
    </div>
  );
}

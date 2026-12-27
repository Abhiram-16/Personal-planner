"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";
import { Modal } from "@/components/shell/Modal";
import { primaryButton, quietButton } from "../ui";

/** Shows a new key the one time it exists in full, with a way to copy it. */
export function NewKeyDialog({ apiKey, onClose }: { apiKey: string; onClose: () => void }) {
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(apiKey);
      setCopied("yes");
    } catch {
      setCopied("failed");
    }
  }

  return (
    <Modal label="Your new key" onClose={onClose}>
      <form method="dialog" className="flex flex-col gap-3 p-1">
        <h2 className="text-xl">Copy your new key</h2>
        <p className="text-mute">
          You won&apos;t see it again. Paste it into the app you&apos;re connecting. If you lose it,
          revoke it and make another.
        </p>
        <output
          aria-label="New key"
          className="block rounded-xl border border-line bg-card2 px-3 py-2.5 font-mono text-sm break-all select-all"
        >
          {apiKey}
        </output>
        <p className="min-h-5 text-sm font-semibold text-soft-ink" role="status">
          {copied === "yes" && "Copied."}
          {copied === "failed" && "Couldn't copy. Select the key and copy it yourself."}
        </p>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={copy} className={quietButton}>
            <Icon name={copied === "yes" ? "check" : "copy"} />
            {copied === "yes" ? "Copied" : "Copy key"}
          </button>
          <button type="submit" className={primaryButton}>
            Done
          </button>
        </div>
      </form>
    </Modal>
  );
}

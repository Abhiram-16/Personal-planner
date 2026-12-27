"use client";

import { useState, useTransition } from "react";
import { createApiKeyAction, revokeApiKeyAction } from "@/app/settings/actions";
import { Icon } from "@/components/icons";
import { Modal } from "@/components/shell/Modal";
import { field, primaryButton, quietButton } from "../ui";
import { NewKeyDialog } from "./NewKeyDialog";

/** A key as the list shows it, with its dates already in words. */
export type ShownKey = { id: string; name: string; prefix: string; created: string; used: string };

/**
 * Settings > Connections: make a personal access key (shown once), see when
 * each key was last used, and revoke the ones no longer needed.
 */
export function ApiKeys({ keys, max }: { keys: ShownKey[]; max: number }) {
  const [newKey, setNewKey] = useState<string | null>(null);
  const full = keys.length >= max;

  return (
    <section className="card flex flex-col gap-4 p-5" aria-labelledby="keys-title">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 id="keys-title" className="text-[17px]">
            Personal access keys
          </h2>
          <p className="mt-1 max-w-prose text-sm text-mute">
            A key lets an app act as you in Summit. Claude uses one to read and update your planner.
            Treat it like a password.
          </p>
        </div>
        <p className="text-sm text-mute">
          {keys.length} of {max}
        </p>
      </div>

      {full ? (
        <p className="rounded-xl bg-soft px-3 py-2.5 text-sm font-semibold text-soft-ink">
          You have {max} keys, the most allowed. Revoke one you no longer use to make another.
        </p>
      ) : (
        <CreateKey onCreated={setNewKey} />
      )}

      {keys.length === 0 ? (
        <p className="text-sm text-mute">No keys yet. Make one to connect Claude.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line border-t border-line">
          {keys.map((key) => (
            <KeyRow key={key.id} apiKey={key} />
          ))}
        </ul>
      )}

      {newKey && <NewKeyDialog apiKey={newKey} onClose={() => setNewKey(null)} />}
    </section>
  );
}

function CreateKey({ onCreated }: { onCreated: (key: string) => void }) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const empty = name.trim() === "";

  return (
    <form
      className="flex flex-col gap-1.5"
      onSubmit={(event) => {
        event.preventDefault();
        if (empty || pending) return;
        startTransition(async () => {
          const result = await createApiKeyAction({ name });
          if (result.ok) {
            setName("");
            setError(null);
            onCreated(result.key);
          } else {
            setError(result.error);
          }
        });
      }}
    >
      <label htmlFor="key-name" className="text-sm font-semibold">
        Key name
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          id="key-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={40}
          placeholder="For example, Claude"
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "key-error" : undefined}
          className={`${field} min-w-0 flex-1 basis-56`}
        />
        <button type="submit" disabled={empty || pending} className={primaryButton}>
          {pending ? "Making…" : "Create key"}
        </button>
      </div>
      {error && (
        <p id="key-error" role="alert" className="text-sm font-semibold text-soft-ink">
          {error}
        </p>
      )}
    </form>
  );
}

function KeyRow({ apiKey }: { apiKey: ShownKey }) {
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <span className="grid size-10 flex-none place-items-center rounded-xl bg-soft text-soft-ink">
        <Icon name="key" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{apiKey.name}</p>
        <p className="text-sm text-mute">
          <span className="font-mono">{apiKey.prefix}…</span>
          <span className="hidden sm:inline"> · </span>
          <span className="block sm:inline">{apiKey.created}</span>
          <span className="hidden sm:inline"> · </span>
          <span className="block sm:inline">{apiKey.used}</span>
        </p>
        {failed && (
          <p role="alert" className="text-sm font-semibold text-soft-ink">
            Couldn&apos;t revoke it. Check your connection and try again.
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={() => setConfirming(true)}
        disabled={pending}
        className={quietButton}
        aria-label={`Revoke ${apiKey.name}`}
      >
        <Icon name="trash" />
        {pending ? "Revoking…" : "Revoke"}
      </button>

      {confirming && (
        <Modal label={`Revoke ${apiKey.name}?`} onClose={() => setConfirming(false)}>
          <form
            method="dialog"
            className="flex flex-col gap-3 p-1"
            onSubmit={(event) => {
              if ((event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") !== "revoke")
                return;
              setFailed(false);
              startTransition(async () => {
                try {
                  await revokeApiKeyAction({ id: apiKey.id });
                } catch {
                  setFailed(true);
                }
              });
            }}
          >
            <h2 className="text-xl">Revoke &ldquo;{apiKey.name}&rdquo;?</h2>
            <p className="text-mute">
              Any app using this key loses access straight away. This can&apos;t be undone, but you
              can make a new key at any time.
            </p>
            <div className="flex justify-end gap-2">
              <button type="submit" value="cancel" className={quietButton} autoFocus>
                Cancel
              </button>
              <button type="submit" value="revoke" className={primaryButton}>
                Revoke key
              </button>
            </div>
          </form>
        </Modal>
      )}
    </li>
  );
}

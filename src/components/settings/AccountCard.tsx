import { Icon } from "@/components/icons";

/** Who is signed in, and a way out. */
export function AccountCard() {
  return (
    <section className="card p-5" aria-labelledby="account-title">
      <form
        action="/auth/signout"
        method="post"
        className="flex flex-wrap items-center justify-between gap-3"
      >
        <div>
          <h2 id="account-title" className="text-[17px]">
            Account
          </h2>
          <p className="text-sm text-mute">Signed in with Google.</p>
        </div>
        <button
          type="submit"
          className="flex h-11 items-center gap-2 rounded-[14px] border border-line bg-card px-3.5 font-semibold text-mute transition-colors hover:text-ink"
        >
          <Icon name="signOut" />
          Sign out
        </button>
      </form>
    </section>
  );
}

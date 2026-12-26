import { Icon } from "@/components/icons";
import { ThemeSwitch } from "@/components/shell/ThemeSwitch";

/** Theme and sign out. Full appearance settings come later. */
export function AccountCard() {
  return (
    <section className="card flex flex-col gap-4 p-5" aria-labelledby="account-title">
      <h2 id="account-title" className="text-[17px]">
        Account
      </h2>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="font-semibold">Theme</span>
        <ThemeSwitch />
      </div>
      <form
        action="/auth/signout"
        method="post"
        className="flex items-center justify-between gap-3 border-t border-line pt-4"
      >
        <span className="font-semibold">Signed in with Google</span>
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

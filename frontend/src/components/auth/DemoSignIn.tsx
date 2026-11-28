// Clinic account panel. Signed out, it explains what signing in shows and opens the
// Patient / Doctor portal page (all sign-in goes through that page's role and status checks).
// Signed in, it says whose clinic data is shown. Presentation only: labels and callbacks come in.
import { useId, type ReactNode } from "react";
import { Icon } from "../Icon";
import { button, panel } from "../ui";

export type DemoSignInLabels = {
  title: string;
  intro: string;
  signIn: string;
  signedIn: string;
};

export function DemoSignIn({
  accountName,
  onSignIn,
  labels,
  children,
}: {
  /** Signed-in account's display name, or null when signed out. */
  accountName: string | null;
  /** Open the portal sign-in page. */
  onSignIn: () => void;
  labels: DemoSignInLabels;
  /** Extra notes under the panel (e.g. which data is shown). */
  children?: ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={`${id}-title`} className={`${panel} p-4 md:p-5`}>
      <h3 id={`${id}-title`} className="font-semibold flex items-center gap-2">
        <Icon name="people" className="text-teal-800" />
        {labels.title}
      </h3>
      {accountName ? (
        <p className="mt-2 text-sm" role="status">
          {labels.signedIn}
        </p>
      ) : (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600 max-w-prose">{labels.intro}</p>
          <button type="button" onClick={onSignIn} className={`${button} bg-teal-700 text-white`}>
            {labels.signIn}
          </button>
        </div>
      )}
      {children}
    </section>
  );
}

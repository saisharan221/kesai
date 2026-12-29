import { button } from "@cc/ui";
import { Show, SignInButton, UserButton } from "@clerk/tanstack-react-start";

/**
 * Log in, or the signed-in person's account. Signing up is one link away in the log-in dialog, and
 * happens by itself when someone connects an agent. Renders nothing unless Clerk is fully
 * configured, so no Clerk component (or hook) ever runs outside `<ClerkProvider>`.
 */
export function AuthControls({ clerkEnabled }: { clerkEnabled: boolean }) {
  if (!clerkEnabled) return null;
  return (
    <>
      <Show when="signed-in">
        <UserButton />
      </Show>
      <Show when="signed-out">
        <SignInButton mode="modal">
          <button type="button" className={button("outline", "sm", "h-9 px-4")}>
            Log in
          </button>
        </SignInButton>
      </Show>
    </>
  );
}

// A part of the page whose script comes later, when somebody is near it. If that script never comes,
// because the connection broke or a newer version of the site has taken its place, only this part
// stays as it was. Without this, React would take the whole page away with it.
import { Component, lazy, type ReactNode, Suspense } from "react";

/** How long it waits before it asks a second time (ms). */
const AGAIN = 1500;

/** Like React's lazy, but a script that didn't come is asked for once more. */
export const later: typeof lazy = (get) =>
  lazy(() =>
    get().catch(async () => {
      await new Promise((wait) => setTimeout(wait, AGAIN));
      return get();
    }),
  );

interface LaterProps {
  /** What is there until then. */
  until?: ReactNode;
  /** What is there if it never comes; the same, if not given. */
  instead?: ReactNode;
  children: ReactNode;
}

export class Later extends Component<LaterProps, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    const { until = null, instead = until, children } = this.props;
    return this.state.failed ? instead : <Suspense fallback={until}>{children}</Suspense>;
  }
}

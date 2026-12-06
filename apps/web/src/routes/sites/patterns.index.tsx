// /sites/patterns has no page of its own: every pattern is reached from /sites.
import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/sites/patterns/")({
  beforeLoad: () => {
    throw redirect({ to: "/sites", statusCode: 301 });
  },
});

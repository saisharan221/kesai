import { cn } from "@cc/ui";

/** The library's own mark, or its initials on a quiet disc when it has none. */
export function LibMark({
  name,
  logo,
  size = "md",
}: {
  name: string;
  logo?: string | null;
  size?: "sm" | "md" | "lg";
}) {
  const cls =
    size === "lg"
      ? "size-16 rounded-tile"
      : size === "md"
        ? "size-9 rounded-item"
        : "size-7 rounded-mini";
  if (logo) {
    return (
      <img
        src={logo}
        alt=""
        width={size === "lg" ? 64 : 36}
        height={size === "lg" ? 64 : 36}
        loading="lazy"
        decoding="async"
        className={cn("shrink-0 bg-surface-2 object-cover", cls)}
      />
    );
  }
  const letters = name
    .replace(/[^A-Za-z0-9 ]/g, "")
    .split(/\s+/)
    .map((w) => w[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center bg-surface-2 font-mono text-fg-muted",
        size === "lg" ? "text-base" : "text-meta",
        cls,
      )}
    >
      {letters || "?"}
    </span>
  );
}

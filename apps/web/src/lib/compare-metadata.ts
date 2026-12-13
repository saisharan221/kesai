interface ComparisonMetadataInput {
  type: string;
  label: string;
  libraryCount: number;
  entries: ReadonlyArray<{ library: string }>;
}

/** Keep comparison metadata grounded in the libraries actually loaded on the page. */
export function comparisonMetadata({
  type,
  label,
  libraryCount,
  entries,
}: ComparisonMetadataInput) {
  const hasShadcn = entries.some((entry) => entry.library.toLowerCase() === "shadcn/ui");
  if (type === "accordion" && libraryCount > 1 && hasShadcn) {
    return {
      title: "shadcn/ui accordion alternatives compared live",
      description:
        "Compare shadcn/ui accordion with alternatives side by side. Try live previews and review primitives, measured size, licences and install commands.",
    };
  }
  return {
    title: libraryCount
      ? `${label}: ${libraryCount} libraries compared live`
      : `${label} components compared`,
    description: libraryCount
      ? `${libraryCount} ${label.toLowerCase()} components from different libraries, live and side by side, with licence, install command and measured facts for each.`
      : `Compare ${label.toLowerCase()} components across open-source UI libraries.`,
  };
}

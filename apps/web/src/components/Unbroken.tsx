/** Text whose words keep to one line, also those with a hyphen: "clip-path", "open-source". */
export function Unbroken({ children }: { children: string }) {
  return children.split(/(\S*\w-\w\S*)/).map((part, i) =>
    i % 2 ? (
      <span key={`${i}${part}`} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

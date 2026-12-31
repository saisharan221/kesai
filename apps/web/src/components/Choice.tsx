// One line of a list to choose from: a name and what it is about, with a picture or without. The
// name is the button, so a screen reader hears a short one, and all of the line answers to it.
import type { ReactNode } from "react";

export function Choice({
  picture,
  name,
  lesson,
  chosen,
  onChoose,
}: {
  picture?: ReactNode;
  name: string;
  lesson?: string;
  chosen: boolean;
  onChoose: () => void;
}) {
  return (
    <li className="choice" data-chosen={chosen || undefined}>
      {picture}
      <div>
        <button type="button" className="choice-name" aria-pressed={chosen} onClick={onChoose}>
          {name}
        </button>
        {lesson && <p>{lesson}</p>}
      </div>
    </li>
  );
}

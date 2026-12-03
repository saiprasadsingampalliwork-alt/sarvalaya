/**
 * Text whose letters roll up on hover, with a copy rolling in from below.
 * Needs a parent with the `group` class (for example a button or link). Screen readers get
 * the plain text once; the letters are hidden from them.
 */
export function RollText({ text }: { text: string }) {
  return (
    <span className="roll">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="roll-letters">
        {Array.from(text).map((char, index) => {
          const shown = char === " " ? " " : char;
          return (
            <span key={index} className="roll-letter" data-char={shown} style={{ "--i": index } as React.CSSProperties}>
              {shown}
            </span>
          );
        })}
      </span>
    </span>
  );
}

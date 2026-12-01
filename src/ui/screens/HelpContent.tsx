const ROWS: readonly (readonly [string, string])[] = [
  ["H", "Hit"],
  ["S", "Stand"],
  ["D", "Double"],
  ["P", "Split"],
  ["R", "Surrender"],
  ["Space / Enter", "Deal / Deal next hand"],
  ["Y / N", "Take / decline insurance (Esc declines)"],
  ["1 / 2 / 3", "Add a 1 / 5 / 25 chip"],
  ["Backspace", "Remove the last chip"],
  ["C", "Read the count aloud"],
  ["?", "This list"],
  ["Esc", "Close a sheet or dialog; skip a celebration"],
];

export function HelpContent() {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-subhead text-[var(--text-secondary)]">Shortcuts work on the Play tab when you are not typing in a field.</p>
      <table className="w-full text-subhead">
        <tbody>
          {ROWS.map(([k, v]) => (
            <tr key={k} className="border-b border-glass-border last:border-0">
              <th scope="row" className="py-2 pr-4 text-left font-normal">
                <kbd className="keycap !h-7 !min-w-7 !px-2 !text-footnote">{k}</kbd>
              </th>
              <td className="py-2">{v}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-footnote text-[var(--text-secondary)]">Without shortcuts: Tab moves between controls, Enter or Space presses them.</p>
    </div>
  );
}

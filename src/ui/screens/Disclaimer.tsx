export const HELP_URL = "https://www.ncpgambling.org/";

/** Morgan's exact disclaimer copy (docs/product/brief.md). */
export function DisclaimerText({ className }: { readonly className?: string }) {
  return (
    <p className={className}>
      Blackjack Strategy Lab is a free educational simulator. No real money is involved. Results from simulations don&rsquo;t guarantee results in a
      real casino, and casinos may refuse service to card counters. If gambling stops being fun,{" "}
      <a href={HELP_URL} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2">
        help is available<span className="sr-only"> (opens in a new tab)</span>
      </a>
      .
    </p>
  );
}

export function AboutContent() {
  return (
    <div className="flex flex-col gap-3 text-subhead">
      <DisclaimerText />
      <p>
        Under basic strategy the house keeps the edge: you lose a little on average over many hands. Card counting can shift the edge only with
        larger bets at high counts, and the simulator shows how uncertain that is.
      </p>
      <p>
        Need to talk to someone? Call <strong>1-800-GAMBLER (US)</strong>.
      </p>
      <p className="text-footnote text-[var(--text-secondary)]">
        Cards come from deckofcardsapi.com when it is reachable, otherwise from a built-in shoe. Nothing you do here leaves your browser.
      </p>
    </div>
  );
}

# Docs

Research and planning for a blackjack web app used to experiment with blackjack
techniques. Deployed on Netlify.

## Research
- [deck-of-cards-api.md](deck-of-cards-api.md): full reference for the Deck of Cards API
  (endpoints, parameters, responses, errors, quirks found in the source code).
- [blackjack-integration-notes.md](blackjack-integration-notes.md): how the API maps onto
  a blackjack game, card values, card-counting tags, strategy experiments, and the
  recommended architecture.

## Team (built)
- [agents/README.md](agents/README.md): the 11-agent roster with personas, how to talk
  to them, how they work together, ownership boundaries, tech stack and build order.
  One role doc per agent in `agents/`; the agents themselves are in `.claude/agents/`.
- [skills/README.md](skills/README.md): catalog of 25 skills and which agent uses each;
  the skills themselves are in `.claude/skills/`.
- [agents/CHANGELOG.md](agents/CHANGELOG.md): changes to agents and skills.
- Knowledge folders for each agent: [`../knowledge/`](../knowledge/README.md).

// Deck analytics for the builder's Analytics panel — a hand-synced port of
// FocusSim's computeDeckStats (src/App.jsx), same buckets and same maths so
// the two builders never disagree about what a deck's curve looks like.
//
// Operates on public.cards rows (type, skill_type) plus costOf(), since
// public.cards carries no cost column — see cardCosts.js.
import { costOf } from "./cardCosts";

export function computeDeckStats(cardsById, counts) {
  const curve = [0, 0, 0, 0, 0, 0]; // index = Focus cost, last bucket = 5+
  let units = 0, skills = 0, rallies = 0, attack = 0, standby = 0, cards = 0, costSum = 0;

  for (const [id, n] of Object.entries(counts)) {
    const card = cardsById[id];
    if (!card) continue;
    cards += n;
    const cost = costOf(id) ?? 0;
    curve[Math.min(cost, 5)] += n;
    costSum += cost * n;
    if (card.type === "unit") units += n;
    else if (card.type === "rally") rallies += n;
    else if (card.type === "skill") {
      skills += n;
      // Mirrors FocusSim exactly: anything that isn't an attack Skill counts
      // as "standby" in this split, support included. It's a two-way tilt
      // indicator, not a full subtype breakdown.
      if (card.skill_type === "attack") attack += n;
      else standby += n;
    }
  }

  return { curve, units, skills, rallies, attack, standby, cards, avgCost: cards ? costSum / cards : 0 };
}

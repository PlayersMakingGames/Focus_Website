// Recommended decks — one complete, legal list per Leader. A hand-synced
// copy of FocusSim/src/starterDecks.js (see that file's header for how the
// lists were picked and why they exist).
//
// These are TEMPLATES you explicitly load into the builder and then edit and
// save like any other deck. Nothing here is ever written to player_decks
// without the player pressing Save.
//
// Held-back Elements are included but never reachable: their Leaders are
// filtered out of the picker by the release gate, so a template keyed to one
// can't be offered.
//
// The blurbs are deliberately NOT byte-identical to FocusSim's: this site's
// copy carries no em dashes (see commit 94c4db0), so the four that had one
// are punctuated differently here. Card ids and counts are the part that has
// to stay in sync; don't "fix" the prose back on the next sync.
export const STARTER_DECKS = {
  // Fire — cheap bodies, and Fire Blast dealing 9 for no Focus at all.
  "FB1-43": {
    name: "Dracostar Aggression",
    blurb: "Cheap bodies and free damage. The most direct deck in the set, and a good place to learn how attacking works before anything else.",
    counts: {
      "FB1-36": 1,
      "FB1-40": 4, "FB1-39": 3, "FB1-42": 4,
      "FB1-37": 3, "FB1-30": 2,
      "FB1-34": 3, "FB1-32": 3, "FB1-41": 3,
      "FB1-45": 3, "FB1-35": 3, "FB1-38": 2, "FB1-31": 1,
    },
  },

  // Earth — the toughest bodies in the game, plus Heavens Judgment.
  "FB1-21": {
    name: "Geo's Bulwark",
    blurb: "Huge, cheap bodies that are hard to remove, plus healing. The forgiving deck: it survives early mistakes better than any other.",
    counts: {
      "FB1-22": 1,
      "FB1-18": 4, "FB1-17": 4, "FB1-29": 3,
      "FB1-13": 2, "FB1-16": 2, "FB1-19": 1,
      "FB1-14": 3, "FB1-27": 3, "FB1-28": 3, "FB1-25": 3,
      "FB1-15": 2, "FB1-12": 2, "FB1-23": 1, "FB1-24": 1,
    },
  },

  // Lightning — Electric Slice deals 13 to a unit for one Focus.
  "FB1-55": {
    name: "Asher's Overload",
    blurb: "Draws cards and removes units efficiently. A little more to think about, and it rewards holding the right skill for the right turn.",
    counts: {
      "FB1-72": 1,
      "FB1-69": 4, "FB1-68": 4, "FB1-66": 3,
      "FB1-65": 3, "FB1-56": 2,
      "FB1-63": 3, "FB1-57": 3, "FB1-64": 3, "FB1-61": 3,
      "FB1-59": 2, "FB1-67": 2, "FB1-71": 1, "FB1-70": 1,
    },
  },

  // Water — sweep a column, push damage through the gap.
  "FB1-99": {
    name: "Zola's Rising Tide",
    blurb: "Sweep a column clear, then push everything through the gap. The most plan-driven deck here: set it up and it hits hard.",
    counts: {
      "FB1-97": 1,
      "FB1-96": 4, "FB1-82": 4, "FB1-94": 4,
      "FB1-90": 3, "FB1-89": 3,
      "FB1-83": 3, "FB1-95": 3,
      "FB1-84": 3, "FB1-98": 3,
      "FB1-88": 2, "FB1-85": 2,
    },
  },

  // Wind — the draw deck.
  "FB1-106": {
    name: "Iris's Favourable Wind",
    blurb: "Draws relentlessly and never runs out of options. The best deck to learn with if you like having choices every turn.",
    counts: {
      "FB1-104": 1,
      "FB1-117": 4, "FB1-115": 4, "FB1-112": 4,
      "FB1-108": 2, "FB1-100": 2,
      "FB1-114": 3, "FB1-109": 3, "FB1-116": 3, "FB1-103": 3,
      "FB1-105": 2, "FB1-110": 2, "FB1-111": 1, "FB1-107": 1,
    },
  },

  // Black Flame — mills the opponent's deck and punishes their Regen.
  "FB1-09": {
    name: "Marco's Slow Burn",
    blurb: "Wears the opponent's deck away instead of racing their leader. The most distinctive deck in the set, and the least like the others.",
    counts: {
      "FB1-36": 1, "FB1-07": 1,
      "FB1-06": 4, "FB1-04": 3, "FB1-03": 3,
      "FB1-40": 3, "FB1-39": 2, "FB1-01": 1,
      "FB1-05": 3, "FB1-08": 3, "FB1-11": 3, "FB1-34": 3,
      "FB1-02": 2, "FB1-10": 2, "FB1-41": 1,
    },
  },

  // Ice — stacks ice counters, then cashes them in.
  "FB1-53": {
    name: "Salume's Deep Freeze",
    blurb: "Stacks ice counters, then cashes them in for a large hit. Slower, and the most rewarding once it clicks.",
    counts: {
      "FB1-46": 1,
      "FB1-96": 4, "FB1-48": 4, "FB1-94": 3,
      "FB1-54": 3, "FB1-50": 2,
      "FB1-49": 3, "FB1-52": 3, "FB1-51": 3, "FB1-47": 3,
      "FB1-91": 3, "FB1-95": 3,
    },
  },

  // Magnetic — Dan counts as both Positive and Negative.
  "FB1-76": {
    name: "Emery's Polarity",
    blurb: "Shuffles the opponent's board around while building its own. The most technical deck here, worth trying once the basics feel easy.",
    counts: {
      "FB1-78": 1,
      "FB1-74": 4, "FB1-73": 3, "FB1-79": 3,
      "FB1-75": 2, "FB1-18": 2, "FB1-68": 2,
      "FB1-77": 3, "FB1-81": 3, "FB1-63": 3, "FB1-57": 3,
      "FB1-14": 3, "FB1-27": 2, "FB1-80": 1,
    },
  },
};

// The template for a Leader, as a deck object the builder can load directly.
// Returns null when there isn't one, so callers can just hide the button.
export function starterDeckFor(leaderId) {
  const s = STARTER_DECKS[leaderId];
  return s ? { leader: leaderId, counts: { ...s.counts }, name: s.name, blurb: s.blurb } : null;
}

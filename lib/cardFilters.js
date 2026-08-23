// Pool filter vocabulary and matching — a hand-synced port of FocusSim's
// src/cardFilters.js, so both builders offer the same pills and answer them
// the same way.
//
// Purely a VIEW over the legal pool: nothing here changes what is legal,
// only what is currently shown, so a filtered-out card is never silently
// excluded from a deck you already built.
import { costOf } from "./cardCosts";
import { cardElements } from "./cardRules";

export const SKILL_TYPES = ["attack", "support", "standby"];
export const SKILL_TYPE_LABEL = { attack: "Attack", support: "Support", standby: "Standby" };

// NO SURGE pill, and that's not an oversight: every card printing Surge is a
// Leader, and Leaders are never in the deck pool, so it would match nothing
// for every deck ever built. Surge is chosen with your Leader.
export const KEYWORDS = ["skillLink", "unveil", "trigger"];
export const KEYWORD_LABEL = { skillLink: "Skill Link", unveil: "Unveil", trigger: "Trigger" };

// Reads the generated columns rather than re-deriving from prose: is_skill_link
// and is_trigger come from rules.js's own allowlists via card-text.sql, which
// is exactly the drift those allowlists exist to prevent. Unveil has no
// allowlist and matching the printed keyword is fine HERE precisely because
// this is a view — the cost of a miss is a card not listed, not a rule
// misapplied.
export function cardHasKeyword(card, keyword) {
  if (!card) return false;
  if (keyword === "skillLink") return !!card.is_skill_link;
  if (keyword === "trigger") return !!card.is_trigger;
  if (keyword === "unveil") return /Unveil\s*—/.test(card.text || "");
  return false;
}

export const EMPTY_FILTERS = {
  search: "",
  elements: [],
  skillTypes: [],
  keywords: [],
  types: { unit: true, skill: true, rally: true },
  cost: null,
  ownedOnly: false,
};

export function filtersActive(f) {
  return !!(
    f.search.trim() ||
    f.elements.length ||
    f.skillTypes.length ||
    f.keywords.length ||
    f.cost !== null ||
    f.ownedOnly ||
    !f.types.unit || !f.types.skill || !f.types.rally
  );
}

// Within a group the options are OR, across groups AND — an empty array means
// "no opinion", not "match nothing".
export function cardMatchesFilters(card, f, owned) {
  if (!f.types[card.type]) return false;

  if (f.search.trim()) {
    const q = f.search.trim().toLowerCase();
    if (!card.name.toLowerCase().includes(q) && !(card.text || "").toLowerCase().includes(q)) return false;
  }

  if (f.elements.length && !cardElements(card).some((el) => f.elements.includes(el))) return false;
  if (f.skillTypes.length && !f.skillTypes.includes(card.skill_type)) return false;
  if (f.keywords.length && !f.keywords.some((k) => cardHasKeyword(card, k))) return false;

  if (f.cost !== null) {
    const cost = costOf(card.id);
    if (cost === null) return false;
    // 5 is a "5+" bucket, matching the pool's own top end.
    if (f.cost === 5 ? cost < 5 : cost !== f.cost) return false;
  }

  if (f.ownedOnly && !(owned[card.id] > 0)) return false;

  return true;
}

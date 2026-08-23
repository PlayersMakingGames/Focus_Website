"use client";

import { SKILL_TYPES, SKILL_TYPE_LABEL, KEYWORDS, KEYWORD_LABEL } from "@/lib/cardFilters";

// The builder's filter rail, mirroring FocusSim's own: search, then
// Element / Skill Type / Keyword / Type pills and a Focus Cost row.
//
// Multi-select within a group (OR), AND across groups. Clicking a lit pill
// turns it back off — an empty group means "no opinion", not "match nothing".
const pill = (on) =>
  "border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide transition " +
  (on
    ? "border-cyan-400/70 bg-cyan-400/15 text-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.25)]"
    : "border-white/[0.12] bg-white/[0.03] text-white/50 hover:border-white/30 hover:text-white/80");

const groupLabel = "mb-1.5 text-[9px] font-bold uppercase tracking-[0.15em] text-white/35";

export default function CardFilters({
  filters, setFilters, elementPills, poolCosts, hasCollection, active, onClear,
}) {
  const toggleIn = (key, value) =>
    setFilters((f) => ({
      ...f,
      [key]: f[key].includes(value) ? f[key].filter((v) => v !== value) : [...f[key], value],
    }));

  return (
    <div>
      <div className="mb-2.5 flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300">Filters</span>
        {active && (
          <button
            type="button"
            onClick={onClear}
            className="text-[10px] font-bold uppercase tracking-wide text-white/40 transition hover:text-cyan-300"
          >
            Clear
          </button>
        )}
      </div>

      <div className="relative mb-3">
        <input
          type="text"
          value={filters.search}
          onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
          placeholder="Search name or text"
          className="w-full border border-white/[0.12] bg-white/[0.03] px-2.5 py-1.5 text-xs text-white/90 outline-none placeholder:text-white/30 focus:border-cyan-400/60"
        />
      </div>

      {/* Elements come from the LEADER'S pool, not the game's full roster — a
          Fire leader offering a Water pill would be a filter that always
          returns nothing. */}
      {elementPills.length > 1 && (
        <>
          <div className={groupLabel}>Element</div>
          <div className="mb-3 flex flex-wrap gap-1">
            {elementPills.map((el) => (
              <button key={el} type="button" onClick={() => toggleIn("elements", el)} className={pill(filters.elements.includes(el))}>
                {filters.elements.includes(el) ? "✓ " : ""}{el}
              </button>
            ))}
          </div>
        </>
      )}

      {/* Applies to Skills AND Rallies — both carry one. */}
      <div className={groupLabel}>Skill Type</div>
      <div className="mb-3 flex flex-wrap gap-1">
        {SKILL_TYPES.map((k) => (
          <button key={k} type="button" onClick={() => toggleIn("skillTypes", k)} className={pill(filters.skillTypes.includes(k))}>
            {filters.skillTypes.includes(k) ? "✓ " : ""}{SKILL_TYPE_LABEL[k]}
          </button>
        ))}
      </div>

      {/* No Surge pill: every card printing Surge is a Leader, so it would
          match nothing in a pool that contains no Leaders. */}
      <div className={groupLabel}>Keyword</div>
      <div className="mb-3 flex flex-wrap gap-1">
        {KEYWORDS.map((k) => (
          <button key={k} type="button" onClick={() => toggleIn("keywords", k)} className={pill(filters.keywords.includes(k))}>
            {filters.keywords.includes(k) ? "✓ " : ""}{KEYWORD_LABEL[k]}
          </button>
        ))}
      </div>

      <div className={groupLabel}>Type</div>
      <div className="mb-3 flex flex-wrap gap-1">
        {[["unit", "Units"], ["skill", "Skills"], ["rally", "Rally"]].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilters((f) => ({ ...f, types: { ...f.types, [key]: !f.types[key] } }))}
            className={pill(filters.types[key])}
          >
            {filters.types[key] ? "✓ " : ""}{label}
          </button>
        ))}
      </div>

      {/* Straight from the pool itself, so there's never a permanently empty
          bucket. */}
      <div className={groupLabel}>Focus Cost</div>
      <div className="flex flex-wrap gap-1">
        {poolCosts.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setFilters((f) => ({ ...f, cost: f.cost === c ? null : c }))}
            title={`Cost ${c}`}
            className={
              "h-6 w-6 border text-[10px] font-bold transition " +
              (filters.cost === c
                ? "border-cyan-400/70 bg-cyan-400/15 text-cyan-300"
                : "border-white/[0.12] bg-white/[0.03] text-white/50 hover:border-white/30 hover:text-white/80")
            }
          >
            {c === 5 ? "5+" : c}
          </button>
        ))}
      </div>

      {hasCollection && (
        <label className="mt-3 flex items-center gap-2 text-[11px] text-white/70">
          <input
            type="checkbox"
            checked={filters.ownedOnly}
            onChange={(e) => setFilters((f) => ({ ...f, ownedOnly: e.target.checked }))}
            className="accent-cyan-400"
          />
          Owned only
        </label>
      )}
    </div>
  );
}

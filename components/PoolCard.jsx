"use client";

import { cardImageUrl } from "@/lib/cardImage";
import { costOf } from "@/lib/cardCosts";

// One card in the builder's pool, mirroring FocusSim's own pool tile: the
// face, then a −/count/+ row underneath reading "n/max".
//
// Unowned cards stay VISIBLE (greyed, with a "Not owned" stamp) rather than
// being hidden, so a player can see what a bundle would give them — they
// just can't be added. Same "shown, not hidden" logic the rest of this site
// uses for unavailable things.
export default function PoolCard({
  card, count, max, owned, enforceOwnership, rallyCapped, onAdd, onRemove, onInspect, onDragStart, onDragEnd,
}) {
  const unowned = enforceOwnership && owned === 0;
  const cost = costOf(card.id);
  const canAdd = count < max && !rallyCapped;

  const addTitle = unowned
    ? "You don't own this card yet"
    : rallyCapped
      ? `Already running a ${card.skill_type || "subtype-less"} Rally. Only one of each subtype is allowed.`
      : count >= max && enforceOwnership && owned < card.max_copies
        ? `You only own ${owned} ${owned === 1 ? "copy" : "copies"}`
        : undefined;

  return (
    <div
      style={{ width: 120, cursor: canAdd ? "grab" : undefined }}
      className="relative"
      // Only cards that could actually be added are draggable, so a drag
      // never starts on something the drop would reject.
      draggable={canAdd}
      onDragStart={(e) => {
        if (!canAdd) return;
        e.dataTransfer.setData("text/plain", card.id);
        e.dataTransfer.effectAllowed = "copy";
        onDragStart?.(card.id);
      }}
      onDragEnd={() => onDragEnd?.()}
    >
      <button
        type="button"
        onClick={() => onInspect?.(card)}
        title={`${card.name}: click to inspect`}
        className="block w-full cursor-zoom-in overflow-hidden rounded-lg"
        style={{
          opacity: unowned ? 0.28 : count > 0 ? 1 : 0.62,
          filter: unowned ? "grayscale(1)" : undefined,
          boxShadow: count > 0 ? "0 0 0 2px #22d3ee, 0 0 14px rgba(34,211,238,0.4)" : "none",
          transition: "opacity .15s ease, box-shadow .15s ease",
        }}
      >
        <img src={cardImageUrl(card.id)} alt={card.name} loading="lazy" className="aspect-[5/7] w-full object-cover" />
      </button>

      {cost !== null && (
        <span className="pointer-events-none absolute left-1.5 top-1.5 rounded-full bg-black/80 px-1.5 py-0.5 text-[10px] font-semibold text-cyan-300">
          {cost}
        </span>
      )}

      {unowned && (
        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 border border-white/25 bg-black/75 px-2 py-1 text-[9px] font-bold uppercase tracking-widest text-white/70">
          Not owned
        </div>
      )}

      <div className="mt-1.5 flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => onRemove(card)}
          disabled={count === 0}
          className="flex h-6 w-6 items-center justify-center border border-white/15 bg-black/30 font-bold text-white/80 transition hover:border-white/30 disabled:cursor-not-allowed disabled:opacity-30"
        >
          −
        </button>
        <span
          className="min-w-[34px] text-center text-[13px] font-bold"
          style={{ color: unowned ? "rgba(255,255,255,0.3)" : count > 0 ? "#22d3ee" : "rgba(255,255,255,0.6)" }}
          title={enforceOwnership ? `You own ${owned} of ${card.max_copies} playable copies` : undefined}
        >
          {count}/{max}
        </span>
        <button
          type="button"
          onClick={() => onAdd(card)}
          disabled={!canAdd}
          title={addTitle}
          className="flex h-6 w-6 items-center justify-center border border-white/15 bg-black/30 font-bold text-white/80 transition hover:border-cyan-400/50 hover:text-cyan-300 disabled:cursor-not-allowed disabled:opacity-30"
        >
          +
        </button>
      </div>
    </div>
  );
}

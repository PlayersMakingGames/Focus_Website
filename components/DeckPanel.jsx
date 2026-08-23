"use client";

import { costOf } from "@/lib/cardCosts";
import { deckCount, DECK_SIZE } from "@/lib/cardRules";

// Zone C of the builder: how big the deck is, what's in it, and whether it's
// legal — mirroring FocusSim's own deck column.
const PANEL = "hud-cut border border-white/10 bg-gradient-to-b from-[#0d1424] to-[#0d1424]/40";
const ZONE_TITLE = "text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300";

export default function DeckPanel({
  cardsById, leaderCard, counts, checks, legal, onSetCount, onClearAll, recommended, onLoadRecommended,
  dropActive, onDragOver, onDragLeave, onDrop,
}) {
  const total = deckCount(counts);
  const totalWithLeader = total + (leaderCard ? 1 : 0);

  // Sorted by cost then name — the ordering that makes a curve readable at a
  // glance. Object key order is insertion order, i.e. the order you clicked.
  const rows = Object.entries(counts)
    .map(([id, n]) => ({ id, n, card: cardsById[id] }))
    .filter((r) => r.card)
    .sort((a, b) => (costOf(a.id) ?? 0) - (costOf(b.id) ?? 0) || a.card.name.localeCompare(b.card.name));

  const barColor = legal ? "#4ade80" : totalWithLeader > DECK_SIZE ? "#f87171" : "#22d3ee";

  return (
    <div
      className="flex min-h-0 flex-col gap-3"
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      style={dropActive ? { outline: "2px dashed #22d3ee", outlineOffset: 4, borderRadius: 8 } : undefined}
    >
      {/* The headline number, monospaced so the digits don't jitter as they
          change. 36 includes the Leader. */}
      <div className={`${PANEL} px-3 py-2.5`}>
        <div className="flex items-baseline justify-between">
          <span className={ZONE_TITLE}>Deck Size</span>
          <span className="font-mono text-xl font-black tabular-nums transition-colors" style={{ color: barColor }}>
            {totalWithLeader}
            <span className="text-white/30"> / {DECK_SIZE}</span>
          </span>
        </div>
        <div className="mt-2 h-1 w-full overflow-hidden bg-white/10">
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${Math.min(100, (totalWithLeader / DECK_SIZE) * 100)}%`,
              background: barColor,
              boxShadow: legal ? "0 0 8px rgba(74,222,128,0.6)" : undefined,
            }}
          />
        </div>
      </div>

      {/* The list scrolls; everything either side of it stays pinned. */}
      <div className={`${PANEL} flex min-h-0 flex-1 flex-col p-3`}>
        <div className="mb-2 flex items-center justify-between">
          <span className={ZONE_TITLE}>Current Configuration</span>
          <button
            type="button"
            onClick={onClearAll}
            disabled={total === 0}
            className="border border-white/15 bg-black/30 px-2 py-1 text-[10px] text-white/70 transition hover:border-red-400/50 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-30"
          >
            Clear All
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {/* The empty state is the whole reason recommended decks exist: a new
              player lands here with 35 slots and no idea which cards matter.
              Offered ONLY while the deck is empty, so loading one can never
              overwrite work — which is also why it needs no confirmation. */}
          {total === 0 && (
            <div className="text-[11px] text-white/40">
              Empty. Hit &ldquo;+&rdquo; on a card, or drag one over here.
              {recommended && (
                <div className="mt-3 border border-cyan-400/25 bg-cyan-400/[0.06] p-2.5">
                  <div className="mb-1 text-[10px] font-bold uppercase tracking-[0.15em] text-cyan-300">
                    New to {leaderCard.name.split(",")[0]}?
                  </div>
                  <div className="mb-2 leading-relaxed text-white/55">{recommended.blurb}</div>
                  <button
                    type="button"
                    onClick={onLoadRecommended}
                    className="hud-cut-sm w-full border border-cyan-400/50 bg-cyan-400/15 px-2 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-cyan-300 transition hover:bg-cyan-400/25"
                  >
                    Load &ldquo;{recommended.name}&rdquo;
                  </button>
                </div>
              )}
            </div>
          )}

          {/* One row per card with a ×N count, rather than a row per copy: a
              legal deck is 35 cards, which as one-row-per-copy is a long
              scroll of repeated names. Collapsed it's usually 12-15 rows and
              fits without scrolling — a better way to see a curve than
              counting identical lines. − takes one copy, ✕ takes the stack. */}
          {rows.map(({ id, n, card }) => (
            <div key={id} className="flex items-center gap-1.5 border-b border-white/[0.04] py-[3px] text-[11.5px]">
              <span className="w-4 shrink-0 text-center font-mono text-[10px] text-white/35">{costOf(id) ?? 0}</span>
              <span className="truncate text-white/75" title={card.name}>{card.name}</span>
              {/* Rendered at every count, not only above one: a badge that
                  appears with the second copy shifts the name and both buttons
                  sideways as you build. */}
              <span
                className={`ml-auto w-5 shrink-0 text-right font-mono text-[10px] tabular-nums ${n > 1 ? "text-white/55" : "text-white/20"}`}
                title={`${n} ${n === 1 ? "copy" : "copies"}`}
              >
                ×{n}
              </span>
              <button
                type="button"
                onClick={() => onSetCount(id, n - 1)}
                title={n > 1 ? `Remove one ${card.name}` : `Remove ${card.name}`}
                aria-label={n > 1 ? `Remove one copy of ${card.name}` : `Remove ${card.name}`}
                className="flex h-4 w-4 shrink-0 items-center justify-center text-white/25 transition hover:text-white"
              >
                −
              </button>
              {/* Only on a stack. On a single copy it would do exactly what −
                  does, and two controls with one behaviour is how a player
                  learns to distrust both. The spacer keeps every row's − in
                  the same column regardless. */}
              {n > 1 ? (
                <button
                  type="button"
                  onClick={() => onSetCount(id, 0)}
                  title={`Remove all ${n} copies of ${card.name}`}
                  aria-label={`Remove all ${n} copies of ${card.name}`}
                  className="flex h-4 w-4 shrink-0 items-center justify-center text-white/25 transition hover:text-red-400"
                >
                  ✕
                </button>
              ) : (
                <span className="h-4 w-4 shrink-0" aria-hidden />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* The rules deckIsLegal actually enforces, one line each, so a deck
          that won't save says which one it breaks instead of just refusing. */}
      <div className={`${PANEL} p-3`}>
        <div className={`${ZONE_TITLE} mb-2`}>Legality</div>
        {checks.map((c) => (
          <div key={c.label} className="flex items-center gap-1.5 py-[2px] text-[11px]">
            <span className="shrink-0" style={{ color: c.ok ? "#4ade80" : "#fbbf24" }}>{c.ok ? "✔" : "⚠"}</span>
            <span style={{ color: c.ok ? "rgba(255,255,255,0.62)" : "#fbbf24" }}>{c.label}</span>
            <span className="ml-auto truncate pl-2 text-right text-[10px] text-white/35" title={c.detail}>
              {c.detail}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

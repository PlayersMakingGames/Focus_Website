"use client";

import { computeDeckStats } from "@/lib/deckStats";

// The builder's Analytics panel — a cost curve and a type split, mirroring
// FocusSim's own DeckStats. Deliberately no radar chart: the Leader
// constrains a deck to one or two elements, so an "elemental balance" plot
// is a single spike for most Leaders and says nothing you can act on.
function StatCell({ label, value, accent }) {
  return (
    <div className="hud-cut-sm flex flex-1 flex-col items-center gap-0.5 border border-white/10 bg-black/20 py-2">
      <span className="text-lg font-black tabular-nums" style={{ color: accent }}>{value}</span>
      <span className="text-[9px] font-bold uppercase tracking-[0.15em] text-white/40">{label}</span>
    </div>
  );
}

export default function DeckStats({ cardsById, counts }) {
  const s = computeDeckStats(cardsById, counts);
  const maxBar = Math.max(1, ...s.curve);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <StatCell label="Units" value={s.units} accent="#c86bf2" />
        <StatCell label="Skills" value={s.skills} accent="#22d3ee" />
        <StatCell label="Rally" value={s.rallies} accent="#fbbf24" />
      </div>

      <div>
        <div className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-white/45">
          Focus Cost Curve
        </div>
        <div className="flex h-[86px] items-stretch gap-1.5">
          {s.curve.map((count, cost) => (
            <div key={cost} className="flex h-full flex-1 flex-col items-center gap-1">
              <span className="text-[10px] font-bold text-white/60" style={{ opacity: count ? 1 : 0.3 }}>
                {count}
              </span>
              <div className="flex w-full flex-1 items-end">
                <div
                  className="w-full rounded-t-sm transition-all"
                  style={{
                    height: `${(count / maxBar) * 100}%`,
                    minHeight: count ? 3 : 0,
                    background: "linear-gradient(180deg, #22d3ee, rgba(34,211,238,0.35))",
                  }}
                />
              </div>
              <span className="text-[10px] font-semibold text-white/40">{cost === 5 ? "5+" : cost}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-white/10 pt-2 text-[11px] text-white/55">
        <span>
          Attack <b className="text-white/80">{s.attack}</b> · Standby <b className="text-white/80">{s.standby}</b>
        </span>
        <span>
          Avg cost <b className="text-cyan-300">{s.avgCost.toFixed(1)}</b>
        </span>
      </div>
    </div>
  );
}

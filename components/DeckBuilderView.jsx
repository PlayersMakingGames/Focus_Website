"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import { useCardCatalog } from "@/lib/useCardCatalog";
import { useCollection } from "@/lib/useCollection";
import { usePlayerDecks } from "@/lib/usePlayerDecks";
import { useReleasedElements } from "@/lib/useReleasedElements";
import { fetchSharedDeck } from "@/lib/useSharedDecks";
import {
  cardElements, cardLegalForLeader, legalityChecks, deckIsLegal, deckCount,
  rallySubtypeCounts, DECK_SIZE, MAX_RALLIES,
} from "@/lib/cardRules";
import { EMPTY_FILTERS, filtersActive, cardMatchesFilters } from "@/lib/cardFilters";
import { starterDeckFor } from "@/lib/starterDecks";
import { costOf } from "@/lib/cardCosts";
import { cardImageUrl } from "@/lib/cardImage";
import { encodeDeck } from "@/lib/deckCode";
import CardFilters from "@/components/CardFilters";
import PoolCard from "@/components/PoolCard";
import DeckPanel from "@/components/DeckPanel";
import DeckStats from "@/components/DeckStats";
import ImportDeckPanel from "@/components/ImportDeckPanel";
import CardInspectModal from "@/components/CardInspectModal";

const PANEL = "hud-cut border border-white/10 bg-gradient-to-b from-[#0d1424] to-[#0d1424]/40";
const ZONE_TITLE = "text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300";
const HEADER_BTN =
  "hud-cut-sm flex items-center gap-1.5 border border-white/15 bg-[#0d1424] px-3 py-2 text-xs text-white/70 transition hover:border-white/30 hover:text-white disabled:cursor-not-allowed disabled:opacity-40";

// Below this the three columns become one full-width pane at a time, chosen
// by a segmented control — same fix, and the same reasoning, as FocusSim's
// own phone layout: two of the three columns are fixed-width, so on a narrow
// screen the deck column would start past the right edge and be unreachable.
const COMPACT_MAX_W = 900;

function PaneTabs({ pane, onPane, deckCount: n }) {
  const tabs = [
    { key: "filters", label: "Filters" },
    { key: "pool", label: "Pool" },
    { key: "deck", label: `Deck ${n}/${DECK_SIZE}` },
  ];
  return (
    <div className="flex shrink-0 gap-1" role="tablist" aria-label="Deck builder panes">
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          role="tab"
          aria-selected={pane === t.key}
          onClick={() => onPane(t.key)}
          className={
            "flex flex-1 items-center justify-center border px-2 py-2.5 text-[11px] font-bold uppercase tracking-[0.12em] transition " +
            (pane === t.key
              ? "border-cyan-400/70 bg-cyan-400/15 text-cyan-300"
              : "border-white/[0.12] bg-black/25 text-white/50")
          }
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export default function DeckBuilderView() {
  const { user, loading: authLoading } = useAuth();
  const { cardsById, loading: catalogLoading, error: catalogError } = useCardCatalog();
  const { owned } = useCollection();
  const { decks, saveDeck } = usePlayerDecks();
  const { released: releasedElements } = useReleasedElements();
  const searchParams = useSearchParams();
  const editName = searchParams.get("edit");
  const fromId = searchParams.get("from");

  const [leader, setLeader] = useState(null);
  const [counts, setCounts] = useState({});
  const [deckName, setDeckName] = useState("");
  // The name this deck is CURRENTLY stored under — null until first save.
  // Compared against deckName at save time to tell "editing" from "renaming";
  // its own state rather than the ?edit= param, since that param doesn't
  // change after a rename and would re-fire the confirmation forever.
  const [savedAsName, setSavedAsName] = useState(null);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [savedFlash, setSavedFlash] = useState(false);
  const [inspecting, setInspecting] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [dragCardId, setDragCardId] = useState(null);
  const [dropActive, setDropActive] = useState(false);
  const [pane, setPane] = useState("pool");
  const [narrow, setNarrow] = useState(false);

  useEffect(() => {
    const onResize = () => setNarrow(window.innerWidth < COMPACT_MAX_W);
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const loadedEditRef = useRef(null);
  useEffect(() => {
    if (!editName || loadedEditRef.current === editName) return;
    const existing = decks[editName];
    if (!existing) return;
    setLeader(existing.leader || null);
    setCounts(existing.counts || {});
    setDeckName(editName);
    setSavedAsName(editName);
    loadedEditRef.current = editName;
  }, [editName, decks]);

  // ?from=<shared_decks id> — loading a COPY to build from (Community Decks'
  // "Open in Deck Builder"), not tied to the original owner's save: deckName
  // starts blank, so Save creates a new private deck rather than ever writing
  // back into someone else's published snapshot.
  const loadedFromRef = useRef(null);
  useEffect(() => {
    if (!fromId || loadedFromRef.current === fromId) return;
    loadedFromRef.current = fromId;
    fetchSharedDeck(fromId).then(({ deck: shared, error }) => {
      if (error || !shared) return;
      setLeader(shared.leader || null);
      setCounts(shared.counts || {});
      setDeckName("");
      setSavedAsName(null);
    });
  }, [fromId]);

  // Unsaved work, compared against the last save rather than guessed at.
  const savedSnapshotRef = useRef(JSON.stringify({ name: "", leader: null, counts: {} }));
  const dirty = JSON.stringify({ name: deckName, leader, counts }) !== savedSnapshotRef.current;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const leaderCard = leader ? cardsById[leader] : null;
  // Ownership is only enforced once the collection is actually known —
  // an empty map means "not loaded", not "you own nothing".
  const enforceOwnership = Object.keys(owned).length > 0;
  const copiesOwned = (id) => (enforceOwnership ? (owned[id] || 0) : Infinity);
  const effectiveMax = (id) =>
    Math.min(cardsById[id]?.max_copies ?? 0, copiesOwned(id));

  // Ice/Magnetic/Black Flame are built but held back for the alpha, and
  // public.cards is now release-gated server-side too — this keeps the UI
  // honest even before that filter lands.
  const leaders = useMemo(
    () => Object.values(cardsById)
      .filter((c) => c.type === "leader")
      .filter((c) => releasedElements.has(c.element))
      .filter((c) => !enforceOwnership || (owned[c.id] || 0) >= 1)
      .sort((a, b) => a.name.localeCompare(b.name)),
    [cardsById, releasedElements, owned, enforceOwnership]
  );

  // Everything this Leader could legally run, before filters.
  const legalPool = useMemo(() => {
    if (!leaderCard) return [];
    return Object.values(cardsById)
      .filter((c) => c.type !== "leader")
      .filter((c) => releasedElements.has(c.element))
      .filter((c) => cardLegalForLeader(c, leaderCard));
  }, [cardsById, leaderCard, releasedElements]);

  const pool = useMemo(
    () => legalPool
      .filter((c) => cardMatchesFilters(c, filters, owned))
      .sort((a, b) => (costOf(a.id) ?? 0) - (costOf(b.id) ?? 0) || a.name.localeCompare(b.name)),
    [legalPool, filters, owned]
  );

  // Pills derived from the pool itself, so a filter can never offer an option
  // with nothing behind it.
  const elementPills = useMemo(() => {
    const set = new Set();
    for (const c of legalPool) for (const el of cardElements(c)) set.add(el);
    return [...set].sort();
  }, [legalPool]);
  const poolCosts = useMemo(() => {
    const set = new Set();
    for (const c of legalPool) {
      const cost = costOf(c.id);
      if (cost !== null) set.add(Math.min(cost, 5));
    }
    return [...set].sort((a, b) => a - b);
  }, [legalPool]);

  const subtypeCounts = rallySubtypeCounts(cardsById, counts);
  const rallyCappedFor = (card) =>
    card.type === "rally" && !counts[card.id] && (subtypeCounts[card.skill_type || "(none)"] || 0) >= 1;

  const setCount = (id, n) => {
    const card = cardsById[id];
    if (!card) return;
    const clamped = Math.max(0, Math.min(effectiveMax(id), n));
    setCounts((prev) => {
      const next = { ...prev };
      // One Rally per SUBTYPE. Each Rally is already 1-copy, so this only
      // bites when adding a second Rally of a subtype already present.
      // Removals are never blocked.
      if (card.type === "rally" && clamped > (prev[id] || 0)) {
        const subs = rallySubtypeCounts(cardsById, prev);
        if ((subs[card.skill_type || "(none)"] || 0) >= 1 && !prev[id]) return prev;
      }
      if (clamped === 0) delete next[id];
      else next[id] = clamped;
      return next;
    });
    setSaveMessage("");
  };

  const addCard = (card) => setCount(card.id, (counts[card.id] || 0) + 1);
  const removeCard = (card) => setCount(card.id, (counts[card.id] || 0) - 1);

  // The id comes back off the dataTransfer rather than out of dragCardId, so
  // a drop is validated on what was actually dragged; dragCardId only drives
  // the highlight.
  const dropIntoDeck = (e) => {
    e.preventDefault();
    setDropActive(false);
    setDragCardId(null);
    const id = e.dataTransfer.getData("text/plain");
    const card = cardsById[id];
    if (!card || !leaderCard) return;
    if (!cardLegalForLeader(card, leaderCard)) return;
    if ((counts[id] || 0) >= effectiveMax(id)) return;
    if (rallyCappedFor(card)) return;
    setCount(id, (counts[id] || 0) + 1);
  };

  // Switching leaders drops any cards that are no longer legal.
  const pickLeader = (id) => {
    setLeader(id);
    setCounts((prev) => {
      const next = {};
      for (const [cardId, n] of Object.entries(prev)) {
        if (cardsById[cardId] && cardLegalForLeader(cardsById[cardId], cardsById[id])) next[cardId] = n;
      }
      return next;
    });
  };

  const recommendedDeck = leader ? starterDeckFor(leader) : null;
  const recommended =
    recommendedDeck && deckIsLegal(cardsById, recommendedDeck) &&
    (!enforceOwnership || Object.entries(recommendedDeck.counts).every(([id, n]) => (owned[id] || 0) >= n))
      ? recommendedDeck
      : null;

  async function handleSave() {
    const trimmed = deckName.trim();
    const isRename = !!savedAsName && trimmed !== savedAsName;
    if (isRename && !window.confirm(`Rename "${savedAsName}" to "${trimmed}"? This renames the existing deck; it won't create a second copy.`)) {
      return;
    }
    setSaving(true);
    const { error } = await saveDeck(trimmed, { leader, counts }, isRename ? savedAsName : undefined);
    setSaving(false);
    if (!error) {
      setSavedAsName(trimmed);
      savedSnapshotRef.current = JSON.stringify({ name: trimmed, leader, counts });
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 2200);
    }
    setSaveMessage(error ? `Couldn't save: ${error}` : "");
  }

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(encodeDeck({ leader, counts }));
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1600);
    } catch {
      setSaveMessage("Clipboard blocked. Couldn't copy the code.");
    }
  }

  function handleImport(deck) {
    if ((leader || Object.keys(counts).length > 0) &&
        !window.confirm("Replace the deck you're currently building with the imported one?")) {
      return;
    }
    setLeader(deck.leader);
    setCounts(deck.counts);
    setDeckName("");
    setSavedAsName(null);
    setSaveMessage("");
  }

  if (authLoading) return null;

  if (!user) {
    return (
      <div className="hud-cut mt-8 max-w-md border border-white/10 bg-white/[0.03] p-6">
        <p className="text-white/70">Sign in to build and save a deck.</p>
        <Link href="/account" className="mt-4 inline-block text-sm text-cyan-300 hover:underline">
          Go to Account →
        </Link>
      </div>
    );
  }

  if (catalogError) {
    return <p className="mt-8 text-sm text-red-400">Couldn&rsquo;t load the card catalog: {catalogError}</p>;
  }
  if (catalogLoading) {
    return <p className="mt-8 text-sm text-white/50">Loading the card catalog…</p>;
  }

  // --- Step 1: pick a Leader ------------------------------------------------
  if (!leaderCard) {
    return (
      <div className="mt-8">
        <div className="mb-6">
          <ImportDeckPanel cardsById={cardsById} releasedElements={releasedElements} onImport={handleImport} />
        </div>
        <div className="flex items-center gap-2.5">
          <span className="text-lg font-black uppercase tracking-wide text-white/90">Deck Builder</span>
          <span className="text-xs uppercase tracking-[0.2em] text-white/40">· Choose Your Leader</span>
        </div>
        <p className="mt-3 max-w-3xl text-[11px] leading-relaxed tracking-wide text-white/45">
          Your Leader decides which cards the deck can legally run: anything sharing an
          element with it, duality included. Click a card to inspect it.
          {enforceOwnership && " Leaders you don't own aren't shown here."}
        </p>
        <div className="mt-6 flex flex-wrap gap-4">
          {leaders.map((card) => (
            <div key={card.id} className="group w-[150px] text-center">
              <button
                type="button"
                onClick={() => pickLeader(card.id)}
                className="block w-full overflow-hidden rounded-lg transition-transform hover:-translate-y-1"
                style={{ boxShadow: "0 4px 12px rgba(0,0,0,0.5)" }}
              >
                <img src={cardImageUrl(card.id)} alt={card.name} className="aspect-[5/7] w-full object-cover" />
              </button>
              <div className="mt-1.5 text-[11px] uppercase tracking-wide text-white/60 transition-colors group-hover:text-cyan-300">
                {cardElements(card).join(" / ")}
              </div>
              {starterDeckFor(card.id) && (
                <div className="text-[10px] text-white/35">Recommended deck available</div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  // --- Step 2: the three-zone builder --------------------------------------
  const total = deckCount(counts);
  const totalWithLeader = total + 1;
  const legal = deckIsLegal(cardsById, { leader, counts });
  const checks = legalityChecks(cardsById, { leader, counts }, enforceOwnership ? owned : null);
  const active = filtersActive(filters);

  const showFilters = !narrow || pane === "filters";
  const showPool = !narrow || pane === "pool";
  const showDeck = !narrow || pane === "deck";

  return (
    <div className="mt-6">
      {/* Header: name, export, save. Save is the one obvious primary. */}
      <div className="mb-4 flex flex-wrap items-center gap-3 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="text-lg font-black uppercase tracking-wide text-white/90">Deck Builder</span>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2.5">
          <input
            value={deckName}
            onChange={(e) => setDeckName(e.target.value)}
            placeholder="Deck name"
            className="w-44 border border-white/15 bg-black/30 px-3 py-2 text-sm text-white/90 outline-none placeholder:text-white/30 focus:border-cyan-400/60"
          />
          <button
            type="button"
            disabled={total === 0}
            onClick={handleCopyCode}
            title="Copy this deck as a shareable code"
            className={HEADER_BTN}
          >
            {copiedCode ? "✔ Copied" : "Copy Code"}
          </button>
          <button
            type="button"
            disabled={saving || !deckName.trim()}
            onClick={handleSave}
            className="hud-cut-sm flex items-center gap-1.5 border border-cyan-400/60 bg-cyan-400/15 px-4 py-2 text-sm font-bold uppercase tracking-wide text-cyan-300 transition hover:bg-cyan-400/25 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {saving ? "Saving…" : "✔ Save"}
          </button>
        </div>
        {saveMessage && <p className="w-full text-xs text-red-400">{saveMessage}</p>}
      </div>

      <div className="mb-4">
        <ImportDeckPanel cardsById={cardsById} releasedElements={releasedElements} onImport={handleImport} />
      </div>

      {narrow && (
        <div className="mb-3">
          <PaneTabs pane={pane} onPane={setPane} deckCount={totalWithLeader} />
        </div>
      )}

      <div className={"flex gap-3 " + (narrow ? "flex-col" : "")}>
        {/* ---- Zone A: leader, filters, analytics ---------------------- */}
        {showFilters && (
          <div className={(narrow ? "w-full" : "w-[250px] shrink-0") + " flex flex-col gap-3"}>
            {/* The Leader leads the panel because it is the deck's single
                biggest decision — it fixes the entire legal pool. */}
            <div className={`${PANEL} flex flex-col items-center gap-2.5 p-3`}>
              <button
                type="button"
                onClick={() => setInspecting(leaderCard)}
                className="block w-full cursor-zoom-in overflow-hidden rounded-lg"
              >
                <img src={cardImageUrl(leader)} alt={leaderCard.name} className="aspect-[5/7] w-full object-cover" />
              </button>
              <div className="w-full min-w-0 text-center">
                <div className={`${ZONE_TITLE} mb-0.5`}>Leader</div>
                <div className="truncate text-[13px] font-bold text-white/90">{leaderCard.name}</div>
                <div className="mb-2 text-[10px] uppercase tracking-wide text-white/45">
                  {cardElements(leaderCard).join(" / ")}
                </div>
                <button
                  type="button"
                  onClick={() => setLeader(null)}
                  className="border border-white/15 bg-black/30 px-3 py-1 text-[10px] text-white/70 transition hover:border-cyan-400/50 hover:text-cyan-300"
                >
                  Change
                </button>
              </div>
            </div>

            <div className={`${PANEL} p-3`}>
              <CardFilters
                filters={filters}
                setFilters={setFilters}
                elementPills={elementPills}
                poolCosts={poolCosts}
                hasCollection={enforceOwnership}
                active={active}
                onClear={() => setFilters(EMPTY_FILTERS)}
              />
            </div>

            <div className={`${PANEL} p-3`}>
              <div className={`${ZONE_TITLE} mb-2.5`}>Analytics</div>
              <DeckStats cardsById={cardsById} counts={counts} />
            </div>
          </div>
        )}

        {/* ---- Zone B: the card pool ----------------------------------- */}
        {showPool && (
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="mb-2 flex items-baseline gap-2">
              <span className={ZONE_TITLE}>Card Pool</span>
              <span className="font-mono text-[11px] text-white/40">
                {pool.length}{active ? ` / ${legalPool.length}` : ""}
              </span>
            </div>
            <div className="mb-3 text-[11px] leading-relaxed tracking-wide text-white/45">
              Legal under {leaderCard.name} ({cardElements(leaderCard).join("/")}).
              {" "}Drag a card onto your deck to add it, or use &ldquo;+&rdquo;. Limits: 4 per Unit,
              3 per Skill, and 1 Rally of each subtype (Attack, Support, Standby), so {MAX_RALLIES} at most.
            </div>

            {pool.length === 0 && (
              <div className="border border-amber-400/35 bg-amber-400/5 px-4 py-3 text-[11px] text-amber-300">
                No cards match those filters.{" "}
                <button type="button" onClick={() => setFilters(EMPTY_FILTERS)} className="underline">
                  Clear them
                </button>{" "}
                to see all {legalPool.length}.
              </div>
            )}

            <div className="flex flex-wrap gap-3.5">
              {pool.map((card) => (
                <PoolCard
                  key={card.id}
                  card={card}
                  count={counts[card.id] || 0}
                  max={effectiveMax(card.id)}
                  owned={owned[card.id] || 0}
                  enforceOwnership={enforceOwnership}
                  rallyCapped={rallyCappedFor(card)}
                  onAdd={addCard}
                  onRemove={removeCard}
                  onInspect={setInspecting}
                  onDragStart={setDragCardId}
                  onDragEnd={() => { setDragCardId(null); setDropActive(false); }}
                />
              ))}
            </div>
          </div>
        )}

        {/* ---- Zone C: the deck, and whether it is legal ---------------- */}
        {showDeck && (
          <div className={narrow ? "w-full" : "w-[300px] shrink-0"}>
            <DeckPanel
              cardsById={cardsById}
              leaderCard={leaderCard}
              counts={counts}
              checks={checks}
              legal={legal}
              onSetCount={setCount}
              onClearAll={() => setCounts({})}
              recommended={recommended}
              onLoadRecommended={() => {
                setCounts({ ...recommended.counts });
                if (!deckName.trim()) setDeckName(recommended.name);
              }}
              dropActive={dropActive}
              onDragOver={(e) => {
                if (!dragCardId) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "copy";
                if (!dropActive) setDropActive(true);
              }}
              onDragLeave={(e) => {
                // Fires when crossing onto a CHILD too, which would flicker
                // the highlight; only clear when the pointer has really left.
                if (!e.currentTarget.contains(e.relatedTarget)) setDropActive(false);
              }}
              onDrop={dropIntoDeck}
            />
          </div>
        )}
      </div>

      {savedFlash && (
        <div className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 border border-green-400/50 bg-[#06140e]/95 px-4 py-2 text-xs font-bold text-green-400 shadow-lg">
          ✔ Deck &ldquo;{deckName.trim()}&rdquo; saved.
        </div>
      )}

      <CardInspectModal card={inspecting} onClose={() => setInspecting(null)} />
    </div>
  );
}

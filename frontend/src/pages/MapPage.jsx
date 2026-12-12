import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Compass,
  Layers,
  Sun,
  Moon,
  Search,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  X,
  BookOpen,
  ShieldAlert,
  MapPin,
  Box,
} from "lucide-react";
import {
  MAP_WIDTH,
  MAP_HEIGHT,
  KINGDOMS,
  NATURAL_FEATURES,
} from "../data/worldMapData";
import WorldMapCanvas from "../components/map/WorldMapCanvas";

export default function MapPage() {
  const navigate = useNavigate();
  const containerRef = useRef(null);

  const [viewMode, setViewMode] = useState("overview"); // 'overview' | 'strategic' | 'political'
  const [isNight, setIsNight] = useState(false);
  const [filter, setFilter] = useState("all"); // 'all' | 'human' | 'danger' | 'villages' | 'nature'
  const [searchQuery, setSearchQuery] = useState("");
  const [selected, setSelected] = useState(null); // { kind, item, kingdom? }

  // Camera state
  const [scale, setScale] = useState(0.62);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef({ active: false, startX: 0, startY: 0, origX: 0, origY: 0 });
  const pinchRef = useRef({ dist: null });

  const fitToScreen = () => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const s = Math.min(rect.width / MAP_WIDTH, rect.height / MAP_HEIGHT) * 0.96;
    setScale(Math.max(0.35, Math.min(1.2, s)));
    setPan({
      x: (rect.width - MAP_WIDTH * s) / 2,
      y: (rect.height - MAP_HEIGHT * s) / 2,
    });
  };

  useEffect(() => {
    fitToScreen();
    window.addEventListener("resize", fitToScreen);
    return () => window.removeEventListener("resize", fitToScreen);
  }, []);

  const focusPoint = (wx, wy, targetScale = 1.05) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nextScale = Math.max(scale, targetScale);
    setScale(nextScale);
    setPan({
      x: rect.width / 2 - wx * nextScale,
      y: rect.height / 2 - wy * nextScale,
    });
  };

  const handleSelectItem = (payload) => {
    setSelected(payload);
    const { item } = payload;
    if (item?.x !== undefined && item?.y !== undefined) {
      focusPoint(item.x, item.y, payload.kind === "village" ? 1.3 : 1.0);
    }
  };

  // Searchable index
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results = [];
    for (const k of KINGDOMS) {
      if (k.name.toLowerCase().includes(q)) {
        results.push({ label: k.name, sub: k.faction, kind: "kingdom", item: k });
      }
      for (const v of k.villages) {
        if (v.name.toLowerCase().includes(q)) {
          results.push({ label: v.name, sub: `${k.name} Village`, kind: "village", item: v, kingdom: k });
        }
      }
    }
    for (const f of NATURAL_FEATURES) {
      if (f.name.toLowerCase().includes(q)) {
        results.push({ label: f.name, sub: f.type, kind: "nature", item: f });
      }
    }
    return results.slice(0, 8);
  }, [searchQuery]);

  // Mouse pan
  const onPointerDown = (e) => {
    if (e.target.closest("button, input, a")) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const onPointerMove = (e) => {
    if (!dragRef.current.active) return;
    setPan({
      x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.origY + (e.clientY - dragRef.current.startY),
    });
  };

  const onPointerUp = () => {
    dragRef.current.active = false;
  };

  // Wheel zoom centered on cursor
  const onWheel = (e) => {
    e.preventDefault();
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    const nextScale = Math.max(0.32, Math.min(2.4, scale * factor));
    const ratio = nextScale / scale;
    setScale(nextScale);
    setPan({
      x: cx - (cx - pan.x) * ratio,
      y: cy - (cy - pan.y) * ratio,
    });
  };

  // Touch pinch-to-zoom
  const onTouchMove = (e) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      if (pinchRef.current.dist) {
        const factor = dist / pinchRef.current.dist;
        setScale((s) => Math.max(0.32, Math.min(2.4, s * factor)));
      }
      pinchRef.current.dist = dist;
    }
  };

  const onTouchEnd = () => {
    pinchRef.current.dist = null;
  };

  const threatBadgeCls = (threat = "") => {
    const t = threat.toLowerCase();
    if (t.includes("extreme") || t.includes("lethal")) {
      return "border-red-500/60 bg-red-950/60 text-red-300";
    }
    if (t.includes("rival")) {
      return "border-amber-500/60 bg-amber-950/50 text-amber-300";
    }
    return "border-emerald-500/50 bg-emerald-950/40 text-emerald-300";
  };

  return (
    <div className="h-screen w-screen pt-20 bg-[#100F0D] text-[#E9DCC2] flex flex-col overflow-hidden select-none">
      {/* Top Map Control Bar */}
      <div className="z-30 bg-[#1B1916]/95 border-b border-[#C5A15A]/30 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Search & Filter Chips */}
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[260px]">
          <div className="relative w-56 sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#C5A15A] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search kingdom, village, sea..."
              className="w-full pl-8 pr-3 py-1.5 bg-[#100F0D] border border-[#80663C]/50 focus:border-[#C5A15A] text-xs text-[#E9DCC2] outline-none"
            />
            {searchResults.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-[#1B1916] border border-[#C5A15A]/50 shadow-2xl z-50 max-h-60 overflow-y-auto">
                {searchResults.map((res, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      handleSelectItem(res);
                      setSearchQuery("");
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-[#100F0D] border-b border-[#80663C]/20 cursor-pointer"
                  >
                    <div className="font-royal text-xs text-[#C5A15A]">{res.label}</div>
                    <div className="text-[10px] text-[#80663C]">{res.sub}</div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Filter Chips */}
          <div className="flex flex-wrap items-center gap-1">
            {[
              { id: "all", label: "All" },
              { id: "human", label: "Human Kingdoms" },
              { id: "danger", label: "Human-Eater Zones" },
              { id: "villages", label: "Villages" },
              { id: "nature", label: "Rivers & Forests" },
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilter(chip.id)}
                className={`px-2.5 py-1 text-[10px] font-royal tracking-wider uppercase border transition-colors cursor-pointer ${
                  filter === chip.id
                    ? "bg-[#C5A15A] text-[#100F0D] border-[#C5A15A] font-semibold"
                    : "bg-[#100F0D] text-[#E9DCC2]/75 border-[#80663C]/40 hover:border-[#C5A15A]"
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        {/* View Presets & Day/Night */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setViewMode("overview");
              fitToScreen();
            }}
            className={`px-2.5 py-1.5 text-[10px] font-royal uppercase tracking-wider border flex items-center gap-1 cursor-pointer ${
              viewMode === "overview"
                ? "bg-[#C5A15A] text-[#100F0D] border-[#C5A15A] font-semibold"
                : "border-[#80663C]/40 text-[#E9DCC2]/80 hover:border-[#C5A15A]"
            }`}
          >
            <Compass className="w-3.5 h-3.5" /> Overview
          </button>

          <button
            type="button"
            onClick={() => setViewMode("strategic")}
            className={`px-2.5 py-1.5 text-[10px] font-royal uppercase tracking-wider border flex items-center gap-1 cursor-pointer ${
              viewMode === "strategic"
                ? "bg-[#C5A15A] text-[#100F0D] border-[#C5A15A] font-semibold"
                : "border-[#80663C]/40 text-[#E9DCC2]/80 hover:border-[#C5A15A]"
            }`}
          >
            <Box className="w-3.5 h-3.5" /> 2.5D Strategic
          </button>

          <button
            type="button"
            onClick={() => setViewMode("political")}
            className={`px-2.5 py-1.5 text-[10px] font-royal uppercase tracking-wider border flex items-center gap-1 cursor-pointer ${
              viewMode === "political"
                ? "bg-[#C5A15A] text-[#100F0D] border-[#C5A15A] font-semibold"
                : "border-[#80663C]/40 text-[#E9DCC2]/80 hover:border-[#C5A15A]"
            }`}
          >
            <Layers className="w-3.5 h-3.5" /> Political Borders
          </button>

          <button
            type="button"
            onClick={() => setIsNight(!isNight)}
            className={`px-2.5 py-1.5 text-[10px] font-royal uppercase tracking-wider border flex items-center gap-1 cursor-pointer ${
              isNight
                ? "bg-[#4A171D] text-[#C5A15A] border-[#C5A15A]"
                : "border-[#80663C]/40 text-[#E9DCC2]/80 hover:border-[#C5A15A]"
            }`}
          >
            {isNight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
            {isNight ? "Night Mode" : "Day Mode"}
          </button>
        </div>
      </div>

      {/* Interactive Map Viewport */}
      <div
        ref={containerRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        onWheel={onWheel}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        className="relative flex-1 overflow-hidden cursor-grab active:cursor-grabbing bg-[#120D08]"
      >
        {/* Subtle Candlelight Glow on the War Table */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_15%,rgba(251,191,36,0.12)_0%,transparent_40%),radial-gradient(circle_at_85%_15%,rgba(251,191,36,0.12)_0%,transparent_40%)] z-10" />
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
            transformOrigin: "0 0",
            transition: dragRef.current.active ? "none" : "transform 0.35s ease-out",
          }}
        >
          <WorldMapCanvas
            viewMode={viewMode}
            isNight={isNight}
            filter={filter}
            selectedId={selected?.item?.id}
            onSelectItem={handleSelectItem}
          />
        </div>

        {/* Zoom Controls (Bottom Left) */}
        <div className="absolute bottom-5 left-5 z-30 flex flex-col gap-1.5 bg-[#1B1916]/90 border border-[#C5A15A]/40 p-1.5 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(2.4, s * 1.2))}
            className="p-2 hover:text-[#C5A15A] cursor-pointer"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.32, s * 0.82))}
            className="p-2 hover:text-[#C5A15A] cursor-pointer"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setSelected(null);
              fitToScreen();
            }}
            className="p-2 hover:text-[#C5A15A] cursor-pointer"
            title="Reset Overview"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Interactive Lore Drawer / Card (Right Side) */}
        {selected && (
          <div className="absolute top-4 right-4 bottom-4 w-[calc(100%-2rem)] sm:w-96 z-40 bg-[#1B1916]/95 border border-[#C5A15A]/55 p-6 overflow-y-auto shadow-2xl backdrop-blur-md flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-royal text-[10px] tracking-[0.22em] uppercase text-[#C5A15A]">
                    {selected.kind === "kingdom"
                      ? selected.item.faction
                      : selected.kind === "village"
                      ? `Settlement in ${selected.kingdom.name}`
                      : selected.item.type}
                  </span>
                  <h2 className="font-royal text-2xl text-[#E9DCC2] mt-1">
                    {selected.item.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="text-[#80663C] hover:text-[#C5A15A] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Threat Badge */}
              <div className="flex flex-wrap gap-2">
                <span
                  className={`px-2.5 py-1 text-[10px] font-royal tracking-widest uppercase border flex items-center gap-1.5 ${threatBadgeCls(
                    selected.item.threat || selected.kingdom?.threat || "Safe"
                  )}`}
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  {selected.item.threat || selected.kingdom?.threat || "Safe"}
                </span>
              </div>

              {/* Climate & Ruler */}
              {(selected.item.ruler || selected.item.climate || selected.kingdom?.climate) && (
                <div className="bg-[#100F0D]/80 border border-[#80663C]/30 p-3.5 space-y-1.5 text-xs">
                  {selected.item.ruler && (
                    <div>
                      <span className="font-royal uppercase text-[#C5A15A]">Ruler / Order: </span>
                      <span className="text-[#E9DCC2]/85">{selected.item.ruler}</span>
                    </div>
                  )}
                  <div>
                    <span className="font-royal uppercase text-[#C5A15A]">Climate / Terrain: </span>
                    <span className="text-[#E9DCC2]/85">
                      {selected.item.climate || selected.kingdom?.climate}
                    </span>
                  </div>
                </div>
              )}

              {/* Lore Description */}
              <p className="font-literary text-lg leading-relaxed text-[#E9DCC2]/85">
                {selected.item.lore || selected.item.desc}
              </p>

              {/* Key Villages (if Kingdom selected) */}
              {selected.kind === "kingdom" && selected.item.villages?.length > 0 && (
                <div className="pt-2">
                  <h3 className="font-royal text-xs tracking-[0.2em] uppercase text-[#C5A15A] mb-2.5">
                    Key Villages & Strongholds
                  </h3>
                  <div className="space-y-2">
                    {selected.item.villages.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() =>
                          handleSelectItem({ kind: "village", item: v, kingdom: selected.item })
                        }
                        className="w-full text-left p-2.5 bg-[#100F0D]/70 hover:bg-[#100F0D] border border-[#80663C]/30 hover:border-[#C5A15A]/60 flex items-start gap-2.5 cursor-pointer transition-colors"
                      >
                        <MapPin className="w-4 h-4 text-[#C5A15A] shrink-0 mt-0.5" />
                        <div>
                          <div className="font-royal text-xs text-[#E9DCC2]">{v.name}</div>
                          <div className="font-literary text-sm text-[#E9DCC2]/65">{v.desc}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Jump to Chronicles */}
            <div className="pt-5 mt-5 border-t border-[#80663C]/30">
              <button
                type="button"
                onClick={() => navigate("/studio")}
                className="w-full py-3 bg-[#C5A15A] text-[#100F0D] font-royal text-xs tracking-[0.2em] uppercase font-semibold hover:bg-[#d8b772] flex items-center justify-center gap-2 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                Read Related Chronicles
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

import { useEffect, useRef } from "react";
import {
  MAP_WIDTH,
  MAP_HEIGHT,
  MAIN_CONTINENT_PATH,
  EASTERN_CONTINENT_PATH,
  LYRA_ISLAND_PATH,
  EXTRA_ISLANDS,
  ROYAL_ROADS,
  KINGDOMS,
  NATURAL_FEATURES,
  SEA_TRADE_ROUTES,
} from "../../data/worldMapData";

// Miniature 3D black-ink / gold-trimmed castle & monument silhouettes (like ThroneAtlas)
function MiniatureMonument({ sigil, isNight, color }) {
  const fillCol = isNight ? "#1B1916" : "#22160C";
  const strokeCol = isNight ? color : "#C5A15A";

  if (sigil === "pyramid") {
    return (
      <g>
        <polygon points="0,-24 20,6 -20,6" fill={fillCol} stroke={strokeCol} strokeWidth="1.2" />
        <polygon points="0,-24 20,6 2,6" fill="#000000" fillOpacity="0.35" />
      </g>
    );
  }
  if (sigil === "ghost") {
    return (
      <g>
        {/* Gothic Haunted Manor Silhouette */}
        <rect x="-14" y="-8" width="28" height="14" fill={fillCol} stroke={strokeCol} strokeWidth="1" />
        <polygon points="-16,-8 0,-22 16,-8" fill={fillCol} stroke={strokeCol} strokeWidth="1" />
        <rect x="-4" y="-26" width="8" height="10" fill={fillCol} stroke={strokeCol} strokeWidth="0.9" />
        <polygon points="-6,-26 0,-34 6,-26" fill={fillCol} stroke={strokeCol} strokeWidth="0.9" />
      </g>
    );
  }
  if (sigil === "skull") {
    return (
      <g>
        {/* Jagged Bone Totem Camp */}
        <polygon points="-14,6 -9,-18 -4,6" fill={fillCol} stroke={strokeCol} strokeWidth="1" />
        <polygon points="4,6 9,-18 14,6" fill={fillCol} stroke={strokeCol} strokeWidth="1" />
        <circle cx="0" cy="-6" r="6" fill={fillCol} stroke={strokeCol} strokeWidth="1" />
      </g>
    );
  }
  // Classic Westeros Castle Keep Silhouette
  return (
    <g>
      <rect x="-14" y="-10" width="28" height="16" fill={fillCol} stroke={strokeCol} strokeWidth="1.1" />
      <rect x="-18" y="-18" width="8" height="24" fill={fillCol} stroke={strokeCol} strokeWidth="1" />
      <rect x="10" y="-18" width="8" height="24" fill={fillCol} stroke={strokeCol} strokeWidth="1" />
      <rect x="-5" y="-26" width="10" height="32" fill={fillCol} stroke={strokeCol} strokeWidth="1.1" />
      <polygon points="-7,-26 0,-35 7,-26" fill={fillCol} stroke={strokeCol} strokeWidth="1" />
    </g>
  );
}

// Shaded two-facet GoT-style engraved mountain peak
function EngravedPeak({ x, y, scale = 1, variant = "granite", isNight, onClick }) {
  const leftFill = isNight
    ? variant === "volcanic"
      ? "#4B2D22"
      : variant === "snow"
      ? "#94A3B8"
      : "#4A453B"
    : variant === "volcanic"
    ? "#6B422E"
    : variant === "snow"
    ? "#D9CEB8"
    : "#9C8461";
  const rightFill = isNight
    ? variant === "volcanic"
      ? "#1E120E"
      : variant === "snow"
      ? "#334155"
      : "#221E18"
    : variant === "volcanic"
    ? "#362015"
    : "#5E4930";
  const strokeCol = isNight ? (variant === "volcanic" ? "#FB923C" : "#80663C") : "#2C1E12";

  return (
    <g
      transform={`translate(${x}, ${y}) scale(${scale})`}
      className="cursor-pointer"
      onClick={onClick}
    >
      <polygon points="0,-24 -22,12 0,12" fill={leftFill} stroke={strokeCol} strokeWidth="0.9" />
      <polygon points="0,-24 22,12 0,12" fill={rightFill} stroke={strokeCol} strokeWidth="0.9" />
    </g>
  );
}

export default function WorldMapCanvas({
  viewMode,
  isNight,
  filter,
  selectedId,
  onSelectItem,
}) {
  const canvasRef = useRef(null);

  // 60fps HTML5 Canvas weather, waves, ships & spectral mist
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let animId;

    const snow = Array.from({ length: 55 }, () => ({
      x: 340 + Math.random() * 520,
      y: 110 + Math.random() * 210,
      r: 1.1 + Math.random() * 2.1,
      vx: -0.25 + Math.random() * 0.5,
      vy: 0.35 + Math.random() * 0.65,
    }));

    const embers = Array.from({ length: 38 }, () => ({
      x: 1150 + Math.random() * 520,
      y: 370 + Math.random() * 300,
      r: 1.2 + Math.random() * 2.3,
      vy: -(0.4 + Math.random() * 0.75),
      vx: -0.2 + Math.random() * 0.4,
      alpha: 0.45 + Math.random() * 0.55,
    }));

    const sand = Array.from({ length: 32 }, () => ({
      x: 310 + Math.random() * 440,
      y: 760 + Math.random() * 300,
      len: 14 + Math.random() * 26,
      vx: 0.85 + Math.random() * 1.15,
    }));

    const clouds = Array.from({ length: 9 }, (_, i) => ({
      x: (i * 220) % MAP_WIDTH,
      y: 140 + ((i * 115) % 960),
      rx: 75 + (i % 3) * 35,
      ry: 22 + (i % 2) * 12,
      vx: 0.14 + (i % 3) * 0.05,
    }));

    const ships = [
      { x1: 650, y1: 515, x2: 1445, y2: 485, t: 0.2, speed: 0.0005 },
      { x1: 310, y1: 545, x2: 485, y2: 215, t: 0.1, speed: 0.00055 },
      { x1: 310, y1: 560, x2: 465, y2: 1020, t: 0.5, speed: 0.0005 },
      { x1: 495, y1: 1030, x2: 1325, y2: 1015, t: 0.7, speed: 0.0006 },
    ];

    let tick = 0;

    const render = () => {
      tick += 0.025;
      ctx.clearRect(0, 0, MAP_WIDTH, MAP_HEIGHT);

      // 1. Ocean wave crests
      ctx.strokeStyle = isNight ? "rgba(125, 211, 252, 0.1)" : "rgba(62, 42, 22, 0.16)";
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 18; i++) {
        const wx = 70 + ((i * 135) % 1840);
        const wy = 65 + ((i * 187) % 1165);
        if ((wx > 310 && wx < 850 && wy > 150 && wy < 1040) || (wx > 1100 && wx < 1660 && wy > 180 && wy < 1030))
          continue;
        ctx.beginPath();
        const dy = Math.sin(tick + i) * 3;
        ctx.moveTo(wx, wy + dy);
        ctx.quadraticCurveTo(wx + 22, wy - 6 + dy, wx + 44, wy + dy);
        ctx.stroke();
      }

      // 2. Snow particles in The Ice Land
      ctx.fillStyle = isNight ? "rgba(224, 242, 254, 0.82)" : "rgba(255, 255, 255, 0.65)";
      for (const s of snow) {
        s.x += s.vx;
        s.y += s.vy;
        if (s.y > 325) {
          s.y = 110;
          s.x = 340 + Math.random() * 520;
        }
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Volcanic embers in Ash Land
      for (const em of embers) {
        em.x += em.vx;
        em.y += em.vy;
        if (em.y < 370) {
          em.y = 670;
          em.x = 1150 + Math.random() * 520;
        }
        ctx.fillStyle = `rgba(251, 146, 60, ${em.alpha})`;
        ctx.beginPath();
        ctx.arc(em.x, em.y, em.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Blowing sand wisps in Reddune
      ctx.strokeStyle = "rgba(180, 120, 30, 0.35)";
      ctx.lineWidth = 1.3;
      for (const sn of sand) {
        sn.x += sn.vx;
        if (sn.x > 760) sn.x = 310;
        ctx.beginPath();
        ctx.moveTo(sn.x, sn.y);
        ctx.lineTo(sn.x + sn.len, sn.y - 2);
        ctx.stroke();
      }

      // 5. Pulsing spectral fog in The Ghost Land (1475, 865)
      const ghostPulse = 0.28 + 0.2 * Math.sin(tick * 1.6);
      const grad = ctx.createRadialGradient(1475, 865, 8, 1475, 865, isNight ? 120 : 80);
      grad.addColorStop(
        0,
        isNight ? `rgba(74, 222, 128, ${ghostPulse + 0.24})` : `rgba(168, 85, 247, ${ghostPulse})`
      );
      grad.addColorStop(
        0.55,
        isNight ? `rgba(168, 85, 247, ${ghostPulse + 0.14})` : "rgba(168, 85, 247, 0.09)"
      );
      grad.addColorStop(1, "rgba(16, 15, 13, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(1475, 865, isNight ? 120 : 80, 0, Math.PI * 2);
      ctx.fill();

      // 6. Sea trade ships
      ctx.fillStyle = isNight ? "#C5A15A" : "#4A2C12";
      for (const sh of ships) {
        sh.t = (sh.t + sh.speed) % 1;
        const sx = sh.x1 + (sh.x2 - sh.x1) * sh.t;
        const sy = sh.y1 + (sh.y2 - sh.y1) * sh.t;
        ctx.beginPath();
        ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // 7. Drifting mist/clouds
      ctx.fillStyle = isNight ? "rgba(233, 220, 194, 0.03)" : "rgba(255, 248, 230, 0.08)";
      for (const cl of clouds) {
        cl.x += cl.vx;
        if (cl.x > MAP_WIDTH + 100) cl.x = -100;
        ctx.beginPath();
        ctx.ellipse(cl.x, cl.y, cl.rx, cl.ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [isNight]);

  const isStrategic = viewMode === "strategic";
  const showBorders = viewMode === "political";

  const visibleKingdoms = KINGDOMS.filter((k) => {
    if (filter === "human") return k.category === "human";
    if (filter === "danger") return k.category === "danger";
    if (filter === "nature") return false;
    return true;
  });

  const showVillages =
    filter === "all" || filter === "villages" || filter === "human" || filter === "danger";
  const showNature = filter === "all" || filter === "nature";

  return (
    <div
      className="relative transition-transform duration-700 ease-out origin-center"
      style={{
        width: MAP_WIDTH,
        height: MAP_HEIGHT,
        transform: isStrategic
          ? "perspective(1450px) rotateX(42deg) scale(0.95)"
          : "perspective(1450px) rotateX(0deg) scale(1)",
        transformStyle: "preserve-3d",
      }}
    >
      <svg viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} className="w-full h-full block select-none">
        <defs>
          <radialGradient id="seaGrad" cx="50%" cy="50%" r="72%">
            <stop offset="0%" stopColor={isNight ? "#0B131E" : "#D3BE95"} />
            <stop offset="65%" stopColor={isNight ? "#080D14" : "#C4AC80"} />
            <stop offset="100%" stopColor={isNight ? "#05070B" : "#9E8357"} />
          </radialGradient>

          <linearGradient id="landGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={isNight ? "#212A34" : "#ECE2CA"} />
            <stop offset="30%" stopColor={isNight ? "#1D1B17" : "#E3D3B2"} />
            <stop offset="70%" stopColor={isNight ? "#201912" : "#DCC8A0"} />
            <stop offset="100%" stopColor={isNight ? "#1A150F" : "#D4BC8E"} />
          </linearGradient>

          <radialGradient id="candleVignette" cx="50%" cy="50%" r="68%">
            <stop offset="55%" stopColor="rgba(0,0,0,0)" />
            <stop offset="85%" stopColor={isNight ? "rgba(5,7,11,0.55)" : "rgba(42,27,14,0.28)"} />
            <stop offset="100%" stopColor={isNight ? "rgba(5,7,11,0.85)" : "rgba(24,16,9,0.62)"} />
          </radialGradient>

          <filter id="parchmentGrain" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="4" result="noise" />
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 0.35  0 0 0 0 0.24  0 0 0 0 0.12  0 0 0 0.08 0"
              in="noise"
              result="coloredNoise"
            />
            <feComposite in="coloredNoise" in2="SourceGraphic" operator="atop" />
          </filter>

          <filter id="goldGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id="dropShadow" x="-20%" y="-20%" width="150%" height="150%">
            <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#000000" floodOpacity="0.65" />
          </filter>
        </defs>

        {/* Ocean Background */}
        <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#seaGrad)" />

        {/* Cartographic Rhumb Lines */}
        <g stroke={isNight ? "#C5A15A" : "#5C4326"} strokeOpacity={isNight ? "0.06" : "0.14"} strokeWidth="1">
          {[260, 520, 780, 1040].map((y) => (
            <line key={`lat-${y}`} x1="20" y1={y} x2={MAP_WIDTH - 20} y2={y} />
          ))}
          {[400, 800, 1200, 1600].map((x) => (
            <line key={`lon-${x}`} x1={x} y1="20" x2={x} y2={MAP_HEIGHT - 20} />
          ))}
          <line x1="160" y1="1130" x2="1840" y2="140" strokeDasharray="4 6" />
          <line x1="160" y1="1130" x2="1880" y2="650" strokeDasharray="4 6" />
        </g>

        {/* Westeros-Style Concentric Engraved Coastline Ripples */}
        <g fill="none" stroke={isNight ? "#C5A15A" : "#3E2A16"} strokeLinejoin="round">
          {[MAIN_CONTINENT_PATH, EASTERN_CONTINENT_PATH, LYRA_ISLAND_PATH].map((p, idx) => (
            <g key={idx}>
              <path d={p} strokeOpacity={isNight ? "0.06" : "0.09"} strokeWidth="36" />
              <path d={p} strokeOpacity={isNight ? "0.1" : "0.15"} strokeWidth="18" />
              <path d={p} strokeOpacity={isNight ? "0.18" : "0.26"} strokeWidth="7" />
            </g>
          ))}
        </g>

        {/* Sea Trade Routes */}
        <g fill="none" stroke="#C5A15A" strokeOpacity="0.55" strokeWidth="1.8" strokeDasharray="6 7">
          {SEA_TRADE_ROUTES.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>

        {/* Western + Eastern Continents & Islands */}
        <g filter="url(#dropShadow)">
          <path
            d={MAIN_CONTINENT_PATH}
            fill="url(#landGrad)"
            stroke={isNight ? "#C5A15A" : "#2C1E12"}
            strokeOpacity="0.9"
            strokeWidth="2.8"
          />
          <path
            d={EASTERN_CONTINENT_PATH}
            fill="url(#landGrad)"
            stroke={isNight ? "#C5A15A" : "#2C1E12"}
            strokeOpacity="0.9"
            strokeWidth="2.8"
          />
          <path
            d={LYRA_ISLAND_PATH}
            fill="url(#landGrad)"
            stroke={isNight ? "#F472B6" : "#2C1E12"}
            strokeOpacity="0.88"
            strokeWidth="2.4"
          />
          {EXTRA_ISLANDS.map((d, idx) => (
            <path
              key={idx}
              d={d}
              fill="url(#landGrad)"
              stroke={isNight ? "#C5A15A" : "#2C1E12"}
              strokeOpacity="0.75"
              strokeWidth="1.6"
            />
          ))}
        </g>

        {/* Vellum Grain */}
        <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="transparent" filter="url(#parchmentGrain)" pointerEvents="none" />

        {/* Political Borders View Overlay */}
        {showBorders &&
          visibleKingdoms.map((k) => (
            <path
              key={`border-${k.id}`}
              d={k.borderPath}
              fill={k.color}
              fillOpacity={k.category === "danger" ? "0.22" : "0.14"}
              stroke={k.color}
              strokeWidth="2.5"
              strokeDasharray={k.category === "danger" ? "8 5" : undefined}
              filter="url(#goldGlow)"
            />
          ))}

        {/* Glowing Golden Royal Highways (matching reference image gold road threads) */}
        <g fill="none" stroke="#EAB308" strokeOpacity="0.65" strokeWidth="2.2" filter="url(#goldGlow)">
          {ROYAL_ROADS.map((d, idx) => (
            <path key={idx} d={d} />
          ))}
        </g>

        {/* The Ghost Land 3-Acre Cursed Estate Border */}
        <rect
          x="1405"
          y="815"
          width="140"
          height="100"
          rx="6"
          fill={isNight ? "#4ADE80" : "#A855F7"}
          fillOpacity={isNight ? "0.16" : "0.09"}
          stroke={isNight ? "#4ADE80" : "#A855F7"}
          strokeWidth="2"
          strokeDasharray="5 4"
        />

        {/* Rivers & Mirror Lake */}
        {NATURAL_FEATURES.filter((f) => f.path).map((river) => (
          <path
            key={river.id}
            d={river.path}
            fill="none"
            stroke={isNight ? "#60A5FA" : "#3B5978"}
            strokeOpacity="0.75"
            strokeWidth="3"
            strokeLinecap="round"
            className="cursor-pointer hover:stroke-[#93C5FD]"
            onClick={() => onSelectItem({ kind: "nature", item: river })}
          />
        ))}
        <ellipse
          cx="635"
          cy="550"
          rx="28"
          ry="16"
          fill={isNight ? "#2563EB" : "#4A6B82"}
          fillOpacity="0.55"
          stroke="#2C1E12"
          strokeWidth="1.2"
          className="cursor-pointer"
          onClick={() =>
            onSelectItem({
              kind: "nature",
              item: NATURAL_FEATURES.find((f) => f.id === "mirror-lake"),
            })
          }
        />

        {/* Engraved Shaded Mountain Ranges */}
        {[
          { x: 485, y: 205, s: 0.9, v: "snow", id: "ironspine-mountains" },
          { x: 525, y: 195, s: 1.1, v: "snow", id: "ironspine-mountains" },
          { x: 655, y: 345, s: 1.0, v: "snow", id: "ironspine-mountains" },
          { x: 695, y: 332, s: 1.25, v: "snow", id: "ironspine-mountains" },
          { x: 740, y: 342, s: 1.1, v: "granite", id: "ironspine-mountains" },
          { x: 1365, y: 445, s: 1.05, v: "volcanic", id: "ashpeaks" },
          { x: 1405, y: 425, s: 1.3, v: "volcanic", id: "ashpeaks" },
          { x: 1450, y: 438, s: 1.15, v: "volcanic", id: "ashpeaks" },
          { x: 1490, y: 452, s: 0.95, v: "volcanic", id: "ashpeaks" },
        ].map((m, i) => (
          <EngravedPeak
            key={i}
            x={m.x}
            y={m.y}
            scale={m.s}
            variant={m.v}
            isNight={isNight}
            onClick={() =>
              onSelectItem({
                kind: "nature",
                item: NATURAL_FEATURES.find((f) => f.id === m.id),
              })
            }
          />
        ))}

        {/* Rich Engraved Forest Clusters (6 Forests across both continents) */}
        {[
          // The Whisperwood
          { x: 560, y: 655, r: 16, id: "whisperwood" },
          { x: 590, y: 672, r: 19, id: "whisperwood" },
          { x: 622, y: 655, r: 16, id: "whisperwood" },
          { x: 642, y: 682, r: 14, id: "whisperwood" },
          // The Blackpine Forest
          { x: 420, y: 385, r: 17, id: "blackpine-forest" },
          { x: 452, y: 400, r: 20, id: "blackpine-forest" },
          { x: 486, y: 385, r: 17, id: "blackpine-forest" },
          { x: 510, y: 408, r: 14, id: "blackpine-forest" },
          // The Frostpine Woods
          { x: 385, y: 245, r: 16, id: "frostpine-woods" },
          { x: 418, y: 258, r: 19, id: "frostpine-woods" },
          { x: 448, y: 242, r: 15, id: "frostpine-woods" },
          // The Silvergrove
          { x: 825, y: 615, r: 16, id: "silvergrove" },
          { x: 855, y: 628, r: 18, id: "silvergrove" },
          { x: 882, y: 610, r: 14, id: "silvergrove" },
          // The Cinderwood
          { x: 1145, y: 585, r: 16, id: "cinderwood" },
          { x: 1178, y: 598, r: 19, id: "cinderwood" },
          { x: 1208, y: 582, r: 15, id: "cinderwood" },
          // The Deadwood Thicket
          { x: 1570, y: 838, r: 15, id: "deadwood-thicket" },
          { x: 1600, y: 852, r: 18, id: "deadwood-thicket" },
          { x: 1628, y: 835, r: 14, id: "deadwood-thicket" },
        ].map((tr, i) => {
          const isDead = tr.id === "deadwood-thicket";
          const isCinder = tr.id === "cinderwood";
          const fillCol = isNight
            ? isDead
              ? "#3B0764"
              : isCinder
              ? "#431407"
              : "#14532D"
            : isDead
            ? "#6B5B53"
            : isCinder
            ? "#5A4B3C"
            : "#5D6B44";
          return (
            <g
              key={i}
              className="cursor-pointer"
              onClick={() =>
                onSelectItem({
                  kind: "nature",
                  item: NATURAL_FEATURES.find((f) => f.id === tr.id),
                })
              }
            >
              <circle
                cx={tr.x}
                cy={tr.y}
                r={tr.r}
                fill={fillCol}
                fillOpacity="0.62"
                stroke="#2C1E12"
                strokeOpacity="0.45"
              />
              <polygon
                points={`${tr.x},${tr.y - 10} ${tr.x + 6},${tr.y + 4} ${tr.x - 6},${tr.y + 4}`}
                fill={isDead ? "#A855F7" : "#2C1E12"}
                fillOpacity="0.35"
              />
            </g>
          );
        })}

        {/* Natural Feature Labels */}
        {showNature &&
          NATURAL_FEATURES.map((feat) => (
            <g
              key={`lbl-${feat.id}`}
              transform={`translate(${feat.x}, ${feat.y})`}
              className="cursor-pointer group"
              onClick={() => onSelectItem({ kind: "nature", item: feat })}
            >
              <text
                y={feat.type === "Ocean / Sea" ? 0 : 24}
                textAnchor="middle"
                paintOrder="stroke"
                stroke={isNight ? "#0B0E13" : "#D3BE95"}
                strokeWidth="4"
                className={`font-literary italic transition-colors ${
                  isNight ? "fill-[#C5A15A]/85 group-hover:fill-[#E9DCC2]" : "fill-[#3B2613] group-hover:fill-[#000000]"
                }`}
                fontSize={feat.type === "Ocean / Sea" ? "26" : "15"}
                letterSpacing={feat.type === "Ocean / Sea" ? "6" : "1.5"}
              >
                {feat.name}
              </text>
            </g>
          ))}

        {/* All 76 Villages & Strongholds */}
        {showVillages &&
          visibleKingdoms.map((k) =>
            k.villages.map((v) => {
              const isSelected = selectedId === v.id;
              return (
                <g
                  key={v.id}
                  transform={`translate(${v.x}, ${v.y})`}
                  className="cursor-pointer group"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectItem({ kind: "village", item: v, kingdom: k });
                  }}
                >
                  {isNight && (
                    <circle
                      r={k.id === "ghost-land" ? 13 : 10}
                      fill={k.id === "ghost-land" ? "#4ADE80" : "#FBBF24"}
                      fillOpacity="0.35"
                    />
                  )}
                  <circle
                    r={isSelected ? 5.5 : 3.5}
                    fill={isNight ? "#FDE047" : "#22160C"}
                    stroke={isNight ? k.color : "#E3D3B2"}
                    strokeWidth="1.5"
                  />
                  <text
                    y="-8"
                    textAnchor="middle"
                    paintOrder="stroke"
                    stroke={isNight ? "#100F0D" : "#E5D6B6"}
                    strokeWidth="3.5"
                    className={`font-literary ${
                      isNight ? "fill-[#E9DCC2]/95 group-hover:fill-[#C5A15A]" : "fill-[#24160A] group-hover:fill-[#4A171D]"
                    }`}
                    fontSize="12.5"
                    fontWeight="600"
                  >
                    {v.name}
                  </text>
                </g>
              );
            })
          )}

        {/* 10 Kingdom Capital 3D Black-Ink Castle / Monument Silhouettes */}
        {visibleKingdoms.map((k) => {
          const isSelected = selectedId === k.id;
          return (
            <g
              key={k.id}
              transform={`translate(${k.x}, ${k.y})`}
              filter="url(#dropShadow)"
              className="cursor-pointer group"
              onClick={(e) => {
                e.stopPropagation();
                onSelectItem({ kind: "kingdom", item: k });
              }}
            >
              {k.category === "danger" && (
                <circle
                  r={30}
                  fill="none"
                  stroke={k.id === "ghost-land" && isNight ? "#4ADE80" : k.color}
                  strokeWidth="1.6"
                  strokeDasharray="4 4"
                  opacity={isNight ? "0.95" : "0.6"}
                />
              )}

              {isSelected && (
                <circle r="28" fill="none" stroke="#C5A15A" strokeWidth="2.2" />
              )}

              <MiniatureMonument sigil={k.sigil} isNight={isNight} color={k.color} />

              <text
                y="26"
                textAnchor="middle"
                paintOrder="stroke"
                stroke={isNight ? "#100F0D" : "#E5D6B6"}
                strokeWidth="5"
                className={`font-royal uppercase ${
                  isNight ? "fill-[#E9DCC2] group-hover:fill-[#C5A15A]" : "fill-[#1C1108] group-hover:fill-[#4A171D]"
                }`}
                fontSize="17"
                fontWeight="700"
                letterSpacing="2.8"
              >
                {k.name}
              </text>
            </g>
          );
        })}

        {/* Antique Brass Compass Rose (Bottom Left) */}
        <g transform="translate(160, 1130)" opacity="0.9" filter="url(#dropShadow)">
          <circle r="54" fill={isNight ? "#100F0D" : "#2A1B0E"} fillOpacity="0.82" stroke="#C5A15A" strokeWidth="2.5" />
          <circle r="44" fill="none" stroke="#C5A15A" strokeWidth="1" strokeDasharray="3 3" />
          <polygon points="0,-48 9,-9 0,-18 -9,-9" fill="#C5A15A" />
          <polygon points="0,48 9,9 0,18 -9,9" fill="#80663C" />
          <polygon points="48,0 9,9 18,0 9,-9" fill="#80663C" />
          <polygon points="-48,0 -9,9 -18,0 -9,-9" fill="#80663C" />
          <text y="-58" textAnchor="middle" className="font-royal fill-[#2A1B0E]" fontSize="14" fontWeight="700">
            N
          </text>
        </g>

        {/* Engraved Brass Plaque (Bottom Right, like ThroneAtlas reference) */}
        <g transform="translate(1540, 1140)" filter="url(#dropShadow)">
          <rect
            x="0"
            y="0"
            width="410"
            height="105"
            rx="4"
            fill="#C5A15A"
            stroke="#5C4326"
            strokeWidth="3"
          />
          <rect x="7" y="7" width="396" height="91" fill="none" stroke="#2C1E12" strokeWidth="1.2" />
          <text
            x="205"
            y="48"
            textAnchor="middle"
            className="font-royal fill-[#1C1108]"
            fontSize="26"
            fontWeight="700"
            letterSpacing="4"
          >
            STORYVERSE
          </text>
          <text
            x="205"
            y="78"
            textAnchor="middle"
            className="font-royal fill-[#3B2613]"
            fontSize="13"
            fontWeight="600"
            letterSpacing="3"
          >
            ATLAS OF THE TEN KINGDOMS
          </text>
        </g>

        {/* Ornate Double-Border Cartographic Frame & Candlelight Vignette */}
        <g pointerEvents="none">
          <rect
            x="14"
            y="14"
            width={MAP_WIDTH - 28}
            height={MAP_HEIGHT - 28}
            fill="none"
            stroke="#3B2613"
            strokeOpacity="0.65"
            strokeWidth="3"
          />
          <rect
            x="22"
            y="22"
            width={MAP_WIDTH - 44}
            height={MAP_HEIGHT - 44}
            fill="none"
            stroke="#5C4326"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
          <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#candleVignette)" />
        </g>
      </svg>

      {/* Live 60fps HTML5 Canvas Overlay */}
      <canvas
        ref={canvasRef}
        width={MAP_WIDTH}
        height={MAP_HEIGHT}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />
    </div>
  );
}

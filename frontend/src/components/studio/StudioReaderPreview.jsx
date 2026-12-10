import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Moon, Scroll, Clock, Maximize2, Minimize2 } from "lucide-react";
import OrnamentDivider from "../OrnamentDivider";

function renderMarks(node, key) {
  if (node.type === "hardBreak") return <br key={key} />;
  let el = node.text || "";
  (node.marks || []).forEach((m) => {
    if (m.type === "bold") el = <strong>{el}</strong>;
    else if (m.type === "italic") el = <em>{el}</em>;
    else if (m.type === "underline") el = <u>{el}</u>;
  });
  return <span key={key}>{el}</span>;
}

export default function StudioReaderPreview({
  novelTitle,
  episode,
  onNavigateEpisode,
  hasPrev,
  hasNext,
}) {
  const [parchmentMode, setParchmentMode] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && fullscreen) setFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen]);

  const nodes = episode?.contentJson?.content || [];

  return (
    <div
      className={
        fullscreen
          ? `fixed inset-0 z-[100] flex flex-col overflow-hidden ${
              parchmentMode ? "bg-[#E9DCC2]" : "bg-[#100F0D]"
            }`
          : "space-y-6"
      }
    >
      {/* Preview Theme & Full Screen Bar */}
      <div
        className={
          fullscreen
            ? "shrink-0 z-30 flex flex-wrap items-center justify-between gap-3 bg-[#1B1916] border-b border-[#C5A15A]/35 px-4 sm:px-6 py-2.5"
            : "sticky top-20 z-30 flex flex-wrap items-center justify-between gap-3 bg-[#1B1916]/95 backdrop-blur-md border border-[#C5A15A]/30 px-4 py-2.5"
        }
      >
        <span className="font-royal text-xs tracking-[0.2em] uppercase text-[#C5A15A]">
          Reader Preview Mode
        </span>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setParchmentMode(!parchmentMode)}
            className="px-3 py-1.5 border border-[#C5A15A]/50 text-xs font-royal uppercase tracking-wider text-[#E9DCC2] hover:text-[#C5A15A] flex items-center gap-1.5 cursor-pointer"
          >
            {parchmentMode ? <Moon className="w-3.5 h-3.5" /> : <Scroll className="w-3.5 h-3.5" />}
            {parchmentMode ? "Dark Royal Mode" : "Ancient Parchment Mode"}
          </button>
          <button
            type="button"
            onClick={() => setFullscreen(!fullscreen)}
            className={`px-3 py-1.5 text-xs font-royal uppercase tracking-wider flex items-center gap-1.5 cursor-pointer ${
              fullscreen
                ? "bg-[#C5A15A] text-[#100F0D] font-semibold"
                : "border border-[#C5A15A]/50 text-[#C5A15A] hover:bg-[#C5A15A]/15"
            }`}
            title={fullscreen ? "Exit Full Screen (Esc)" : "Full Screen Reading Mode"}
          >
            {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{fullscreen ? "Exit Full Screen" : "Full Screen"}</span>
          </button>
        </div>
      </div>

      {/* Scrollable Reading Area */}
      <div className={fullscreen ? "flex-1 overflow-y-auto p-4 sm:p-8 space-y-6" : "space-y-6"}>
        {/* Book Page Container */}
        <article
          className={`mx-auto p-8 sm:p-14 border transition-colors ${
            fullscreen ? "max-w-5xl min-h-[calc(100vh-8rem)]" : "max-w-3xl"
          } ${
            parchmentMode
              ? "parchment-surface border-[#80663C]/50 shadow-2xl"
              : "bg-[#1B1916] text-[#E9DCC2] border-[#C5A15A]/35 candle-glow"
          }`}
        >
        <header className="text-center mb-10">
          <div
            className={`font-royal text-xs tracking-[0.26em] uppercase mb-2 ${
              parchmentMode ? "text-[#80663C]" : "text-[#C5A15A]"
            }`}
          >
            {novelTitle} · Season {episode.seasonNumber} · Episode{" "}
            {String(episode.episodeNumber).padStart(2, "0")}
          </div>
          <h1
            className={`font-royal text-3xl sm:text-4xl tracking-wide ${
              parchmentMode ? "text-[#4A171D]" : "text-[#C5A15A]"
            }`}
          >
            {episode.title}
          </h1>
          {episode.subtitle && (
            <p className="font-literary italic text-xl opacity-75 mt-2">{episode.subtitle}</p>
          )}
          <div className="mt-3 flex items-center justify-center gap-2 text-xs font-royal uppercase tracking-widest opacity-65">
            <Clock className="w-3.5 h-3.5" /> {episode.readingTimeMinutes || 1} min read
          </div>
          <OrnamentDivider compact />
        </header>

        <div
          className={`relative font-literary text-[21px] leading-[1.88] space-y-5 clearfix ${
            episode.dropCap
              ? parchmentMode
                ? "studio-drop-cap"
                : "studio-drop-cap studio-drop-cap-dark"
              : ""
          }`}
        >
          {nodes.length === 0 ? (
            <p className="italic opacity-60 text-center">This episode has no written content yet.</p>
          ) : (
            nodes.map((node, idx) => {
              if (node.type === "paragraph") {
                const kids = (node.content || []).map((c, i) => renderMarks(c, i));
                return kids.length ? <p key={idx}>{kids}</p> : <div key={idx} className="h-3" />;
              }
              if (node.type === "blockquote") {
                return (
                  <blockquote
                    key={idx}
                    className={`border-l-2 pl-5 italic my-6 ${
                      parchmentMode ? "border-[#80663C]" : "border-[#C5A15A]"
                    }`}
                  >
                    {(node.content || []).map((p, i) => (
                      <p key={i}>{(p.content || []).map((c, j) => renderMarks(c, j))}</p>
                    ))}
                  </blockquote>
                );
              }
              if (node.type === "sceneDivider") {
                return (
                  <div key={idx} className="my-8 flex items-center justify-center gap-4 clear-both">
                    <div className="h-[1px] flex-1 max-w-[100px] bg-current opacity-25" />
                    <span className="font-royal tracking-[0.5em] text-sm opacity-75">* * *</span>
                    <div className="h-[1px] flex-1 max-w-[100px] bg-current opacity-25" />
                  </div>
                );
              }
              if (node.type === "studioImage") {
                const {
                  src,
                  alt,
                  caption,
                  placement = "center",
                  width = 75,
                  posX = 10,
                  posY = 20,
                } = node.attrs || {};
                const numW = typeof width === "number" ? width : parseInt(width, 10) || 75;
                const style =
                  placement === "free"
                    ? {
                        position: "absolute",
                        left: `${posX}%`,
                        top: `${posY}px`,
                        width: `${numW}%`,
                        zIndex: 20,
                      }
                    : placement === "float-left"
                    ? { float: "left", width: `${numW}%`, marginRight: "1.5rem", marginBottom: "1rem" }
                    : placement === "float-right"
                    ? { float: "right", width: `${numW}%`, marginLeft: "1.5rem", marginBottom: "1rem" }
                    : { width: `${numW}%`, marginLeft: "auto", marginRight: "auto", clear: "both" };
                return (
                  <figure key={idx} style={style} className="my-4">
                    <img
                      src={src}
                      alt={alt || caption || ""}
                      className="w-full h-auto block border border-[#80663C]/40"
                    />
                    {caption && (
                      <figcaption className="text-center font-literary italic text-base mt-2 opacity-80">
                        — {caption} —
                      </figcaption>
                    )}
                  </figure>
                );
              }
              return null;
            })
          )}
        </div>
      </article>

        {/* Bottom Episode Nav */}
        <div className={`mx-auto flex items-center justify-between pt-2 ${fullscreen ? "max-w-5xl pb-6" : "max-w-3xl"}`}>
          <button
            type="button"
            disabled={!hasPrev}
            onClick={() => onNavigateEpisode("prev")}
            className="px-5 py-2.5 border border-[#C5A15A]/50 text-[#C5A15A] disabled:opacity-30 font-royal text-xs tracking-widest uppercase flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Previous Episode
          </button>
          <button
            type="button"
            disabled={!hasNext}
            onClick={() => onNavigateEpisode("next")}
            className="px-5 py-2.5 bg-[#C5A15A] text-[#100F0D] disabled:opacity-30 font-royal text-xs tracking-widest uppercase font-semibold flex items-center gap-2 cursor-pointer"
          >
            Next Episode <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

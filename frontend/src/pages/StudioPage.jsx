import { useEffect, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import {
  Crown,
  Feather,
  Eye,
  BookOpen,
  Download,
  Upload,
  ArrowLeft,
  ChevronRight,
  FileText,
  Sparkles,
  Lock,
  Unlock,
  CloudUpload,
  Music,
} from "lucide-react";
import { novelService } from "../services/novelService";
import OrnamentDivider from "../components/OrnamentDivider";
import StudioBookEditor from "../components/studio/StudioBookEditor";
import StudioReaderPreview from "../components/studio/StudioReaderPreview";
import RoyalKingdomIntro from "../components/studio/RoyalKingdomIntro";
import PinGate from "../components/PinGate";

export default function StudioPage() {
  const [studio, setStudio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showIntro, setShowIntro] = useState(false);

  const [authorUnlocked, setAuthorUnlocked] = useState(() => {
    try {
      return sessionStorage.getItem("storyverse_author_unlocked") === "true";
    } catch {
      return false;
    }
  });
  const [showPinModal, setShowPinModal] = useState(false);
  const [mode, setMode] = useState(() =>
    sessionStorage.getItem("storyverse_author_unlocked") === "true" ? "write" : "preview"
  );

  const [selectedSeasonNum, setSelectedSeasonNum] = useState(null);
  const [selectedEpisodeNum, setSelectedEpisodeNum] = useState(null);
  const [showSeasons, setShowSeasons] = useState(false);
  const [hasUnsyncedDrafts, setHasUnsyncedDrafts] = useState(false);
  const [syncingDrafts, setSyncingDrafts] = useState(false);
  const importRef = useRef(null);

  useEffect(() => {
    let mounted = true;

    novelService
      .getNovelStudio()
      .then((data) => {
        if (!mounted) return;
        setStudio(data);
        if (data.customAudioUrl) {
          window.dispatchEvent(
            new CustomEvent("storyverse-audio-url", { detail: data.customAudioUrl })
          );
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const unsub = novelService.subscribeToNovelStudio((remoteData) => {
      if (!mounted) return;
      setStudio(remoteData);
      if (remoteData.customAudioUrl !== undefined) {
        window.dispatchEvent(
          new CustomEvent("storyverse-audio-url", { detail: remoteData.customAudioUrl })
        );
      }
    });

    novelService
      .hasUnsyncedLocalDrafts()
      .then((flag) => {
        if (mounted) setHasUnsyncedDrafts(flag);
      })
      .catch(() => {});

    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  if (loading || !studio) {
    return (
      <div className="min-h-screen bg-[#100F0D] pt-36 text-center font-literary italic text-xl text-[#80663C]">
        Unsealing the Royal Chronicles...
      </div>
    );
  }

  const isWriteMode = authorUnlocked && mode === "write";
  const stats = novelService.getStats(studio);
  const activeSeason = selectedSeasonNum
    ? studio.seasons.find((s) => s.seasonNumber === selectedSeasonNum)
    : null;
  const activeEpisode =
    activeSeason && selectedEpisodeNum
      ? activeSeason.episodes.find((e) => e.episodeNumber === selectedEpisodeNum)
      : null;

  const handleSaveEpisode = async (seasonNum, episodeNum, updates) => {
    const next = await novelService.saveEpisode(seasonNum, episodeNum, updates);
    setStudio(next);
  };

  const handleNavigateEpisode = (dir) => {
    if (!selectedSeasonNum || !selectedEpisodeNum) return;
    let s = selectedSeasonNum;
    let e = selectedEpisodeNum;
    if (dir === "prev") {
      if (e > 1) e -= 1;
      else if (s > 1) {
        s -= 1;
        e = 10;
      }
    } else if (dir === "next") {
      if (e < 10) e += 1;
      else if (s < 6) {
        s += 1;
        e = 1;
      }
    }
    setSelectedSeasonNum(s);
    setSelectedEpisodeNum(e);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const hasPrev = Boolean(
    selectedSeasonNum && selectedEpisodeNum && !(selectedSeasonNum === 1 && selectedEpisodeNum === 1)
  );
  const hasNext = Boolean(
    selectedSeasonNum && selectedEpisodeNum && !(selectedSeasonNum === 6 && selectedEpisodeNum === 10)
  );

  const handleExportJson = async () => {
    const json = await novelService.exportBackupJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `storyverse-studio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const restored = await novelService.importBackupJson(text);
      setStudio(restored);
      setSelectedSeasonNum(null);
      setSelectedEpisodeNum(null);
      alert("Backup restored and synced to Cloud Firestore.");
    } catch (err) {
      alert(err.message || "Invalid backup file");
    } finally {
      e.target.value = "";
    }
  };

  const handleSyncLocalDrafts = async () => {
    setSyncingDrafts(true);
    try {
      const synced = await novelService.syncLocalDraftsToFirebase();
      if (synced) setStudio(synced);
      setHasUnsyncedDrafts(false);
      alert("Local drafts synced to Cloud Firestore!");
    } catch (err) {
      alert(err.message || "Failed to sync local drafts to Firebase.");
    } finally {
      setSyncingDrafts(false);
    }
  };

  const handleLockAuthorMode = () => {
    sessionStorage.removeItem("storyverse_author_unlocked");
    setAuthorUnlocked(false);
    setMode("preview");
  };

  const statusBadgeCls = (status) => {
    if (status === "Completed")
      return "border-emerald-500/50 bg-emerald-950/50 text-emerald-300";
    if (status === "Draft")
      return "border-[#C5A15A]/50 bg-[#C5A15A]/15 text-[#C5A15A]";
    return "border-[#80663C]/40 bg-[#100F0D] text-[#80663C]";
  };

  return (
    <div className="min-h-screen bg-[#100F0D] text-[#E9DCC2] pt-24 pb-24 px-4 sm:px-8">
      <AnimatePresence>
        {showIntro && <RoyalKingdomIntro onComplete={() => setShowIntro(false)} />}
      </AnimatePresence>

      {showPinModal && (
        <PinGate
          onClose={() => setShowPinModal(false)}
          onUnlock={() => {
            setAuthorUnlocked(true);
            setMode("write");
            setShowPinModal(false);
          }}
        />
      )}

      <div className="max-w-7xl mx-auto">
        {/* TOP STUDIO HEADER & MODE CONTROLS */}
        <div className="bg-[#1B1916] border border-[#C5A15A]/35 p-4 sm:p-6 mb-8 flex flex-wrap items-center justify-between gap-4 candle-glow">
          {/* Breadcrumbs */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-royal tracking-[0.18em] uppercase">
            <button
              type="button"
              onClick={() => {
                setShowSeasons(false);
                setSelectedSeasonNum(null);
                setSelectedEpisodeNum(null);
              }}
              className="text-[#C5A15A] hover:underline flex items-center gap-1.5 cursor-pointer"
            >
              <Crown className="w-4 h-4" />
              {studio.novelTitle || "Novel Studio"}
            </button>
            {activeSeason && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-[#80663C]" />
                <button
                  type="button"
                  onClick={() => setSelectedEpisodeNum(null)}
                  className="text-[#E9DCC2] hover:text-[#C5A15A] cursor-pointer"
                >
                  Season {activeSeason.seasonNumber}
                </button>
              </>
            )}
            {activeEpisode && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-[#80663C]" />
                <span className="text-[#C5A15A]">
                  Episode {String(activeEpisode.episodeNumber).padStart(2, "0")}
                </span>
              </>
            )}
          </div>

          {/* Right Controls: Intro Replay + Author Mode / Write-Reader Toggle */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowIntro(true)}
              className="px-3 py-2 border border-[#80663C]/40 text-[#E9DCC2]/75 hover:text-[#C5A15A] hover:border-[#C5A15A] text-[11px] font-royal tracking-[0.15em] uppercase flex items-center gap-1.5 cursor-pointer"
              title="Replay Kingdom Intro"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Intro
            </button>

            {authorUnlocked ? (
              <>
                <div className="flex items-center bg-[#100F0D] border border-[#80663C]/50 p-1">
                  <button
                    type="button"
                    onClick={() => setMode("write")}
                    className={`px-3.5 py-1.5 text-xs font-royal tracking-[0.16em] uppercase flex items-center gap-1.5 transition-all cursor-pointer ${
                      mode === "write"
                        ? "bg-[#C5A15A] text-[#100F0D] font-semibold"
                        : "text-[#E9DCC2]/70 hover:text-[#C5A15A]"
                    }`}
                  >
                    <Feather className="w-3.5 h-3.5" />
                    Write Mode
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("preview")}
                    className={`px-3.5 py-1.5 text-xs font-royal tracking-[0.16em] uppercase flex items-center gap-1.5 transition-all cursor-pointer ${
                      mode === "preview"
                        ? "bg-[#C5A15A] text-[#100F0D] font-semibold"
                        : "text-[#E9DCC2]/70 hover:text-[#C5A15A]"
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Reader Preview
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleLockAuthorMode}
                  className="px-3 py-2 border border-[#4A171D] bg-[#4A171D]/40 text-[#E9DCC2] hover:bg-[#4A171D] text-[11px] font-royal tracking-[0.14em] uppercase flex items-center gap-1.5 cursor-pointer"
                  title="Lock & Exit Author Mode"
                >
                  <Lock className="w-3.5 h-3.5 text-[#C5A15A]" />
                  Lock / Exit Author Mode
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setShowPinModal(true)}
                className="px-3 py-2 border border-[#80663C]/35 text-[#80663C] hover:text-[#C5A15A] hover:border-[#C5A15A]/60 text-[11px] font-royal tracking-[0.16em] uppercase flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Unlock className="w-3.5 h-3.5" />
                Author Mode
              </button>
            )}
          </div>
        </div>

        {/* VIEW 1: NOVEL OVERVIEW (with READ THE NOVEL button) */}
        {!showSeasons && !activeSeason && (
          <div className="space-y-10">
            {/* Novel Overview & Author Tools */}
            <div className="bg-[#1B1916] border border-[#C5A15A]/30 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2 flex-1">
                <span className="font-royal text-[11px] tracking-[0.25em] uppercase text-[#C5A15A]">
                  6 Seasons · 60 Episodes Chronicle
                </span>
                {isWriteMode ? (
                  <input
                    type="text"
                    value={studio.novelTitle}
                    onChange={async (e) => {
                      const next = await novelService.updateNovelMeta({ novelTitle: e.target.value });
                      setStudio(next);
                    }}
                    className="block w-full bg-transparent font-royal text-3xl sm:text-4xl text-[#E9DCC2] outline-none border-b border-transparent focus:border-[#C5A15A]/50 pb-1"
                  />
                ) : (
                  <h1 className="font-royal text-3xl sm:text-4xl text-[#E9DCC2]">{studio.novelTitle}</h1>
                )}
                <p className="font-literary italic text-xl text-[#E9DCC2]/70">
                  {studio.novelSubtitle} — {studio.authorName}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowSeasons(true)}
                  className="px-7 py-3.5 bg-[#C5A15A] text-[#100F0D] font-royal text-xs tracking-[0.22em] uppercase font-semibold hover:bg-[#d8b772] flex items-center gap-2 cursor-pointer shadow-[0_0_25px_rgba(197,161,90,0.28)] transition-all"
                >
                  <BookOpen className="w-4 h-4" />
                  {isWriteMode ? "Open Seasons (Write)" : "Read the Novel"}
                </button>

                {isWriteMode && (
                  <>
                    {hasUnsyncedDrafts && (
                      <button
                        type="button"
                        disabled={syncingDrafts}
                        onClick={handleSyncLocalDrafts}
                        className="px-4 py-3 bg-[#4A171D] border border-[#C5A15A]/60 text-[#C5A15A] hover:bg-[#C5A15A] hover:text-[#100F0D] font-royal text-xs tracking-[0.16em] uppercase font-semibold flex items-center gap-2 cursor-pointer transition-colors"
                      >
                        <CloudUpload className="w-4 h-4" />
                        {syncingDrafts ? "Syncing..." : "Sync Local Drafts to Firebase"}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleExportJson}
                      className="px-5 py-3 border border-[#C5A15A]/60 text-[#C5A15A] hover:bg-[#C5A15A]/15 font-royal text-xs tracking-[0.18em] uppercase font-semibold flex items-center gap-2 cursor-pointer"
                    >
                      <Download className="w-4 h-4" /> Export JSON Backup
                    </button>
                    <label className="px-4 py-3 border border-[#80663C]/50 text-[#E9DCC2] hover:border-[#C5A15A] font-royal text-xs tracking-[0.16em] uppercase flex items-center gap-2 cursor-pointer">
                      <Upload className="w-4 h-4" /> Restore
                      <input
                        ref={importRef}
                        type="file"
                        accept="application/json"
                        className="hidden"
                        onChange={handleImportJson}
                      />
                    </label>
                  </>
                )}
              </div>
            </div>

            {/* Author-only Custom Background Music URL Setting */}
            {isWriteMode && (
              <div className="bg-[#1B1916] border border-[#80663C]/35 p-5 flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex items-center gap-2 text-xs font-royal uppercase tracking-wider text-[#C5A15A] shrink-0">
                  <Music className="w-4 h-4" />
                  Background Music URL:
                </div>
                <input
                  type="url"
                  value={studio.customAudioUrl || ""}
                  onChange={async (e) => {
                    const url = e.target.value;
                    const next = await novelService.updateNovelMeta({ customAudioUrl: url });
                    setStudio(next);
                    window.dispatchEvent(new CustomEvent("storyverse-audio-url", { detail: url }));
                  }}
                  placeholder="Optional external MP3/MP4 audio URL (leave empty for default royal theme)"
                  className="flex-1 px-3 py-2 bg-[#100F0D] border border-[#80663C]/45 focus:border-[#C5A15A] text-sm text-[#E9DCC2] outline-none"
                />
              </div>
            )}

            {/* Overall Progress Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-[#1B1916] border border-[#C5A15A]/30 p-5">
                <div className="font-royal text-3xl text-[#C5A15A]">
                  {stats.totalWords.toLocaleString()}
                </div>
                <div className="font-royal text-[10px] tracking-[0.2em] uppercase text-[#80663C] mt-1">
                  Total Words
                </div>
              </div>
              <div className="bg-[#1B1916] border border-[#C5A15A]/30 p-5">
                <div className="font-royal text-3xl text-emerald-400">
                  {stats.completed} / 60
                </div>
                <div className="font-royal text-[10px] tracking-[0.2em] uppercase text-[#80663C] mt-1">
                  Completed Episodes
                </div>
              </div>
              <div className="bg-[#1B1916] border border-[#C5A15A]/30 p-5">
                <div className="font-royal text-3xl text-[#C5A15A]">{stats.drafts}</div>
                <div className="font-royal text-[10px] tracking-[0.2em] uppercase text-[#80663C] mt-1">
                  Active Drafts
                </div>
              </div>
              <div className="bg-[#1B1916] border border-[#C5A15A]/30 p-5">
                <div className="font-royal text-3xl text-[#E9DCC2]/50">{stats.empty}</div>
                <div className="font-royal text-[10px] tracking-[0.2em] uppercase text-[#80663C] mt-1">
                  Upcoming Chapters
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 1B: SEASONS I - VI GRID (Opens when clicking Read the Novel) */}
        {showSeasons && !activeSeason && (
          <div className="space-y-8">
            <div className="flex items-center justify-between">
              <div>
                <button
                  type="button"
                  onClick={() => setShowSeasons(false)}
                  className="inline-flex items-center gap-2 font-royal text-xs tracking-[0.2em] uppercase text-[#80663C] hover:text-[#C5A15A] mb-2 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" /> Back to Novel Overview
                </button>
                <h2 className="font-royal text-3xl text-[#C5A15A]">Seasons I – VI</h2>
              </div>
            </div>
            <OrnamentDivider compact />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {studio.seasons.map((season) => {
                const sWords = season.episodes.reduce((acc, e) => acc + (e.wordCount || 0), 0);
                const sCompleted = season.episodes.filter((e) => e.status === "Completed").length;
                const sDrafts = season.episodes.filter((e) => e.status === "Draft").length;

                return (
                  <button
                    key={season.seasonNumber}
                    type="button"
                    onClick={() => setSelectedSeasonNum(season.seasonNumber)}
                    className="text-left group bg-[#1B1916] border border-[#C5A15A]/30 hover:border-[#C5A15A] p-6 transition-all candle-glow flex flex-col justify-between cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-royal tracking-[0.2em] uppercase text-[#C5A15A] mb-2">
                        <span>Season {season.seasonNumber}</span>
                        <span>10 Episodes</span>
                      </div>
                      <h3 className="font-royal text-xl text-[#E9DCC2] group-hover:text-[#C5A15A] transition-colors">
                        {season.title}
                      </h3>
                      <p className="font-literary italic text-base text-[#E9DCC2]/65 mt-2">
                        {sWords.toLocaleString()} words inscribed
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-[#80663C]/25 flex items-center justify-between text-xs font-royal uppercase tracking-wider">
                      <span className="text-emerald-400">{sCompleted} Done</span>
                      <span className="text-[#C5A15A]">{sDrafts} Draft</span>
                      <span className="text-[#E9DCC2]/70 group-hover:text-[#C5A15A]">
                        Open →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* VIEW 2: SEASON HUB (EPISODES 1 TO 10) */}
        {activeSeason && !activeEpisode && (
          <div className="space-y-8">
            <div>
              <button
                type="button"
                onClick={() => setSelectedSeasonNum(null)}
                className="inline-flex items-center gap-2 font-royal text-xs tracking-[0.2em] uppercase text-[#80663C] hover:text-[#C5A15A] mb-3 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Back to All Seasons
              </button>
              <h1 className="font-royal text-3xl sm:text-4xl text-[#C5A15A]">{activeSeason.title}</h1>
            </div>

            <div className="space-y-3">
              {activeSeason.episodes.map((ep) => (
                <div
                  key={ep.id}
                  className="bg-[#1B1916] border border-[#80663C]/35 hover:border-[#C5A15A]/75 p-5 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-royal text-xs tracking-[0.2em] uppercase text-[#C5A15A]">
                        Episode {String(ep.episodeNumber).padStart(2, "0")}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 text-[10px] font-royal tracking-widest uppercase border ${statusBadgeCls(
                          ep.status
                        )}`}
                      >
                        {ep.status}
                      </span>
                      <span className="text-xs text-[#80663C] font-royal">
                        {(ep.lineCount || 0).toLocaleString()} lines · {(ep.wordCount || 0).toLocaleString()} words
                      </span>
                    </div>

                    {isWriteMode ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={ep.title}
                          onChange={(e) =>
                            handleSaveEpisode(activeSeason.seasonNumber, ep.episodeNumber, {
                              title: e.target.value,
                            })
                          }
                          placeholder="Episode Title..."
                          className="bg-[#100F0D] border border-[#80663C]/35 focus:border-[#C5A15A] px-3 py-1.5 font-royal text-base text-[#E9DCC2] outline-none"
                        />
                        <input
                          type="text"
                          value={ep.synopsis || ""}
                          onChange={(e) =>
                            handleSaveEpisode(activeSeason.seasonNumber, ep.episodeNumber, {
                              synopsis: e.target.value,
                            })
                          }
                          placeholder="Brief episode synopsis..."
                          className="bg-[#100F0D] border border-[#80663C]/35 focus:border-[#C5A15A] px-3 py-1.5 font-literary text-base text-[#E9DCC2]/85 outline-none"
                        />
                      </div>
                    ) : (
                      <div>
                        <h3 className="font-royal text-xl text-[#E9DCC2]">{ep.title}</h3>
                        {ep.synopsis && (
                          <p className="font-literary text-base text-[#E9DCC2]/70 mt-1">{ep.synopsis}</p>
                        )}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedEpisodeNum(ep.episodeNumber)}
                    className="px-5 py-2.5 bg-[#C5A15A] text-[#100F0D] font-royal text-xs tracking-[0.18em] uppercase font-semibold hover:bg-[#d8b772] flex items-center gap-2 shrink-0 cursor-pointer"
                  >
                    {isWriteMode ? (
                      <>
                        <FileText className="w-4 h-4" /> Open Editor
                      </>
                    ) : (
                      <>
                        <BookOpen className="w-4 h-4" /> Read Chapter
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* VIEW 3: EPISODE BOOK EDITOR OR READER PREVIEW */}
        {activeSeason && activeEpisode && (
          <div className="space-y-6">
            <button
              type="button"
              onClick={() => setSelectedEpisodeNum(null)}
              className="inline-flex items-center gap-2 font-royal text-xs tracking-[0.2em] uppercase text-[#80663C] hover:text-[#C5A15A] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Season {activeSeason.seasonNumber} Episodes
            </button>

            {isWriteMode ? (
              <StudioBookEditor
                episode={activeEpisode}
                onSaveEpisode={handleSaveEpisode}
                onNavigateEpisode={handleNavigateEpisode}
                hasPrev={hasPrev}
                hasNext={hasNext}
              />
            ) : (
              <StudioReaderPreview
                novelTitle={studio.novelTitle}
                episode={activeEpisode}
                onNavigateEpisode={handleNavigateEpisode}
                hasPrev={hasPrev}
                hasNext={hasNext}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

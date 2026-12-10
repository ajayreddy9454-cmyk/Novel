import { Play, Pause, Volume2, VolumeX, Music, EyeOff } from "lucide-react";
import { useAudio } from "../context/AudioContext";

function fmtTime(sec) {
  if (!sec || Number.isNaN(sec)) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

export default function MusicPlayer() {
  const {
    track,
    isPlaying,
    isMuted,
    readWithoutMusic,
    volume,
    currentTime,
    duration,
    togglePlay,
    toggleMute,
    changeVolume,
    seek,
    enableSilentMode,
  } = useAudio();

  if (!track) return null;

  return (
    <div className="bg-[#1B1916]/95 border border-[#C5A15A]/35 px-4 py-3 flex flex-wrap items-center justify-between gap-4 shadow-lg backdrop-blur-md">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={togglePlay}
          className="w-10 h-10 rounded-full bg-[#C5A15A] text-[#100F0D] flex items-center justify-center hover:bg-[#d8b670] transition-colors shrink-0 cursor-pointer"
          title={isPlaying ? "Pause Score" : "Play Episode Score"}
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] font-royal tracking-[0.2em] uppercase text-[#C5A15A]">
            <Music className="w-3 h-3" />
            <span>Chamber Score</span>
          </div>
          <p className="font-literary text-base text-[#E9DCC2] truncate">
            {track.title}
          </p>
        </div>
      </div>

      {/* Progress */}
      <div className="flex items-center gap-3 flex-1 min-w-[180px] max-w-md">
        <span className="text-[11px] text-[#80663C] font-mono w-9 text-right">
          {fmtTime(currentTime)}
        </span>
        <input
          type="range"
          min={0}
          max={duration || 100}
          value={currentTime}
          onChange={(e) => seek(Number(e.target.value))}
          className="flex-1 accent-[#C5A15A] h-1 bg-[#100F0D] rounded cursor-pointer"
        />
        <span className="text-[11px] text-[#80663C] font-mono w-9">
          {fmtTime(duration)}
        </span>
      </div>

      {/* Volume & Silent Mode */}
      <div className="flex items-center gap-3">
        <button
          onClick={toggleMute}
          className="text-[#E9DCC2]/75 hover:text-[#C5A15A] transition-colors cursor-pointer"
          title={isMuted ? "Unmute" : "Mute"}
        >
          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={isMuted ? 0 : volume}
          onChange={(e) => changeVolume(Number(e.target.value))}
          className="w-20 accent-[#C5A15A] h-1 bg-[#100F0D] rounded cursor-pointer"
        />
        {!readWithoutMusic && (
          <button
            onClick={enableSilentMode}
            className="text-[11px] font-royal tracking-wider uppercase px-2.5 py-1 border border-[#80663C]/40 text-[#E9DCC2]/70 hover:text-[#C5A15A] hover:border-[#C5A15A]/60 transition-colors flex items-center gap-1 cursor-pointer"
            title="Read without music"
          >
            <EyeOff className="w-3 h-3" />
            <span className="hidden sm:inline">Silent</span>
          </button>
        )}
      </div>
    </div>
  );
}

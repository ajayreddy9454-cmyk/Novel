import { useEffect, useRef, useState } from "react";
import { VolumeX, Music } from "lucide-react";

export default function SiteThemeMusic() {
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioSrc, setAudioSrc] = useState("/audio/theme-music.mp4");
  const [userMuted, setUserMuted] = useState(() => {
    try {
      return localStorage.getItem("storyverse_music_muted") === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const onCustomAudio = (e) => {
      const nextUrl = e.detail?.trim();
      setAudioSrc(nextUrl || "/audio/theme-music.mp4");
    };
    window.addEventListener("storyverse-audio-url", onCustomAudio);
    return () => window.removeEventListener("storyverse-audio-url", onCustomAudio);
  }, []);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.volume = 0.55;
    el.loop = true;

    if (userMuted) {
      el.pause();
      setIsPlaying(false);
      return;
    }

    const tryPlay = async () => {
      try {
        await el.play();
        setIsPlaying(true);
      } catch {
        setIsPlaying(false);
      }
    };

    tryPlay();
    el.addEventListener("canplaythrough", tryPlay, { once: true });

    const unlockOnGesture = () => {
      if (!userMuted && el.paused) {
        el.play()
          .then(() => setIsPlaying(true))
          .catch(() => {});
      }
    };

    window.addEventListener("storyverse-start-music", unlockOnGesture);
    window.addEventListener("pointerdown", unlockOnGesture, { capture: true, once: true });
    window.addEventListener("keydown", unlockOnGesture, { capture: true, once: true });
    window.addEventListener("touchstart", unlockOnGesture, { capture: true, once: true });
    window.addEventListener("wheel", unlockOnGesture, { capture: true, once: true });

    return () => {
      el.removeEventListener("canplaythrough", tryPlay);
      window.removeEventListener("storyverse-start-music", unlockOnGesture);
      window.removeEventListener("pointerdown", unlockOnGesture, { capture: true });
      window.removeEventListener("keydown", unlockOnGesture, { capture: true });
      window.removeEventListener("touchstart", unlockOnGesture, { capture: true });
      window.removeEventListener("wheel", unlockOnGesture, { capture: true });
    };
  }, [userMuted]);

  const toggleMusic = () => {
    const el = audioRef.current;
    if (!el) return;
    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
      setUserMuted(true);
      try {
        localStorage.setItem("storyverse_music_muted", "true");
      } catch {}
    } else {
      setUserMuted(false);
      try {
        localStorage.setItem("storyverse_music_muted", "false");
      } catch {}
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    }
  };

  return (
    <>
      <audio ref={audioRef} src={audioSrc} autoPlay loop preload="auto" />
      <button
        type="button"
        onClick={toggleMusic}
        title={userMuted ? "Turn On Music" : "Turn Off Music"}
        aria-label={userMuted ? "Turn On Music" : "Turn Off Music"}
        className="fixed top-5 right-5 z-[130] w-9 h-9 rounded-full flex items-center justify-center bg-[#1B1916]/90 border border-[#C5A15A]/55 text-[#C5A15A] hover:bg-[#C5A15A] hover:text-[#100F0D] shadow-[0_0_16px_rgba(0,0,0,0.65)] backdrop-blur-md transition-all cursor-pointer"
      >
        {userMuted ? (
          <VolumeX className="w-4 h-4" />
        ) : (
          <Music className={`w-4 h-4 ${isPlaying ? "animate-pulse" : ""}`} />
        )}
      </button>
    </>
  );
}

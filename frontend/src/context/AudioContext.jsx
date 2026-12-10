import { createContext, useContext, useEffect, useRef, useState } from "react";

const AudioContext = createContext(null);

export function AudioProvider({ children }) {
  const audioRef = useRef(null);
  const [track, setTrack] = useState(null); // { url, title, episodeId, volume, loop, autoplay }
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [readWithoutMusic, setReadWithoutMusic] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
    }
    const el = audioRef.current;

    const onTimeUpdate = () => setCurrentTime(el.currentTime || 0);
    const onLoadedMetadata = () => setDuration(el.duration || 0);
    const onEnded = () => {
      if (!el.loop) setIsPlaying(false);
    };
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);

    el.addEventListener("timeupdate", onTimeUpdate);
    el.addEventListener("loadedmetadata", onLoadedMetadata);
    el.addEventListener("ended", onEnded);
    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);

    return () => {
      el.removeEventListener("timeupdate", onTimeUpdate);
      el.removeEventListener("loadedmetadata", onLoadedMetadata);
      el.removeEventListener("ended", onEnded);
      el.removeEventListener("play", onPlay);
      el.removeEventListener("pause", onPause);
    };
  }, []);

  const loadEpisodeTrack = (newTrack) => {
    const el = audioRef.current;
    if (!el) return;

    // Always stop previous episode's audio when navigating
    el.pause();
    el.currentTime = 0;
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);

    if (!newTrack || !newTrack.url) {
      el.src = "";
      setTrack(null);
      return;
    }

    setTrack(newTrack);
    el.src = newTrack.url;
    el.loop = newTrack.loop ?? true;
    const targetVol = newTrack.volume ?? 0.5;
    setVolume(targetVol);
    el.volume = isMuted ? 0 : targetVol;

    if (newTrack.autoplay && !readWithoutMusic) {
      el.play().catch(() => {
        // Browsers may block autoplay until user interaction
        setIsPlaying(false);
      });
    }
  };

  const stopAudio = () => {
    const el = audioRef.current;
    if (el) {
      el.pause();
      el.currentTime = 0;
    }
    setIsPlaying(false);
    setTrack(null);
  };

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el || !track) return;
    if (readWithoutMusic) setReadWithoutMusic(false);
    if (isPlaying) {
      el.pause();
    } else {
      el.play().catch(() => {});
    }
  };

  const toggleMute = () => {
    const el = audioRef.current;
    if (!el) return;
    const next = !isMuted;
    setIsMuted(next);
    el.volume = next ? 0 : volume;
  };

  const changeVolume = (val) => {
    const el = audioRef.current;
    const v = Math.max(0, Math.min(1, val));
    setVolume(v);
    if (el && !isMuted) {
      el.volume = v;
    }
  };

  const seek = (sec) => {
    const el = audioRef.current;
    if (el && duration) {
      el.currentTime = Math.max(0, Math.min(duration, sec));
    }
  };

  const enableSilentMode = () => {
    const el = audioRef.current;
    if (el) el.pause();
    setIsPlaying(false);
    setReadWithoutMusic(true);
  };

  return (
    <AudioContext.Provider
      value={{
        track,
        isPlaying,
        isMuted,
        readWithoutMusic,
        volume,
        currentTime,
        duration,
        loadEpisodeTrack,
        stopAudio,
        togglePlay,
        toggleMute,
        changeVolume,
        seek,
        enableSilentMode,
        setReadWithoutMusic,
      }}
    >
      {children}
    </AudioContext.Provider>
  );
}

export function useAudio() {
  return useContext(AudioContext);
}

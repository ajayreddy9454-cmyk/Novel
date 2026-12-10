import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Crown } from "lucide-react";

const EMBERS = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${5 + ((i * 19) % 90)}%`,
  delay: (i % 6) * 0.45,
  duration: 3.4 + (i % 4) * 0.7,
  size: 2 + (i % 3),
}));

export default function RoyalKingdomIntro({ onComplete }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const totalMs = 6000;
    let rafId;

    const tick = (now) => {
      const elapsed = now - start;
      const pct = Math.min(100, (elapsed / totalMs) * 100);
      setProgress(pct);
      if (elapsed < totalMs) {
        rafId = requestAnimationFrame(tick);
      } else {
        onComplete();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.75, ease: "easeInOut" }}
      className="fixed inset-0 z-[120] bg-[#100F0D] flex items-center justify-center overflow-hidden select-none"
    >
      {/* Animated Medieval Castle Background */}
      <motion.img
        src="/images/hero-castle.jpg"
        alt="Medieval Kingdom"
        initial={{ scale: 1.16, opacity: 0.2 }}
        animate={{ scale: 1.02, opacity: 0.55 }}
        transition={{ duration: 6, ease: "easeOut" }}
        className="absolute inset-0 w-full h-full object-cover"
      />

      {/* Atmospheric Vignette & Warm Torchlight Glow */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#100F0D]/85 via-[#100F0D]/45 to-[#100F0D]/95" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(197,161,90,0.22)_0%,rgba(16,15,13,0.85)_70%)]" />

      {/* Rising Golden Embers */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {EMBERS.map((e) => (
          <motion.span
            key={e.id}
            initial={{ y: "105vh", opacity: 0 }}
            animate={{ y: "-10vh", opacity: [0, 0.9, 0.7, 0] }}
            transition={{
              duration: e.duration,
              delay: e.delay,
              repeat: Infinity,
              ease: "easeOut",
            }}
            style={{
              left: e.left,
              width: e.size,
              height: e.size,
            }}
            className="absolute rounded-full bg-[#C5A15A] shadow-[0_0_10px_#C5A15A]"
          />
        ))}
      </div>

      {/* Ornate Inner Kingdom Frame */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.2, ease: "easeOut" }}
        className="absolute inset-3 sm:inset-6 border border-[#C5A15A]/30 pointer-events-none"
      />

      {/* Center Cinematic Typography */}
      <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">
        {/* Royal Crown Crest */}
        <motion.div
          initial={{ opacity: 0, y: -20, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 1, delay: 0.25 }}
          className="w-16 h-16 mx-auto mb-6 rounded-full border border-[#C5A15A]/70 bg-[#1B1916]/80 flex items-center justify-center shadow-[0_0_40px_rgba(197,161,90,0.35)]"
        >
          <Crown className="w-7 h-7 text-[#C5A15A]" />
        </motion.div>

        <motion.p
          initial={{ opacity: 0, letterSpacing: "0.5em" }}
          animate={{ opacity: 1, letterSpacing: "0.32em" }}
          transition={{ duration: 1.2, delay: 0.6 }}
          className="font-royal text-xs sm:text-sm uppercase text-[#C5A15A] mb-4"
        >
          Kingdoms Rise · Legends Remain
        </motion.p>

        {/* Main Welcome Heading */}
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.2, delay: 1.1 }}
          className="font-royal text-3xl sm:text-5xl md:text-6xl font-semibold tracking-[0.16em] text-[#E9DCC2] drop-shadow-[0_6px_30px_rgba(0,0,0,0.95)]"
        >
          WELCOME TO THE NOVEL
        </motion.h1>

        {/* Expanding Gold Ornamental Line */}
        <motion.div
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 1.1, delay: 1.8 }}
          className="h-[1px] max-w-md mx-auto my-7 bg-gradient-to-r from-transparent via-[#C5A15A] to-transparent"
        />

        {/* Written By Ajay Reddy */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.1, delay: 2.3 }}
          className="space-y-2"
        >
          <p className="font-literary italic text-xl sm:text-2xl text-[#E9DCC2]/80 tracking-wider">
            Written By
          </p>
          <motion.h2
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.1, delay: 2.9 }}
            className="font-royal text-3xl sm:text-5xl font-bold tracking-[0.26em] text-[#C5A15A] drop-shadow-[0_0_28px_rgba(197,161,90,0.45)]"
          >
            AJAY REDDY
          </motion.h2>
        </motion.div>
      </div>

      {/* 6-Second Golden Progress Bar & Skip (cleanly inside frame, text below progress line) */}
      <div className="absolute bottom-9 sm:bottom-12 left-8 right-8 max-w-xl mx-auto flex flex-col items-center gap-2.5 z-10">
        <div className="w-full h-[2px] bg-[#1B1916] overflow-hidden">
          <div
            className="h-full bg-[#C5A15A] transition-none"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="w-full flex items-center justify-between text-[10px] font-royal tracking-[0.22em] uppercase text-[#80663C] pt-0.5">
          <span>Entering the Royal Story Board...</span>
          <button
            type="button"
            onClick={() => {
              window.dispatchEvent(new Event("storyverse-start-music"));
              onComplete();
            }}
            className="text-[#C5A15A] hover:text-[#E9DCC2] cursor-pointer"
          >
            Skip Intro →
          </button>
        </div>
      </div>
    </motion.div>
  );
}

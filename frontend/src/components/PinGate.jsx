import { useState } from "react";
import { Crown, Lock, X } from "lucide-react";
import { motion } from "framer-motion";

const VALID_PIN = (import.meta.env.VITE_AUTHOR_PIN || "199195").trim();

export default function PinGate({ onUnlock, onClose }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (pin.trim() === VALID_PIN) {
      setError("");
      sessionStorage.setItem("storyverse_author_unlocked", "true");
      window.dispatchEvent(new Event("storyverse-start-music"));
      onUnlock();
    } else {
      setError("Incorrect PIN. Access denied.");
      setPin("");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[140] bg-[#100F0D]/85 backdrop-blur-md flex items-center justify-center px-6"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md bg-[#1B1916] border border-[#C5A15A]/45 p-8 sm:p-10 text-center candle-glow"
      >
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 text-[#80663C] hover:text-[#C5A15A] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        <div className="w-14 h-14 mx-auto mb-5 rounded-full border border-[#C5A15A]/60 bg-[#100F0D] flex items-center justify-center">
          <Crown className="w-6 h-6 text-[#C5A15A]" />
        </div>

        <h2 className="font-royal text-2xl tracking-[0.22em] text-[#C5A15A] uppercase">
          Author Mode
        </h2>
        <p className="font-literary italic text-lg text-[#E9DCC2]/70 mt-1 mb-7">
          Enter your author PIN to unlock writing & editing
        </p>

        {error && (
          <div className="mb-5 p-3 bg-[#4A171D]/60 border border-[#C5A15A]/40 text-xs font-royal tracking-wider text-[#E9DCC2]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="relative">
            <Lock className="w-4 h-4 text-[#80663C] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              inputMode="numeric"
              maxLength={12}
              autoFocus
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Enter Author PIN"
              className="w-full pl-11 pr-4 py-3.5 bg-[#100F0D] border border-[#80663C]/55 focus:border-[#C5A15A] outline-none text-center font-royal text-xl tracking-[0.35em] text-[#E9DCC2] placeholder-[#80663C]/60 placeholder:tracking-widest placeholder:text-sm"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3.5 bg-[#C5A15A] text-[#100F0D] font-royal text-xs tracking-[0.24em] uppercase font-semibold hover:bg-[#d8b772] transition-colors cursor-pointer"
          >
            Unlock Author Studio
          </button>
        </form>
      </motion.div>
    </div>
  );
}

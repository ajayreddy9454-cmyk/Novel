import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, BookOpen, ScrollText } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { api } from "../api/client";

export default function SearchModal({ open, onClose }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState({ novels: [], episodes: [] });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const handleKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults({ novels: [], episodes: [] });
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await api.get(`/search?q=${encodeURIComponent(trimmed)}`);
        setResults(data);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] bg-[#100F0D]/85 backdrop-blur-md flex items-start justify-center pt-24 px-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[#1B1916] border border-[#C5A15A]/45 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center gap-3 px-5 py-4 border-b border-[#80663C]/30">
              <Search className="w-5 h-5 text-[#C5A15A]" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search royal chronicles, novels, or chapters..."
                className="flex-1 bg-transparent text-[#E9DCC2] placeholder-[#80663C] outline-none font-literary text-xl"
              />
              <button onClick={onClose} className="text-[#80663C] hover:text-[#C5A15A]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-5 space-y-6">
              {loading && (
                <p className="text-center font-literary italic text-[#80663C]">
                  Searching the royal archives...
                </p>
              )}

              {!loading && query.trim() && results.novels.length === 0 && results.episodes.length === 0 && (
                <p className="text-center font-literary italic text-[#E9DCC2]/60 py-6">
                  No manuscripts found matching "{query}".
                </p>
              )}

              {results.novels.length > 0 && (
                <div>
                  <h4 className="font-royal text-xs tracking-[0.2em] uppercase text-[#C5A15A] mb-3">
                    Chronicles
                  </h4>
                  <div className="space-y-2">
                    {results.novels.map((n) => (
                      <button
                        key={n.id}
                        onClick={() => {
                          navigate(`/novel/${n.id}`);
                          onClose();
                        }}
                        className="w-full text-left flex items-center gap-3 p-3 bg-[#100F0D]/60 hover:bg-[#100F0D] border border-transparent hover:border-[#C5A15A]/40 transition-all cursor-pointer"
                      >
                        <BookOpen className="w-4 h-4 text-[#C5A15A] shrink-0" />
                        <div>
                          <div className="font-royal text-sm text-[#E9DCC2]">{n.title}</div>
                          <div className="text-xs text-[#80663C]">{n.genre}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.episodes.length > 0 && (
                <div>
                  <h4 className="font-royal text-xs tracking-[0.2em] uppercase text-[#C5A15A] mb-3">
                    Chapters & Episodes
                  </h4>
                  <div className="space-y-2">
                    {results.episodes.map((ep) => (
                      <button
                        key={ep.id}
                        onClick={() => {
                          navigate(`/read/${ep.id}`);
                          onClose();
                        }}
                        className="w-full text-left flex items-center gap-3 p-3 bg-[#100F0D]/60 hover:bg-[#100F0D] border border-transparent hover:border-[#C5A15A]/40 transition-all cursor-pointer"
                      >
                        <ScrollText className="w-4 h-4 text-[#C5A15A] shrink-0" />
                        <div>
                          <div className="font-royal text-sm text-[#E9DCC2]">{ep.title}</div>
                          <div className="text-xs text-[#80663C]">
                            {ep.novel_title} · Season {ep.season_number}, Episode {ep.episode_number}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

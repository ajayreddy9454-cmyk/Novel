import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { BookOpen, ArrowRight, Feather, Clock, Sparkles } from "lucide-react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import NovelCard from "../components/NovelCard";
import OrnamentDivider from "../components/OrnamentDivider";

export default function HomePage() {
  const { user } = useAuth();
  const [novels, setNovels] = useState([]);
  const [recentEpisodes, setRecentEpisodes] = useState([]);
  const [history, setHistory] = useState([]);
  const [settings, setSettings] = useState({});

  useEffect(() => {
    api.get("/novels").then((d) => setNovels(d.novels || [])).catch(() => {});
    api.get("/episodes/recent?limit=6").then((d) => setRecentEpisodes(d.episodes || [])).catch(() => {});
    api.get("/settings").then((d) => setSettings(d.settings || {})).catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      api.get("/reader/progress").then((d) => setHistory(d.history || [])).catch(() => {});
    } else {
      setHistory([]);
    }
  }, [user]);

  const featured = novels.find((n) => n.is_featured) || novels[0];
  const siteInfo = settings.website || {};

  return (
    <div className="bg-[#100F0D] text-[#E9DCC2]">
      {/* 1. BREATHTAKING FULL-SCREEN HERO */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        <motion.div
          initial={{ scale: 1.08, opacity: 0.7 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.8, ease: "easeOut" }}
          className="absolute inset-0"
        >
          <img
            src="/images/hero-castle.jpg"
            alt="Ancient Royal Castle"
            className="w-full h-full object-cover object-center"
          />
        </motion.div>

        {/* Atmospheric dark & warm torchlight overlays */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#100F0D]/70 via-[#100F0D]/45 to-[#100F0D]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(197,161,90,0.1)_0%,rgba(16,15,13,0.75)_75%)]" />

        <div className="relative z-10 max-w-4xl mx-auto px-6 text-center pt-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.2 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 border border-[#C5A15A]/45 bg-[#100F0D]/60 backdrop-blur-sm mb-8"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#C5A15A]" />
            <span className="font-royal text-[11px] tracking-[0.28em] uppercase text-[#C5A15A]">
              The Royal Archives of Storyverse
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.35 }}
            className="font-royal text-4xl sm:text-6xl lg:text-7xl font-semibold tracking-[0.12em] text-[#E9DCC2] leading-[1.15] drop-shadow-[0_6px_28px_rgba(0,0,0,0.9)]"
          >
            EVERY KINGDOM HAS A STORY.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.55 }}
            className="font-literary italic text-2xl sm:text-3xl text-[#C5A15A] mt-6 tracking-wide"
          >
            Empires rise. Kingdoms fall. Legends remain.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.75 }}
            className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-5"
          >
            <a
              href="#library"
              className="w-full sm:w-auto px-9 py-4 bg-[#C5A15A] text-[#100F0D] font-royal text-xs tracking-[0.22em] uppercase font-semibold hover:bg-[#d8b772] transition-all duration-300 shadow-[0_0_30px_rgba(197,161,90,0.3)]"
            >
              EXPLORE STORIES
            </a>
            <Link
              to="/library"
              className="w-full sm:w-auto px-9 py-4 border border-[#C5A15A]/70 bg-[#100F0D]/55 text-[#C5A15A] font-royal text-xs tracking-[0.22em] uppercase hover:bg-[#C5A15A]/15 transition-all duration-300 backdrop-blur-sm"
            >
              ENTER THE CHRONICLES
            </Link>
          </motion.div>
        </div>
      </section>

      {/* 2. CONTINUE READING (IF SIGNED IN & HAS HISTORY) */}
      {history.length > 0 && (
        <section className="max-w-7xl mx-auto px-6 py-16">
          <div className="flex items-center justify-between mb-6">
            <div>
              <span className="font-royal text-[11px] tracking-[0.25em] uppercase text-[#C5A15A]">
                Return to the Page
              </span>
              <h2 className="font-royal text-2xl sm:text-3xl text-[#E9DCC2] mt-1">
                Continue Reading
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {history.slice(0, 3).map((item) => (
              <Link
                key={item.id}
                to={`/read/${item.episode_id}`}
                className="flex gap-4 p-4 bg-[#1B1916] border border-[#C5A15A]/30 hover:border-[#C5A15A]/80 transition-all group"
              >
                <img
                  src={item.novel_cover || "/images/cover-crown-of-ashes.jpg"}
                  alt={item.novel_title}
                  className="w-20 h-28 object-cover border border-[#80663C]/40 shrink-0"
                />
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="text-[10px] font-royal tracking-[0.18em] uppercase text-[#C5A15A]">
                      Season {item.season_number} · Ep {item.episode_number}
                    </div>
                    <h3 className="font-royal text-base text-[#E9DCC2] group-hover:text-[#C5A15A] truncate mt-1">
                      {item.novel_title}
                    </h3>
                    <p className="font-literary italic text-sm text-[#E9DCC2]/70 truncate">
                      {item.episode_title}
                    </p>
                  </div>
                  <div className="mt-3">
                    <div className="h-1 bg-[#100F0D] overflow-hidden">
                      <div
                        className="h-full bg-[#C5A15A]"
                        style={{ width: `${Math.round(item.progress_percent || 0)}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-[#80663C] mt-1 block">
                      {Math.round(item.progress_percent || 0)}% Complete
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 3. FEATURED CHRONICLE */}
      {featured && (
        <section className="max-w-7xl mx-auto px-6 py-20">
          <div className="text-center mb-12">
            <span className="font-royal text-xs tracking-[0.28em] uppercase text-[#C5A15A]">
              Featured Chronicle
            </span>
            <h2 className="font-royal text-3xl sm:text-4xl text-[#E9DCC2] mt-2 tracking-wide">
              The Crown Jewel of the Realm
            </h2>
            <OrnamentDivider compact />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center bg-[#1B1916] border border-[#C5A15A]/35 p-6 sm:p-10 candle-glow relative">
            <div className="absolute inset-3 border border-[#C5A15A]/15 pointer-events-none" />

            <div className="lg:col-span-5 relative z-10">
              <div className="aspect-[2/3] max-w-sm mx-auto overflow-hidden border border-[#C5A15A]/50 shadow-2xl">
                <img
                  src={featured.cover_image || "/images/cover-crown-of-ashes.jpg"}
                  alt={featured.title}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7 relative z-10 space-y-6">
              <div className="inline-block px-3.5 py-1 border border-[#C5A15A]/45 bg-[#4A171D]/35 text-[#C5A15A] font-royal text-[11px] tracking-[0.22em] uppercase">
                {featured.genre}
              </div>
              <h3 className="font-royal text-3xl sm:text-5xl text-[#E9DCC2] tracking-wide">
                {featured.title}
              </h3>
              <p className="font-literary text-xl sm:text-2xl text-[#E9DCC2]/80 leading-relaxed">
                {featured.description}
              </p>

              <div className="flex flex-wrap items-center gap-6 text-xs font-royal tracking-[0.16em] uppercase text-[#80663C]">
                <span>By {featured.author_name}</span>
                <span>•</span>
                <span className="text-[#C5A15A]">{featured.season_count} Seasons</span>
                <span>•</span>
                <span>{featured.published_episode_count} Published Chapters</span>
              </div>

              <div className="pt-2">
                <Link
                  to={`/novel/${featured.id}`}
                  className="inline-flex items-center gap-3 px-8 py-4 bg-[#C5A15A] text-[#100F0D] font-royal text-xs tracking-[0.22em] uppercase font-semibold hover:bg-[#d8b772] transition-all"
                >
                  <BookOpen className="w-4 h-4" />
                  Open Chronicle
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 4. NOVEL LIBRARY */}
      <section id="library" className="max-w-7xl mx-auto px-6 py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-12 gap-4">
          <div>
            <span className="font-royal text-xs tracking-[0.28em] uppercase text-[#C5A15A]">
              The Royal Library
            </span>
            <h2 className="font-royal text-3xl sm:text-4xl text-[#E9DCC2] mt-2">
              All Chronicles
            </h2>
          </div>
          <Link
            to="/library"
            className="font-royal text-xs tracking-[0.2em] uppercase text-[#C5A15A] hover:text-[#E9DCC2] flex items-center gap-2 transition-colors"
          >
            View Full Library <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {novels.map((novel, idx) => (
            <NovelCard key={novel.id} novel={novel} index={idx} />
          ))}
        </div>
      </section>

      {/* 5. RECENTLY ADDED EPISODES */}
      {recentEpisodes.length > 0 && (
        <section className="bg-[#1B1916]/60 border-y border-[#80663C]/25 py-20 px-6">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-12">
              <span className="font-royal text-xs tracking-[0.28em] uppercase text-[#C5A15A]">
                Freshly Inscribed
              </span>
              <h2 className="font-royal text-3xl sm:text-4xl text-[#E9DCC2] mt-2">
                Recently Unveiled Chapters
              </h2>
              <OrnamentDivider compact />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {recentEpisodes.map((ep) => (
                <Link
                  key={ep.id}
                  to={`/read/${ep.id}`}
                  className="group bg-[#100F0D] border border-[#80663C]/35 hover:border-[#C5A15A]/75 p-5 transition-all duration-300 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-royal tracking-[0.18em] uppercase text-[#C5A15A] mb-2">
                      <span>{ep.novel_title}</span>
                      <span>S{ep.season_number} · E{String(ep.episode_number).padStart(2, "0")}</span>
                    </div>
                    <h3 className="font-royal text-lg text-[#E9DCC2] group-hover:text-[#C5A15A] transition-colors">
                      {ep.title}
                    </h3>
                    <p className="font-literary text-[#E9DCC2]/65 text-base mt-2 line-clamp-2">
                      {ep.summary}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#80663C]/20 flex items-center justify-between text-xs text-[#80663C]">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      {ep.reading_time_minutes || 1} min read
                    </span>
                    <span className="font-royal tracking-wider uppercase text-[#C5A15A] group-hover:translate-x-1 transition-transform">
                      Read →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. ABOUT THE AUTHOR */}
      <section className="max-w-4xl mx-auto px-6 py-24 text-center">
        <div className="w-14 h-14 mx-auto mb-6 rounded-full border border-[#C5A15A]/50 bg-[#1B1916] flex items-center justify-center">
          <Feather className="w-6 h-6 text-[#C5A15A]" />
        </div>
        <span className="font-royal text-xs tracking-[0.28em] uppercase text-[#C5A15A]">
          About the Author
        </span>
        <h2 className="font-royal text-3xl text-[#E9DCC2] mt-2">
          {siteInfo.author_name || "The Royal Chronicler"}
        </h2>
        <OrnamentDivider compact />
        <p className="font-literary text-xl sm:text-2xl text-[#E9DCC2]/80 leading-relaxed italic">
          {siteInfo.author_bio ||
            "Keeper of the Obsidian Archives, chronicling forgotten dynasties, fallen crowns, and whispers echoing through ancient stone halls."}
        </p>
      </section>
    </div>
  );
}

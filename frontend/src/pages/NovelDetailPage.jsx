import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { BookOpen, Clock, Lock, Download, ArrowLeft, Music } from "lucide-react";
import { api } from "../api/client";
import OrnamentDivider from "../components/OrnamentDivider";

export default function NovelDetailPage() {
  const { id } = useParams();
  const [novel, setNovel] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/novels/${id}`)
      .then((d) => setNovel(d.novel))
      .catch(() => setNovel(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#100F0D] pt-32 text-center font-literary italic text-xl text-[#80663C]">
        Opening the chronicle...
      </div>
    );
  }

  if (!novel) {
    return (
      <div className="min-h-screen bg-[#100F0D] pt-32 text-center px-6">
        <h1 className="font-royal text-3xl text-[#C5A15A]">Chronicle Not Found</h1>
        <Link to="/library" className="mt-6 inline-block text-sm font-royal uppercase tracking-widest text-[#E9DCC2] underline">
          Return to Library
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#100F0D] pt-24 pb-24">
      {/* Top Novel Banner */}
      <div className="relative border-b border-[#80663C]/30 bg-gradient-to-b from-[#1B1916] to-[#100F0D] py-14 px-6">
        <div className="max-w-6xl mx-auto">
          <Link
            to="/library"
            className="inline-flex items-center gap-2 font-royal text-xs tracking-[0.2em] uppercase text-[#80663C] hover:text-[#C5A15A] mb-8 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Chronicles
          </Link>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
            <div className="md:col-span-4">
              <div className="aspect-[2/3] max-w-xs mx-auto border border-[#C5A15A]/50 shadow-2xl overflow-hidden candle-glow">
                <img
                  src={novel.cover_image || "/images/cover-crown-of-ashes.jpg"}
                  alt={novel.title}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="md:col-span-8 space-y-5">
              <span className="inline-block px-3.5 py-1 border border-[#C5A15A]/45 bg-[#4A171D]/35 text-[#C5A15A] font-royal text-[11px] tracking-[0.22em] uppercase">
                {novel.genre}
              </span>
              <h1 className="font-royal text-3xl sm:text-5xl text-[#E9DCC2] tracking-wide">
                {novel.title}
              </h1>
              <p className="font-literary text-xl sm:text-2xl text-[#E9DCC2]/80 leading-relaxed">
                {novel.description}
              </p>

              <div className="flex flex-wrap items-center gap-5 text-xs font-royal tracking-[0.18em] uppercase text-[#80663C]">
                <span>Author: {novel.author_name}</span>
                <span>•</span>
                <span className="text-[#C5A15A]">{novel.season_count} Seasons</span>
                <span>•</span>
                <span>{novel.published_episode_count} Published Chapters</span>
              </div>

              <div className="pt-3 flex flex-wrap gap-4">
                <a
                  href={`/api/episodes/novel/${novel.id}/export/pdf`}
                  className="inline-flex items-center gap-2 px-5 py-3 border border-[#C5A15A]/50 text-[#C5A15A] hover:bg-[#C5A15A]/15 font-royal text-xs tracking-[0.18em] uppercase transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Export Complete Novel (PDF)
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Seasons & Episodes */}
      <div className="max-w-6xl mx-auto px-6 pt-16 space-y-20">
        {(novel.seasons || []).map((season) => (
          <section key={season.id}>
            <div className="text-center mb-10">
              <span className="font-royal text-xs tracking-[0.3em] uppercase text-[#80663C]">
                Chronicle Volume {season.season_number}
              </span>
              <h2 className="font-royal text-2xl sm:text-4xl text-[#C5A15A] mt-2 tracking-wide">
                {season.title}
              </h2>
              {season.description && (
                <p className="font-literary italic text-lg text-[#E9DCC2]/65 mt-2 max-w-2xl mx-auto">
                  {season.description}
                </p>
              )}
              <OrnamentDivider compact />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {(season.episodes || []).map((ep, idx) => {
                const isPublished = ep.status === "published";
                if (!isPublished) {
                  // Intentionally mysterious & elegant Coming Soon card
                  return (
                    <motion.div
                      key={ep.id}
                      initial={{ opacity: 0, y: 12 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.4, delay: idx * 0.03 }}
                      className="bg-[#1B1916]/45 border border-[#80663C]/20 p-5 flex items-center justify-between gap-4 opacity-75"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 bg-[#100F0D] border border-[#80663C]/30 flex items-center justify-center shrink-0">
                          <Lock className="w-5 h-5 text-[#80663C]" />
                        </div>
                        <div>
                          <div className="font-royal text-[11px] tracking-[0.2em] uppercase text-[#80663C]">
                            Episode {String(ep.episode_number).padStart(2, "0")}
                          </div>
                          <h3 className="font-royal text-base text-[#E9DCC2]/60 mt-0.5">
                            {ep.title}
                          </h3>
                          <p className="font-literary italic text-sm text-[#80663C] mt-1">
                            Coming Soon — Sealed in the Royal Archives
                          </p>
                        </div>
                      </div>
                      <span className="px-3 py-1 border border-[#80663C]/30 text-[10px] font-royal tracking-[0.18em] uppercase text-[#80663C] shrink-0">
                        Coming Soon
                      </span>
                    </motion.div>
                  );
                }

                return (
                  <motion.div
                    key={ep.id}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.45, delay: idx * 0.04 }}
                  >
                    <Link
                      to={`/read/${ep.id}`}
                      className="group bg-[#1B1916] border border-[#C5A15A]/30 hover:border-[#C5A15A]/80 p-5 flex gap-5 transition-all duration-300 candle-glow"
                    >
                      <div className="w-24 h-24 sm:w-28 sm:h-28 bg-[#100F0D] border border-[#80663C]/40 overflow-hidden shrink-0">
                        <img
                          src={ep.thumbnail_url || novel.cover_image || "/images/hero-castle.jpg"}
                          alt={ep.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2 text-[11px] font-royal tracking-[0.2em] uppercase text-[#C5A15A]">
                            <span>Episode {String(ep.episode_number).padStart(2, "0")}</span>
                            {ep.audio_file && (
                              <span className="flex items-center gap-1 text-[#80663C]">
                                <Music className="w-3 h-3" /> Score
                              </span>
                            )}
                          </div>
                          <h3 className="font-royal text-lg text-[#E9DCC2] group-hover:text-[#C5A15A] transition-colors mt-1 truncate">
                            {ep.title}
                          </h3>
                          <p className="font-literary text-sm text-[#E9DCC2]/70 line-clamp-2 mt-1">
                            {ep.summary}
                          </p>
                        </div>

                        <div className="flex items-center justify-between text-xs text-[#80663C] mt-3 pt-2 border-t border-[#80663C]/20">
                          <span className="flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5" />
                            {ep.reading_time_minutes || 1} min
                          </span>
                          <span className="font-royal tracking-widest uppercase text-[#C5A15A] flex items-center gap-1">
                            <BookOpen className="w-3.5 h-3.5" /> Read
                          </span>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

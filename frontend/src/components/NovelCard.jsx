import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { BookOpen, Layers } from "lucide-react";

export default function NovelCard({ novel, index = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.6, delay: index * 0.08 }}
    >
      <Link
        to={`/novel/${novel.id}`}
        className="group block relative bg-[#1B1916] border border-[#C5A15A]/30 hover:border-[#C5A15A]/80 transition-all duration-500 overflow-hidden candle-glow"
      >
        {/* Subtle inner royal frame */}
        <div className="absolute inset-2 border border-[#C5A15A]/15 pointer-events-none z-20 group-hover:border-[#C5A15A]/40 transition-colors duration-500" />

        {/* Cover Image */}
        <div className="relative aspect-[2/3] overflow-hidden bg-[#100F0D]">
          <img
            src={novel.cover_image || "/images/cover-crown-of-ashes.jpg"}
            alt={novel.title}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#100F0D] via-[#100F0D]/35 to-transparent" />

          {/* Genre Seal */}
          <div className="absolute top-4 left-4 z-10">
            <span className="px-3 py-1 text-[10px] font-royal tracking-[0.2em] uppercase bg-[#100F0D]/85 border border-[#C5A15A]/45 text-[#C5A15A] backdrop-blur-sm">
              {novel.genre}
            </span>
          </div>
        </div>

        {/* Book Details */}
        <div className="p-6 relative z-10 -mt-10 bg-gradient-to-t from-[#1B1916] via-[#1B1916] to-transparent">
          <h3 className="font-royal text-xl text-[#E9DCC2] group-hover:text-[#C5A15A] transition-colors duration-300 tracking-wide line-clamp-1">
            {novel.title}
          </h3>

          <p className="font-literary text-[#E9DCC2]/70 text-base leading-relaxed mt-2 line-clamp-2">
            {novel.description || "An ancient chronicle awaiting its reader."}
          </p>

          <div className="mt-5 pt-4 border-t border-[#80663C]/25 flex items-center justify-between text-xs text-[#80663C] font-royal tracking-[0.14em] uppercase">
            <span className="flex items-center gap-1.5 text-[#C5A15A]/90">
              <Layers className="w-3.5 h-3.5" />
              {novel.season_count || 1} {novel.season_count === 1 ? "Season" : "Seasons"}
            </span>
            <span className="flex items-center gap-1.5 text-[#E9DCC2]/65 group-hover:text-[#C5A15A] transition-colors">
              <BookOpen className="w-3.5 h-3.5" />
              {novel.published_episode_count || 0} Chapters
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

import { useEffect, useState } from "react";
import { api } from "../api/client";
import NovelCard from "../components/NovelCard";
import OrnamentDivider from "../components/OrnamentDivider";

export default function LibraryPage() {
  const [novels, setNovels] = useState([]);
  const [selectedGenre, setSelectedGenre] = useState("All");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get("/novels")
      .then((d) => setNovels(d.novels || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const genres = ["All", ...Array.from(new Set(novels.map((n) => n.genre).filter(Boolean)))];
  const filtered =
    selectedGenre === "All" ? novels : novels.filter((n) => n.genre === selectedGenre);

  return (
    <div className="min-h-screen bg-[#100F0D] pt-28 pb-20 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <span className="font-royal text-xs tracking-[0.28em] uppercase text-[#C5A15A]">
            Royal Manuscript Collection
          </span>
          <h1 className="font-royal text-4xl sm:text-5xl text-[#E9DCC2] mt-2 tracking-wide">
            The Chronicles
          </h1>
          <OrnamentDivider compact />
        </div>

        {/* Genre Filters */}
        <div className="flex flex-wrap justify-center gap-3 mb-12">
          {genres.map((g) => (
            <button
              key={g}
              onClick={() => setSelectedGenre(g)}
              className={`px-5 py-2 font-royal text-xs tracking-[0.18em] uppercase border transition-all cursor-pointer ${
                selectedGenre === g
                  ? "bg-[#C5A15A] text-[#100F0D] border-[#C5A15A] font-semibold"
                  : "bg-[#1B1916] text-[#E9DCC2]/75 border-[#80663C]/40 hover:border-[#C5A15A]"
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="text-center font-literary italic text-xl text-[#80663C] py-16">
            Unsealing the royal library...
          </p>
        ) : filtered.length === 0 ? (
          <p className="text-center font-literary italic text-xl text-[#E9DCC2]/60 py-16">
            No chronicles found in this genre.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {filtered.map((novel, idx) => (
              <NovelCard key={novel.id} novel={novel} index={idx} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

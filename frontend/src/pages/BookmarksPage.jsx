import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, Clock } from "lucide-react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import OrnamentDivider from "../components/OrnamentDivider";

export default function BookmarksPage() {
  const { user } = useAuth();
  const [bookmarks, setBookmarks] = useState([]);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (!user) return;
    api.get("/reader/bookmarks").then((d) => setBookmarks(d.bookmarks || [])).catch(() => {});
    api.get("/reader/progress").then((d) => setHistory(d.history || [])).catch(() => {});
  }, [user]);

  if (!user) {
    return (
      <div className="min-h-screen bg-[#100F0D] pt-36 text-center px-6">
        <h1 className="font-royal text-3xl text-[#C5A15A]">Saved Archives</h1>
        <p className="font-literary text-xl text-[#E9DCC2]/70 mt-3">
          Please sign in to view your bookmarks and reading history.
        </p>
        <Link
          to="/login"
          className="mt-6 inline-block px-6 py-3 bg-[#C5A15A] text-[#100F0D] font-royal text-xs tracking-widest uppercase font-semibold"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#100F0D] pt-28 pb-20 px-6">
      <div className="max-w-5xl mx-auto space-y-16">
        <div className="text-center">
          <span className="font-royal text-xs tracking-[0.28em] uppercase text-[#C5A15A]">
            Personal Sanctuary
          </span>
          <h1 className="font-royal text-4xl text-[#E9DCC2] mt-2">Saved Archives</h1>
          <OrnamentDivider compact />
        </div>

        {/* Bookmarks */}
        <section>
          <h2 className="font-royal text-xl text-[#C5A15A] flex items-center gap-2 mb-6">
            <Bookmark className="w-5 h-5" /> Bookmarked Chapters ({bookmarks.length})
          </h2>
          {bookmarks.length === 0 ? (
            <p className="font-literary italic text-[#80663C]">No bookmarked episodes yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {bookmarks.map((ep) => (
                <Link
                  key={ep.id}
                  to={`/read/${ep.id}`}
                  className="bg-[#1B1916] border border-[#C5A15A]/30 hover:border-[#C5A15A] p-5 flex items-center gap-4 transition-all"
                >
                  <img
                    src={ep.novel_cover || "/images/cover-crown-of-ashes.jpg"}
                    alt={ep.novel_title}
                    className="w-16 h-24 object-cover border border-[#80663C]/40"
                  />
                  <div>
                    <div className="text-[11px] font-royal tracking-[0.18em] uppercase text-[#C5A15A]">
                      {ep.novel_title} · S{ep.season_number} E{ep.episode_number}
                    </div>
                    <h3 className="font-royal text-lg text-[#E9DCC2] mt-1">{ep.title}</h3>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Reading History */}
        <section>
          <h2 className="font-royal text-xl text-[#C5A15A] flex items-center gap-2 mb-6">
            <Clock className="w-5 h-5" /> Reading History ({history.length})
          </h2>
          {history.length === 0 ? (
            <p className="font-literary italic text-[#80663C]">No reading history recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {history.map((h) => (
                <Link
                  key={h.id}
                  to={`/read/${h.episode_id}`}
                  className="block bg-[#1B1916] border border-[#80663C]/30 hover:border-[#C5A15A] p-4 flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-royal tracking-wider uppercase text-[#C5A15A]">
                      {h.novel_title} — Season {h.season_number}, Ep {h.episode_number}
                    </div>
                    <div className="font-literary text-lg text-[#E9DCC2]">{h.episode_title}</div>
                  </div>
                  <span className="text-xs font-royal text-[#80663C]">
                    {Math.round(h.progress_percent || 0)}%
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

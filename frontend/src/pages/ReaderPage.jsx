import { useEffect, useState, useRef } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Moon,
  Scroll,
  Maximize2,
  Minimize2,
  Download,
  Clock,
  MessageSquare,
  Send,
} from "lucide-react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useAudio } from "../context/AudioContext";
import MusicPlayer from "../components/MusicPlayer";
import OrnamentDivider from "../components/OrnamentDivider";

function renderInlineMarks(node, key) {
  if (node.type === "hardBreak") return <br key={key} />;
  let el = node.text || "";
  const marks = node.marks || [];
  marks.forEach((m) => {
    if (m.type === "bold") el = <strong>{el}</strong>;
    else if (m.type === "italic") el = <em>{el}</em>;
    else if (m.type === "underline") el = <u>{el}</u>;
    else if (m.type === "highlight")
      el = <mark className="bg-[#C5A15A]/35 text-inherit px-0.5 rounded">{el}</mark>;
    else if (m.type === "textStyle") {
      const style = {};
      if (m.attrs?.color) style.color = m.attrs.color;
      if (m.attrs?.fontFamily) style.fontFamily = m.attrs.fontFamily;
      el = <span style={style}>{el}</span>;
    }
  });
  return <span key={key}>{el}</span>;
}

function StoryContentRenderer({ contentJson, isParchment }) {
  if (!contentJson || !Array.isArray(contentJson.content)) {
    return <p className="italic opacity-60">This manuscript is currently empty.</p>;
  }

  return (
    <div className="space-y-5">
      {contentJson.content.map((node, idx) => {
        const align = node.attrs?.textAlign || "left";
        const alignClass =
          align === "center"
            ? "text-center"
            : align === "right"
            ? "text-right"
            : align === "justify"
            ? "text-justify"
            : "text-left";

        if (node.type === "paragraph") {
          const children = (node.content || []).map((c, i) => renderInlineMarks(c, i));
          if (children.length === 0) return <div key={idx} className="h-3" />;
          return (
            <p key={idx} className={`leading-[1.9] ${alignClass}`}>
              {children}
            </p>
          );
        }

        if (node.type === "heading") {
          const level = node.attrs?.level || 2;
          const children = (node.content || []).map((c, i) => renderInlineMarks(c, i));
          const headingColor = isParchment ? "text-[#4A171D]" : "text-[#C5A15A]";
          const sizeClass =
            level === 1
              ? "text-3xl sm:text-4xl"
              : level === 2
              ? "text-2xl sm:text-3xl"
              : "text-xl sm:text-2xl";
          return (
            <h2
              key={idx}
              className={`font-royal tracking-wide pt-4 pb-1 ${sizeClass} ${headingColor} ${alignClass}`}
            >
              {children}
            </h2>
          );
        }

        if (node.type === "blockquote") {
          return (
            <blockquote
              key={idx}
              className={`border-l-2 pl-5 italic my-6 ${
                isParchment ? "border-[#80663C] text-[#3B2A1A]" : "border-[#C5A15A] text-[#E9DCC2]/85"
              }`}
            >
              {(node.content || []).map((p, i) => (
                <p key={i}>{(p.content || []).map((c, j) => renderInlineMarks(c, j))}</p>
              ))}
            </blockquote>
          );
        }

        if (node.type === "bulletList" || node.type === "orderedList") {
          const Tag = node.type === "bulletList" ? "ul" : "ol";
          return (
            <Tag
              key={idx}
              className={`${node.type === "bulletList" ? "list-disc" : "list-decimal"} pl-7 space-y-2`}
            >
              {(node.content || []).map((li, i) => (
                <li key={i}>
                  {(li.content || []).map((p, j) =>
                    (p.content || []).map((c, k) => renderInlineMarks(c, `${j}-${k}`))
                  )}
                </li>
              ))}
            </Tag>
          );
        }

        if (node.type === "storyImage") {
          const { src, alt, caption, align: imgAlign = "center", width = "85%" } = node.attrs || {};
          const wrapperAlign =
            imgAlign === "left"
              ? "mr-auto"
              : imgAlign === "right"
              ? "ml-auto"
              : "mx-auto";
          return (
            <figure key={idx} className={`my-10 ${wrapperAlign}`} style={{ maxWidth: width }}>
              <div
                className={`overflow-hidden border ${
                  isParchment ? "border-[#80663C]/50 shadow-lg" : "border-[#C5A15A]/40 shadow-2xl"
                }`}
              >
                <img src={src} alt={alt || caption || "Story illustration"} className="w-full h-auto block" />
              </div>
              {caption && (
                <figcaption
                  className={`text-center font-literary italic text-base mt-3 ${
                    isParchment ? "text-[#5C4632]" : "text-[#C5A15A]/85"
                  }`}
                >
                  — {caption} —
                </figcaption>
              )}
            </figure>
          );
        }

        if (node.type === "pageBreak") {
          return (
            <div key={idx} className="my-12 py-4 flex items-center justify-center gap-4 select-none">
              <div
                className={`h-[1px] flex-1 ${
                  isParchment ? "bg-[#80663C]/40" : "bg-[#C5A15A]/30"
                }`}
              />
              <span
                className={`font-royal text-[11px] tracking-[0.3em] uppercase ${
                  isParchment ? "text-[#80663C]" : "text-[#C5A15A]/75"
                }`}
              >
                ✦ Folio Break ✦
              </span>
              <div
                className={`h-[1px] flex-1 ${
                  isParchment ? "bg-[#80663C]/40" : "bg-[#C5A15A]/30"
                }`}
              />
            </div>
          );
        }

        return null;
      })}
    </div>
  );
}

export default function ReaderPage() {
  const { episodeId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { loadEpisodeTrack, stopAudio } = useAudio();

  const [episode, setEpisode] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [theme, setTheme] = useState("dark"); // 'dark' | 'parchment'
  const [fontSize, setFontSize] = useState(21);
  const [widthMode, setWidthMode] = useState("medium"); // 'narrow' | 'medium' | 'wide'
  const [fullscreen, setFullscreen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [bookmarked, setBookmarked] = useState(false);

  const [comments, setComments] = useState([]);
  const [commentBody, setCommentBody] = useState("");
  const lastSavedProgressRef = useRef(0);

  useEffect(() => {
    setLoading(true);
    setError("");
    window.scrollTo(0, 0);

    api
      .get(`/episodes/${episodeId}`)
      .then((d) => {
        const ep = d.episode;
        setEpisode(ep);
        if (ep.audio_file?.url) {
          loadEpisodeTrack({
            url: ep.audio_file.url,
            title: `${ep.title} — ${ep.audio_file.original_name}`,
            episodeId: ep.id,
            volume: ep.audio_volume ?? 0.5,
            loop: ep.audio_loop ?? true,
            autoplay: ep.audio_autoplay ?? false,
          });
        } else {
          stopAudio();
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));

    api
      .get(`/episodes/${episodeId}/comments`)
      .then((d) => setComments(d.comments || []))
      .catch(() => {});

    return () => {
      stopAudio();
    };
  }, [episodeId]);

  useEffect(() => {
    if (!user) return;
    api
      .get("/reader/bookmarks")
      .then((d) => {
        const found = (d.bookmarks || []).some((b) => b.id === Number(episodeId));
        setBookmarked(found);
      })
      .catch(() => {});
  }, [user, episodeId]);

  useEffect(() => {
    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) return;
      const pct = Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100));
      setScrollProgress(pct);

      if (user && episode && Math.abs(pct - lastSavedProgressRef.current) >= 10) {
        lastSavedProgressRef.current = pct;
        api
          .post("/reader/progress", {
            novel_id: episode.novel_id,
            episode_id: episode.id,
            progress_percent: pct,
          })
          .catch(() => {});
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [user, episode]);

  const handleToggleBookmark = async () => {
    if (!user) {
      navigate("/login");
      return;
    }
    try {
      const res = await api.post(`/reader/bookmarks/${episodeId}`, {});
      setBookmarked(res.bookmarked);
    } catch {
      // ignore
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentBody.trim()) return;
    try {
      const res = await api.post(`/episodes/${episodeId}/comments`, { body: commentBody });
      setComments([res.comment, ...comments]);
      setCommentBody("");
    } catch {
      // ignore
    }
  };

  const isParchment = theme === "parchment";
  const widthClass =
    widthMode === "narrow" ? "max-w-2xl" : widthMode === "wide" ? "max-w-5xl" : "max-w-3xl";

  if (loading) {
    return (
      <div className="min-h-screen bg-[#100F0D] pt-36 text-center font-literary italic text-xl text-[#80663C]">
        Unrolling the manuscript...
      </div>
    );
  }

  if (error || !episode) {
    return (
      <div className="min-h-screen bg-[#100F0D] pt-36 text-center px-6">
        <h1 className="font-royal text-3xl text-[#C5A15A]">Chronicle Sealed</h1>
        <p className="font-literary text-xl text-[#E9DCC2]/70 mt-3">
          {error || "This episode is not yet available."}
        </p>
        <Link
          to="/library"
          className="mt-8 inline-block px-6 py-3 border border-[#C5A15A]/50 text-[#C5A15A] font-royal text-xs tracking-widest uppercase"
        >
          Return to Library
        </Link>
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen transition-colors duration-500 ${
        fullscreen ? "pt-6" : "pt-20"
      } pb-24 ${isParchment ? "parchment-surface" : "bg-[#1B1916] text-[#E9DCC2]"}`}
    >
      {/* Reading Progress Bar */}
      <div className="fixed top-0 left-0 right-0 h-1 z-[60] bg-transparent">
        <div
          className="h-full bg-[#C5A15A] transition-all duration-150"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Reader Control Bar */}
      <div
        className={`sticky ${fullscreen ? "top-0" : "top-20"} z-40 border-b backdrop-blur-md transition-colors ${
          isParchment
            ? "bg-[#E9DCC2]/90 border-[#80663C]/30 text-[#241A12]"
            : "bg-[#100F0D]/90 border-[#C5A15A]/25 text-[#E9DCC2]"
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to={`/novel/${episode.novel_id}`}
              className="flex items-center gap-1.5 font-royal text-xs tracking-[0.16em] uppercase hover:text-[#C5A15A] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">{episode.novel?.title || "Chronicle"}</span>
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Theme Toggle */}
            <button
              onClick={() => setTheme(isParchment ? "dark" : "parchment")}
              className={`px-3 py-1.5 text-xs font-royal tracking-wider uppercase border flex items-center gap-1.5 cursor-pointer transition-colors ${
                isParchment
                  ? "border-[#80663C]/60 bg-[#241A12] text-[#E9DCC2]"
                  : "border-[#C5A15A]/45 bg-[#E9DCC2] text-[#241A12]"
              }`}
              title="Switch Reading Mode"
            >
              {isParchment ? <Moon className="w-3.5 h-3.5" /> : <Scroll className="w-3.5 h-3.5" />}
              <span>{isParchment ? "Dark Royal" : "Parchment"}</span>
            </button>

            {/* Font Size */}
            <div className="flex items-center border border-[#80663C]/40">
              <button
                onClick={() => setFontSize((s) => Math.max(16, s - 1))}
                className="px-2.5 py-1 text-xs hover:text-[#C5A15A] cursor-pointer"
                title="Decrease Font Size"
              >
                A-
              </button>
              <span className="px-2 text-[11px] opacity-70">{fontSize}px</span>
              <button
                onClick={() => setFontSize((s) => Math.min(28, s + 1))}
                className="px-2.5 py-1 text-xs hover:text-[#C5A15A] cursor-pointer"
                title="Increase Font Size"
              >
                A+
              </button>
            </div>

            {/* Reading Width */}
            <select
              value={widthMode}
              onChange={(e) => setWidthMode(e.target.value)}
              className="text-xs font-royal uppercase bg-transparent border border-[#80663C]/40 px-2 py-1.5 outline-none cursor-pointer"
            >
              <option value="narrow" className="bg-[#1B1916] text-[#E9DCC2]">Narrow</option>
              <option value="medium" className="bg-[#1B1916] text-[#E9DCC2]">Medium</option>
              <option value="wide" className="bg-[#1B1916] text-[#E9DCC2]">Wide</option>
            </select>

            {/* Bookmark */}
            <button
              onClick={handleToggleBookmark}
              className={`p-2 border transition-colors cursor-pointer ${
                bookmarked
                  ? "border-[#C5A15A] bg-[#C5A15A]/20 text-[#C5A15A]"
                  : "border-[#80663C]/40 hover:border-[#C5A15A]"
              }`}
              title={bookmarked ? "Remove Bookmark" : "Bookmark Episode"}
            >
              <Bookmark className="w-4 h-4" fill={bookmarked ? "currentColor" : "none"} />
            </button>

            {/* Fullscreen */}
            <button
              onClick={() => setFullscreen(!fullscreen)}
              className="p-2 border border-[#80663C]/40 hover:border-[#C5A15A] cursor-pointer"
              title="Toggle Fullscreen Reading"
            >
              {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Main Manuscript Container */}
      <article className={`${widthClass} mx-auto px-6 pt-12`}>
        {/* Music Player */}
        <div className="mb-10">
          <MusicPlayer />
        </div>

        {/* Chapter Header */}
        <header className="text-center mb-12">
          <div
            className={`font-royal text-xs tracking-[0.28em] uppercase mb-3 ${
              isParchment ? "text-[#80663C]" : "text-[#C5A15A]"
            }`}
          >
            {episode.novel?.title} · Season {episode.season?.season_number || 1} · Episode{" "}
            {String(episode.episode_number).padStart(2, "0")}
          </div>

          <h1
            className={`font-royal text-3xl sm:text-5xl tracking-wide leading-tight ${
              isParchment ? "text-[#4A171D]" : "text-[#C5A15A]"
            }`}
          >
            {episode.title}
          </h1>

          <div
            className={`mt-4 flex items-center justify-center gap-5 text-xs font-royal tracking-widest uppercase ${
              isParchment ? "text-[#5C4632]" : "text-[#80663C]"
            }`}
          >
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              {episode.reading_time_minutes || 1} min read
            </span>
            {episode.published_at && (
              <span>{new Date(episode.published_at).toLocaleDateString()}</span>
            )}
          </div>

          <OrnamentDivider />
        </header>

        {/* Literary Story Body */}
        <div
          className="font-literary"
          style={{ fontSize: `${fontSize}px` }}
        >
          <StoryContentRenderer
            contentJson={episode.content?.content_json}
            isParchment={isParchment}
          />
        </div>

        <OrnamentDivider className="mt-16" />

        {/* Export & Episode Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-4 py-6">
          <div className="flex gap-3">
            <a
              href={`/api/episodes/${episode.id}/export/pdf`}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#80663C]/50 text-xs font-royal tracking-wider uppercase hover:border-[#C5A15A]"
            >
              <Download className="w-3.5 h-3.5" /> PDF
            </a>
            <a
              href={`/api/episodes/${episode.id}/export/docx`}
              className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#80663C]/50 text-xs font-royal tracking-wider uppercase hover:border-[#C5A15A]"
            >
              <Download className="w-3.5 h-3.5" /> DOCX
            </a>
          </div>

          <div className="flex gap-4">
            {episode.prev_episode_id && (
              <Link
                to={`/read/${episode.prev_episode_id}`}
                className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#C5A15A]/50 font-royal text-xs tracking-[0.16em] uppercase hover:bg-[#C5A15A]/15"
              >
                <ArrowLeft className="w-4 h-4" /> Previous
              </Link>
            )}
            {episode.next_episode_id && (
              <Link
                to={`/read/${episode.next_episode_id}`}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#C5A15A] text-[#100F0D] font-royal text-xs tracking-[0.16em] uppercase font-semibold hover:bg-[#d8b772]"
              >
                Next Chapter <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        </div>

        {/* Reader Comments */}
        <section className="mt-12 pt-10 border-t border-[#80663C]/30">
          <h3 className="font-royal text-xl tracking-wider flex items-center gap-2 mb-6">
            <MessageSquare className="w-5 h-5 text-[#C5A15A]" />
            Reader Reflections ({comments.length})
          </h3>

          {user ? (
            <form onSubmit={handleAddComment} className="mb-8 flex gap-3">
              <input
                type="text"
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="Inscribe your thoughts upon this chapter..."
                className={`flex-1 px-4 py-3 border outline-none font-literary text-lg ${
                  isParchment
                    ? "bg-white/60 border-[#80663C]/50 text-[#241A12]"
                    : "bg-[#100F0D] border-[#80663C]/40 text-[#E9DCC2]"
                }`}
              />
              <button
                type="submit"
                className="px-5 py-3 bg-[#C5A15A] text-[#100F0D] font-royal text-xs tracking-widest uppercase font-semibold flex items-center gap-2 cursor-pointer"
              >
                <Send className="w-4 h-4" /> Post
              </button>
            </form>
          ) : (
            <p className="font-literary italic text-base opacity-75 mb-6">
              <Link to="/login" className="underline text-[#C5A15A]">
                Sign in
              </Link>{" "}
              to leave a reflection on this chronicle.
            </p>
          )}

          <div className="space-y-4">
            {comments.map((c) => (
              <div
                key={c.id}
                className={`p-4 border ${
                  isParchment
                    ? "bg-white/40 border-[#80663C]/30"
                    : "bg-[#100F0D]/70 border-[#80663C]/25"
                }`}
              >
                <div className="flex items-center justify-between text-xs font-royal tracking-wider uppercase opacity-75 mb-1.5">
                  <span className="text-[#C5A15A]">{c.author_name}</span>
                  <span>{new Date(c.created_at).toLocaleDateString()}</span>
                </div>
                <p className="font-literary text-lg">{c.body}</p>
              </div>
            ))}
          </div>
        </section>
      </article>
    </div>
  );
}

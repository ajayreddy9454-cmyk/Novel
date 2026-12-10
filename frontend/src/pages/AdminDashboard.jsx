import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  LayoutDashboard,
  BookOpen,
  Layers,
  Feather,
  Image as ImageIcon,
  Music,
  Settings,
  Plus,
  Trash2,
  Eye,
  Upload,
  Download,
  GripVertical,
  CheckCircle2,
  Star,
} from "lucide-react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import WritingEditor from "../components/editor/WritingEditor";

export default function AdminDashboard() {
  const { user, isAdmin } = useAuth();
  const [tab, setTab] = useState("dashboard");
  const [stats, setStats] = useState(null);
  const [novels, setNovels] = useState([]);
  const [selectedNovel, setSelectedNovel] = useState(null);
  const [activeEpisode, setActiveEpisode] = useState(null);
  const [media, setMedia] = useState([]);
  const [audioFiles, setAudioFiles] = useState([]);
  const [siteSettings, setSiteSettings] = useState({});

  // New Novel Form
  const [novelForm, setNovelForm] = useState({
    title: "",
    genre: "Medieval Epic",
    description: "",
    cover_image: "/images/cover-crown-of-ashes.jpg",
    is_featured: false,
  });
  const [seasonEpCount, setSeasonEpCount] = useState(10);
  const [seasonTitle, setSeasonTitle] = useState("");
  const [dragEpId, setDragEpId] = useState(null);

  const loadAll = async () => {
    try {
      const [sRes, nRes, mRes, aRes, setRes] = await Promise.all([
        api.get("/admin/stats"),
        api.get("/novels?all=true"),
        api.get("/media"),
        api.get("/audio"),
        api.get("/settings"),
      ]);
      setStats(sRes.stats);
      setNovels(nRes.novels || []);
      setMedia(mRes.media || []);
      setAudioFiles(aRes.audio || []);
      setSiteSettings(setRes.settings?.website || {});

      if (!selectedNovel && nRes.novels?.length > 0) {
        loadNovelDetail(nRes.novels[0].id);
      } else if (selectedNovel) {
        loadNovelDetail(selectedNovel.id);
      }
    } catch {
      // ignore
    }
  };

  const loadNovelDetail = async (novelId) => {
    try {
      const res = await api.get(`/novels/${novelId}`);
      setSelectedNovel(res.novel);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (isAdmin) loadAll();
  }, [isAdmin]);

  if (!user || !isAdmin) {
    return (
      <div className="min-h-screen bg-[#100F0D] pt-36 text-center px-6">
        <h1 className="font-royal text-3xl text-[#C5A15A]">Royal Studio Restricted</h1>
        <p className="font-literary text-xl text-[#E9DCC2]/70 mt-3">
          Administrator credentials are required to enter the Royal Writing Studio.
        </p>
        <Link
          to="/login"
          className="mt-6 inline-block px-6 py-3 bg-[#C5A15A] text-[#100F0D] font-royal text-xs tracking-widest uppercase font-semibold"
        >
          Sign In as Chronicler
        </Link>
      </div>
    );
  }

  const handleCreateNovel = async (e) => {
    e.preventDefault();
    if (!novelForm.title.trim()) return;
    await api.post("/novels", novelForm);
    setNovelForm({
      title: "",
      genre: "Medieval Epic",
      description: "",
      cover_image: "/images/cover-crown-of-ashes.jpg",
      is_featured: false,
    });
    await loadAll();
  };

  const handleDeleteNovel = async (id) => {
    if (!confirm("Delete this novel and all its seasons/episodes?")) return;
    await api.delete(`/novels/${id}`);
    setSelectedNovel(null);
    await loadAll();
  };

  const handleCreateSeason = async (e) => {
    e.preventDefault();
    if (!selectedNovel) return;
    await api.post("/seasons", {
      novel_id: selectedNovel.id,
      title: seasonTitle.trim() || undefined,
      episode_count: Number(seasonEpCount) || 10,
    });
    setSeasonTitle("");
    await loadNovelDetail(selectedNovel.id);
    await loadAll();
  };

  const handleDeleteSeason = async (seasonId) => {
    if (!confirm("Delete this season and all its episodes?")) return;
    await api.delete(`/seasons/${seasonId}`);
    await loadNovelDetail(selectedNovel.id);
  };

  const handleToggleEpisodePublish = async (ep) => {
    const nextStatus = ep.status === "published" ? "draft" : "published";
    await api.put(`/episodes/${ep.id}`, { status: nextStatus });
    await loadNovelDetail(selectedNovel.id);
    if (activeEpisode?.id === ep.id) {
      setActiveEpisode({ ...activeEpisode, status: nextStatus });
    }
  };

  const handleOpenEditor = async (epId) => {
    const res = await api.get(`/episodes/${epId}`);
    setActiveEpisode(res.episode);
    setTab("studio");
  };

  const handleEpisodeAudioChange = async (epId, audioId) => {
    await api.put(`/episodes/${epId}`, { audio_file_id: audioId ? Number(audioId) : null });
    await loadNovelDetail(selectedNovel.id);
  };

  const handleDropEpisode = async (season, targetEpId) => {
    if (!dragEpId || dragEpId === targetEpId) return;
    const eps = [...(season.episodes || [])];
    const fromIdx = eps.findIndex((e) => e.id === dragEpId);
    const toIdx = eps.findIndex((e) => e.id === targetEpId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = eps.splice(fromIdx, 1);
    eps.splice(toIdx, 0, moved);
    await api.put("/episodes/reorder", { episode_ids: eps.map((e) => e.id) });
    setDragEpId(null);
    await loadNovelDetail(selectedNovel.id);
  };

  const handleMediaUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    form.append("category", "story_image");
    await api.post("/media/upload", form);
    e.target.value = "";
    await loadAll();
  };

  const handleAudioUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    await api.post("/audio/upload", form);
    e.target.value = "";
    await loadAll();
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    await api.put("/settings", { website: siteSettings });
    alert("Settings saved.");
  };

  const handleDownloadBackup = async () => {
    const data = await api.get("/admin/backup");
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `storyverse-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "novels", label: "My Novels", icon: BookOpen },
    { id: "seasons", label: "Seasons & Episodes", icon: Layers },
    { id: "studio", label: "Writing Studio", icon: Feather },
    { id: "media", label: "Media Library", icon: ImageIcon },
    { id: "audio", label: "Audio Library", icon: Music },
    { id: "settings", label: "Settings & Backup", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#100F0D] pt-20 flex flex-col lg:flex-row">
      {/* Admin Sidebar */}
      <aside className="w-full lg:w-64 bg-[#1B1916] border-b lg:border-b-0 lg:border-r border-[#C5A15A]/25 p-5 shrink-0">
        <div className="mb-6">
          <div className="font-royal text-xs tracking-[0.25em] uppercase text-[#C5A15A]">
            Royal Administration
          </div>
          <div className="font-literary italic text-base text-[#E9DCC2]/70 mt-0.5">
            {user.display_name}
          </div>
        </div>

        <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-3 px-3.5 py-2.5 text-xs font-royal tracking-[0.14em] uppercase whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? "bg-[#C5A15A] text-[#100F0D] font-semibold"
                    : "text-[#E9DCC2]/80 hover:text-[#C5A15A] hover:bg-[#100F0D]/50"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 p-6 sm:p-10 max-w-7xl w-full mx-auto">
        {/* 1. DASHBOARD STATS */}
        {tab === "dashboard" && stats && (
          <div className="space-y-8">
            <h1 className="font-royal text-3xl text-[#C5A15A]">Chronicler's Overview</h1>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {[
                { label: "Novels", value: stats.total_novels },
                { label: "Seasons", value: stats.total_seasons },
                { label: "Episodes", value: stats.total_episodes },
                { label: "Published", value: stats.published_episodes },
                { label: "Drafts", value: stats.draft_episodes },
                { label: "Total Words", value: stats.total_words.toLocaleString() },
              ].map((s) => (
                <div key={s.label} className="bg-[#1B1916] border border-[#C5A15A]/30 p-5">
                  <div className="font-royal text-2xl text-[#C5A15A]">{s.value}</div>
                  <div className="font-royal text-[10px] tracking-[0.2em] uppercase text-[#80663C] mt-1">
                    {s.label}
                  </div>
                </div>
              ))}
            </div>

            {stats.last_edited_episode && (
              <div className="bg-[#1B1916] border border-[#80663C]/40 p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="font-royal text-[11px] tracking-[0.2em] uppercase text-[#C5A15A]">
                    Last Edited Manuscript
                  </span>
                  <h3 className="font-royal text-xl text-[#E9DCC2] mt-1">
                    {stats.last_edited_episode.title}
                  </h3>
                </div>
                <button
                  onClick={() => handleOpenEditor(stats.last_edited_episode.id)}
                  className="px-5 py-2.5 bg-[#C5A15A] text-[#100F0D] font-royal text-xs tracking-widest uppercase font-semibold cursor-pointer"
                >
                  Resume Writing
                </button>
              </div>
            )}
          </div>
        )}

        {/* 2. MY NOVELS */}
        {tab === "novels" && (
          <div className="space-y-10">
            <h1 className="font-royal text-3xl text-[#C5A15A]">My Novels</h1>

            <form onSubmit={handleCreateNovel} className="bg-[#1B1916] border border-[#C5A15A]/35 p-6 space-y-4">
              <h2 className="font-royal text-lg text-[#E9DCC2]">Inscribe a New Novel</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  placeholder="Novel Title..."
                  value={novelForm.title}
                  onChange={(e) => setNovelForm({ ...novelForm, title: e.target.value })}
                  className="px-4 py-2.5 bg-[#100F0D] border border-[#80663C]/50 text-[#E9DCC2] outline-none"
                />
                <input
                  type="text"
                  placeholder="Genre (e.g. Medieval Epic)"
                  value={novelForm.genre}
                  onChange={(e) => setNovelForm({ ...novelForm, genre: e.target.value })}
                  className="px-4 py-2.5 bg-[#100F0D] border border-[#80663C]/50 text-[#E9DCC2] outline-none"
                />
              </div>
              <input
                type="text"
                placeholder="Cover Image URL (default: /images/cover-crown-of-ashes.jpg)"
                value={novelForm.cover_image}
                onChange={(e) => setNovelForm({ ...novelForm, cover_image: e.target.value })}
                className="w-full px-4 py-2.5 bg-[#100F0D] border border-[#80663C]/50 text-[#E9DCC2] outline-none"
              />
              <textarea
                rows={3}
                placeholder="Novel Synopsis..."
                value={novelForm.description}
                onChange={(e) => setNovelForm({ ...novelForm, description: e.target.value })}
                className="w-full px-4 py-2.5 bg-[#100F0D] border border-[#80663C]/50 text-[#E9DCC2] outline-none"
              />
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs font-royal uppercase text-[#C5A15A] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={novelForm.is_featured}
                    onChange={(e) => setNovelForm({ ...novelForm, is_featured: e.target.checked })}
                  />
                  Feature on Landing Page
                </label>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#C5A15A] text-[#100F0D] font-royal text-xs tracking-widest uppercase font-semibold flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" /> Create Novel
                </button>
              </div>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {novels.map((n) => (
                <div key={n.id} className="bg-[#1B1916] border border-[#80663C]/40 p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-royal uppercase tracking-widest text-[#C5A15A]">
                        {n.genre}
                      </span>
                      {n.is_featured && <Star className="w-4 h-4 text-[#C5A15A]" fill="currentColor" />}
                    </div>
                    <h3 className="font-royal text-xl text-[#E9DCC2]">{n.title}</h3>
                    <p className="font-literary text-sm text-[#E9DCC2]/70 mt-2 line-clamp-2">{n.description}</p>
                  </div>
                  <div className="mt-5 pt-3 border-t border-[#80663C]/25 flex items-center justify-between">
                    <button
                      onClick={() => {
                        loadNovelDetail(n.id);
                        setTab("seasons");
                      }}
                      className="text-xs font-royal uppercase tracking-wider text-[#C5A15A] hover:underline cursor-pointer"
                    >
                      Manage Seasons →
                    </button>
                    <button
                      onClick={() => handleDeleteNovel(n.id)}
                      className="text-red-400 hover:text-red-300 p-1 cursor-pointer"
                      title="Delete Novel"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. SEASONS & EPISODES */}
        {tab === "seasons" && (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="font-royal text-3xl text-[#C5A15A]">Seasons & Episodes</h1>
              <select
                value={selectedNovel?.id || ""}
                onChange={(e) => loadNovelDetail(Number(e.target.value))}
                className="px-4 py-2.5 bg-[#1B1916] border border-[#C5A15A]/50 text-[#E9DCC2] font-royal text-xs uppercase outline-none"
              >
                {novels.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.title}
                  </option>
                ))}
              </select>
            </div>

            {selectedNovel && (
              <>
                <form onSubmit={handleCreateSeason} className="bg-[#1B1916] border border-[#C5A15A]/35 p-5 flex flex-wrap items-end gap-4">
                  <div className="flex-1 min-w-[200px]">
                    <label className="block text-[10px] font-royal uppercase tracking-widest text-[#C5A15A] mb-1">
                      Season Title (Optional)
                    </label>
                    <input
                      type="text"
                      value={seasonTitle}
                      onChange={(e) => setSeasonTitle(e.target.value)}
                      placeholder="e.g. Season II — The Iron Winter"
                      className="w-full px-3 py-2 bg-[#100F0D] border border-[#80663C]/50 text-[#E9DCC2] outline-none"
                    />
                  </div>
                  <div className="w-36">
                    <label className="block text-[10px] font-royal uppercase tracking-widest text-[#C5A15A] mb-1">
                      Initial Episodes
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={seasonEpCount}
                      onChange={(e) => setSeasonEpCount(e.target.value)}
                      className="w-full px-3 py-2 bg-[#100F0D] border border-[#80663C]/50 text-[#E9DCC2] outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-[#C5A15A] text-[#100F0D] font-royal text-xs tracking-widest uppercase font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Add Season
                  </button>
                </form>

                {(selectedNovel.seasons || []).map((season) => (
                  <div key={season.id} className="bg-[#1B1916] border border-[#80663C]/40 p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-[#80663C]/25 pb-3">
                      <h2 className="font-royal text-xl text-[#C5A15A]">{season.title}</h2>
                      <button
                        onClick={() => handleDeleteSeason(season.id)}
                        className="text-xs text-red-400 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove Season
                      </button>
                    </div>

                    <div className="space-y-2">
                      {(season.episodes || []).map((ep) => (
                        <div
                          key={ep.id}
                          draggable
                          onDragStart={() => setDragEpId(ep.id)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => handleDropEpisode(season, ep.id)}
                          className="bg-[#100F0D] border border-[#80663C]/30 p-3.5 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <GripVertical className="w-4 h-4 text-[#80663C] cursor-grab shrink-0" />
                            <div>
                              <span className="text-[10px] font-royal uppercase tracking-widest text-[#80663C]">
                                Ep {String(ep.episode_number).padStart(2, "0")}
                              </span>
                              <div className="font-royal text-sm text-[#E9DCC2] truncate">{ep.title}</div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5">
                            <select
                              value={ep.audio_file_id || ""}
                              onChange={(e) => handleEpisodeAudioChange(ep.id, e.target.value)}
                              className="text-xs bg-[#1B1916] border border-[#80663C]/40 px-2 py-1.5 text-[#E9DCC2] outline-none max-w-[160px]"
                              title="Background Music"
                            >
                              <option value="">No Audio Score</option>
                              {audioFiles.map((a) => (
                                <option key={a.id} value={a.id}>
                                  {a.original_name}
                                </option>
                              ))}
                            </select>

                            <button
                              onClick={() => handleToggleEpisodePublish(ep)}
                              className={`px-3 py-1.5 text-[10px] font-royal tracking-widest uppercase border cursor-pointer ${
                                ep.status === "published"
                                  ? "border-emerald-500/50 bg-emerald-950/40 text-emerald-300"
                                  : "border-[#80663C]/50 text-[#80663C]"
                              }`}
                            >
                              {ep.status === "published" ? "Published" : "Draft (Coming Soon)"}
                            </button>

                            <button
                              onClick={() => handleOpenEditor(ep.id)}
                              className="px-3 py-1.5 bg-[#C5A15A] text-[#100F0D] text-[10px] font-royal tracking-widest uppercase font-semibold cursor-pointer"
                            >
                              Write
                            </button>

                            {ep.status === "published" && (
                              <Link
                                to={`/read/${ep.id}`}
                                className="p-1.5 border border-[#80663C]/40 text-[#E9DCC2]/80 hover:text-[#C5A15A]"
                                title="Preview in Reader"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </Link>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        )}

        {/* 4. WRITING STUDIO */}
        {tab === "studio" && (
          <div className="space-y-4">
            {!activeEpisode ? (
              <div className="bg-[#1B1916] border border-[#C5A15A]/30 p-12 text-center">
                <Feather className="w-10 h-10 text-[#C5A15A] mx-auto mb-3" />
                <h2 className="font-royal text-2xl text-[#E9DCC2]">Select an Episode to Write</h2>
                <p className="font-literary text-lg text-[#80663C] mt-2">
                  Choose any episode from "Seasons & Episodes" to open it in the Writing Studio.
                </p>
                <button
                  onClick={() => setTab("seasons")}
                  className="mt-6 px-6 py-3 bg-[#C5A15A] text-[#100F0D] font-royal text-xs tracking-widest uppercase font-semibold cursor-pointer"
                >
                  Browse Episodes
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs font-royal tracking-widest uppercase text-[#80663C]">
                    Editing Episode {activeEpisode.episode_number} ·{" "}
                    <span className="text-[#C5A15A]">{activeEpisode.status}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleToggleEpisodePublish(activeEpisode)}
                      className="px-4 py-2 border border-[#C5A15A]/60 text-[#C5A15A] hover:bg-[#C5A15A]/15 font-royal text-xs tracking-widest uppercase flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {activeEpisode.status === "published" ? "Unpublish" : "Publish Episode"}
                    </button>
                    {activeEpisode.status === "published" && (
                      <Link
                        to={`/read/${activeEpisode.id}`}
                        className="px-4 py-2 border border-[#80663C]/50 text-[#E9DCC2] font-royal text-xs tracking-widest uppercase flex items-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5" /> Reader View
                      </Link>
                    )}
                  </div>
                </div>
                <WritingEditor
                  episode={activeEpisode}
                  onSaved={(updated) => setActiveEpisode(updated)}
                />
              </>
            )}
          </div>
        )}

        {/* 5. MEDIA LIBRARY */}
        {tab === "media" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h1 className="font-royal text-3xl text-[#C5A15A]">Media Library</h1>
              <label className="px-5 py-2.5 bg-[#C5A15A] text-[#100F0D] font-royal text-xs tracking-widest uppercase font-semibold flex items-center gap-2 cursor-pointer">
                <Upload className="w-4 h-4" /> Upload Image
                <input type="file" accept="image/*" className="hidden" onChange={handleMediaUpload} />
              </label>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
              {media.map((m) => (
                <div key={m.id} className="bg-[#1B1916] border border-[#80663C]/40 overflow-hidden">
                  <img src={m.url} alt={m.original_name} className="w-full h-40 object-cover" />
                  <div className="p-3 flex items-center justify-between gap-2">
                    <span className="text-xs truncate text-[#E9DCC2]">{m.original_name}</span>
                    <button
                      onClick={async () => {
                        await api.delete(`/media/${m.id}`);
                        loadAll();
                      }}
                      className="text-red-400 hover:text-red-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 6. AUDIO LIBRARY */}
        {tab === "audio" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h1 className="font-royal text-3xl text-[#C5A15A]">Audio Score Library</h1>
              <label className="px-5 py-2.5 bg-[#C5A15A] text-[#100F0D] font-royal text-xs tracking-widest uppercase font-semibold flex items-center gap-2 cursor-pointer">
                <Upload className="w-4 h-4" /> Upload MP3 / Audio
                <input type="file" accept="audio/*" className="hidden" onChange={handleAudioUpload} />
              </label>
            </div>
            <div className="space-y-3">
              {audioFiles.map((a) => (
                <div key={a.id} className="bg-[#1B1916] border border-[#80663C]/40 p-4 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="font-royal text-sm text-[#E9DCC2]">{a.original_name}</div>
                    <div className="text-xs text-[#80663C]">{(a.size_bytes / 1024 / 1024).toFixed(2)} MB</div>
                  </div>
                  <div className="flex items-center gap-4">
                    <audio controls src={a.url} className="h-9" />
                    <button
                      onClick={async () => {
                        await api.delete(`/audio/${a.id}`);
                        loadAll();
                      }}
                      className="text-red-400 hover:text-red-300 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 7. SETTINGS & BACKUP */}
        {tab === "settings" && (
          <div className="space-y-8 max-w-2xl">
            <h1 className="font-royal text-3xl text-[#C5A15A]">Website Settings & Backup</h1>
            <form onSubmit={handleSaveSettings} className="bg-[#1B1916] border border-[#C5A15A]/35 p-6 space-y-4">
              <div>
                <label className="block text-xs font-royal uppercase text-[#C5A15A] mb-1">
                  Author Name
                </label>
                <input
                  type="text"
                  value={siteSettings.author_name || ""}
                  onChange={(e) => setSiteSettings({ ...siteSettings, author_name: e.target.value })}
                  className="w-full px-4 py-2.5 bg-[#100F0D] border border-[#80663C]/50 text-[#E9DCC2] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-royal uppercase text-[#C5A15A] mb-1">
                  Author Biography
                </label>
                <textarea
                  rows={4}
                  value={siteSettings.author_bio || ""}
                  onChange={(e) => setSiteSettings({ ...siteSettings, author_bio: e.target.value })}
                  className="w-full px-4 py-2.5 bg-[#100F0D] border border-[#80663C]/50 text-[#E9DCC2] outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 bg-[#C5A15A] text-[#100F0D] font-royal text-xs tracking-widest uppercase font-semibold cursor-pointer"
              >
                Save Settings
              </button>
            </form>

            <div className="bg-[#1B1916] border border-[#80663C]/40 p-6 flex items-center justify-between">
              <div>
                <h3 className="font-royal text-lg text-[#E9DCC2]">Full Archive Backup</h3>
                <p className="font-literary text-base text-[#80663C]">
                  Export all novels, seasons, episodes, and rich-text manuscripts as JSON.
                </p>
              </div>
              <button
                onClick={handleDownloadBackup}
                className="px-5 py-2.5 border border-[#C5A15A]/60 text-[#C5A15A] font-royal text-xs tracking-widest uppercase flex items-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" /> Export JSON
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

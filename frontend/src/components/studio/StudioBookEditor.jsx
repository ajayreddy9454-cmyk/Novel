import { useEffect, useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Quote,
  Sparkles,
  ImagePlus,
  Undo,
  Redo,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Loader2,
  X,
  Upload,
  Link as LinkIcon,
  Maximize2,
  Minimize2,
} from "lucide-react";
import { novelService } from "../../services/novelService";
import { StudioImage, SceneDivider } from "../editor/StudioExtensions";

export default function StudioBookEditor({
  episode,
  onSaveEpisode,
  onNavigateEpisode,
  hasPrev,
  hasNext,
}) {
  const [title, setTitle] = useState(episode.title || "");
  const [subtitle, setSubtitle] = useState(episode.subtitle || "");
  const [dropCap, setDropCap] = useState(Boolean(episode.dropCap));
  const [status, setStatus] = useState(episode.status || "Empty");
  const [fontSize, setFontSize] = useState(21);
  const [lineSpacing, setLineSpacing] = useState("comfortable"); // 'compact' | 'comfortable' | 'spacious'
  const [wordCount, setWordCount] = useState(episode.wordCount || 0);
  const [lineCount, setLineCount] = useState(episode.lineCount || 0);
  const [saveIndicator, setSaveIndicator] = useState("Saved"); // 'Saving...' | 'Saved' | 'Error'
  const [saveError, setSaveError] = useState("");
  const [lastSavedAt, setLastSavedAt] = useState("");
  const [fullscreen, setFullscreen] = useState(false);

  // Insert Image Modal
  const [showImageModal, setShowImageModal] = useState(false);
  const [imgTab, setImgTab] = useState("upload"); // 'upload' | 'url'
  const [imgUrl, setImgUrl] = useState("");
  const [imgCaption, setImgCaption] = useState("");
  const [imgPlacement, setImgPlacement] = useState("center");
  const [imgWidth, setImgWidth] = useState(75);
  const [uploadingImg, setUploadingImg] = useState(false);

  const autosaveRef = useRef(null);
  const latestMetaRef = useRef({ title, subtitle, dropCap, status, wordCount, lineCount });
  latestMetaRef.current = { title, subtitle, dropCap, status, wordCount, lineCount };

  const computeMetrics = (ed) => {
    const rawText = ed.getText();
    const trimmed = rawText.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const lines = trimmed ? rawText.split(/\r?\n/).filter((l) => l.trim().length > 0).length : 0;
    return { words, lines };
  };

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Placeholder.configure({
        placeholder: "Begin writing this chapter upon the royal parchment (supports 500+ lines per episode)...",
      }),
      StudioImage,
      SceneDivider,
    ],
    content: episode.contentJson || { type: "doc", content: [{ type: "paragraph" }] },
    onUpdate: ({ editor: ed }) => {
      const { words, lines } = computeMetrics(ed);
      setWordCount(words);
      setLineCount(lines);
      scheduleSave({ contentJson: ed.getJSON(), wordCount: words, lineCount: lines });
    },
  });

  useEffect(() => {
    setTitle(episode.title || "");
    setSubtitle(episode.subtitle || "");
    setDropCap(Boolean(episode.dropCap));
    setStatus(episode.status || "Empty");
    setWordCount(episode.wordCount || 0);
    setLineCount(episode.lineCount || 0);
    setSaveIndicator("Saved");
    if (editor && episode.contentJson) {
      editor.commands.setContent(episode.contentJson, false);
      const { words, lines } = computeMetrics(editor);
      setWordCount(words);
      setLineCount(lines);
    }
    return () => {
      if (autosaveRef.current) clearTimeout(autosaveRef.current);
    };
  }, [episode.id]);

  const flushSaveNow = async (override = {}) => {
    if (autosaveRef.current) clearTimeout(autosaveRef.current);
    const meta = latestMetaRef.current;
    const currentWords = override.wordCount !== undefined ? override.wordCount : meta.wordCount;
    const currentLines = override.lineCount !== undefined ? override.lineCount : meta.lineCount;
    const readingTimeMinutes = Math.max(1, Math.round(currentWords / 220));
    const payload = {
      title: meta.title,
      subtitle: meta.subtitle,
      dropCap: meta.dropCap,
      status: meta.status,
      contentJson: editor ? editor.getJSON() : episode.contentJson,
      wordCount: currentWords,
      lineCount: currentLines,
      readingTimeMinutes,
      ...override,
    };
    try {
      await onSaveEpisode(episode.seasonNumber, episode.episodeNumber, payload);
      setSaveError("");
      setSaveIndicator("Saved");
      setLastSavedAt(new Date().toLocaleTimeString());
    } catch (err) {
      setSaveError(err.message || "Failed to save to Cloud Firestore");
      setSaveIndicator("Error");
    }
  };

  const scheduleSave = (override = {}) => {
    setSaveIndicator("Saving...");
    if (autosaveRef.current) clearTimeout(autosaveRef.current);
    autosaveRef.current = setTimeout(() => {
      flushSaveNow(override);
    }, 450);
  };

  const handleToggleCompleted = () => {
    const nextStatus = status === "Completed" ? (wordCount > 0 ? "Draft" : "Empty") : "Completed";
    setStatus(nextStatus);
    onSaveEpisode(episode.seasonNumber, episode.episodeNumber, {
      title,
      subtitle,
      dropCap,
      status: nextStatus,
      contentJson: editor ? editor.getJSON() : episode.contentJson,
      wordCount,
      readingTimeMinutes: Math.max(1, Math.round(wordCount / 220)),
    });
    setSaveIndicator("Saved");
    setLastSavedAt(new Date().toLocaleTimeString());
  };

  const insertImageIntoEditor = (src) => {
    const cleanSrc = novelService.normalizeImageUrl(src);
    if (!cleanSrc || !editor) return;
    editor
      .chain()
      .focus()
      .insertContent({
        type: "studioImage",
        attrs: {
          src: cleanSrc,
          alt: imgCaption || "Story illustration",
          caption: imgCaption,
          placement: imgPlacement,
          width: imgWidth,
        },
      })
      .run();
    setShowImageModal(false);
    setImgUrl("");
    setImgCaption("");
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const dataUrl = await novelService.uploadImage(file);
      insertImageIntoEditor(dataUrl);
    } finally {
      setUploadingImg(false);
      e.target.value = "";
    }
  };

  const readingTime = Math.max(1, Math.round(wordCount / 220));
  const lineSpacingClass =
    lineSpacing === "compact"
      ? "leading-[1.55]"
      : lineSpacing === "spacious"
      ? "leading-[2.15]"
      : "leading-[1.85]";

  const btnCls = (active) =>
    `p-2 rounded transition-colors cursor-pointer ${
      active
        ? "bg-[#C5A15A] text-[#100F0D]"
        : "text-[#E9DCC2]/80 hover:text-[#C5A15A] hover:bg-[#100F0D]/70"
    }`;

  if (!editor) return null;

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && fullscreen) setFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen]);

  return (
    <div
      className={
        fullscreen
          ? "fixed inset-0 z-[100] bg-[#100F0D] flex flex-col overflow-hidden"
          : "space-y-4"
      }
    >
      {/* Live Metrics & Status Bar */}
      {!fullscreen && (
        <div className="bg-[#1B1916] border border-[#C5A15A]/35 px-4 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-xs font-royal tracking-wider uppercase">
          <span className="text-[#C5A15A]">
            Season {episode.seasonNumber} · Episode {String(episode.episodeNumber).padStart(2, "0")}
          </span>
          <span className="text-[#80663C]">•</span>
          <span className="text-[#E9DCC2]/80">{lineCount.toLocaleString()} lines</span>
          <span className="text-[#80663C]">•</span>
          <span className="text-[#E9DCC2]/80">{wordCount.toLocaleString()} words</span>
          <span className="text-[#80663C]">•</span>
          <span className="text-[#E9DCC2]/80">{readingTime} min read</span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-royal tracking-wider uppercase flex items-center gap-1.5 text-[#C5A15A]">
            {saveIndicator === "Saving..." ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Syncing...
              </>
            ) : saveIndicator === "Error" ? (
              <span className="text-red-400" title={saveError}>
                Save Error
              </span>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">
                  Saved {lastSavedAt ? `at ${lastSavedAt}` : ""}
                </span>
              </>
            )}
          </span>

          <button
            type="button"
            onClick={handleToggleCompleted}
            className={`px-3.5 py-1.5 text-[11px] font-royal tracking-widest uppercase border transition-colors cursor-pointer flex items-center gap-1.5 ${
              status === "Completed"
                ? "border-emerald-500/60 bg-emerald-950/50 text-emerald-300"
                : "border-[#C5A15A]/50 text-[#C5A15A] hover:bg-[#C5A15A]/15"
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {status === "Completed" ? "Completed" : "Mark Episode as Completed"}
          </button>
        </div>
      </div>
      )}

      {/* Rich Writing Toolbar */}
      <div
        className={
          fullscreen
            ? "shrink-0 z-30 bg-[#1B1916] border-b border-[#C5A15A]/35 px-4 sm:px-6 py-2.5 flex flex-wrap items-center gap-1.5 shadow-xl"
            : "sticky top-20 z-30 bg-[#1B1916]/95 backdrop-blur-md border border-[#80663C]/45 px-3 py-2 flex flex-wrap items-center gap-1.5 shadow-xl"
        }
      >
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={btnCls(editor.isActive("bold"))}
          title="Bold"
        >
          <Bold className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={btnCls(editor.isActive("italic"))}
          title="Italic"
        >
          <Italic className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={btnCls(editor.isActive("underline"))}
          title="Underline"
        >
          <UnderlineIcon className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={btnCls(editor.isActive("blockquote"))}
          title="Blockquote"
        >
          <Quote className="w-4 h-4" />
        </button>

        <div className="w-[1px] h-5 bg-[#80663C]/30 mx-1" />

        {/* Scene Divider (* * *) */}
        <button
          type="button"
          onClick={() => editor.chain().focus().insertContent({ type: "sceneDivider" }).run()}
          className="px-2.5 py-1.5 text-xs font-royal tracking-wider uppercase text-[#E9DCC2]/85 hover:text-[#C5A15A] hover:bg-[#100F0D]/60 rounded cursor-pointer"
          title="Insert Scene Divider (* * *)"
        >
          * * *
        </button>

        {/* Drop Cap Toggle */}
        <button
          type="button"
          onClick={() => {
            const next = !dropCap;
            setDropCap(next);
            scheduleSave({ dropCap: next });
          }}
          className={`px-2.5 py-1.5 text-xs font-royal tracking-wider uppercase rounded flex items-center gap-1 cursor-pointer ${
            dropCap ? "bg-[#C5A15A] text-[#100F0D] font-semibold" : "text-[#E9DCC2]/85 hover:text-[#C5A15A]"
          }`}
          title="Toggle Drop Cap on First Paragraph"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Drop Cap
        </button>

        <div className="w-[1px] h-5 bg-[#80663C]/30 mx-1" />

        {/* Insert Image */}
        <button
          type="button"
          onClick={() => setShowImageModal(true)}
          className="px-3 py-1.5 bg-[#4A171D]/60 border border-[#C5A15A]/45 text-[#C5A15A] hover:bg-[#C5A15A] hover:text-[#100F0D] text-xs font-royal tracking-wider uppercase rounded flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <ImagePlus className="w-4 h-4" />
          Insert Image
        </button>

        <div className="w-[1px] h-5 bg-[#80663C]/30 mx-1" />

        {/* Font Size */}
        <div className="flex items-center border border-[#80663C]/40 text-xs">
          <button
            type="button"
            onClick={() => setFontSize((s) => Math.max(17, s - 1))}
            className="px-2 py-1 hover:text-[#C5A15A] cursor-pointer"
          >
            A-
          </button>
          <span className="px-1.5 text-[11px] text-[#80663C]">{fontSize}px</span>
          <button
            type="button"
            onClick={() => setFontSize((s) => Math.min(26, s + 1))}
            className="px-2 py-1 hover:text-[#C5A15A] cursor-pointer"
          >
            A+
          </button>
        </div>

        {/* Line Spacing */}
        <select
          value={lineSpacing}
          onChange={(e) => setLineSpacing(e.target.value)}
          className="text-xs font-royal uppercase bg-[#100F0D] border border-[#80663C]/40 text-[#E9DCC2] px-2 py-1.5 outline-none cursor-pointer"
          title="Line Spacing"
        >
          <option value="compact">Compact</option>
          <option value="comfortable">Comfortable</option>
          <option value="spacious">Spacious</option>
        </select>

        <div className="ml-auto flex items-center gap-1">
          <button type="button" onClick={() => editor.chain().focus().undo().run()} className={btnCls(false)} title="Undo">
            <Undo className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => editor.chain().focus().redo().run()} className={btnCls(false)} title="Redo">
            <Redo className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setFullscreen(!fullscreen)}
            className={`ml-1 px-2.5 py-1.5 rounded text-xs font-royal tracking-wider uppercase flex items-center gap-1.5 cursor-pointer ${
              fullscreen
                ? "bg-[#C5A15A] text-[#100F0D] font-semibold"
                : "border border-[#C5A15A]/45 text-[#C5A15A] hover:bg-[#C5A15A]/15"
            }`}
            title={fullscreen ? "Exit Full Screen (Esc)" : "Full Screen Writing Board"}
          >
            {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{fullscreen ? "Exit Full Screen" : "Full Screen"}</span>
          </button>
        </div>
      </div>

      {/* Scrollable Board Area */}
      <div className={fullscreen ? "flex-1 overflow-y-auto p-4 sm:p-8" : ""}>
        {saveError && (
          <div className="max-w-4xl mx-auto mb-4 p-3 bg-[#4A171D]/80 border border-[#C5A15A]/50 text-xs text-[#E9DCC2]">
            {saveError}
          </div>
        )}
        {/* Book-Style Parchment Writing Canvas */}
        <div
          className={`parchment-surface border border-[#C5A15A]/50 shadow-2xl mx-auto p-8 sm:p-14 ${
            fullscreen ? "max-w-6xl min-h-[calc(100vh-8rem)]" : "max-w-4xl"
          }`}
        >
        {/* Chapter Title & Subtitle */}
        <div className="text-center mb-10 pb-6 border-b border-[#80663C]/30">
          <div className="font-royal text-xs tracking-[0.28em] uppercase text-[#80663C] mb-2">
            Season {episode.seasonNumber} · Episode {String(episode.episodeNumber).padStart(2, "0")}
          </div>
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              scheduleSave({ title: e.target.value });
            }}
            placeholder="Chapter / Episode Title..."
            className="w-full text-center bg-transparent font-royal text-2xl sm:text-4xl text-[#4A171D] outline-none placeholder-[#80663C]/50"
          />
          <input
            type="text"
            value={subtitle}
            onChange={(e) => {
              setSubtitle(e.target.value);
              scheduleSave({ subtitle: e.target.value });
            }}
            placeholder="Optional chapter subtitle or epigraph..."
            className="w-full text-center bg-transparent font-literary italic text-lg sm:text-xl text-[#5C4632] outline-none mt-2 placeholder-[#80663C]/50"
          />
        </div>

        {/* Rich Text Editor */}
        <div
          data-story-canvas="true"
          className={`relative story-prose font-literary clearfix ${lineSpacingClass} ${
            dropCap ? "studio-drop-cap" : ""
          }`}
          style={{ fontSize: `${fontSize}px` }}
        >
          <EditorContent editor={editor} />
        </div>
      </div>

        {/* Episode Bottom Navigation */}
        <div
          className={`mx-auto pt-4 flex items-center justify-between gap-4 ${
            fullscreen ? "max-w-6xl pb-6" : "max-w-4xl"
          }`}
        >
          <button
            type="button"
            disabled={!hasPrev}
            onClick={async () => {
              await flushSaveNow();
              onNavigateEpisode("prev");
            }}
            className="px-5 py-2.5 border border-[#C5A15A]/50 text-[#C5A15A] disabled:opacity-30 font-royal text-xs tracking-widest uppercase flex items-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Previous Episode
          </button>
          <button
            type="button"
            disabled={!hasNext}
            onClick={async () => {
              await flushSaveNow();
              onNavigateEpisode("next");
            }}
            className="px-5 py-2.5 bg-[#C5A15A] text-[#100F0D] disabled:opacity-30 font-royal text-xs tracking-widest uppercase font-semibold flex items-center gap-2 cursor-pointer"
          >
            Next Episode <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Insert Image Modal */}
      {showImageModal && (
        <div
          className="fixed inset-0 z-[100] bg-[#100F0D]/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowImageModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#1B1916] border border-[#C5A15A]/50 max-w-lg w-full p-6 space-y-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-royal text-lg text-[#C5A15A]">Insert Story Illustration</h3>
              <button onClick={() => setShowImageModal(false)} className="text-[#80663C] hover:text-[#E9DCC2]">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Placement & Width */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-royal uppercase tracking-widest text-[#C5A15A] mb-1.5">
                  Positioning
                </label>
                <select
                  value={imgPlacement}
                  onChange={(e) => setImgPlacement(e.target.value)}
                  className="w-full px-3 py-2 bg-[#100F0D] border border-[#80663C]/50 text-[#E9DCC2] text-xs outline-none"
                >
                  <option value="free">Free Cursor Place (Drag Anywhere)</option>
                  <option value="center">Center / Full-Width Block</option>
                  <option value="float-left">Float Left (Text wraps right)</option>
                  <option value="float-right">Float Right (Text wraps left)</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-royal uppercase tracking-widest text-[#C5A15A] mb-1.5">
                  Initial Width ({imgWidth}%)
                </label>
                <input
                  type="range"
                  min={25}
                  max={100}
                  step={5}
                  value={imgWidth}
                  onChange={(e) => setImgWidth(Number(e.target.value))}
                  className="w-full accent-[#C5A15A] mt-2"
                />
              </div>
            </div>

            {/* Caption */}
            <div>
              <label className="block text-[10px] font-royal uppercase tracking-widest text-[#C5A15A] mb-1.5">
                Optional Caption
              </label>
              <input
                type="text"
                value={imgCaption}
                onChange={(e) => setImgCaption(e.target.value)}
                placeholder="e.g. The Citadel under the midnight storm..."
                className="w-full px-3 py-2 bg-[#100F0D] border border-[#80663C]/50 text-[#E9DCC2] text-sm outline-none"
              />
            </div>

            {/* Upload vs URL */}
            <div className="flex border-b border-[#80663C]/30 text-xs font-royal uppercase">
              <button
                type="button"
                onClick={() => setImgTab("upload")}
                className={`px-4 py-2 flex items-center gap-1.5 cursor-pointer ${
                  imgTab === "upload" ? "text-[#C5A15A] border-b-2 border-[#C5A15A]" : "text-[#80663C]"
                }`}
              >
                <Upload className="w-3.5 h-3.5" /> Upload File
              </button>
              <button
                type="button"
                onClick={() => setImgTab("url")}
                className={`px-4 py-2 flex items-center gap-1.5 cursor-pointer ${
                  imgTab === "url" ? "text-[#C5A15A] border-b-2 border-[#C5A15A]" : "text-[#80663C]"
                }`}
              >
                <LinkIcon className="w-3.5 h-3.5" /> Image URL
              </button>
            </div>

            {imgTab === "upload" ? (
              <label className="block border-2 border-dashed border-[#80663C]/50 hover:border-[#C5A15A] p-8 text-center cursor-pointer transition-colors">
                <Upload className="w-8 h-8 text-[#C5A15A] mx-auto mb-2" />
                <span className="font-literary text-lg text-[#E9DCC2]">
                  {uploadingImg ? "Processing image..." : "Click to select an image from your computer"}
                </span>
                <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
              </label>
            ) : (
              <div className="space-y-3">
                <input
                  type="url"
                  value={imgUrl}
                  onChange={(e) => setImgUrl(e.target.value)}
                  placeholder="Paste Cloudinary, ImgBB, or Google Drive link..."
                  className="w-full px-3 py-2.5 bg-[#100F0D] border border-[#80663C]/50 text-[#E9DCC2] text-sm outline-none"
                />
                <p className="text-[11px] text-[#80663C] font-literary italic">
                  Supports direct image URLs (Cloudinary, ImgBB, Google Drive share links).
                </p>
                <button
                  type="button"
                  onClick={() => insertImageIntoEditor(imgUrl)}
                  className="w-full py-2.5 bg-[#C5A15A] text-[#100F0D] font-royal text-xs tracking-widest uppercase font-semibold cursor-pointer"
                >
                  Insert Image
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

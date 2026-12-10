import { useEffect, useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import TextStyle from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import FontFamily from "@tiptap/extension-font-family";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Heading2,
  Heading3,
  AlignLeft,
  AlignCenter,
  AlignRight,
  List,
  ListOrdered,
  Undo,
  Redo,
  ImagePlus,
  Scissors,
  Save,
  Maximize2,
  Minimize2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FolderOpen,
} from "lucide-react";
import { api } from "../../api/client";
import { StoryImage, PageBreak } from "./StoryExtensions";

export default function WritingEditor({ episode, onSaved }) {
  const [title, setTitle] = useState(episode?.title || "");
  const [saveState, setSaveState] = useState("idle"); // 'idle' | 'saving' | 'saved' | 'error'
  const [lastSavedTime, setLastSavedTime] = useState(null);
  const [saveError, setSaveError] = useState("");
  const [fullscreen, setFullscreen] = useState(false);
  const [wordCount, setWordCount] = useState(episode?.word_count || 0);
  const [charCount, setCharCount] = useState(0);
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [mediaList, setMediaList] = useState([]);

  const fileInputRef = useRef(null);
  const autosaveTimerRef = useRef(null);
  const isDirtyRef = useRef(false);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      TextStyle,
      Color,
      Highlight.configure({ multicolor: true }),
      FontFamily,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Placeholder.configure({
        placeholder: "Begin inscribing your chronicle upon the royal parchment...",
      }),
      StoryImage,
      PageBreak,
    ],
    content: episode?.content?.content_json || {
      type: "doc",
      content: [{ type: "paragraph" }],
    },
    onUpdate: ({ editor: ed }) => {
      const text = ed.getText();
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      setWordCount(words);
      setCharCount(text.length);
      isDirtyRef.current = true;
      scheduleAutosave();
    },
  });

  useEffect(() => {
    if (!episode) return;
    setTitle(episode.title || "");
    setWordCount(episode.word_count || 0);
    if (editor && episode.content?.content_json) {
      editor.commands.setContent(episode.content.content_json, false);
      const text = editor.getText();
      setCharCount(text.length);
    }
    isDirtyRef.current = false;
    setSaveState("idle");
  }, [episode?.id]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        performSave();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
  });

  const scheduleAutosave = () => {
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    autosaveTimerRef.current = setTimeout(() => {
      performSave();
    }, 2200);
  };

  const performSave = async () => {
    if (!editor || !episode) return;
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);

    setSaveState("saving");
    setSaveError("");
    try {
      const res = await api.put(`/episodes/${episode.id}/content`, {
        title,
        content_json: editor.getJSON(),
        content_html: editor.getHTML(),
        plain_text: editor.getText(),
      });
      isDirtyRef.current = false;
      setSaveState("saved");
      setLastSavedTime(new Date().toLocaleTimeString());
      if (onSaved) onSaved(res.episode);
    } catch (err) {
      setSaveState("error");
      setSaveError(err.message || "Failed to save to server");
    }
  };

  const uploadAndInsertImage = async (file) => {
    if (!file || !editor) return;
    const form = new FormData();
    form.append("file", file);
    form.append("category", "story_image");
    try {
      const res = await api.post("/media/upload", form);
      editor
        .chain()
        .focus()
        .insertContent({
          type: "storyImage",
          attrs: { src: res.media.url, alt: res.media.original_name, caption: "", align: "center", width: "85%" },
        })
        .run();
      scheduleAutosave();
    } catch (err) {
      alert(err.message || "Image upload failed");
    }
  };

  const openMediaPicker = async () => {
    setShowMediaPicker(true);
    try {
      const res = await api.get("/media");
      setMediaList(res.media || []);
    } catch {
      // ignore
    }
  };

  const handleDrop = (e) => {
    const files = e.dataTransfer?.files;
    if (files && files.length > 0 && files[0].type.startsWith("image/")) {
      e.preventDefault();
      uploadAndInsertImage(files[0]);
    }
  };

  if (!editor) return null;

  const btnCls = (active) =>
    `p-2 rounded transition-colors cursor-pointer ${
      active
        ? "bg-[#C5A15A] text-[#100F0D]"
        : "text-[#E9DCC2]/80 hover:text-[#C5A15A] hover:bg-[#100F0D]/60"
    }`;

  return (
    <div
      className={`${
        fullscreen ? "fixed inset-0 z-[90] bg-[#100F0D] p-4 sm:p-6 overflow-y-auto" : ""
      }`}
    >
      {/* Top Bar: Title + Autosave Status + Manual Save */}
      <div className="bg-[#1B1916] border border-[#C5A15A]/35 p-4 mb-4 flex flex-wrap items-center justify-between gap-4">
        <input
          type="text"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            scheduleAutosave();
          }}
          placeholder="Episode Title..."
          className="flex-1 min-w-[220px] bg-transparent font-royal text-xl text-[#C5A15A] outline-none border-b border-transparent focus:border-[#C5A15A]/50 pb-1"
        />

        <div className="flex flex-wrap items-center gap-4 text-xs">
          {/* Autosave indicator */}
          <div className="flex items-center gap-1.5 font-royal tracking-wider uppercase">
            {saveState === "saving" && (
              <span className="text-[#C5A15A] flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...
              </span>
            )}
            {saveState === "saved" && (
              <span className="text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> Saved {lastSavedTime}
              </span>
            )}
            {saveState === "error" && (
              <span className="text-red-400 flex items-center gap-1.5" title={saveError}>
                <AlertCircle className="w-3.5 h-3.5" /> Save Failed
              </span>
            )}
          </div>

          <span className="text-[#80663C] font-royal tracking-wider">
            {wordCount} words · {charCount} chars
          </span>

          <button
            type="button"
            onClick={performSave}
            className="px-4 py-2 bg-[#C5A15A] text-[#100F0D] font-royal text-xs tracking-widest uppercase font-semibold hover:bg-[#d8b772] flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" /> Save
          </button>

          <button
            type="button"
            onClick={() => setFullscreen(!fullscreen)}
            className="p-2 border border-[#80663C]/40 text-[#E9DCC2] hover:text-[#C5A15A] cursor-pointer"
            title={fullscreen ? "Exit Fullscreen" : "Distraction-Free Fullscreen"}
          >
            {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Minimal Royal Formatting Toolbar */}
      <div className="bg-[#1B1916] border border-[#80663C]/40 px-3 py-2 mb-4 flex flex-wrap items-center gap-1">
        <button type="button" onClick={() => editor.chain().focus().toggleBold().run()} className={btnCls(editor.isActive("bold"))} title="Bold">
          <Bold className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleItalic().run()} className={btnCls(editor.isActive("italic"))} title="Italic">
          <Italic className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleUnderline().run()} className={btnCls(editor.isActive("underline"))} title="Underline">
          <UnderlineIcon className="w-4 h-4" />
        </button>

        <div className="w-[1px] h-5 bg-[#80663C]/30 mx-1" />

        <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} className={btnCls(editor.isActive("heading", { level: 2 }))} title="Heading 2">
          <Heading2 className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} className={btnCls(editor.isActive("heading", { level: 3 }))} title="Heading 3">
          <Heading3 className="w-4 h-4" />
        </button>

        <div className="w-[1px] h-5 bg-[#80663C]/30 mx-1" />

        <button type="button" onClick={() => editor.chain().focus().setTextAlign("left").run()} className={btnCls(editor.isActive({ textAlign: "left" }))} title="Align Left">
          <AlignLeft className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => editor.chain().focus().setTextAlign("center").run()} className={btnCls(editor.isActive({ textAlign: "center" }))} title="Align Center">
          <AlignCenter className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => editor.chain().focus().setTextAlign("right").run()} className={btnCls(editor.isActive({ textAlign: "right" }))} title="Align Right">
          <AlignRight className="w-4 h-4" />
        </button>

        <div className="w-[1px] h-5 bg-[#80663C]/30 mx-1" />

        <button type="button" onClick={() => editor.chain().focus().toggleBulletList().run()} className={btnCls(editor.isActive("bulletList"))} title="Bullet List">
          <List className="w-4 h-4" />
        </button>
        <button type="button" onClick={() => editor.chain().focus().toggleOrderedList().run()} className={btnCls(editor.isActive("orderedList"))} title="Numbered List">
          <ListOrdered className="w-4 h-4" />
        </button>

        <div className="w-[1px] h-5 bg-[#80663C]/30 mx-1" />

        {/* Upload & Insert Image Between Paragraphs */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.[0]) uploadAndInsertImage(e.target.files[0]);
            e.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="px-2.5 py-1.5 text-xs font-royal tracking-wider uppercase text-[#C5A15A] hover:bg-[#100F0D]/60 flex items-center gap-1.5 cursor-pointer"
          title="Upload & Insert Image Between Paragraphs"
        >
          <ImagePlus className="w-4 h-4" />
          <span className="hidden sm:inline">Insert Image</span>
        </button>

        <button
          type="button"
          onClick={openMediaPicker}
          className="px-2.5 py-1.5 text-xs font-royal tracking-wider uppercase text-[#E9DCC2]/80 hover:text-[#C5A15A] flex items-center gap-1.5 cursor-pointer"
          title="Reuse from Media Library"
        >
          <FolderOpen className="w-4 h-4" />
          <span className="hidden md:inline">Media</span>
        </button>

        <button
          type="button"
          onClick={() => {
            editor.chain().focus().insertContent({ type: "pageBreak" }).run();
            scheduleAutosave();
          }}
          className="px-2.5 py-1.5 text-xs font-royal tracking-wider uppercase text-[#E9DCC2]/80 hover:text-[#C5A15A] flex items-center gap-1.5 cursor-pointer"
          title="Insert Page Break"
        >
          <Scissors className="w-4 h-4" />
          <span className="hidden sm:inline">Page Break</span>
        </button>

        <div className="ml-auto flex items-center gap-1">
          <button type="button" onClick={() => editor.chain().focus().undo().run()} className={btnCls(false)} title="Undo">
            <Undo className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => editor.chain().focus().redo().run()} className={btnCls(false)} title="Redo">
            <Redo className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Warm Parchment Writing Canvas */}
      <div
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
        className="parchment-surface border border-[#C5A15A]/50 shadow-2xl max-w-4xl mx-auto p-8 sm:p-14 story-prose font-literary text-[21px]"
      >
        <EditorContent editor={editor} />
      </div>

      {/* Media Library Reuse Modal */}
      {showMediaPicker && (
        <div
          className="fixed inset-0 z-[100] bg-[#100F0D]/80 flex items-center justify-center p-4"
          onClick={() => setShowMediaPicker(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#1B1916] border border-[#C5A15A]/50 max-w-2xl w-full p-6 max-h-[80vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-royal text-lg text-[#C5A15A]">Select from Media Library</h3>
              <button onClick={() => setShowMediaPicker(false)} className="text-sm text-[#80663C] hover:text-[#E9DCC2]">
                Close
              </button>
            </div>
            {mediaList.length === 0 ? (
              <p className="font-literary italic text-[#80663C]">No uploaded images yet.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {mediaList.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      editor
                        .chain()
                        .focus()
                        .insertContent({
                          type: "storyImage",
                          attrs: { src: m.url, alt: m.original_name, caption: "", align: "center", width: "85%" },
                        })
                        .run();
                      setShowMediaPicker(false);
                      scheduleAutosave();
                    }}
                    className="border border-[#80663C]/40 hover:border-[#C5A15A] overflow-hidden bg-[#100F0D] text-left cursor-pointer"
                  >
                    <img src={m.url} alt={m.original_name} className="w-full h-28 object-cover" />
                    <div className="p-2 text-[11px] truncate text-[#E9DCC2]/80">{m.original_name}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

import { Node, mergeAttributes } from "@tiptap/core";
import { NodeViewWrapper, ReactNodeViewRenderer } from "@tiptap/react";
import { AlignLeft, AlignCenter, AlignRight, Trash2 } from "lucide-react";

function StoryImageView({ node, updateAttributes, deleteNode, selected }) {
  const { src, alt, caption, align = "center", width = "85%" } = node.attrs;

  const alignClass =
    align === "left" ? "mr-auto" : align === "right" ? "ml-auto" : "mx-auto";

  return (
    <NodeViewWrapper className="my-6 select-none">
      <div
        className={`relative group border transition-all ${alignClass} ${
          selected ? "border-[#4A171D] ring-2 ring-[#C5A15A]" : "border-[#80663C]/40"
        } bg-[#100F0D]/5 p-2`}
        style={{ maxWidth: width }}
      >
        <img src={src} alt={alt || ""} className="w-full h-auto block rounded-sm" />

        {/* Floating Image Controls */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs bg-[#1B1916] text-[#E9DCC2] px-3 py-1.5 border border-[#C5A15A]/30">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => updateAttributes({ align: "left" })}
              className={`p-1 rounded ${align === "left" ? "bg-[#C5A15A] text-[#100F0D]" : "hover:text-[#C5A15A]"}`}
              title="Align Left"
            >
              <AlignLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => updateAttributes({ align: "center" })}
              className={`p-1 rounded ${align === "center" ? "bg-[#C5A15A] text-[#100F0D]" : "hover:text-[#C5A15A]"}`}
              title="Align Center"
            >
              <AlignCenter className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => updateAttributes({ align: "right" })}
              className={`p-1 rounded ${align === "right" ? "bg-[#C5A15A] text-[#100F0D]" : "hover:text-[#C5A15A]"}`}
              title="Align Right"
            >
              <AlignRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {["50%", "75%", "85%", "100%"].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => updateAttributes({ width: w })}
                className={`px-1.5 py-0.5 text-[10px] font-royal ${
                  width === w ? "bg-[#C5A15A] text-[#100F0D]" : "hover:text-[#C5A15A]"
                }`}
              >
                {w}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={deleteNode}
            className="text-red-400 hover:text-red-300 p-1"
            title="Remove Image"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input
            type="text"
            value={caption || ""}
            onChange={(e) => updateAttributes({ caption: e.target.value })}
            placeholder="Image caption..."
            className="text-xs px-2.5 py-1.5 bg-white/70 border border-[#80663C]/40 text-[#241A12] outline-none font-literary italic"
          />
          <input
            type="text"
            value={alt || ""}
            onChange={(e) => updateAttributes({ alt: e.target.value })}
            placeholder="Alt text..."
            className="text-xs px-2.5 py-1.5 bg-white/70 border border-[#80663C]/40 text-[#241A12] outline-none"
          />
        </div>
      </div>
    </NodeViewWrapper>
  );
}

export const StoryImage = Node.create({
  name: "storyImage",
  group: "block",
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      src: { default: null },
      alt: { default: "" },
      caption: { default: "" },
      align: { default: "center" },
      width: { default: "85%" },
    };
  },

  parseHTML() {
    return [{ tag: "figure[data-story-image]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["figure", mergeAttributes(HTMLAttributes, { "data-story-image": "true" })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(StoryImageView);
  },
});

function PageBreakView({ deleteNode }) {
  return (
    <NodeViewWrapper className="my-8 select-none">
      <div className="flex items-center gap-3 py-2 px-4 border-y border-dashed border-[#80663C]/60 bg-[#80663C]/10">
        <div className="h-[1px] flex-1 bg-[#80663C]/40" />
        <span className="font-royal text-[11px] tracking-[0.28em] uppercase text-[#4A171D]">
          ✦ Page Break ✦
        </span>
        <div className="h-[1px] flex-1 bg-[#80663C]/40" />
        <button
          type="button"
          onClick={deleteNode}
          className="text-xs text-[#4A171D] hover:underline ml-2"
          title="Remove Page Break"
        >
          Remove
        </button>
      </div>
    </NodeViewWrapper>
  );
}

export const PageBreak = Node.create({
  name: "pageBreak",
  group: "block",
  atom: true,

  parseHTML() {
    return [{ tag: "div[data-page-break]" }];
  },

  renderHTML() {
    return ["div", { "data-page-break": "true" }];
  },

  addNodeView() {
    return ReactNodeViewRenderer(PageBreakView);
  },
});

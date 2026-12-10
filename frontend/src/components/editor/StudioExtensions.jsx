import { useRef } from "react";
import { Node, mergeAttributes } from "@tiptap/core";
import { NodeViewWrapper, ReactNodeViewRenderer } from "@tiptap/react";
import {
  AlignCenter,
  ArrowUp,
  ArrowDown,
  Move,
  PanelLeft,
  PanelRight,
  Trash2,
} from "lucide-react";

function StudioImageView({ node, updateAttributes, deleteNode, selected, editor, getPos }) {
  const {
    src,
    alt,
    caption,
    placement = "center",
    width = 50,
    posX = 10,
    posY = 20,
  } = node.attrs;
  const numericWidth = typeof width === "number" ? width : parseInt(width, 10) || 50;
  const wrapperRef = useRef(null);

  const moveBlock = (direction) => {
    if (!editor || typeof getPos !== "function") return;
    const pos = getPos();
    const { doc, tr } = editor.state;
    const resolved = doc.resolve(pos);
    const index = resolved.index(0);

    if (direction === "up" && index > 0) {
      const prevNode = doc.child(index - 1);
      const prevPos = pos - prevNode.nodeSize;
      const nodeCopy = node.type.create(node.attrs, node.content, node.marks);
      tr.delete(pos, pos + node.nodeSize);
      tr.insert(prevPos, nodeCopy);
      editor.view.dispatch(tr);
    } else if (direction === "down" && index < doc.childCount - 1) {
      const nextNode = doc.child(index + 1);
      const insertPos = pos + nextNode.nodeSize;
      const nodeCopy = node.type.create(node.attrs, node.content, node.marks);
      tr.delete(pos, pos + node.nodeSize);
      tr.insert(insertPos, nodeCopy);
      editor.view.dispatch(tr);
    }
  };

  // Drag image anywhere on the page with cursor
  const handleStartDragAnywhere = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    const canvas = wrapperRef.current?.closest("[data-story-canvas='true']");
    if (!canvas) return;
    const canvasRect = canvas.getBoundingClientRect();
    const elRect = wrapperRef.current.getBoundingClientRect();

    const offsetX = e.clientX - elRect.left;
    const offsetY = e.clientY - elRect.top;

    const onMove = (moveEvent) => {
      const relX = moveEvent.clientX - canvasRect.left - offsetX;
      const relY = moveEvent.clientY - canvasRect.top - offsetY;
      const pctX = Math.max(0, Math.min(85, (relX / canvasRect.width) * 100));
      const clampedY = Math.max(0, Math.round(relY));
      updateAttributes({
        placement: "free",
        posX: Math.round(pctX * 10) / 10,
        posY: clampedY,
      });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // Drag bottom-right corner with cursor to resize
  const handleStartResize = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    const canvas = wrapperRef.current?.closest("[data-story-canvas='true']");
    if (!canvas) return;
    const canvasRect = canvas.getBoundingClientRect();
    const startX = e.clientX;
    const startWidthPx = (numericWidth / 100) * canvasRect.width;

    const onMove = (moveEvent) => {
      const delta = moveEvent.clientX - startX;
      const nextPx = Math.max(120, Math.min(canvasRect.width, startWidthPx + delta));
      const nextPct = Math.max(15, Math.min(100, Math.round((nextPx / canvasRect.width) * 100)));
      updateAttributes({ width: nextPct });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const wrapperStyle =
    placement === "free"
      ? {
          position: "absolute",
          left: `${posX}%`,
          top: `${posY}px`,
          width: `${numericWidth}%`,
          zIndex: 25,
        }
      : placement === "float-left"
      ? { float: "left", width: `${numericWidth}%`, marginRight: "1.5rem", marginBottom: "1rem" }
      : placement === "float-right"
      ? { float: "right", width: `${numericWidth}%`, marginLeft: "1.5rem", marginBottom: "1rem" }
      : { width: `${numericWidth}%`, marginLeft: "auto", marginRight: "auto", clear: "both" };

  return (
    <NodeViewWrapper ref={wrapperRef} style={wrapperStyle} className="my-2 select-none group">
      <div
        className={`relative border transition-shadow p-2 bg-[#E9DCC2]/95 shadow-lg ${
          selected || placement === "free"
            ? "border-[#4A171D] ring-2 ring-[#C5A15A]"
            : "border-[#80663C]/45"
        }`}
      >
        {/* Drag Anywhere Cursor Area on Image */}
        <div
          onPointerDown={handleStartDragAnywhere}
          className="relative cursor-move"
          title="Drag with cursor to place anywhere on the page"
        >
          <img
            src={src}
            alt={alt || caption || "Story illustration"}
            className="w-full h-auto block rounded-sm pointer-events-none"
            draggable={false}
          />
          <div className="absolute top-2 left-2 px-2 py-1 bg-[#100F0D]/80 text-[#C5A15A] text-[10px] font-royal uppercase tracking-wider flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
            <Move className="w-3 h-3" />
            {placement === "free" ? "Free Placed (Drag Anywhere)" : "Drag to Move Anywhere"}
          </div>

          {/* Corner Resize Handle */}
          <div
            onPointerDown={handleStartResize}
            title="Drag corner to resize"
            className="absolute bottom-1 right-1 w-5 h-5 bg-[#C5A15A] border border-[#100F0D] cursor-nwse-resize flex items-center justify-center opacity-80 group-hover:opacity-100"
          >
            <div className="w-2 h-2 border-r-2 border-b-2 border-[#100F0D]" />
          </div>
        </div>

        {/* Controls Bar */}
        <div className="mt-2 bg-[#1B1916] text-[#E9DCC2] px-2.5 py-2 border border-[#C5A15A]/35 space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {/* Placement: Free / Left / Center / Right */}
            <div className="flex flex-wrap items-center gap-1" title="Image Placement">
              <button
                type="button"
                onClick={() => updateAttributes({ placement: "free" })}
                className={`px-2 py-1 rounded flex items-center gap-1 cursor-pointer ${
                  placement === "free" ? "bg-[#C5A15A] text-[#100F0D] font-semibold" : "hover:text-[#C5A15A]"
                }`}
                title="Free Cursor Placement (Anywhere on Page)"
              >
                <Move className="w-3.5 h-3.5" />
                <span className="text-[10px] font-royal uppercase">Free</span>
              </button>
              <button
                type="button"
                onClick={() => updateAttributes({ placement: "float-left" })}
                className={`px-2 py-1 rounded flex items-center gap-1 cursor-pointer ${
                  placement === "float-left" ? "bg-[#C5A15A] text-[#100F0D] font-semibold" : "hover:text-[#C5A15A]"
                }`}
                title="Float Left (text wraps right)"
              >
                <PanelLeft className="w-3.5 h-3.5" />
                <span className="text-[10px] font-royal uppercase">Left</span>
              </button>
              <button
                type="button"
                onClick={() => updateAttributes({ placement: "center" })}
                className={`px-2 py-1 rounded flex items-center gap-1 cursor-pointer ${
                  placement === "center" ? "bg-[#C5A15A] text-[#100F0D] font-semibold" : "hover:text-[#C5A15A]"
                }`}
                title="Center Block"
              >
                <AlignCenter className="w-3.5 h-3.5" />
                <span className="text-[10px] font-royal uppercase">Center</span>
              </button>
              <button
                type="button"
                onClick={() => updateAttributes({ placement: "float-right" })}
                className={`px-2 py-1 rounded flex items-center gap-1 cursor-pointer ${
                  placement === "float-right" ? "bg-[#C5A15A] text-[#100F0D] font-semibold" : "hover:text-[#C5A15A]"
                }`}
                title="Float Right (text wraps left)"
              >
                <PanelRight className="w-3.5 h-3.5" />
                <span className="text-[10px] font-royal uppercase">Right</span>
              </button>
            </div>

            {/* Move Up / Down / Delete */}
            <div className="flex items-center gap-1">
              {placement !== "free" && (
                <>
                  <button
                    type="button"
                    onClick={() => moveBlock("up")}
                    className="p-1 hover:text-[#C5A15A] cursor-pointer"
                    title="Move Image Up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveBlock("down")}
                    className="p-1 hover:text-[#C5A15A] cursor-pointer"
                    title="Move Image Down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={deleteNode}
                className="p-1 text-red-400 hover:text-red-300 cursor-pointer"
                title="Remove Image"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Preset Width Buttons + Smooth Resize Slider */}
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#80663C]/25">
            <div className="flex items-center gap-1">
              {[25, 50, 75, 100].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => updateAttributes({ width: pct })}
                  className={`px-1.5 py-0.5 text-[10px] font-royal cursor-pointer ${
                    numericWidth === pct ? "bg-[#C5A15A] text-[#100F0D] font-semibold" : "hover:text-[#C5A15A]"
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>
            <input
              type="range"
              min={15}
              max={100}
              step={5}
              value={numericWidth}
              onChange={(e) => updateAttributes({ width: Number(e.target.value) })}
              className="flex-1 min-w-[80px] accent-[#C5A15A] h-1 cursor-pointer"
              title="Resize Image Width"
            />
            <span className="text-[10px] font-mono text-[#C5A15A] w-8 text-right">{numericWidth}%</span>
          </div>
        </div>

        {/* Caption */}
        <input
          type="text"
          value={caption || ""}
          onChange={(e) => updateAttributes({ caption: e.target.value })}
          placeholder="Optional image caption..."
          className="mt-1.5 w-full text-xs px-2.5 py-1.5 bg-white/75 border border-[#80663C]/40 text-[#241A12] outline-none font-literary italic"
        />
      </div>
    </NodeViewWrapper>
  );
}

export const StudioImage = Node.create({
  name: "studioImage",
  group: "block",
  atom: true,
  draggable: false,

  addAttributes() {
    return {
      src: { default: null },
      alt: { default: "" },
      caption: { default: "" },
      placement: { default: "center" }, // 'free' | 'center' | 'float-left' | 'float-right'
      width: { default: 50 },
      posX: { default: 10 },
      posY: { default: 20 },
    };
  },

  parseHTML() {
    return [{ tag: "figure[data-studio-image]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["figure", mergeAttributes(HTMLAttributes, { "data-studio-image": "true" })];
  },

  addNodeView() {
    return ReactNodeViewRenderer(StudioImageView);
  },
});

function SceneDividerView({ deleteNode }) {
  return (
    <NodeViewWrapper className="my-8 select-none clear-both">
      <div className="flex items-center justify-center gap-4 py-2 group">
        <div className="h-[1px] flex-1 max-w-[120px] bg-[#80663C]/40" />
        <span className="font-royal tracking-[0.5em] text-sm text-[#4A171D]">* * *</span>
        <div className="h-[1px] flex-1 max-w-[120px] bg-[#80663C]/40" />
        <button
          type="button"
          onClick={deleteNode}
          className="opacity-0 group-hover:opacity-100 text-[10px] font-royal uppercase text-[#4A171D] underline cursor-pointer transition-opacity"
        >
          Remove
        </button>
      </div>
    </NodeViewWrapper>
  );
}

export const SceneDivider = Node.create({
  name: "sceneDivider",
  group: "block",
  atom: true,

  parseHTML() {
    return [{ tag: "div[data-scene-divider]" }];
  },

  renderHTML() {
    return ["div", { "data-scene-divider": "true" }];
  },

  addNodeView() {
    return ReactNodeViewRenderer(SceneDividerView);
  },
});

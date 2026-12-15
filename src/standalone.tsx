/**
 * Framework-free entry: React is bundled in, so a plain HTML page can use flipzy
 * with a single <script> tag.
 *
 *   const book = Flipzy.mount(el, { width: 400, height: 560, pages: ["1.jpg", "2.jpg"] });
 *   book.flipNext();
 */
import { createRef, useState, type CSSProperties } from "react";
import { createRoot } from "react-dom/client";
import { FlipBook } from "./FlipBook";
import type { FlipBookHandle, FlipBookProps, FlipEvent } from "./types";

/** A page: an image URL (string) or a DOM node that is moved into the page. */
export type StandalonePage = string | Node;

export interface MountOptions extends Omit<FlipBookProps, "children"> {
  pages: StandalonePage[];
  /**
   * Image pages farther than this from the visible page get no `src`, so large books
   * do not decode every image up front. Defaults to `4`. Use `Infinity` to load all.
   */
  preload?: number;
  /** Alt text for image pages. Defaults to `"Page N"`. */
  getImageAlt?: (index: number) => string;
}

export interface MountedFlipBook extends FlipBookHandle {
  /** Re-render with changed options (merged into the current ones). */
  update(options: Partial<MountOptions>): void;
  /** Unmount and clean up. */
  destroy(): void;
}

const imageStyle: CSSProperties = {
  display: "block",
  width: "100%",
  height: "100%",
  objectFit: "cover",
  pointerEvents: "none",
  userSelect: "none",
};

function NodePage({ node }: { node: Node }) {
  return (
    <div
      style={{ width: "100%", height: "100%" }}
      ref={(el) => {
        if (el && node.parentNode !== el) el.appendChild(node);
      }}
    />
  );
}

function Book({ options, handle }: { options: MountOptions; handle: React.Ref<FlipBookHandle> }) {
  const { pages, preload = 4, getImageAlt = (i) => `Page ${i + 1}`, onFlip, startPage = 0, ...props } = options;
  const [page, setPage] = useState(startPage);
  const handleFlip = (e: FlipEvent) => {
    setPage(e.page);
    onFlip?.(e);
  };
  return (
    <FlipBook {...props} startPage={startPage} ref={handle} onFlip={handleFlip}>
      {pages.map((p, i) =>
        typeof p === "string" ? (
          <img
            key={i}
            src={Math.abs(i - page) <= preload ? p : undefined}
            alt={getImageAlt(i)}
            draggable={false}
            decoding="async"
            style={imageStyle}
          />
        ) : (
          <NodePage key={i} node={p} />
        ),
      )}
    </FlipBook>
  );
}

export function mount(element: Element, options: MountOptions): MountedFlipBook {
  const root = createRoot(element);
  const ref = createRef<FlipBookHandle>();
  let current = options;
  const render = () => root.render(<Book options={current} handle={ref} />);
  render();
  return {
    flipNext: () => ref.current?.flipNext(),
    flipPrev: () => ref.current?.flipPrev(),
    flipTo: (page, opts) => ref.current?.flipTo(page, opts),
    getCurrentPage: () => ref.current?.getCurrentPage() ?? current.startPage ?? 0,
    getPageCount: () => ref.current?.getPageCount() ?? current.pages.length,
    update(next) {
      current = { ...current, ...next };
      render();
    },
    destroy: () => root.unmount(),
  };
}

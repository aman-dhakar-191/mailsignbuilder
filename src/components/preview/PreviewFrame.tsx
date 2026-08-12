import { useEffect, useRef, useState } from 'react';
import { renderPreviewDocument } from '../../lib/render';

interface Props {
  html: string;
  /** Simulated client width, or null to fill the panel. */
  width?: number | null;
  /**
   * Render scaled down to fit a card. The signature is laid out at its real
   * width and then shrunk, so a thumbnail shows the true proportions rather
   * than a squeezed version of the layout.
   */
  thumbnail?: boolean;
}

/** Width a thumbnail lays the signature out at before scaling it down. */
const THUMB_DESIGN_WIDTH = 620;
/** Visible height of a thumbnail window. */
const THUMB_HEIGHT = 190;

/**
 * The signature is previewed inside an iframe rather than injected into the
 * page. Two reasons: the app's stylesheet cannot leak in and make the
 * signature look better than it really is, and the signature's own markup
 * cannot disturb the app.
 */
export default function PreviewFrame({ html, width = null, thumbnail = false }: Props) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(thumbnail ? THUMB_HEIGHT * 2 : 180);
  const [scale, setScale] = useState(1);

  // srcDoc is same-origin, so the content height is readable — without this
  // the frame keeps a fixed height and clips longer signatures. An observer
  // rather than a timer, because remote images settle at unpredictable times
  // and a fixed delay either fires too early or wastes a wait.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;

    const measure = () => {
      const body = frame.contentDocument?.body;
      if (body) setHeight(Math.max(120, body.scrollHeight + 8));
    };

    let observer: ResizeObserver | undefined;
    const attach = () => {
      measure();
      const body = frame.contentDocument?.body;
      if (!body || typeof ResizeObserver === 'undefined') return;
      observer?.disconnect();
      observer = new ResizeObserver(measure);
      observer.observe(body);
    };

    attach();
    frame.addEventListener('load', attach);
    // A late-loading image can grow the body without resizing it in older
    // engines, so keep one cheap backstop.
    const backstop = window.setTimeout(measure, 1200);

    return () => {
      frame.removeEventListener('load', attach);
      window.clearTimeout(backstop);
      observer?.disconnect();
    };
  }, [html, width, thumbnail]);

  // A thumbnail's scale depends on how wide its card ended up, which changes
  // with the viewport, so it is measured rather than hard-coded.
  useEffect(() => {
    if (!thumbnail) return;
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const fit = () => {
      const available = wrapper.clientWidth;
      if (available > 0) setScale(Math.min(1, available / THUMB_DESIGN_WIDTH));
    };

    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(fit);
    observer.observe(wrapper);
    return () => observer.disconnect();
  }, [thumbnail]);

  const frame = (
    <iframe
      ref={frameRef}
      className={thumbnail ? undefined : 'preview-frame'}
      title="Signature preview"
      // allow-same-origin without allow-scripts: scripting stays disabled, so
      // nothing in a signature can execute, but the frame keeps this origin so
      // the height measurement below can read its content. An empty sandbox
      // gives the frame an opaque origin, which makes contentDocument null and
      // silently pins every preview to the fallback height.
      sandbox="allow-same-origin"
      scrolling={thumbnail ? 'no' : undefined}
      srcDoc={renderPreviewDocument(html, { clip: thumbnail })}
      style={
        thumbnail
          ? {
              width: `${THUMB_DESIGN_WIDTH}px`,
              height: `${height}px`,
              border: 0,
              display: 'block',
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }
          : { width: width ? `${width}px` : '100%', maxWidth: '100%', height: `${height}px` }
      }
    />
  );

  if (!thumbnail) return frame;

  return (
    <div ref={wrapperRef} className="thumb-window" style={{ height: `${THUMB_HEIGHT}px` }}>
      {frame}
    </div>
  );
}

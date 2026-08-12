import { useEffect, useRef, useState } from 'react';
import { renderPreviewDocument } from '../../lib/render';

interface Props {
  html: string;
  /** Simulated client width, or null to fill the panel. */
  width: number | null;
}

/**
 * The signature is previewed inside an iframe rather than injected into the
 * page. Two reasons: the app's stylesheet cannot leak in and make the
 * signature look better than it really is, and the signature's own markup
 * cannot disturb the app.
 */
export default function PreviewFrame({ html, width }: Props) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(180);

  // srcDoc is same-origin, so the content height is readable — without this
  // the frame keeps a fixed height and clips longer signatures. A observer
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
  }, [html, width]);

  return (
    <iframe
      ref={frameRef}
      className="preview-frame"
      title="Signature preview"
      // Scripts are pointless in a signature and unsafe to run here.
      sandbox=""
      srcDoc={renderPreviewDocument(html)}
      style={{ width: width ? `${width}px` : '100%', maxWidth: '100%', height: `${height}px` }}
      onLoad={() => {
        const body = frameRef.current?.contentDocument?.body;
        if (body) setHeight(Math.max(120, body.scrollHeight + 8));
      }}
    />
  );
}

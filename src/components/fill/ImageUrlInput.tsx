import { useEffect, useState } from 'react';
import { safeUrl } from '../../lib/render';

interface Props {
  id: string;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
}

type Status = 'idle' | 'loading' | 'ok' | 'broken';

/**
 * Image URL field with a live thumbnail.
 *
 * There is no backend, so images have to be hosted elsewhere and referenced by
 * URL. Actually loading the image here catches the common failures — a typo, a
 * private link, a host that blocks hotlinking — at the moment the URL is typed
 * rather than after the signature has gone out to a hundred people.
 */
export default function ImageUrlInput({ id, value, placeholder, onChange }: Props) {
  const [status, setStatus] = useState<Status>('idle');
  const resolved = safeUrl(value);

  useEffect(() => {
    if (!resolved) {
      setStatus(value.trim() ? 'broken' : 'idle');
      return;
    }

    let cancelled = false;
    setStatus('loading');

    const probe = new Image();
    probe.onload = () => !cancelled && setStatus('ok');
    probe.onerror = () => !cancelled && setStatus('broken');
    probe.src = resolved;

    return () => {
      cancelled = true;
    };
  }, [resolved, value]);

  const insecure = resolved?.startsWith('http://') ?? false;
  const isSvg = resolved ? /\.svgx?(\?|#|$)/i.test(resolved) : false;

  return (
    <div>
      <input
        id={id}
        type="text"
        value={value}
        placeholder={placeholder ?? 'https://…'}
        onChange={(event) => onChange(event.target.value)}
      />

      {value.trim() !== '' && (
        <div className="img-preview">
          {status === 'ok' && resolved && <img src={resolved} alt="" />}
          <span className="img-status">
            {status === 'loading' && 'Checking the image…'}
            {status === 'ok' && 'Image loads correctly.'}
            {status === 'broken' && !resolved && 'That is not a usable image URL.'}
            {status === 'broken' && resolved &&
              'Could not load that image. Check the link is public and allows hotlinking.'}
          </span>
        </div>
      )}

      {isSvg && (
        <p className="field-error">
          Outlook cannot display SVG images. Use a PNG or JPG instead.
        </p>
      )}
      {insecure && (
        <p className="field-error">
          Use an https link — many mail clients block images served over plain http.
        </p>
      )}
    </div>
  );
}

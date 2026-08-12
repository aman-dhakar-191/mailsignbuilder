import { useEffect, useState } from 'react';
import { safeUrl } from '../../lib/render';
import {
  LINKEDIN_EXPLANATION,
  githubAvatarUrl,
  gravatarUrl,
  parseGithubUsername,
  type AvatarSource,
} from '../../lib/avatars';

interface Props {
  id: string;
  value: string;
  placeholder?: string;
  /** Rendered here rather than by FieldForm, to keep it next to the input. */
  help?: string;
  onChange: (value: string) => void;
}

type Status = 'idle' | 'loading' | 'ok' | 'broken';

const SOURCES: { id: AvatarSource; label: string }[] = [
  { id: 'url', label: 'Image URL' },
  { id: 'github', label: 'GitHub' },
  { id: 'gravatar', label: 'Gravatar' },
];

/**
 * Image field with a live thumbnail and a choice of where the image comes from.
 *
 * There is no backend, so images have to be hosted elsewhere and referenced by
 * URL. Actually loading the image here catches the common failures — a typo, a
 * private link, a host that blocks hotlinking — at the moment the URL is
 * entered rather than after the signature has gone out to a hundred people.
 */
export default function ImageUrlInput({ id, value, placeholder, help, onChange }: Props) {
  const [status, setStatus] = useState<Status>('idle');
  const [source, setSource] = useState<AvatarSource>('url');
  const [handle, setHandle] = useState('');
  const [handleError, setHandleError] = useState('');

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

  const applyGithub = (input: string) => {
    setHandle(input);
    if (!input.trim()) {
      setHandleError('');
      return;
    }
    const username = parseGithubUsername(input);
    if (!username) {
      setHandleError('That does not look like a GitHub username.');
      return;
    }
    setHandleError('');
    onChange(githubAvatarUrl(username));
  };

  const applyGravatar = async (input: string) => {
    setHandle(input);
    if (!input.trim()) {
      setHandleError('');
      return;
    }
    const url = await gravatarUrl(input);
    if (!url) {
      setHandleError('Enter a full email address.');
      return;
    }
    setHandleError('');
    onChange(url);
  };

  const insecure = resolved?.startsWith('http://') ?? false;
  const isSvg = resolved ? /\.svgx?(\?|#|$)/i.test(resolved) : false;

  return (
    <div>
      <div className="seg" style={{ marginBottom: 8 }}>
        {SOURCES.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={source === option.id}
            onClick={() => {
              setSource(option.id);
              setHandleError('');
            }}
          >
            {option.label}
          </button>
        ))}
      </div>

      {source === 'url' && (
        <>
          <input
            id={id}
            type="text"
            value={value}
            placeholder={placeholder ?? 'https://…'}
            onChange={(event) => onChange(event.target.value)}
          />
          {help && <p className="field-help">{help}</p>}
        </>
      )}

      {source === 'github' && (
        <>
          <input
            id={id}
            type="text"
            value={handle}
            placeholder="username or github.com/username"
            onChange={(event) => applyGithub(event.target.value)}
          />
          <p className="field-help">
            Uses your public GitHub profile picture. It keeps working if you change your photo
            later.
          </p>
        </>
      )}

      {source === 'gravatar' && (
        <>
          <input
            id={id}
            type="email"
            value={handle}
            placeholder="you@example.com"
            onChange={(event) => void applyGravatar(event.target.value)}
          />
          <p className="field-help">
            Uses the Gravatar linked to this address. If there is no Gravatar for it, the check
            below will say the image could not be loaded.
          </p>
        </>
      )}

      {handleError && <p className="field-error">{handleError}</p>}

      {source !== 'url' && value.trim() !== '' && (
        <p className="field-help" style={{ wordBreak: 'break-all' }}>
          Using: <code>{value}</code>
        </p>
      )}

      {value.trim() !== '' && (
        <div className="img-preview">
          {status === 'ok' && resolved && <img src={resolved} alt="" />}
          <span className="img-status">
            {status === 'loading' && 'Checking the image…'}
            {status === 'ok' && 'Image loads correctly.'}
            {status === 'broken' && !resolved && 'That is not a usable image URL.'}
            {status === 'broken' &&
              resolved &&
              'Could not load that image. Check the link is public and allows hotlinking.'}
          </span>
        </div>
      )}

      {isSvg && (
        <p className="field-error">Outlook cannot display SVG images. Use a PNG or JPG instead.</p>
      )}
      {insecure && (
        <p className="field-error">
          Use an https link — many mail clients block images served over plain http.
        </p>
      )}

      <details className="instructions" style={{ marginTop: 10 }}>
        <summary>Can I use my LinkedIn photo?</summary>
        <p className="field-help">{LINKEDIN_EXPLANATION}</p>
      </details>
    </div>
  );
}

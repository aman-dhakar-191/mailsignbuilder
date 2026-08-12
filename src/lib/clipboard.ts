/**
 * Copying a signature to the clipboard.
 *
 * Pasting into Gmail's signature box or Outlook on the web needs the *rendered*
 * signature, which means putting a text/html flavour on the clipboard rather
 * than the source. Two paths, because the async Clipboard API's write() with a
 * text/html blob is not available everywhere:
 *
 *   1. navigator.clipboard.write with html + plain flavours
 *   2. a hidden contenteditable, a Selection, and execCommand('copy')
 *
 * The fallback is deprecated but still the only thing that works in some
 * browsers, and it is the difference between the app working and not.
 */

export type CopyResult = 'copied' | 'failed';

/** Copy rendered HTML, so the paste target receives formatting, not markup. */
export async function copyRichHtml(html: string, plainText: string): Promise<CopyResult> {
  if (navigator.clipboard && typeof ClipboardItem !== 'undefined') {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([plainText], { type: 'text/plain' }),
        }),
      ]);
      return 'copied';
    } catch {
      // Permission denied, or no text/html support — try the old way.
    }
  }
  return copyViaSelection(html);
}

/** Copy a plain string (used for "copy the HTML source"). */
export async function copyPlainText(text: string): Promise<CopyResult> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return 'copied';
    } catch {
      /* fall through */
    }
  }

  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.top = '-1000px';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();

  try {
    return document.execCommand('copy') ? 'copied' : 'failed';
  } catch {
    return 'failed';
  } finally {
    document.body.removeChild(area);
  }
}

function copyViaSelection(html: string): CopyResult {
  const holder = document.createElement('div');
  holder.contentEditable = 'true';
  holder.innerHTML = html;
  // Kept on-screen but invisible: browsers refuse to select display:none content.
  holder.style.position = 'fixed';
  holder.style.top = '0';
  holder.style.left = '-9999px';
  holder.style.opacity = '0';
  holder.style.pointerEvents = 'none';
  document.body.appendChild(holder);

  const selection = window.getSelection();
  const previous = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;

  try {
    const range = document.createRange();
    range.selectNodeContents(holder);
    selection?.removeAllRanges();
    selection?.addRange(range);

    return document.execCommand('copy') ? 'copied' : 'failed';
  } catch {
    return 'failed';
  } finally {
    selection?.removeAllRanges();
    // Leaving the user's own selection destroyed would be rude.
    if (previous) selection?.addRange(previous);
    document.body.removeChild(holder);
  }
}

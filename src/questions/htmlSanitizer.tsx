import DOMPurify from 'dompurify';

const SAFE_IMAGE_SRC_RE =
  /^(?:https?:\/\/|\/assets\/|\/src\/assets\/|data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$)/i;

const SAFE_LINK_HREF_RE = /^(?:https?:\/\/|mailto:|#)/i;

let hooksRegistered = false;

function ensureSanitizerHooks() {
  if (hooksRegistered || typeof window === 'undefined') return;
  hooksRegistered = true;

  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A') {
      const href = node.getAttribute('href') ?? '';
      if (!SAFE_LINK_HREF_RE.test(href.trim())) {
        node.removeAttribute('href');
      } else {
        node.setAttribute('rel', 'noopener noreferrer');
        node.setAttribute('target', '_blank');
      }
    }
    if (node.tagName === 'IMG') {
      const src = node.getAttribute('src') ?? '';
      if (!SAFE_IMAGE_SRC_RE.test(src.trim())) {
        node.remove();
      } else {
        node.setAttribute('referrerpolicy', 'no-referrer');
        node.setAttribute('loading', 'lazy');
      }
    }
  });
}

export function isSafeMediaUrl(url: string): boolean {
  return SAFE_IMAGE_SRC_RE.test(url.trim());
}

export function isSafeLinkUrl(url: string): boolean {
  return SAFE_LINK_HREF_RE.test(url.trim());
}

export function sanitizeRichHtml(rawHtml: string): string {
  if (!rawHtml) return '';
  ensureSanitizerHooks();
  return DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: [
      'p',
      'br',
      'strong',
      'b',
      'em',
      'i',
      'u',
      's',
      'del',
      'sup',
      'sub',
      'span',
      'mark',
      'blockquote',
      'ul',
      'ol',
      'li',
      'table',
      'thead',
      'tbody',
      'tfoot',
      'tr',
      'th',
      'td',
      'img',
      'a',
      'h2',
      'h3',
      'h4',
      'hr',
      'div',
    ],
    ALLOWED_ATTR: [
      'href',
      'target',
      'rel',
      'src',
      'alt',
      'title',
      'style',
      'class',
      'colspan',
      'rowspan',
      'data-color',
      'referrerpolicy',
      'loading',
    ],
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'input', 'svg', 'math', 'style'],
    FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus'],
  });
}

export function stripHtmlToPlainText(input: string): string {
  if (!input) return '';
  if (!/<[a-z][\s\S]*>/i.test(input)) {
    return input.normalize('NFC').replace(/\s+/g, ' ').trim();
  }
  if (typeof document !== 'undefined') {
    const tmp = document.createElement('div');
    tmp.innerHTML = sanitizeRichHtml(input);
    return (tmp.textContent ?? tmp.innerText ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
  }
  return input
    .replace(/<[^>]+>/g, ' ')
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim();
}

export function plainTextToHtml(text: string): string {
  if (!text) return '<p></p>';
  if (/<(?:p|div|table|ul|ol|blockquote|h[1-6])\b/i.test(text)) {
    return sanitizeRichHtml(text);
  }
  const escaped = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  return escaped
    .split(/\r?\n/)
    .map((line) => `<p>${line || '<br>'}</p>`)
    .join('');
}

export function SafeRichHtml({
  html,
  fallbackText,
  className = '',
}: {
  html?: string;
  fallbackText?: string;
  className?: string;
}) {
  if (!html) {
    return <span className={className}>{fallbackText ?? ''}</span>;
  }
  const clean = sanitizeRichHtml(html);
  return (
    <div
      className={`rich-history-content ${className}`}
      dangerouslySetInnerHTML={{ __html: clean }}
    />
  );
}

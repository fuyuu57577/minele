import { applyFormat } from '@/utils/format';

const SKIP_ATTRS = new Set(['class', 'id', 'style', 'src', 'srcset']);
const VOID_ELEMENTS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

function getMinimalHtml(element: Element, depth = 0): string {
  const tagName = element.tagName.toLowerCase();

  const attrs = Array.from(element.attributes)
    .filter(attr => {
      const name = attr.name.toLowerCase();
      return (
        !SKIP_ATTRS.has(name) &&
        !name.startsWith('data-') &&
        !name.startsWith('aria-') &&
        !name.startsWith('on')
      );
    })
    .map(attr => `${attr.name}="${attr.value}"`)
    .join(' ');

  const openTag = attrs ? `<${tagName} ${attrs}>` : `<${tagName}>`;

  if (VOID_ELEMENTS.has(tagName)) return openTag;

  const closeTag = `</${tagName}>`;

  if (element.children.length === 0) {
    const text = (element.textContent ?? '').trim();
    return `${openTag}${text}${closeTag}`;
  }

  const indent = '  '.repeat(depth + 1);
  const children = Array.from(element.children)
    .map(child => indent + getMinimalHtml(child, depth + 1))
    .join('\n');

  return `${openTag}\n${children}\n${'  '.repeat(depth)}${closeTag}`;
}

let isPicking = false;
let overlay: HTMLDivElement | null = null;
let cursorStyle: HTMLStyleElement | null = null;

function showOverlay(el: Element) {
  if (!overlay) return;
  const rect = el.getBoundingClientRect();
  overlay.style.top = `${rect.top + window.scrollY}px`;
  overlay.style.left = `${rect.left + window.scrollX}px`;
  overlay.style.width = `${rect.width}px`;
  overlay.style.height = `${rect.height}px`;
  overlay.style.display = 'block';
}

// Structural-only table wrappers that users rarely want to select individually.
// Hovering these resolves to the parent <table>; tr/td/th remain directly selectable.
const TABLE_WRAPPERS = new Set(['tbody', 'thead', 'tfoot', 'colgroup', 'col', 'caption']);

function resolveTarget(el: Element): Element {
  if (TABLE_WRAPPERS.has(el.tagName.toLowerCase())) {
    return el.closest('table') ?? el;
  }
  return el;
}

function onMouseOver(e: MouseEvent) {
  showOverlay(resolveTarget(e.target as Element));
}

function onClickPick(e: MouseEvent) {
  e.preventDefault();
  e.stopPropagation();
  const html = getMinimalHtml(resolveTarget(e.target as Element));
  stopPicking();
  applyFormat(html).then(out => navigator.clipboard.writeText(out)).catch(() => {});
  browser.storage.local.set({ pickedHtml: html });
  browser.runtime.sendMessage({ type: 'elementPicked' });
}

function onKeyDown(e: KeyboardEvent) {
  if (e.key === 'Escape') stopPicking();
}

function startPicking() {
  if (isPicking) return;
  isPicking = true;

  overlay = document.createElement('div');
  overlay.style.cssText = [
    'position: absolute',
    'pointer-events: none',
    'border: 2px solid #4f9cf9',
    'background: rgba(79,156,249,0.15)',
    'z-index: 2147483647',
    'display: none',
    'box-sizing: border-box',
  ].join(';');
  document.documentElement.appendChild(overlay);

  cursorStyle = document.createElement('style');
  cursorStyle.textContent = '* { cursor: crosshair !important; }';
  document.head.appendChild(cursorStyle);

  document.addEventListener('mouseover', onMouseOver, true);
  document.addEventListener('click', onClickPick, true);
  document.addEventListener('keydown', onKeyDown, true);
}

function stopPicking() {
  isPicking = false;
  document.removeEventListener('mouseover', onMouseOver, true);
  document.removeEventListener('click', onClickPick, true);
  document.removeEventListener('keydown', onKeyDown, true);
  overlay?.remove();
  overlay = null;
  cursorStyle?.remove();
  cursorStyle = null;
}

export default defineContentScript({
  matches: ['<all_urls>'],
  main() {
    browser.runtime.onMessage.addListener((message: { type: string }) => {
      if (message.type === 'startPicking') startPicking();
      else if (message.type === 'stopPicking') stopPicking();
    });
  },
});

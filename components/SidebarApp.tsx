import { useState, useEffect } from 'react';
import '@/components/SidebarApp.css';
import { applyFormat } from '@/utils/format';

// Syntax-highlight generated minimal HTML.
// Works by extracting tags as placeholders, escaping remaining text, then restoring.
function highlightHtml(html: string): string {
  const slots: string[] = [];

  let s = html.replace(/<(\/?)(\w[\w-]*)([^>]*)>/g, (_, slash, tag, attrs) => {
    const hAttrs = attrs.replace(
      /([\w-]+)="([^"]*)"/g,
      ` <span class="hl-a">$1</span>=<span class="hl-v">"$2"</span>`,
    );
    const h = `<span class="hl-p">&lt;${slash}</span><span class="hl-t">${tag}</span>${hAttrs}<span class="hl-p">&gt;</span>`;
    const id = slots.length;
    slots.push(h);
    return `\x00${id}\x00`;
  });

  // Escape remaining text content
  s = s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // Restore highlighted tags
  s = s.replace(/\x00(\d+)\x00/g, (_, id) => slots[+id]);

  return s;
}

function HtmlLine({ raw, highlighted }: { raw: string; highlighted: string }) {
  const [done, setDone] = useState(false);

  function copy() {
    navigator.clipboard.writeText(raw.trim()).then(() => {
      setDone(true);
      setTimeout(() => setDone(false), 1000);
    });
  }

  return (
    <div className="hl-line">
      <span
        className="hl-line-content"
        dangerouslySetInnerHTML={{ __html: highlighted || '&nbsp;' }}
      />
      <button
        className={`hl-copy-btn${done ? ' done' : ''}`}
        onClick={copy}
        title="この行をコピー"
      >
        {done ? '✓' : '⎘'}
      </button>
    </div>
  );
}

export function SidebarApp() {
  const [html, setHtml] = useState<string | null>(null);
  const [allCopied, setAllCopied] = useState(false);

  useEffect(() => {
    browser.storage.local.get('pickedHtml').then((res) => {
      if (res.pickedHtml) setHtml(res.pickedHtml as string);
    });

    // Real-time update when content script picks a new element
    const onChange = (
      changes: Record<string, browser.storage.StorageChange>,
      area: string,
    ) => {
      if (area === 'local' && 'pickedHtml' in changes) {
        setHtml(changes.pickedHtml.newValue ?? null);
      }
    };
    browser.storage.onChanged.addListener(onChange);
    // action は Firefox MV2 では browserAction にマップされるが念のため省略可能にする
    browser.action?.setBadgeText?.({ text: '' }).catch?.(() => {});

    return () => browser.storage.onChanged.removeListener(onChange);
  }, []);

  async function startPicking() {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (tab.id != null) {
      await browser.tabs.sendMessage(tab.id, { type: 'startPicking' });
    }
  }

  async function copyAll() {
    if (!html) return;
    const out = await applyFormat(html);
    navigator.clipboard.writeText(out).then(() => {
      setAllCopied(true);
      setTimeout(() => setAllCopied(false), 1500);
    });
  }

  async function clear() {
    await browser.storage.local.remove('pickedHtml');
    setHtml(null);
  }

  const rawLines = html?.split('\n') ?? [];
  const hlLines = html ? highlightHtml(html).split('\n') : [];

  return (
    <div className="sidebar-app">
      <header className="sb-header">
        <span className="sb-title">MinEle</span>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            className="btn-icon"
            onClick={() => browser.runtime.openOptionsPage()}
            title="設定"
          >
            ⚙
          </button>
          <button className="btn-pick" onClick={startPicking}>
            要素を選択
          </button>
        </div>
      </header>

      {html ? (
        <div className="sb-result">
          <div className="sb-actions">
            <button onClick={copyAll}>{allCopied ? 'コピー済み ✓' : '全体をコピー'}</button>
            <button className="btn-clear" onClick={clear}>
              クリア
            </button>
          </div>
          <div className="html-display">
            {rawLines.map((raw, i) => (
              <HtmlLine key={i} raw={raw} highlighted={hlLines[i] ?? ''} />
            ))}
          </div>
        </div>
      ) : (
        <p className="sb-hint">「要素を選択」を押してページの要素をクリックしてください</p>
      )}
    </div>
  );
}

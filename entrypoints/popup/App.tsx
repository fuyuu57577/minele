import { useState, useEffect } from 'react';
import './App.css';
import { applyFormat } from '@/utils/format';

function App() {
  const [html, setHtml] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [hasSidePanel, setHasSidePanel] = useState(false);

  useEffect(() => {
    browser.storage.local.get('pickedHtml').then((res) => {
      if (res.pickedHtml) setHtml(res.pickedHtml as string);
    });
    browser.action.setBadgeText({ text: '' });
    // Check if Chrome sidePanel API is available
    setHasSidePanel(typeof chrome !== 'undefined' && !!chrome.sidePanel);
  }, []);

  async function startPicking() {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (tab.id != null) {
      await browser.tabs.sendMessage(tab.id, { type: 'startPicking' });
      window.close();
    }
  }

  async function openSidebar() {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (tab.id != null && typeof chrome !== 'undefined' && chrome.sidePanel) {
      await chrome.sidePanel.open({ tabId: tab.id });
      window.close();
    }
  }

  async function copy() {
    if (!html) return;
    const out = await applyFormat(html);
    navigator.clipboard.writeText(out).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  async function clear() {
    await browser.storage.local.remove('pickedHtml');
    setHtml(null);
  }

  return (
    <div className="app">
      <header>
        <span className="title">MinEle</span>
        <div className="header-btns">
          <button
            className="btn-icon"
            onClick={() => browser.runtime.openOptionsPage()}
            title="設定"
          >
            ⚙
          </button>
          {hasSidePanel && (
            <button className="btn-icon" onClick={openSidebar} title="サイドバーで開く">
              ⇥
            </button>
          )}
          <button className="btn-pick" onClick={startPicking}>
            要素を選択
          </button>
        </div>
      </header>

      {html ? (
        <div className="result">
          <pre>{html}</pre>
          <div className="actions">
            <button onClick={copy}>{copied ? 'コピー済み ✓' : 'コピー'}</button>
            <button className="btn-clear" onClick={clear}>
              クリア
            </button>
          </div>
        </div>
      ) : (
        <p className="hint">「要素を選択」を押してページの要素をクリックしてください</p>
      )}
    </div>
  );
}

export default App;

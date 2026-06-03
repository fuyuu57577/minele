import { useState, useEffect } from 'react';
import { FORMAT_KEY, PLACEHOLDER, DEFAULT_FORMAT } from '@/utils/format';
import './App.css';

const SAMPLE_HTML = `<form action="/search" method="get">
  <input type="text" name="q">
  <button type="submit">検索</button>
</form>`;

export default function App() {
  const [format, setFormat] = useState(DEFAULT_FORMAT);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    browser.storage.local.get(FORMAT_KEY).then((res) => {
      if (res[FORMAT_KEY]) setFormat(res[FORMAT_KEY] as string);
    });
  }, []);

  const preview = format.includes(PLACEHOLDER)
    ? format.replace(PLACEHOLDER, SAMPLE_HTML)
    : format;

  async function save() {
    await browser.storage.local.set({ [FORMAT_KEY]: format });
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  function reset() {
    setFormat(DEFAULT_FORMAT);
  }

  return (
    <div className="options">
      <header className="opt-header">
        <span className="opt-title">MinEle</span>
        <span className="opt-sub">設定</span>
      </header>

      <main className="opt-main">
        <section className="opt-section">
          <h2>コピーフォーマット</h2>
          <p className="opt-desc">
            <code>{PLACEHOLDER}</code> の部分が取得した HTML に置き換えられます。
          </p>
          <textarea
            className="opt-textarea"
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            rows={6}
            spellCheck={false}
          />
          <div className="opt-actions">
            <button className="btn-reset" onClick={reset}>
              デフォルトに戻す
            </button>
            <button className="btn-save" onClick={save}>
              {saved ? '保存済み ✓' : '保存'}
            </button>
          </div>
        </section>

        <section className="opt-section">
          <h2>プレビュー</h2>
          <p className="opt-desc">サンプル HTML を使った出力結果:</p>
          <pre className="opt-preview">{preview}</pre>
        </section>
      </main>
    </div>
  );
}

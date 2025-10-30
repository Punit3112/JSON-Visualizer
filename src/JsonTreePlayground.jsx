import React, { useEffect, useState, useMemo } from 'react';
import JsonTreeFlow from './JsonTreeFlow';

const sample = {
  user: {
    id: 42,
    name: 'Ada Lovelace',
    skills: ['math', 'poetry', 'programming'],
    profile: { active: true, rating: 4.9, tags: ['pioneer', 'legend'] },
  },
  meta: { createdAt: '1843-01-01', source: null },
};

export default function JsonTreePlayground() {
  const [text, setText] = useState(() => JSON.stringify(sample, null, 2));
  const [data, setData] = useState(sample);
  const [error, setError] = useState('');

  const [theme, setTheme] = useState('light'); // 'light' | 'dark'
  const [orientation, setOrientation] = useState('vertical'); // 'vertical' | 'horizontal'

  // Parse input with a little debounce
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const parsed = JSON.parse(text);
        setData(parsed);
        setError('');
      } catch (e) {
        setError(e.message || 'Invalid JSON');
      }
    }, 300);
    return () => clearTimeout(id);
  }, [text]);

  const format = () => {
    try {
      const pretty = JSON.stringify(JSON.parse(text), null, 2);
      setText(pretty);
      setError('');
    } catch {
      // ignore; stays invalid
    }
  };

  const ui = useMemo(
    () =>
      theme === 'dark'
        ? {
            bg: '#0b1220',
            panel: '#0f172a',
            border: '#1f2937',
            text: '#e5e7eb',
            inputBg: '#0b1220',
            inputBorder: '#334155',
          }
        : {
            bg: '#f7f7f8',
            panel: '#ffffff',
            border: '#e5e7eb',
            text: '#111827',
            inputBg: '#ffffff',
            inputBorder: '#cccccc',
          },
    [theme]
  );

  return (
    <div
      style={{
        display: 'flex',
        gap: 12,
        height: '100vh',
        padding: 12,
        boxSizing: 'border-box',
        background: ui.bg,
        color: ui.text,
      }}
    >
      <div
        style={{
          flex: '0 0 40%',
          display: 'flex',
          flexDirection: 'column',
          minWidth: 280,
          background: ui.panel,
          border: `1px solid ${ui.border}`,
          borderRadius: 10,
          padding: 12,
          boxSizing: 'border-box',
        }}
      >
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8, justifyContent: 'space-between' }}>
          <label style={{ fontWeight: 600 }}>JSON input</label>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
              <input
                type="checkbox"
                checked={theme === 'dark'}
                onChange={(e) => setTheme(e.target.checked ? 'dark' : 'light')}
              />
              Dark
            </label>

            <select
              value={orientation}
              onChange={(e) => setOrientation(e.target.value)}
              style={{
                background: ui.panel,
                color: ui.text,
                border: `1px solid ${ui.border}`,
                borderRadius: 6,
                padding: '4px 6px',
                fontSize: 13,
              }}
            >
              <option value="vertical">Vertical</option>
              <option value="horizontal">Horizontal</option>
            </select>
          </div>
        </div>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          spellCheck={false}
          placeholder="Paste JSON here"
          style={{
            flex: 1,
            width: '100%',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
            fontSize: 13,
            lineHeight: 1.5,
            borderRadius: 8,
            padding: 12,
            background: ui.inputBg,
            color: ui.text,
            border: `1px solid ${ui.inputBorder}`,
            outline: error ? '2px solid #E74C3C' : 'none',
            resize: 'none',
          }}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') format();
          }}
        />

        <div style={{ marginTop: 8, display: 'flex', gap: 8, alignItems: 'center' }}>
          <button onClick={format} style={{ padding: '6px 10px', borderRadius: 6 }}>
            Format JSON
          </button>
          {error ? (
            <span style={{ color: '#E74C3C', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              Invalid JSON: {error}
            </span>
          ) : (
            <span style={{ color: '#2D9CDB' }}> </span>
          )}
        </div>
      </div>

      <div
        style={{
          flex: 1,
          minWidth: 0,
          border: `1px solid ${ui.border}`,
          borderRadius: 10,
          overflow: 'hidden',
          background: theme === 'dark' ? '#0f141b' : '#ffffff',
        }}
      >
        <JsonTreeFlow
          data={data}
          height="100%"
          theme={theme}
          orientation={orientation}
        />
      </div>
    </div>
  );
}
'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Database, SqlJsStatic } from 'sql.js';
import { CATEGORIES, QUESTIONS, SCHEMAS, type Question } from '@/lib/questions';
import { SETUP_SQL } from '@/lib/setup-sql';
import { EXPLANATIONS } from '@/lib/explanations';

type ResultSet = { columns: string[]; values: any[][] };
type StatusKind = 'idle' | 'ok' | 'err' | 'success';
type ResultDisplay =
  | { kind: 'empty'; text: string }
  | { kind: 'error'; error: string }
  | { kind: 'norows' }
  | { kind: 'table'; result: ResultSet };

const SOLVED_KEY = 'sql_archive_solved';

function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function tablesUsed(q: Question): string[] {
  if (q.tables && q.tables.length) return q.tables;
  const sol = q.sol.toLowerCase();
  return Object.keys(SCHEMAS).filter((t) => sol.includes(t.toLowerCase()));
}

function compareResults(a: ResultSet | undefined, b: ResultSet | undefined, orderMatters: boolean) {
  if (!a || !b) return false;
  if (a.values.length !== b.values.length) return false;
  if (a.columns.length !== b.columns.length) return false;
  const norm = (v: any) =>
    v === null ? '\u0000NULL' : typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : String(v).trim();
  const A = a.values.map((r) => r.map(norm));
  const B = b.values.map((r) => r.map(norm));
  if (orderMatters) return JSON.stringify(A) === JSON.stringify(B);
  const sA = A.map((r) => JSON.stringify(r)).sort();
  const sB = B.map((r) => JSON.stringify(r)).sort();
  return JSON.stringify(sA) === JSON.stringify(sB);
}

export default function SqlArchive() {
  const sqlLibRef = useRef<SqlJsStatic | null>(null);
  const dbRef = useRef<Database | null>(null);
  const editorRef = useRef<HTMLTextAreaElement | null>(null);

  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [currentQ, setCurrentQ] = useState(0);
  const [solved, setSolved] = useState<Set<number>>(new Set());
  const [search, setSearch] = useState('');
  const [showSolution, setShowSolution] = useState(false);
  const [editorValue, setEditorValue] = useState('');
  const [status, setStatus] = useState<{ kind: StatusKind; text: string }>({
    kind: 'idle',
    text: '— Ready —',
  });
  const [rowCount, setRowCount] = useState('');
  const [resultDisplay, setResultDisplay] = useState<ResultDisplay>({
    kind: 'empty',
    text: 'Run a query to see results',
  });
  const [schemaTables, setSchemaTables] = useState<{ name: string; cols: string[]; rows: any[][] }[]>([]);
  const [collapsedTables, setCollapsedTables] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const q = QUESTIONS[currentQ];

  const rebuildDB = useCallback(() => {
    if (!sqlLibRef.current) return null;
    if (dbRef.current) dbRef.current.close();
    const db = new sqlLibRef.current.Database();
    db.exec(SETUP_SQL);
    dbRef.current = db;
    return db;
  }, []);

  const runQuery = useCallback(
    (sql: string): { ok: true; result: ResultSet[] } | { ok: false; error: string } => {
      const db = rebuildDB();
      if (!db) return { ok: false, error: 'Database not initialized' };
      try {
        const res = db.exec(sql) as ResultSet[];
        return { ok: true, result: res };
      } catch (e: any) {
        return { ok: false, error: e?.message || String(e) };
      }
    },
    [rebuildDB]
  );

  // ── Initialize sql.js ──────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const initSqlJs = (await import('sql.js')).default;
        const SQL = await initSqlJs({
          locateFile: (file: string) => `/${file}`,
        });
        if (cancelled) return;
        sqlLibRef.current = SQL;
        // Restore saved progress
        try {
          const stored = JSON.parse(localStorage.getItem(SOLVED_KEY) || '[]') as number[];
          setSolved(new Set(stored));
        } catch {
          /* ignore */
        }
        setReady(true);
      } catch (e: any) {
        if (!cancelled) setLoadError(e?.message || 'Failed to load SQL engine.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // ── Load question whenever currentQ changes (or after ready) ──────
  useEffect(() => {
    if (!ready) return;
    const db = rebuildDB();
    if (!db) return;

    // Build the schema/data tables for the question
    const tables = tablesUsed(q);
    const next: { name: string; cols: string[]; rows: any[][] }[] = [];
    for (const t of tables) {
      try {
        const res = db.exec('SELECT * FROM ' + t) as ResultSet[];
        if (res.length) next.push({ name: t, cols: res[0].columns, rows: res[0].values });
      } catch {
        /* ignore missing tables */
      }
    }
    setSchemaTables(next);

    // Reset editor + result state
    setShowSolution(false);
    setEditorValue('-- Question #' + String(q.id).padStart(3, '0') + '\n');
    setStatus({ kind: 'idle', text: '— Ready —' });
    setRowCount('');
    setResultDisplay({ kind: 'empty', text: 'Run a query to see results' });
    setCollapsedTables(new Set());

    // Focus editor
    setTimeout(() => editorRef.current?.focus(), 0);
  }, [ready, currentQ, q, rebuildDB]);

  // ── Persist solved set ─────────────────────────────────────────────
  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(SOLVED_KEY, JSON.stringify([...solved]));
  }, [solved, ready]);

  // ── Toast auto-hide ────────────────────────────────────────────────
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  // ── Keyboard shortcuts ─────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        onRun();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'ArrowLeft') {
        e.preventDefault();
        if (currentQ > 0) setCurrentQ(currentQ - 1);
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'ArrowRight') {
        e.preventDefault();
        if (currentQ < QUESTIONS.length - 1) setCurrentQ(currentQ + 1);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQ, editorValue, q]);

  // ── Actions ────────────────────────────────────────────────────────
  const onRun = useCallback(() => {
    const sql = editorValue.trim();
    if (!sql) {
      setStatus({ kind: 'err', text: '— No query to run —' });
      setRowCount('');
      return;
    }
    const res = runQuery(sql);
    if (!res.ok) {
      setStatus({ kind: 'err', text: 'Error' });
      setRowCount('');
      setResultDisplay({ kind: 'error', error: res.error });
      return;
    }
    if (res.result.length === 0) {
      setStatus({ kind: 'ok', text: 'Executed (no result set)' });
      setRowCount('0 rows');
      setResultDisplay({ kind: 'norows' });
      return;
    }
    const r0 = res.result[0];
    setStatus({ kind: 'ok', text: `${r0.values.length} row(s) · ${r0.columns.length} column(s)` });
    setRowCount(`${r0.values.length} ${r0.values.length === 1 ? 'row' : 'rows'} · ${r0.columns.length} ${r0.columns.length === 1 ? 'col' : 'cols'}`);
    setResultDisplay({ kind: 'table', result: r0 });
  }, [editorValue, runQuery]);

  const onVerify = useCallback(() => {
    const sql = editorValue.trim();
    if (!sql) {
      setToast({ msg: 'Please write a query first', type: 'error' });
      return;
    }
    const userRes = runQuery(sql);
    if (!userRes.ok) {
      setStatus({ kind: 'err', text: 'Error' });
      setRowCount('');
      setResultDisplay({ kind: 'error', error: userRes.error });
      setToast({ msg: 'Query has an error — fix it and try again', type: 'error' });
      return;
    }
    if (userRes.result.length === 0) {
      setStatus({ kind: 'err', text: 'Your query returned no result set' });
      setRowCount('0 rows');
      setToast({ msg: 'Query did not return rows', type: 'error' });
      return;
    }
    const expectedRes = runQuery(q.sol);
    if (!expectedRes.ok) {
      setStatus({ kind: 'err', text: 'Internal error verifying answer' });
      return;
    }
    const ur = userRes.result[0];
    const er = expectedRes.result[0];
    const correct = compareResults(ur, er, q.ord);
    setResultDisplay({ kind: 'table', result: ur });
    setRowCount(`${ur.values.length} ${ur.values.length === 1 ? 'row' : 'rows'} · ${ur.columns.length} ${ur.columns.length === 1 ? 'col' : 'cols'}`);
    if (correct) {
      setStatus({ kind: 'success', text: '✓ Correct! ' + ur.values.length + ' row(s) match expected.' });
      if (!solved.has(q.id)) {
        const next = new Set(solved);
        next.add(q.id);
        setSolved(next);
      }
      setToast({ msg: '✓ Correct answer!', type: 'success' });
    } else {
      setStatus({
        kind: 'err',
        text: `✗ Not correct — your query: ${ur.values.length} row(s), expected: ${er.values.length} row(s)`,
      });
      setToast({ msg: "✗ Answer doesn't match expected", type: 'error' });
    }
  }, [editorValue, q, runQuery, solved]);

  const onReset = useCallback(() => {
    setEditorValue('-- Question #' + String(q.id).padStart(3, '0') + '\n');
    setStatus({ kind: 'idle', text: '— Ready —' });
    setRowCount('');
    setResultDisplay({ kind: 'empty', text: 'Run a query to see results' });
  }, [q]);

  // ── Filtered question list ─────────────────────────────────────────
  const filteredByCat = useMemo(() => {
    const term = search.trim().toLowerCase();
    const grouped: Record<string, Question[]> = {};
    Object.keys(CATEGORIES).forEach((c) => (grouped[c] = []));
    for (const it of QUESTIONS) {
      if (term && !it.title.toLowerCase().includes(term) && !String(it.id).includes(term)) continue;
      grouped[it.cat]?.push(it);
    }
    return grouped;
  }, [search]);

  const total = QUESTIONS.length;
  const solvedCount = solved.size;
  const progressPct = (solvedCount / total) * 100;

  const editorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = e.currentTarget;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const newVal = editorValue.slice(0, start) + '  ' + editorValue.slice(end);
      setEditorValue(newVal);
      requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = start + 2;
      });
    }
  };

  if (loadError) {
    return (
      <div
        style={{
          color: '#d06a5a',
          fontFamily: 'JetBrains Mono, monospace',
          padding: 20,
          textAlign: 'center',
          height: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#1a1612',
        }}
      >
        Failed to load SQL engine. Check your internet connection and refresh.
      </div>
    );
  }

  if (!ready) {
    return (
      <div
        style={{
          color: '#a89878',
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: 12,
          letterSpacing: '0.2em',
          textTransform: 'uppercase',
          padding: 20,
          height: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#1a1612',
        }}
      >
        Loading SQL engine…
      </div>
    );
  }

  return (
    <>
      <div className="app">
        {/* ───── Sidebar ─────────────────────────────── */}
        <aside className="sidebar">
          <div className="brand">
            <h1>
              <em>The</em> <span>SQL</span> <em>Archive</em>
            </h1>
            <p>200 Questions · In-browser SQLite</p>
          </div>
          <div className="progress-bar">
            <div className="progress-track">
              <div className="progress-fill" style={{ width: progressPct + '%' }} />
            </div>
            <div className="progress-text">
              {solvedCount}/{total}
            </div>
          </div>
          <div className="search-wrap">
            <input
              type="text"
              placeholder="Search questions…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              spellCheck={false}
            />
          </div>
          <div className="q-list">
            {Object.keys(CATEGORIES).map((cat) => {
              const items = filteredByCat[cat] || [];
              if (!items.length) return null;
              const catSolved = items.filter((i) => solved.has(i.id)).length;
              return (
                <div key={cat}>
                  <div className="cat-header">
                    <span>{CATEGORIES[cat]}</span>
                    <span className="cat-count">
                      {catSolved}/{items.length}
                    </span>
                  </div>
                  {items.map((it) => {
                    const idx = QUESTIONS.indexOf(it);
                    const isActive = idx === currentQ;
                    const isSolved = solved.has(it.id);
                    return (
                      <div
                        key={it.id}
                        className={`q-item${isActive ? ' active' : ''}${isSolved ? ' solved' : ''}`}
                        onClick={() => setCurrentQ(idx)}
                      >
                        <span className="num">{String(it.id).padStart(3, '0')}</span>
                        <span className="title">{it.title}</span>
                        <span className={`diff ${it.diff}`} />
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </aside>

        {/* ───── Main ────────────────────────────────── */}
        <main className="main">
          <div className="topbar">
            <div className="q-meta">
              <span>#{String(q.id).padStart(3, '0')}</span> · <span className="cat-tag">{CATEGORIES[q.cat]}</span>
            </div>
            <div className="q-title">{q.title}</div>
            <div style={{ flex: 1 }} />
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className="nav-btn"
                title="Previous"
                disabled={currentQ === 0}
                onClick={() => setCurrentQ(currentQ - 1)}
              >
                ←
              </button>
              <button
                className="nav-btn"
                title="Next"
                disabled={currentQ === QUESTIONS.length - 1}
                onClick={() => setCurrentQ(currentQ + 1)}
              >
                →
              </button>
            </div>
            <div className={`diff-badge ${q.diff}`}>{q.diff}</div>
          </div>

          <div className="workspace">
            {/* ───── Left pane ─────────────────────── */}
            <div className="left-pane">
              <div className="pane-section">
                <div className="section-label">Question</div>
                <div className="q-description" dangerouslySetInnerHTML={{ __html: q.desc }} />
              </div>
              <div className="pane-section scroll">
                <div className="section-label">
                  Tables &amp; Data
                  <button className="toggle-btn" onClick={() => setShowSolution((v) => !v)}>
                    {showSolution ? 'Hide Solution' : 'Show Solution'}
                  </button>
                </div>
                <div>
                  {schemaTables.length === 0 ? (
                    <div
                      style={{
                        color: 'var(--text-3)',
                        fontFamily: 'JetBrains Mono,monospace',
                        fontSize: 12,
                      }}
                    >
                      — no tables detected —
                    </div>
                  ) : (
                    schemaTables.map((t) => {
                      const isCollapsed = collapsedTables.has(t.name);
                      return (
                        <div className="data-table-wrap" key={t.name}>
                          <div
                            className={`data-table-head${isCollapsed ? ' collapsed' : ''}`}
                            onClick={() => {
                              setCollapsedTables((prev) => {
                                const next = new Set(prev);
                                if (next.has(t.name)) next.delete(t.name);
                                else next.add(t.name);
                                return next;
                              });
                            }}
                          >
                            <span>
                              <span className="tname">{t.name}</span>
                            </span>
                            <span>
                              <span className="rcount">
                                {t.rows.length} {t.rows.length === 1 ? 'row' : 'rows'}
                              </span>
                              <span className="arrow">▾</span>
                            </span>
                          </div>
                          {!isCollapsed && (
                            <div className="data-table-scroll">
                              <table className="data-table">
                                <thead>
                                  <tr>
                                    {t.cols.map((c) => (
                                      <th key={c}>{c}</th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody>
                                  {t.rows.map((row, i) => (
                                    <tr key={i}>
                                      {row.map((v, j) =>
                                        v === null ? (
                                          <td key={j} className="null-val">
                                            NULL
                                          </td>
                                        ) : (
                                          <td key={j}>{String(v)}</td>
                                        )
                                      )}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
                {showSolution && (
                  <>
                    <div className="solution-box" style={{ marginTop: 14 }}>
                      {q.sol}
                    </div>
                    {EXPLANATIONS[q.id] && (
                      <div className="answer-box" style={{ marginTop: 10 }}>
                        <div className="answer-label">Answer — how it works</div>
                        <div
                          className="answer-text"
                          dangerouslySetInnerHTML={{ __html: EXPLANATIONS[q.id] }}
                        />
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* ───── Right pane ────────────────────── */}
            <div className="right-pane">
              <div className="editor-wrap">
                <div className="editor-toolbar">
                  <span className="label">SQL Editor</span>
                  <button className="btn" onClick={onReset}>
                    Reset
                  </button>
                  <button className="btn btn-primary" onClick={onRun}>
                    Run ▶
                  </button>
                  <button className="btn btn-success" onClick={onVerify}>
                    Verify ✓
                  </button>
                </div>
                <textarea
                  ref={editorRef}
                  id="editor"
                  placeholder="-- Write your SQL query here&#10;SELECT * FROM employees;"
                  spellCheck={false}
                  value={editorValue}
                  onChange={(e) => setEditorValue(e.target.value)}
                  onKeyDown={editorKeyDown}
                />
              </div>
              <div className="results-wrap">
                <div className="results-header">
                  <span>Result</span>
                  <span className="row-count">{rowCount}</span>
                </div>
                <div className={`status-bar ${status.kind}`}>{status.text}</div>
                <div id="resultsArea">
                  {resultDisplay.kind === 'empty' && <div className="empty-state">{resultDisplay.text}</div>}
                  {resultDisplay.kind === 'norows' && (
                    <div className="empty-state">Query executed — no rows returned</div>
                  )}
                  {resultDisplay.kind === 'error' && (
                    <div
                      className="error-msg"
                      dangerouslySetInnerHTML={{ __html: escapeHtml(resultDisplay.error) }}
                    />
                  )}
                  {resultDisplay.kind === 'table' && (
                    <table className="results-table">
                      <thead>
                        <tr>
                          {resultDisplay.result.columns.map((c) => (
                            <th key={c}>{c}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {resultDisplay.result.values.map((row, i) => (
                          <tr key={i}>
                            {row.map((v, j) =>
                              v === null ? (
                                <td key={j} className="null-val">
                                  NULL
                                </td>
                              ) : (
                                <td key={j}>{String(v)}</td>
                              )
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {toast && <div className={`toast ${toast.type} show`}>{toast.msg}</div>}
    </>
  );
}

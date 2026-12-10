import { type ChangeEvent, type KeyboardEvent, useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { CodePrompt } from './CodePrompt';
import { Keyboard } from './Keyboard';
import { cppSections, cppTemplates } from './cpp';
import { lessons, speedText } from './lessons';
import { type HistoryEntry, loadHistory, saveResult } from './storage';
import {
  type KeyStats, type Mode, type Run, PASS_ACCURACY, TEST_SECONDS, accuracy, createReview,
  createRun, erase, lessonPassed, remainingSeconds, speed, typeCharacter, weakestKeys,
} from './training';
import styles from './trainer.module.css';

const nav = [
  ['lesson', '指法练习'],
  ['code', 'C++ 模板'],
  ['review', '错键复练'],
  ['test', '速度测试'],
  ['history', '练习记录'],
] as const;

const dateFormat = new Intl.DateTimeFormat('zh-CN', {
  month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit',
});
const INDENT_WIDTH = 4;

function Prompt({ text, typed }: { text: string; typed: string }) {
  let offset = 0;
  const words = text.match(/\S+\s*/g) ?? [];
  const activeWord = words.findIndex(word => {
    offset += word.length;
    return typed.length < offset;
  });
  const page = Math.floor((activeWord === -1 ? Math.max(0, words.length - 1) : activeWord) / 12) * 12;
  let position = words.slice(0, page).reduce((length, word) => length + word.length, 0);
  const visibleWords = words.slice(page, page + 12);
  return (
    <>
    <span id="practice-copy" className={styles.srOnly}>{visibleWords.join('').trim()}</span>
    <div className={styles.prompt} data-prompt={text} aria-hidden="true">
      {visibleWords.map(word => {
        const start = position;
        position += word.length;
        return (
          <span className={styles.word} key={start}>
            {[...word].map((character, index) => {
              const cursor = start + index;
              const actual = typed[cursor];
              const status = actual ? (actual === character ? 'correct' : 'error') : 'pending';
              return <span key={cursor} data-status={status} data-cursor={cursor === typed.length}>{character}</span>;
            })}
          </span>
        );
      })}
    </div>
    </>
  );
}

function App() {
  const [view, setView] = useState<Mode | 'history'>('lesson');
  const [lesson, setLesson] = useState(0);
  const [template, setTemplate] = useState(cppTemplates[0]);
  const [run, setRun] = useState(createRun);
  const [clock, setClock] = useState(0);
  const [result, setResult] = useState<HistoryEntry>();
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [storageError, setStorageError] = useState(false);
  const [showKeyboard, setShowKeyboard] = useState(true);
  const [showCodeKeyboard, setShowCodeKeyboard] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pressed, setPressed] = useState('');
  const [review, setReview] = useState(() => createReview({}));
  const input = useRef<HTMLTextAreaElement>(null);
  const keyboardToggle = useRef<HTMLButtonElement>(null);
  const composing = useRef(false);
  const finished = useRef(false);
  const [session, setSession] = useState(0);

  const passed = new Set(history.filter(entry => entry.passed).map(entry => entry.lesson));
  let unlocked = 0;
  while (unlocked < lessons.length - 1 && passed.has(unlocked)) unlocked++;

  const stats: KeyStats = {};
  for (const entry of history.slice(0, 15)) {
    for (const [key, stat] of Object.entries(entry.keys)) {
      const current = stats[key] ?? { attempts: 0, errors: 0 };
      stats[key] = { attempts: current.attempts + stat.attempts, errors: current.errors + stat.errors };
    }
  }
  const weak = weakestKeys(stats);
  const coding = view === 'code';
  const { title, text } = coding ? template : view === 'test'
    ? { title: '60 秒测速', text: speedText }
    : view === 'review' ? { title: '错键复练', text: review.text } : lessons[lesson];
  const strict = view === 'lesson' || coding;
  const needsCorrection = strict && !text.startsWith(run.typed);
  const keyboardVisible = coding ? showCodeKeyboard : showKeyboard;
  const testBest = Math.max(0, ...history.filter(entry => entry.mode === 'test').map(entry => entry.wpm));

  useEffect(() => {
    let active = true;
    void loadHistory().then(entries => {
      if (active) setHistory(current => [...current, ...entries.filter(entry => !current.some(item => item.id === entry.id))]);
    }).catch(() => active && setStorageError(true));
    return () => { active = false; };
  }, []);

  useEffect(() => {
    input.current?.focus({ preventScroll: true });
  }, [session]);

  const finish = useCallback((finalRun: Run, now: number) => {
    if (finished.current || view === 'history') return;
    finished.current = true;
    const percentage = accuracy(finalRun);
    const entry: HistoryEntry = {
      id: crypto.randomUUID(), mode: view, lesson, title: view === 'code' ? 'C++ · ' + title : title, at: Date.now(),
      wpm: speed(finalRun, text, now), accuracy: percentage,
      passed: view === 'lesson' && lessonPassed(finalRun, text),
      keys: finalRun.keys,
    };
    setResult(entry);
    setHistory(current => [entry, ...current]);
    void saveResult(entry).catch(() => setStorageError(true));
  }, [view, lesson, title, text]);

  useEffect(() => {
    if (run.startedAt === null || result) return;
    const startedAt = run.startedAt;
    const timer = window.setInterval(() => {
      const now = performance.now();
      setClock(now);
      if (view === 'test' && remainingSeconds(startedAt, now) === 0) {
        finish(run, startedAt + TEST_SECONDS * 1000);
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [view, run, finish, result]);

  function start(nextView: Mode | 'history', nextLesson = lesson) {
    finished.current = false;
    composing.current = false;
    setView(nextView);
    setLesson(nextLesson);
    setRun(createRun());
    setClock(0);
    setResult(undefined);
    setPressed('');
    if (nextView === 'review') setReview(createReview(stats));
    setSession(current => current + 1);
  }

  function acceptCharacters(characters: string, now: number) {
    let next = run;
    for (const character of characters) {
      next = typeCharacter(next, text, character, now);
    }
    setRun(next);
    setClock(now);
    if (next.typed.length === text.length && (!strict || next.typed === text)) finish(next, now);
  }

  function handleInput(event: ChangeEvent<HTMLTextAreaElement>) {
    if (finished.current || composing.current) return;
    const native = event.nativeEvent as InputEvent;
    if (native.isComposing || native.inputType?.includes('Composition')) return;
    const now = performance.now();
    if (view === 'test' && run.startedAt !== null && remainingSeconds(run.startedAt, now) === 0) {
      finish(run, run.startedAt + TEST_SECONDS * 1000);
      return;
    }
    const value = event.currentTarget.value;
    const singleCharacter = native.inputType === 'insertText'
      || (coding && (native.inputType === 'insertLineBreak' || native.inputType === 'insertParagraph'));
    if (native.inputType === 'deleteContentBackward' && value === run.typed.slice(0, -1)) {
      setRun(erase(run));
    } else if (
      !needsCorrection && singleCharacter && value.startsWith(run.typed) && value.length === run.typed.length + 1
    ) {
      acceptCharacters(value.at(-1)!, now);
    }
  }

  function handleKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (composing.current || event.nativeEvent.isComposing) return;
    if (event.key === 'Escape') {
      if (coding) keyboardToggle.current?.focus();
      else event.currentTarget.blur();
      return;
    }
    if (coding && !event.altKey && !event.metaKey) {
      if (event.key === 'Tab' && !event.ctrlKey) {
        event.preventDefault();
        const line = run.typed.slice(run.typed.lastIndexOf('\n') + 1);
        if (needsCorrection || !/^ *$/.test(line)) return;
        const column = line.length % INDENT_WIDTH;
        if (event.shiftKey) {
          setRun(erase(run, Math.min(line.length, column || INDENT_WIDTH)));
        } else {
          const remaining = text.slice(run.typed.length).match(/^ */)?.[0].length ?? 0;
          const spaces = Math.min(INDENT_WIDTH - column, remaining);
          if (spaces) acceptCharacters(' '.repeat(spaces), performance.now());
        }
        return;
      }
      if (event.key === 'Backspace' && event.ctrlKey && !event.shiftKey) {
        event.preventDefault();
        const token = run.typed.match(/(?:[A-Za-z0-9_]+| +|[^\w\s]+)$/)?.[0];
        setRun(erase(run, needsCorrection ? 1 : token?.length ?? 1));
        return;
      }
    }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'].includes(event.key)
      || (!coding && event.key === 'Enter')) {
      event.preventDefault();
    }
    if (!event.repeat && !event.metaKey && !event.ctrlKey && !event.altKey) setPressed(event.code);
  }

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <button className={styles.brand} onClick={() => start('lesson', unlocked)} aria-label="键习首页">
          <span className={styles.logo} aria-hidden="true">⌨</span><span>键习</span>
        </button>
        <nav className={styles.nav} aria-label="训练导航">
          {nav.map(([id, label]) => (
            <button key={id} aria-current={view === id ? 'page' : undefined} onClick={() => start(id)}>{label}</button>
          ))}
        </nav>
      </header>

      <main className={styles.layout}>
        {coding ? (
          <aside className={styles.sidebar} aria-label="C++ 模板库">
            {cppSections.map(section => (
              <section className={styles.templateGroup} key={section.title}>
                <h2>{section.title}</h2>
                {section.templates.map(item => (
                  <button key={item.title} aria-current={template === item ? 'true' : undefined} onClick={() => {
                    setTemplate(item);
                    start('code');
                  }}>{item.title}</button>
                ))}
              </section>
            ))}
          </aside>
        ) : view === 'lesson' && (
        <aside className={styles.sidebar} aria-label="课程进度">
          <div className={styles.sideHeading}><h2>指法课程</h2><span>{passed.size} / {lessons.length}</span></div>
          <ol className={styles.lessons}>
            {lessons.map((item, index) => (
              <li key={item.title}>
                <button disabled={index > unlocked} aria-current={view === 'lesson' && lesson === index ? 'step' : undefined}
                  onClick={() => start('lesson', index)}>
                  <span className={styles.lessonIndex}>{passed.has(index) ? '✓' : String(index + 1).padStart(2, '0')}</span>
                  <span><strong>{item.title}</strong><small>{item.keys}</small></span>
                  {view === 'lesson' && lesson === index && <span className={styles.activeDot} aria-hidden="true" />}
                </button>
              </li>
            ))}
          </ol>
        </aside>
        )}

        {view === 'history' ? (
          <section className={`${styles.main} ${styles.standalone}`}>
            <h1>练习记录</h1>
            <div className={styles.card}>
              {history.length ? (
                <div className={styles.tableWrap}>
                  <table className={styles.history}>
                    <thead><tr><th>练习</th><th>时间</th><th>WPM</th><th>准确率</th></tr></thead>
                    <tbody>{history.map(entry => (
                      <tr key={entry.id}><td>{entry.title}</td><td>{dateFormat.format(entry.at)}</td><td>{entry.wpm}</td><td>{entry.accuracy}%</td></tr>
                    ))}</tbody>
                  </table>
                </div>
              ) : <p className={styles.empty}>完成一轮练习后，成绩会出现在这里。</p>}
            </div>
          </section>
        ) : (
          <section className={`${styles.main} ${view === 'review' || view === 'test' ? styles.standalone : ''}`}>
            <div className={styles.mainHeading}>
              <h1>{title}</h1>
              <button className={styles.secondary} onClick={() => start(view)}>重新开始</button>
            </div>
            <p className={styles.description} id={coding ? 'code-shortcuts' : undefined}>
              {view === 'lesson' ? lessons[lesson].hint
                : coding ? '回车换行 · Tab 缩进 · Shift+Tab 减少缩进 · Ctrl+退格 按词删除 · Esc 离开输入区'
                : view === 'review' ? `本轮目标键：${review.targets.map(key => key.toUpperCase()).join(' · ')}`
                : testBest ? `最佳成绩 ${testBest} WPM` : '输入第一个字符后开始计时。'}
            </p>
            <div className={styles.card}>
              <div className={styles.metrics}>
                <div><small>{view === 'test' ? '剩余时间' : '练习进度'}</small><strong>
                  {view === 'test' ? `${result ? 0 : remainingSeconds(run.startedAt, clock)} 秒` : `${Math.round(run.typed.length * 100 / text.length)}%`}
                </strong></div>
                <div><small>准确率</small><strong>{run.attempts ? `${accuracy(run)}%` : '—'}</strong></div>
                <div><small>速度 · WPM</small><strong>{result?.wpm ?? (run.startedAt !== null && clock - run.startedAt >= 2000 ? speed(run, text, clock) : '—')}</strong></div>
              </div>
              {result ? (
                <div className={styles.result} role="status">
                  <h2>{view === 'test' ? '测速完成' : view === 'review' ? '复练完成'
                    : coding ? '模板练习完成' : result.passed ? '课程通过' : '再练一轮'}</h2>
                  <p>{view === 'lesson' && !result.passed
                    ? `准确率达到 ${PASS_ACCURACY}% 且修正所有错字即可通过。`
                    : `${result.wpm} WPM，准确率 ${result.accuracy}%。`}</p>
                  <div className={styles.actions}>
                    {result.passed && lesson < lessons.length - 1 && (
                      <button className={styles.primary} onClick={() => start('lesson', lesson + 1)}>下一课</button>
                    )}
                    <button className={styles.secondary} onClick={() => start(view)}>再练一次</button>
                    {weak.length > 0 && view !== 'review' && (
                      <button className={styles.secondary} onClick={() => start('review')}>复练错键</button>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <div className={styles.inputBox} data-focused={focused} data-code={coding}>
                    {coding ? <CodePrompt typed={run.typed} text={text} /> : <Prompt typed={run.typed} text={text} />}
                    <textarea key={session} ref={input} value={run.typed} aria-label="打字练习输入框"
                      aria-describedby={coding ? 'practice-copy practice-tip code-shortcuts' : 'practice-copy practice-tip'}
                      spellCheck={false} autoCapitalize="off" autoComplete="off"
                      onChange={handleInput} onKeyDown={handleKey} onKeyUp={() => setPressed('')}
                      onFocus={event => { setFocused(true); event.currentTarget.setSelectionRange(run.typed.length, run.typed.length); }}
                      onBlur={() => { setFocused(false); setPressed(''); }}
                      onClick={event => event.currentTarget.setSelectionRange(run.typed.length, run.typed.length)}
                      onPaste={event => event.preventDefault()} onDrop={event => event.preventDefault()}
                      onCompositionStart={() => { composing.current = true; }}
                      onCompositionEnd={event => { composing.current = false; event.currentTarget.value = run.typed; }} />
                  </div>
                  <div className={styles.subrow}>
                    <span id="practice-tip">{focused
                      ? needsCorrection
                        ? coding ? '请先退格修正错字' : '请退格修正错字后完成课程'
                        : coding ? '' : '请用英文输入'
                      : '点击练习文字区继续'}</span>
                    <button ref={keyboardToggle} className={styles.linkButton} aria-pressed={keyboardVisible} onClick={() => {
                      const toggleKeyboard = coding ? setShowCodeKeyboard : setShowKeyboard;
                      toggleKeyboard(value => !value);
                      input.current?.focus({ preventScroll: true });
                    }}>{keyboardVisible ? '隐藏键盘提示' : '显示键盘提示'}</button>
                  </div>
                  {keyboardVisible && <Keyboard expected={text[run.typed.length - Number(needsCorrection)] ?? ''} pressed={pressed} />}
                </>
              )}
            </div>
          </section>
        )}
        {storageError && <p className={styles.storageError} role="alert">浏览器暂时无法保存记录，本次练习仍可继续。</p>}
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);

import styles from './trainer.module.css';

export function CodePrompt({ text, typed }: { text: string; typed: string }) {
  const lines = text.split('\n');
  const cursor = text.startsWith(typed) ? typed.length : typed.length - 1;
  const current = text.slice(0, cursor).split('\n').length - 1;
  const first = Math.min(Math.max(current - 3, 0), Math.max(lines.length - 9, 0));
  const visible = lines.slice(first, first + 9);
  const currentLine = lines[current];
  const indent = currentLine.length - currentLine.trimStart().length;
  let offset = lines.slice(0, first).reduce((length, line) => length + line.length + 1, 0);

  return (
    <>
      <span id="practice-copy" className={styles.srOnly}>
        {indent > 0 && `缩进 ${indent} 个空格。`}{currentLine.trimStart() || '空行，按回车键换行'}
      </span>
      <div className={styles.codePrompt} data-prompt={text} aria-hidden="true">
        {visible.map((line, index) => {
          const lineIndex = first + index;
          const start = offset;
          const characters = lineIndex < lines.length - 1 ? line + '\n' : line;
          offset += characters.length;
          return (
            <div className={styles.codeLine} data-active={lineIndex === current} key={lineIndex}>
              <span className={styles.lineNumber}>{lineIndex + 1}</span>
              <span className={styles.lineContent}>
                {[...characters].map((character, column) => {
                  const position = start + column;
                  const actual = typed[position];
                  return (
                    <span key={column} data-status={actual ? (actual === character ? 'correct' : 'error') : 'pending'}
                      data-cursor={position === cursor} data-break={character === '\n'}>
                      {character === '\n' ? '↵' : character}
                    </span>
                  );
                })}
              </span>
            </div>
          );
        })}
      </div>
    </>
  );
}

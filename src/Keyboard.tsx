import styles from './trainer.module.css';

const rows = ['1234567890-=', 'qwertyuiop[]', "asdfghjkl;'", 'zxcvbnm,./'];
const punctuation: Record<string, string> = {
  '-': 'Minus', '=': 'Equal', '[': 'BracketLeft', ']': 'BracketRight',
  ';': 'Semicolon', "'": 'Quote', ',': 'Comma', '.': 'Period', '/': 'Slash',
  ' ': 'Space', '\n': 'Enter',
};
const unshifted: Record<string, string> = {
  '!': '1', '@': '2', '#': '3', '$': '4', '%': '5', '^': '6', '&': '7', '*': '8',
  '(': '9', ')': '0', '_': '-', '+': '=', '{': '[', '}': ']', ':': ';', '"': "'",
  '<': ',', '>': '.', '?': '/',
};

function keyCode(character: string) {
  if (/^[0-9]$/.test(character)) return 'Digit' + character;
  return punctuation[character] ?? ('Key' + character.toUpperCase());
}

export function Keyboard({ expected, pressed }: { expected: string; pressed: string }) {
  const target = unshifted[expected] ?? expected.toLowerCase();
  const withShift = target !== expected;
  const leftHand = '12345qwertasdfgzxcvb'.includes(target);

  return (
    <div className={styles.keyboard} aria-hidden="true">
      {rows.map((row, index) => (
        <div className={styles.keyRow} key={row}>
          {index === 3 && <kbd className={styles.key} data-wide data-target={withShift && !leftHand} data-pressed={pressed === 'ShiftLeft'}>Shift</kbd>}
          {[...row].map(character => (
            <kbd className={styles.key} key={character} data-home={character === 'f' || character === 'j'}
              data-target={target === character} data-pressed={pressed === keyCode(character)}>
              {character.toUpperCase()}
            </kbd>
          ))}
          {index === 2 && <kbd className={styles.key} data-wide data-target={target === '\n'} data-pressed={pressed === 'Enter'}>Enter</kbd>}
          {index === 3 && <kbd className={styles.key} data-wide data-target={withShift && leftHand} data-pressed={pressed === 'ShiftRight'}>Shift</kbd>}
        </div>
      ))}
      <div className={styles.keyRow}>
        <kbd className={styles.key} data-space data-target={target === ' '} data-pressed={pressed === 'Space'}>空格</kbd>
      </div>
    </div>
  );
}

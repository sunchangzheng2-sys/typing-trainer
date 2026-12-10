export const lessons = [
  { title: '找到 F 和 J', keys: 'F · J · 空格', hint: '左右食指摸到 F 和 J 的凸点，拇指负责空格。', text: 'fj jf ff jj fjf jfj ffj jjf fjfj jfjf' },
  { title: '基准行', keys: 'A S D F · J K L ;', hint: '把其余手指放在基准行，敲完键回到起始位置。', text: 'asdf jkl; fds jkl sad lad fall ask flask salad lass all' },
  { title: '食指向内', keys: 'G · H', hint: '用食指向键盘中央够到 G 和 H，打完回到 F 和 J。', text: 'fg jh gh hg glad hall half flag flash glass dash' },
  { title: '上排字母', keys: 'Q W E R T Y U I O P', hint: '从基准行向上伸展手指，每次按完键都回位。', text: 'quiet power write guard yellow treat upper paper right world together' },
  { title: '下排字母', keys: 'Z X C V B N M', hint: '手指向下伸展，尽量保持双手在原位。', text: 'zebra next cave brave move cabin number mixed value combine amazing' },
  { title: '大小写与标点', keys: 'Shift · , . ? !', hint: '用另一只手按 Shift，保持打字手的原有指法。', text: 'Good morning, Sam. How are you? I am ready. Let us begin!' },
];

const passages = [
  'a small boat crossed the quiet lake as the first light touched the hills and a soft wind moved across the water',
  'we opened the window and heard the sound of birds in the garden while the town slowly came to life',
  'the path ran beside a low stone wall and turned towards a field where the grass was still wet with dew',
  'after lunch we walked to the library and found a bright room with tall shelves and a long wooden table',
  'a yellow train waited at the station while people checked their tickets and looked for an empty seat',
  'in the evening we sat near the door and watched the rain make small rings in the puddles along the street',
  'the baker carried a tray of warm bread to the front of the shop just as the lights came on outside',
  'they left the market with a bag of apples and took the quiet road past the school on their way home',
];

export const speedText = Array.from({ length: 4 }, () => passages.join(' ')).join(' ');

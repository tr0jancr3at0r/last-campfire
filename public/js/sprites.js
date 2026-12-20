var ZOMBIE = [
  '....kkkk....',
  '...khhhhk...',
  '..khsssshk..',
  '..ksesseSk..',
  '..kssssSSk..',
  '..kSsbbSSk..',
  '...kSSSSk...',
  '.kkccccccckk',
  'kskcCccCcksk',
  'kskcccbcckSk',
  'kSkcCcccCkSk',
  '.skkCCCCCkks',
  '...kpppppk..',
  '...kppkppk..',
  '...kppkppk..',
  '...kppkppk..',
  '..kSSk.kSSk.',
  '..kkkk.kkkk.',
];
var PALETTES = {
  walker:  { k: '#120a14', h: '#3a2a22', s: '#7d9a6a', S: '#5a7350', e: '#ff3b3b', c: '#5b3b6e', C: '#432a52', b: '#9b1e2e', p: '#2c2438' },
  runner:  { k: '#140a0c', h: '#5a2a1a', s: '#c07a66', S: '#8e5246', e: '#ffe14a', c: '#6b6b7a', C: '#4b4b58', b: '#b91c1c', p: '#3a2f2f' },
  spitter: { k: '#0c140a', h: '#2e3d1a', s: '#a3c94a', S: '#74962c', e: '#f0ff70', c: '#3f6b2a', C: '#2c4d1d', b: '#d9f99d', p: '#24331b' },
  brute:   { k: '#140608', h: '#2a1212', s: '#b2566a', S: '#7e3346', e: '#ffd23f', c: '#3b1f2b', C: '#2a1420', b: '#e11d48', p: '#1f1720' },
};
function gridSprite(grid, pal) {
  const c = document.createElement('canvas'); c.width = grid[0].length; c.height = grid.length;
  const x = c.getContext('2d');
  grid.forEach((row, j) => [...row].forEach((ch, i) => { if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i, j, 1, 1); } }));
  return c;
}


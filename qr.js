function makeRealQr(el, text) {
  const bytes = Array.from(new TextEncoder().encode(text));
  const tbl = [
    [1,26,19],[1,44,34],[1,70,55],[1,100,80],[1,134,108],[2,86,68],[2,98,78],
    [2,121,97],[2,146,116],[2,86,68,2,87,69],[4,101,81],[2,116,92,2,117,93],
    [4,133,107],[3,145,115,1,146,116],[5,109,87,1,110,88],[5,122,98,1,123,99]
  ];
  let v = 1, blocks = [];
  for (; v <= 16; v++) {
    const r = tbl[v - 1], cur = [];
    for (let i = 0; i < r.length; i += 3)
      for (let c = 0; c < r[i]; c++) cur.push([r[i + 1], r[i + 2]]);
    if (cur.reduce((s, b) => s + b[1], 0) >= bytes.length + (v >= 10 ? 3 : 2)) { blocks = cur; break; }
  }
  const sz = v * 4 + 17, m = Array.from({ length: sz }, () => Array(sz).fill(null));
  const res = Array.from({ length: sz }, () => Array(sz).fill(false));
  const set = (x, y, val, l = true) => { if (x >= 0 && y >= 0 && x < sz && y < sz) { m[y][x] = val ? 1 : 0; if (l) res[y][x] = true; } };
  const fnd = (ox, oy) => {
    for (let dy = -1; dy <= 7; dy++) for (let dx = -1; dx <= 7; dx++) {
      const box = dx >= 0 && dx <= 6 && dy >= 0 && dy <= 6;
      const dark = box && (dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4));
      set(ox + dx, oy + dy, dark);
    }
  };
  fnd(0, 0); fnd(sz - 7, 0); fnd(0, sz - 7);
  for (let i = 8; i < sz - 8; i++) { set(i, 6, i % 2 === 0); set(6, i, i % 2 === 0); }
  set(8, sz - 8, 1);

  const apTab = [[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74]];
  for (const ay of apTab[v - 1]) for (const ax of apTab[v - 1]) {
    if (res[ay][ax]) continue;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }
  for (let i = 0; i < 9; i++) {
    res[8][i] = res[i][8] = true;
    if (i < 8) res[8][sz - 1 - i] = res[sz - 1 - i][8] = true;
  }
  if (v >= 7) {
    let d = v << 12;
    for (let i = 5; i >= 0; i--) if ((d >> (i + 12)) & 1) d ^= 0x1f25 << i;
    const tb = (v << 12) | d;
    for (let i = 0; i < 18; i++) { const b = (tb >> i) & 1; set(Math.floor(i / 3), i % 3 + sz - 11, b); set(i % 3 + sz - 11, Math.floor(i / 3), b); }
  }

  const bits = Array.of(0, 1, 0, 0), lBits = v >= 10 ? 16 : 8;
  for (let i = lBits - 1; i >= 0; i--) bits.push((bytes.length >> i) & 1);
  bytes.forEach(b => { for (let j = 7; j >= 0; j--) bits.push((b >> j) & 1); });
  const totData = blocks.reduce((s, b) => s + b[1], 0);
  for (let i = 0; i < 4 && bits.length < totData * 8; i++) bits.push(0);
  while (bits.length % 8) bits.push(0);
  const rawBytes = [];
  for (let i = 0; i < bits.length; i += 8) rawBytes.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  while (rawBytes.length < totData) rawBytes.push(rawBytes.length % 2 ? 0x11 : 0xec);

  const exp = new Uint8Array(512), log = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++) { exp[i] = x; log[x] = i; x = (x << 1) ^ (x & 128 ? 0x11d : 0); }
  for (let i = 255; i < 512; i++) exp[i] = exp[i - 255];
  const mul = (a, b) => (a && b) ? exp[log[a] + log[b]] : 0;

  let off = 0;
  const dBlks = [], eBlks = [];
  blocks.forEach(([tot, dc]) => {
    const db = rawBytes.slice(off, off + dc), ec = tot - dc;
    off += dc;
    let poly = Array.of(1);
    for (let i = 0; i < ec; i++) {
      const nxt = new Array(poly.length + 1).fill(0);
      for (let j = 0; j < poly.length; j++) { nxt[j] ^= poly[j]; nxt[j + 1] ^= mul(poly[j], exp[i]); }
      poly = nxt;
    }
    const rem = db.concat(new Array(ec).fill(0));
    for (let i = 0; i < dc; i++) {
      const c = rem[i];
      if (c) for (let j = 0; j < poly.length; j++) rem[i + j] ^= mul(poly[j], c);
    }
    dBlks.push(db); eBlks.push(rem.slice(dc));
  });

  const full = [];
  for (let i = 0; i < Math.max(...dBlks.map(b => b.length)); i++) dBlks.forEach(b => { if (i < b.length) full.push(b[i]); });
  for (let i = 0; i < eBlks[0].length; i++) eBlks.forEach(b => { if (i < b.length) full.push(b[i]); });

  let bi = 0, dir = -1;
  for (let x = sz - 1; x > 0; x -= 2) {
    if (x === 6) x--;
    for (let y = dir < 0 ? sz - 1 : 0; dir < 0 ? y >= 0 : y < sz; y += dir) {
      for (let dx = 0; dx < 2; dx++) {
        const cx = x - dx;
        if (res[y][cx]) continue;
        const bit = bi < full.length * 8 ? ((full[bi >> 3] >> (7 - (bi & 7))) & 1) : 0;
        m[y][cx] = bit ^ ((y + cx) % 2 === 0 ? 1 : 0);
        bi++;
      }
    }
    dir = -dir;
  }

  const fmt = '111011111000100'.split('').map(Number);
  const f1 = [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
  const f2 = [[sz-1,8],[sz-2,8],[sz-3,8],[sz-4,8],[sz-5,8],[sz-6,8],[sz-7,8],[8,sz-8],[8,sz-7],[8,sz-6],[8,sz-5],[8,sz-4],[8,sz-3],[8,sz-2],[8,sz-1]];
  fmt.forEach((b, i) => { m[f1[i][0]][f1[i][1]] = b; m[f2[i][0]][f2[i][1]] = b; });

  const sc = 3, pd = 10, c = document.createElement('canvas');
  c.width = c.height = sz * sc + pd * 2;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#000';
  for (let y = 0; y < sz; y++) for (let x = 0; x < sz; x++) if (m[y][x]) ctx.fillRect(pd + x * sc, pd + y * sc, sc, sc);
  el.innerHTML = ''; el.appendChild(c);
}

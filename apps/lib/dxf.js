/* DXF(ASCII) 판독 + 철근 자동 산출(실험 기능)
 * - 레이어별 선 길이, 닫힌 도형 면적, 블록(심볼) 개수, 문자 추출
 * - 철근 레이어(이름에 철근/REBAR/BAR/RB/HD/SD 포함)의 선 길이 × 철근 단위중량 → 철근 중량
 * - 문자 주기(例: "8-D13", "D13@200", "HD16 L=2.5")에서 철근 규격 추출
 * DWG 는 화면(app.js)이 dwg/ 의 웹어셈블리 해독기로 DXF 로 바꿔서 이 파서에 넘긴다(도면변환.bat 은 예비 수단). */
(function (root) {
  'use strict';
  const UW = { 10: 0.56, 13: 0.995, 16: 1.56, 19: 2.25, 22: 3.04, 25: 3.98, 29: 5.04, 32: 6.23 };
  const REBAR_LAYER = /철근|REBAR|BAR|RB|배근|HD\d|SD\d|D\d{2}/i;

  function pairs(text) {
    const lines = text.split(/\r?\n/); const out = [];
    for (let i = 0; i + 1 < lines.length; i += 2) out.push([parseInt(lines[i].trim(), 10), lines[i + 1]]);
    return out;
  }
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function polyLen(pts, closed) {
    let L = 0; for (let i = 0; i + 1 < pts.length; i++) L += dist(pts[i], pts[i + 1]);
    if (closed && pts.length > 2) L += dist(pts[pts.length - 1], pts[0]);
    return L;
  }
  function polyArea(pts) {
    let a = 0; for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length; a += pts[i][0] * pts[j][1] - pts[j][0] * pts[i][1]; }
    return Math.abs(a) / 2;
  }
  const mtextPlain = (s) => s.replace(/\\P/g, ' ').replace(/\\[A-Za-z][^;]*;/g, '').replace(/[{}]/g, '').replace(/\^I/g, ' ').trim();

  function parse(text) {
    const P = pairs(text);
    const res = { layers: {}, blocks: {}, texts: [], entities: 0, unitCode: 0, closedPolys: 0, geom: { paths: [], circles: [] } };   // geom: 검증 화면에 그릴 선·원(계산에는 쓰지 않음)
    const flat = (pts) => { const a = []; pts.forEach((q) => { a.push(q[0], q[1]); }); return a; };
    const lay = (n) => (res.layers[n] = res.layers[n] || { n: 0, len: 0, area: 0, closed: 0 });
    // $INSUNITS
    for (let i = 0; i < P.length - 1; i++) if (P[i][0] === 9 && P[i][1].trim() === '$INSUNITS') { res.unitCode = parseInt(P[i + 1][1], 10) || 0; break; }
    // ENTITIES 구간 찾기
    let s = -1, e = P.length;
    for (let i = 0; i < P.length - 1; i++) {
      if (P[i][0] === 2 && P[i][1].trim() === 'ENTITIES' && i > 0 && P[i - 1][1].trim() === 'SECTION') { s = i + 1; break; }
    }
    if (s < 0) return res;
    let cur = null; let poly = null;
    const flush = () => {
      if (!cur) return; const L = lay(cur.layer || '0'); L.n++; res.entities++;
      const t = cur.type;
      if (t === 'LINE' && cur.p1 && cur.p2) { L.len += dist(cur.p1, cur.p2); res.geom.paths.push({ p: [cur.p1[0], cur.p1[1], cur.p2[0], cur.p2[1]], c: false, l: cur.layer || '0' }); }
      else if (t === 'LWPOLYLINE' && cur.pts.length > 1) {
        const closed = (cur.flag & 1) === 1; L.len += polyLen(cur.pts, closed); res.geom.paths.push({ p: flat(cur.pts), c: closed, l: cur.layer || '0' });
        if (closed && cur.pts.length > 2) { L.area += polyArea(cur.pts); L.closed++; res.closedPolys++; }
      } else if (t === 'CIRCLE' && cur.r) { L.len += 2 * Math.PI * cur.r; if (isFinite(cur.cx) && isFinite(cur.cy)) res.geom.circles.push({ x: cur.cx, y: cur.cy, r: cur.r }); }
      else if (t === 'ARC' && cur.r) { let a = (cur.a2 - cur.a1 + 360) % 360; L.len += cur.r * a * Math.PI / 180; }
      else if (t === 'INSERT' && cur.name) res.blocks[cur.name] = (res.blocks[cur.name] || 0) + 1;
      else if ((t === 'TEXT' || t === 'MTEXT') && cur.text) res.texts.push({ layer: cur.layer || '0', text: t === 'MTEXT' ? mtextPlain(cur.text) : cur.text.trim(), x: cur.ix, y: cur.iy });
      cur = null;
    };
    for (let i = s; i < P.length; i++) {
      const [c, v] = P[i]; const val = v.trim();
      if (c === 0) {
        if (val === 'ENDSEC') { flush(); if (poly) { poly = null; } break; }
        if (val === 'VERTEX' && poly) { cur = { type: 'VERTEX', pt: [0, 0] }; continue; }
        if (val === 'SEQEND' && poly) { const L = lay(poly.layer || '0'); L.n++; res.entities++; const closed = (poly.flag & 1) === 1; L.len += polyLen(poly.pts, closed); if (poly.pts.length > 1) res.geom.paths.push({ p: flat(poly.pts), c: closed, l: poly.layer || '0' }); if (closed && poly.pts.length > 2) { L.area += polyArea(poly.pts); L.closed++; } poly = null; cur = null; continue; }
        if (cur && cur.type === 'VERTEX' && poly) { poly.pts.push(cur.pt); cur = null; }
        flush();
        if (val === 'POLYLINE') { poly = { layer: '0', pts: [], flag: 0 }; cur = { type: 'POLYLINE_HDR' }; continue; }
        cur = { type: val, layer: '0', pts: [], flag: 0 };
        continue;
      }
      if (!cur) continue;
      if (cur.type === 'POLYLINE_HDR') { if (c === 8) poly.layer = val; if (c === 70) poly.flag = parseInt(val, 10) || 0; continue; }
      if (cur.type === 'VERTEX') { if (c === 10) cur.pt[0] = parseFloat(val); if (c === 20) cur.pt[1] = parseFloat(val); continue; }
      if (c === 8) cur.layer = val;
      else if (cur.type === 'LINE') { if (c === 10) { cur.p1 = cur.p1 || [0, 0]; cur.p1[0] = parseFloat(val); } else if (c === 20) { cur.p1 = cur.p1 || [0, 0]; cur.p1[1] = parseFloat(val); } else if (c === 11) { cur.p2 = cur.p2 || [0, 0]; cur.p2[0] = parseFloat(val); } else if (c === 21) { cur.p2 = cur.p2 || [0, 0]; cur.p2[1] = parseFloat(val); } }
      else if (cur.type === 'LWPOLYLINE') { if (c === 70) cur.flag = parseInt(val, 10) || 0; else if (c === 10) cur.pts.push([parseFloat(val), 0]); else if (c === 20 && cur.pts.length) cur.pts[cur.pts.length - 1][1] = parseFloat(val); }
      else if (cur.type === 'CIRCLE' || cur.type === 'ARC') { if (c === 10) cur.cx = parseFloat(val); if (c === 20) cur.cy = parseFloat(val); if (c === 40) cur.r = parseFloat(val); if (c === 50) cur.a1 = parseFloat(val); if (c === 51) cur.a2 = parseFloat(val); }
      else if (cur.type === 'INSERT') { if (c === 2) cur.name = val; }
      else if (cur.type === 'TEXT') { if (c === 1) cur.text = v; else if (c === 10) cur.ix = parseFloat(val); else if (c === 20) cur.iy = parseFloat(val); }
      else if (cur.type === 'MTEXT') { if (c === 1 || c === 3) cur.text = (cur.text || '') + v; else if (c === 10) cur.ix = parseFloat(val); else if (c === 20) cur.iy = parseFloat(val); }
    }
    flush();
    return res;
  }

  /** 문자 주기에서 철근 규격 추출: "8-D13", "D13@200", "HD16", "2-D22 L=3.5" */
  function rebarCallouts(texts) {
    const out = [];
    texts.forEach((t) => {
      const s = t.text;
      const re = /(?:(\d+)\s*[-–]\s*)?(?:H?D|SD|φ|Ø)\s*(\d{2})(?:\s*@\s*(\d+))?(?:[^\n]*?L\s*=\s*([\d.]+))?/gi; let m;
      while ((m = re.exec(s))) { if (UW[+m[2]]) out.push({ text: s, layer: t.layer, n: m[1] ? +m[1] : null, dia: +m[2], spacing: m[3] ? +m[3] : null, len: m[4] ? +m[4] : null }); }
    });
    return out;
  }

  /** 구조도면의 철근 표기 읽기: "[4] 140-HD13@100(6510)", "[19] 263-SHD19@200-L(310+2880+400)", "[2] 3-SHD19(2000) X4"
   *  = [부호] 개수-규격[@간격][-형상](구간 길이 mm 의 합) [X반복] [<위치>]  →  개수 × 반복 × 길이 × 단위중량.
   *  구조설계 소프트웨어(NX 계열)가 도면에 자동으로 적는 표기를 읽는다. 다른 형식의 표기는 인식하지 못한다. */
  const BAR_RE = /^\[(\d+)\]\s*(\d+)-(S?H?D)(\d+)(?:@(\d+))?(?:-([A-Za-z0-9/]+))?\(([\d+,.\s]+)\)\s*(?:[xX](\d+))?\s*(?:<([^>]+)>)?\s*$/;
  function barSchedule(texts) {
    const rows = [], bad = [], badPos = []; const byDia = {};
    texts.forEach((t) => {
      const s = (t.text || '').trim();
      if (!/^\[\d+\]\s*\d+-/.test(s)) return;                       // 철근 표기처럼 시작하는 것만
      const m = BAR_RE.exec(s);
      if (!m || !UW[+m[4]]) { bad.push(s); badPos.push({ text: s, x: t.x, y: t.y }); return; }
      const dia = +m[4], count = +m[2], rep = m[8] ? +m[8] : 1;
      const lenMm = m[7].split(/[+,]/).reduce((a, b) => a + (parseFloat(b) || 0), 0);
      const kg = count * rep * (lenMm / 1000) * UW[dia];
      rows.push({ text: s, mark: m[1], count, rep, kind: m[3], dia, spacing: m[5] ? +m[5] : null, shape: m[6] || '', lenMm, kg, tag: m[9] || '', x: t.x, y: t.y });
      const b = (byDia[dia] = byDia[dia] || { kg: 0, bars: 0, n: 0 }); b.kg += kg; b.bars += count * rep; b.n++;
    });
    return { rows, bad, badPos, byDia, kg: rows.reduce((a, r) => a + r.kg, 0) };
  }

  /** 계산한 철근 표기 합계를 도면의 ‘철근 물량 총계’ 표와 비교한다.
   *  - 같은 제목의 표가 둘 이상(개정 전·후 등)이면, 철근 표기를 가까운 표끼리 나눠 각각 비교한다.
   *  - 제목이 다른 표(예: 기초 / 벽체 / 기초 및 벽체)는 가장 큰 총계 표(전체)와 비교한다. */
  function compareToPrinted(sched, tables) {
    if (!tables.length) return { mode: 'none', items: [] };
    const titles = {}; tables.forEach((t) => { (titles[t.title] = titles[t.title] || []).push(t); });
    const same = Object.values(titles).find((v) => v.length > 1);
    const item = (label, ton, p) => ({ label, ton, printed: p.total, rows: p.rows, diffPct: p.total ? (ton - p.total) / p.total * 100 : null });
    if (same) {   // 같은 제목의 표가 둘 이상 = 개정 전·후 등. 철근 표기 전체를 각 표와 비교하고, 크게 어긋나면 사용자가 판단하도록 둘 다 보여 준다.
      return { mode: 'revisions', items: same.map((t, i) => item(`${t.title} (표 ${i + 1}/${same.length} — 개정 전·후일 수 있음)`, sched.kg / 1000, t)) };
    }
    const main = tables.slice().sort((a, b) => b.total - a.total)[0];
    return { mode: 'single', items: [item(main.title, sched.kg / 1000, main)] };
  }

  /** 철근 표기를 도면 위치(세로 띠)로 나눠, 총계표(들) 중 하나에 가장 잘 맞는 영역 조합을 찾는다.
   *  전체 합계가 총계표와 5% 넘게 어긋날 때만 의미가 있다(같은 시트가 도면 안에 한 벌 더 붙어 있는 경우 등).
   *  제외하는 띠가 적은 조합을 먼저 보고, 5% 이내로 맞는 첫 조합을 돌려준다. 못 찾으면 null.
   *  반환: {bands:[{yMin,yMax,n,ton}], keep:[띠 번호], keepTon, restTon, restN, table, printed, diffPct, rows} */
  function regionHint(sched, tables) {
    if (!tables.length || sched.rows.length < 4) return null;
    const rows = sched.rows.filter((r) => isFinite(r.y)).slice().sort((a, b) => a.y - b.y);
    if (rows.length < 4) return null;
    let gap = 15000, bands;
    for (let it = 0; it < 12; it++) {
      bands = []; let cur = null;
      rows.forEach((r) => { if (!cur || r.y - cur.yMax > gap) { cur = { yMin: r.y, yMax: r.y, rows: [] }; bands.push(cur); } cur.yMax = r.y; cur.rows.push(r); });
      if (bands.length <= 12) break; gap *= 1.6;
    }
    if (bands.length < 2) return null;
    bands.forEach((b) => { b.n = b.rows.length; b.ton = b.rows.reduce((s, r) => s + r.kg, 0) / 1000; });
    const total = bands.reduce((s, b) => s + b.ton, 0), K = bands.length;
    const worst = (ton) => Math.min.apply(null, tables.map((t) => Math.abs(ton - t.total) / t.total));
    if (worst(total) <= 0.05) return null;
    const popc = (m) => { let c = 0; while (m) { c += m & 1; m >>= 1; } return c; };
    let best = null;
    for (let m = 1; m < (1 << K) - 1; m++) {            // m = 제외할 띠 집합
      const ex = popc(m); if (best && ex > best.ex) continue;
      const keepTon = bands.reduce((s, b, i) => s + ((m >> i) & 1 ? 0 : b.ton), 0);
      let bt = null, be = Infinity; tables.forEach((t) => { const e = Math.abs(keepTon - t.total) / t.total; if (e < be) { be = e; bt = t; } });
      if (be <= 0.05 && (!best || ex < best.ex || (ex === best.ex && be < best.err))) best = { m, ex, err: be, keepTon, table: bt };
    }
    if (!best) return null;
    const keep = [], rest = []; bands.forEach((b, i) => ((best.m >> i) & 1 ? rest : keep).push(i));
    const keepRows = [].concat.apply([], keep.map((i) => bands[i].rows));
    return { bands: bands.map((b) => ({ yMin: b.yMin, yMax: b.yMax, n: b.n, ton: b.ton })), keep, keepTon: best.keepTon, restTon: total - best.keepTon, restN: rest.reduce((s, i) => s + bands[i].n, 0), table: best.table.title, printed: best.table.total, diffPct: (best.keepTon - best.table.total) / best.table.total * 100, rows: keepRows, restRange: rest.map((i) => [bands[i].yMin, bands[i].yMax]) };
  }

  /** 도면에 인쇄된 ‘철근 물량 총계’ 표를 찾아 {제목, 지름별 ton, 총계 ton} 로 돌려준다 (검산용). */
  function printedTotals(texts) {
    const out = []; const pts = texts.filter((t) => isFinite(t.x) && isFinite(t.y));
    pts.filter((t) => /철근\s*물량\s*총\s*계/.test(t.text)).forEach((ti) => {
      const near = pts.filter((t) => t.y < ti.y + 1 && t.y > ti.y - 12000 && t.x > ti.x - 4000 && t.x < ti.x + 12000);
      const rows = {}; let total = null;
      near.filter((t) => /^(S?HD\d+|총\s*계)$/.test(t.text)).forEach((lb) => {
        const val = near.filter((t) => /^\d+\.\d+$/.test(t.text) && Math.abs(t.y - lb.y) < 80 && t.x > lb.x).sort((a, b) => a.x - b.x)[0];
        if (!val) return;
        if (/총/.test(lb.text)) total = parseFloat(val.text); else rows[lb.text.replace(/^S/, '')] = parseFloat(val.text);
      });
      if (total != null) out.push({ title: ti.text, rows, total, at: [ti.x, ti.y] });
    });
    return out;
  }

  /** 기둥 일람표(NX 계열 도면) 읽기: 표마다 ‘C1 - 10개소’, 층별 ‘크기’, 띠철근 ‘n-HD10@간격’ (n = 해당 구간의 띠철근 개수).
   *  표 크기(가로 13000 × 세로 11000 도면 단위) 가정. 반환: [{mark, count, floor, size, ties:[{dia, n, spacing}]}] */
  function columnSchedule(texts) {
    const T = texts.filter((t) => isFinite(t.x) && isFinite(t.y)); const out = [];
    T.filter((t) => /기둥\s*일람표/.test(t.text)).forEach((h) => {
      const box = T.filter((t) => t.x - h.x > -3000 && t.x - h.x < 13000 && t.y - h.y > -11000 && t.y - h.y < 1500);
      const cnt = box.find((t) => /^\S+\s*-\s*\d+\s*개소$/.test(t.text) && Math.abs(t.y - h.y) < 300);
      if (!cnt) return;
      const n = +/(\d+)\s*개소/.exec(cnt.text)[1], mark = cnt.text.split('-')[0].trim();
      const floors = box.filter((t) => /^(-?\d+F|PIT)$/.test(t.text) && t.x - h.x < 3000).sort((a, b) => b.y - a.y);
      floors.forEach((f, i) => {
        const yHi = f.y + 300, yLo = i + 1 < floors.length ? floors[i + 1].y : h.y - 11000;
        const blk = box.filter((t) => t.y > yLo && t.y <= yHi);
        const sz = blk.find((t) => /^\d+(x\d+)?$/.test(t.text) && t.x - h.x < 3000);
        const ties = blk.filter((t) => /^\d+-HD\d+@\d+$/.test(t.text) && t.x - h.x > 4000 && t.x - h.x < 7500).map((t) => { const m = /^(\d+)-HD(\d+)@(\d+)$/.exec(t.text); return { dia: +m[2], n: +m[1], spacing: +m[3] }; });
        out.push({ mark, count: n, floor: f.text, size: sz ? sz.text : '', ties });
      });
    });
    return out;
  }

  /** 기둥 대근(띠철근) 중량. 한 개 길이 = 둘레(피복 안쪽) + 갈고리(양끝 hookMult×지름); 원형 기둥은 원둘레.
   *  opt: {cover(mm)=40, hookMult=6, floors:[…] (생략하면 전부)} → {byFloor:{층:{kg,byDia}}, byDia, kg} */
  function columnTies(blocks, opt) {
    const o = Object.assign({ cover: 40, hookMult: 6 }, opt || {}); const byFloor = {}; const byDia = {}; let kg = 0;
    blocks.forEach((b) => {
      if (o.floors && o.floors.indexOf(b.floor) < 0) return;
      let dims = null; if (/x/.test(b.size)) dims = b.size.split('x').map(Number); else if (b.size) dims = [+b.size];
      if (!dims) return;
      b.ties.forEach((t) => {
        if (!UW[t.dia]) return;
        const per = dims.length === 2 ? 2 * ((dims[0] - 2 * o.cover) + (dims[1] - 2 * o.cover)) + 2 * o.hookMult * t.dia : Math.PI * (dims[0] - 2 * o.cover) + 2 * o.hookMult * t.dia;
        const w = b.count * t.n * (per / 1000) * UW[t.dia];
        const f = (byFloor[b.floor] = byFloor[b.floor] || { kg: 0, byDia: {}, ties: 0 }); f.kg += w; f.byDia[t.dia] = (f.byDia[t.dia] || 0) + w; f.ties += b.count * t.n;
        byDia[t.dia] = (byDia[t.dia] || 0) + w; kg += w;
      });
    });
    return { byFloor, byDia, kg };
  }

  /** 철근 레이어 선 길이 → 철근 중량(kg). scale: 도면 1단위가 몇 m 인지(mm 도면이면 0.001) */
  function rebarFromLayers(info, scale, defaultDia) {
    const rows = []; let kg = 0, lenAll = 0;
    Object.keys(info.layers).forEach((name) => {
      if (!REBAR_LAYER.test(name)) return;
      const L = info.layers[name]; if (!(L.len > 0)) return;
      const m = /D\s*(\d{2})/i.exec(name); let dia = m && UW[+m[1]] ? +m[1] : defaultDia; const fromName = !!(m && UW[+m[1]]);
      const meters = L.len * scale; const w = meters * UW[dia];
      rows.push({ layer: name, n: L.n, meters, dia, diaFromName: fromName, kg: w }); kg += w; lenAll += meters;
    });
    return { rows, kg, meters: lenAll };
  }

  const api = { parse, rebarCallouts, rebarFromLayers, barSchedule, printedTotals, compareToPrinted, regionHint, columnSchedule, columnTies, UW, REBAR_LAYER };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Dxf = api;
})(typeof window !== 'undefined' ? window : globalThis);

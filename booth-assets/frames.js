/* from now on 포토 프레임 (부스와 휴대폰이 같이 씀). 12/02 아래쪽에 단색 프레임 15장 추가(손글씨 마커 3, 오늘의 사진 2, 브랜드 도형 무늬 2, 레퍼런스 8)
   12/02 밤: 여러 장 받기(drawFrame의 img에 배열을 주면 여러 칸 프레임은 칸마다 차례로, 모자라면 처음부터)와 프레임 없음(none) 추가.
   12/02 밤: 사용자가 피그마에서 고친 15장(새 판 Today's 분홍, Polaroid 주황 포함)은 맨 아래 FIG 표대로 피그마 그림(frames-figma 폴더)을 그대로 쓴다.
   방명록 카드 시안3(피그마 희윤작업실2 방명록 5793:8071, 컴포넌트 3A 5814:5914 / 3B 5814:5952 / 3C 5814:5989 / 3D 5814:6031)의
   레이어 값(그라디언트 정지점, 변환, 레이어 흐림)을 그대로 옮겨 그린다. 좌표는 카드 900x1200(10px = 1mm) 기준.
   흐림은 낮은 해상도에서 상자 흐림 세 번(가우시안 근사)으로 계산해 키운다. 피그마 레이어 흐림 반지름 r은 표준편차 r/2로 본다. */
(function (global) {
  'use strict';
  const CW = 900, CH = 1200;

  /* ---------- 워드마크(피그마 6290:13739를 벡터로 뽑은 것, 192.394 x 26.312) ---------- */
  const WM_W = 192.394, WM_H = 26.3123;
  const WM_D = [
    'M4.80836 1.78571C6.02637 0.936922 7.35472 0.652579 7.97857 0.567701C9.47668 0.342773 10.7244 0.622872 11.3737 0.822336V4.52728C10.9196 4.41269 10.1854 4.27264 9.28146 4.38723C8.85706 4.4424 8.20774 4.52728 7.52872 4.95167C7.38867 5.03655 6.03061 5.94051 5.88632 7.44285V7.92242H10.6692V11.6274H5.88632V25.6323H1.78245V11.6316H0V7.92666H1.78245V7.55744C1.78245 5.23601 2.91557 3.05888 4.83807 1.73054L4.80836 1.78571Z',
    'M16.121 25.6936H12.0469V16.5819C12.0469 16.0726 12.2463 12.0282 15.7518 9.39694C19.287 6.71054 23.2763 7.69937 23.7601 7.83942V11.5444C23.3909 11.4298 20.9888 10.8102 18.7523 12.3083C16.0065 14.1459 16.121 17.4859 16.121 17.6556V25.6894V25.6936Z',
    'M42.8562 16.8383C42.8562 21.8758 38.782 25.95 33.7445 25.95C28.707 25.95 24.6328 21.8758 24.6328 16.8383C24.6328 11.8007 28.707 7.72656 33.7445 7.72656C38.782 7.72656 42.8562 11.8007 42.8562 16.8383ZM38.6972 16.8383C38.6972 14.0924 36.4606 11.8856 33.7445 11.8856C31.0284 11.8856 28.7919 14.1222 28.7919 16.8383C28.7919 19.5544 31.0284 21.7909 33.7445 21.7909C36.4606 21.7909 38.6972 19.5544 38.6972 16.8383Z',
    'M49.3085 25.6971H45.2344V15.5117H49.3085V25.6971Z',
    'M60.7929 25.6932H56.7188V15.5078H60.7929V25.6932Z',
    'M72.2773 25.6932H68.2031V15.5078H72.2773V25.6932Z',
    'M64.4756 7.69922C68.7747 7.69922 72.2845 11.1792 72.2845 15.508H68.2103C68.2103 13.4412 66.5424 11.8031 64.5053 11.8031C62.4683 11.8031 60.8004 13.471 60.8004 15.508H56.7262C56.7262 13.4412 55.0584 11.8031 53.0213 11.8031C50.9842 11.8031 49.3164 13.471 49.3164 15.508H45.2422C45.2422 11.2089 48.7222 7.69922 53.051 7.69922C55.3427 7.69922 57.3798 8.68805 58.8227 10.2456C60.236 8.68805 62.3028 7.69922 64.5945 7.69922H64.4799H64.4756Z',
    'M97.0657 25.6953H92.9915V16.5836C92.9915 13.9524 90.8399 11.8007 88.2086 11.8007C85.5774 11.8007 83.4257 13.9524 83.4257 16.5836V25.6953H79.3516V16.5836C79.3516 11.6904 83.3111 7.72656 88.2086 7.72656C93.1061 7.72656 97.0657 11.6861 97.0657 16.5836V25.6953Z',
    'M117.637 16.8383C117.637 21.8758 113.563 25.95 108.526 25.95C103.488 25.95 99.4141 21.8758 99.4141 16.8383C99.4141 11.8007 103.488 7.72656 108.526 7.72656C113.563 7.72656 117.637 11.8007 117.637 16.8383ZM113.478 16.8383C113.478 14.0924 111.242 11.8856 108.526 11.8856C105.81 11.8856 103.573 14.1222 103.573 16.8383C103.573 19.5544 105.81 21.7909 108.526 21.7909C111.242 21.7909 113.478 19.5544 113.478 16.8383Z',
    'M124.001 18.1659C124.001 20.2327 125.669 21.8708 127.706 21.8708C129.743 21.8708 131.411 20.203 131.411 18.1659V7.98047H135.485V18.1659C135.485 20.2327 137.153 21.8708 139.19 21.8708C141.227 21.8708 142.895 20.203 142.895 18.1659V7.98047H146.969V18.1659C146.969 22.465 143.489 25.9747 139.19 25.9747C136.898 25.9747 134.861 24.9859 133.418 23.4283C132.005 24.9859 129.938 25.9747 127.676 25.9747C123.377 25.9747 119.897 22.4947 119.867 18.1659V7.98047H123.941C123.958 11.3756 123.98 14.7707 123.997 18.1659H124.001Z',
    'M172.38 16.8383C172.38 21.8758 168.305 25.95 163.268 25.95C158.23 25.95 154.156 21.8758 154.156 16.8383C154.156 11.8007 158.23 7.72656 163.268 7.72656C168.305 7.72656 172.38 11.8007 172.38 16.8383ZM168.195 16.8383C168.195 14.0924 165.959 11.8856 163.242 11.8856C160.526 11.8856 158.29 14.1222 158.29 16.8383C158.29 19.5544 160.526 21.7909 163.242 21.7909C165.959 21.7909 168.195 19.5544 168.195 16.8383Z',
    'M192.386 25.6953H188.312V16.5836C188.312 13.9524 186.16 11.8007 183.529 11.8007C180.898 11.8007 178.746 13.9524 178.746 16.5836V25.6953H174.672V16.5836C174.672 11.6904 178.631 7.72656 183.529 7.72656C188.426 7.72656 192.386 11.6861 192.386 16.5836V25.6953Z'
  ];
  let wmP = null;
  // 피그마 내보내기용 묶음 표시(SVG 기록기에만 있는 함수, 평소 캔버스에서는 아무 일 없음)
  const GB = (g, n) => { if (g.__begin) g.__begin(n); }, GE = g => { if (g.__end) g.__end(); };
  function wordmark(g, x, y, w, color, alpha) {
    if (!wmP) wmP = WM_D.map(d => new Path2D(d));
    GB(g, 'wordmark');
    const s = w / WM_W;
    g.save(); g.translate(x, y); g.scale(s, s);
    g.globalAlpha = alpha == null ? 1 : alpha; g.fillStyle = color;
    for (const p of wmP) g.fill(p);
    g.restore();
    GE(g);
  }
  function wordmarkSVG(color) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 192.394 26.3123" fill="' + color + '">' + WM_D.map(d => '<path d="' + d + '"/>').join('') + '</svg>';
  }

  /* ---------- 칠 ---------- */
  const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + (a == null ? 1 : a) + ')'; };
  function inv(T) {
    const a = T[0][0], b = T[0][1], c = T[0][2], d = T[1][0], e = T[1][1], f = T[1][2], det = a * e - b * d;
    return [[e / det, -b / det, (b * f - c * e) / det], [-d / det, a / det, (c * d - a * f) / det]];
  }
  const ap = (M, x, y) => [M[0][0] * x + M[0][1] * y + M[0][2], M[1][0] * x + M[1][1] * y + M[1][2]];
  // box: {x,y,w,h} 카드 좌표. p: {t:'S'|'L'|'R', c, o, stops:[[pos,hex,a]], tf}
  // 지금 변환 위에 경로가 이미 만들어져 있다고 보고 칠한다.
  function fillPaint(g, box, p) {
    g.save();
    g.globalAlpha *= (p.o == null ? 1 : p.o);
    if (p.t === 'S') { g.fillStyle = hexA(p.c, 1); g.fill(); g.restore(); return; }
    const Ti = inv(p.tf);
    const abs = (u, v) => { const q = ap(Ti, u, v); return [box.x + q[0] * box.w, box.y + q[1] * box.h]; };
    let gr;
    if (p.t === 'L') {
      const a = abs(0, 0.5), b = abs(1, 0.5);
      gr = g.createLinearGradient(a[0], a[1], b[0], b[1]);
    } else {
      const c = abs(0.5, 0.5), ex = abs(1, 0.5), ey = abs(0.5, 1);
      g.transform(ex[0] - c[0], ex[1] - c[1], ey[0] - c[0], ey[1] - c[1], c[0], c[1]);
      gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    }
    for (const s of p.stops) gr.addColorStop(Math.min(1, Math.max(0, s[0])), hexA(s[1], s[2]));
    g.fillStyle = gr; g.fill();
    g.restore();
  }
  function shapePath(g, n) {
    g.beginPath();
    if (n.shape === 'E') g.ellipse(n.x + n.w / 2, n.y + n.h / 2, n.w / 2, n.h / 2, 0, 0, Math.PI * 2);
    else if (n.r) { const r = Math.min(n.r, n.w / 2, n.h / 2); g.roundRect ? g.roundRect(n.x, n.y, n.w, n.h, r) : g.rect(n.x, n.y, n.w, n.h); }
    else g.rect(n.x, n.y, n.w, n.h);
  }
  function drawNode(g, n) {
    shapePath(g, n);
    for (const p of n.fills) fillPaint(g, n, p);
  }

  /* ---------- 흐림: 낮은 해상도 premultiplied 상자 흐림 3회 ---------- */
  function boxPass(src, dst, w, h, r, horiz) {
    const n = 2 * r + 1, inv = 1 / n;
    if (horiz) {
      for (let y = 0; y < h; y++) {
        const row = y * w * 4;
        for (let ch = 0; ch < 4; ch++) {
          let acc = 0;
          for (let i = -r; i <= r; i++) acc += src[row + Math.min(w - 1, Math.max(0, i)) * 4 + ch];
          for (let x = 0; x < w; x++) {
            dst[row + x * 4 + ch] = acc * inv;
            const xo = Math.max(0, x - r), xi = Math.min(w - 1, x + r + 1);
            acc += src[row + xi * 4 + ch] - src[row + xo * 4 + ch];
          }
        }
      }
    } else {
      for (let x = 0; x < w; x++) {
        for (let ch = 0; ch < 4; ch++) {
          let acc = 0;
          for (let i = -r; i <= r; i++) acc += src[(Math.min(h - 1, Math.max(0, i)) * w + x) * 4 + ch];
          for (let y = 0; y < h; y++) {
            dst[(y * w + x) * 4 + ch] = acc * inv;
            const yo = Math.max(0, y - r), yi = Math.min(h - 1, y + r + 1);
            acc += src[(yi * w + x) * 4 + ch] - src[(yo * w + x) * 4 + ch];
          }
        }
      }
    }
  }
  function gaussBlurCanvas(c, sigma) {
    const w = c.width, h = c.height, g = c.getContext('2d', { willReadFrequently: true });
    const id = g.getImageData(0, 0, w, h), d = id.data;
    const A = new Float32Array(d.length), B = new Float32Array(d.length);
    for (let i = 0; i < d.length; i += 4) { const a = d[i + 3] / 255; A[i] = d[i] * a; A[i + 1] = d[i + 1] * a; A[i + 2] = d[i + 2] * a; A[i + 3] = d[i + 3]; }
    // 상자 세 번으로 가우시안 근사(각 상자 반지름)
    const boxes = (() => { const n = 3, wIdeal = Math.sqrt(12 * sigma * sigma / n + 1); let wl = Math.floor(wIdeal); if (wl % 2 === 0) wl--; const wu = wl + 2; const m = Math.round((12 * sigma * sigma - n * wl * wl - 4 * n * wl - 3 * n) / (-4 * wl - 4)); const out = []; for (let i = 0; i < n; i++) out.push(((i < m ? wl : wu) - 1) / 2); return out; })();
    for (const r of boxes) { if (r < 1) continue; boxPass(A, B, w, h, r | 0, true); boxPass(B, A, w, h, r | 0, false); }
    for (let i = 0; i < d.length; i += 4) { const a = A[i + 3]; d[i + 3] = a; const k = a > 0.5 ? 255 / a : 0; d[i] = A[i] * k; d[i + 1] = A[i + 1] * k; d[i + 2] = A[i + 2] * k; }
    g.putImageData(id, 0, 0);
  }
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  // 카드 좌표 노드 하나를 흐려서 g(카드 좌표 -> 화소 배율 S)에 얹는다
  function drawBlurred(g, S, W, H, n, blurR) {
    const sigma = blurR / 2;                    // 카드 단위
    const k = Math.max(1, Math.min(8, sigma * S / 6));   // 낮춘 배율: 흐림 표준편차가 낮은 해상도에서 6화소쯤
    const pad = sigma * 3.2;
    const x0 = Math.floor((n.x - pad) * S / k), y0 = Math.floor((n.y - pad) * S / k);
    const x1 = Math.ceil((n.x + n.w + pad) * S / k), y1 = Math.ceil((n.y + n.h + pad) * S / k);
    const cx0 = Math.max(x0, Math.floor(-pad * S / k)), cy0 = Math.max(y0, Math.floor(-pad * S / k));
    const cx1 = Math.min(x1, Math.ceil((W + pad * S) / k)), cy1 = Math.min(y1, Math.ceil((H + pad * S) / k));
    const c = mk(cx1 - cx0, cy1 - cy0), cg = c.getContext('2d');
    cg.setTransform(S / k, 0, 0, S / k, -cx0, -cy0);
    drawNode(cg, n);
    gaussBlurCanvas(c, sigma * S / k);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = n.op == null ? 1 : n.op;
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(c, cx0 * k, cy0 * k, c.width * k, c.height * k);
    g.restore();
  }

  /* ---------- 시안3 네 장의 레이어(피그마에서 잰 값) ---------- */
  const SPHERE = { shape: 'E', x: -17, y: 230, w: 934, h: 934, blur: 34.17, fills: [{ t: 'R', o: 0.75, tf: [[1, 0, 0], [0, 1, 0]], stops: [[0, '#ff8c4d', 1], [0.42, '#ff9659', 0.95], [0.72, '#ffb088', 0.5], [1, '#ffc3a4', 0]] }] };
  const DESIGNS = {
    peach: {   // 3A 주황 구
      name: 'Peach', ko: '살구', wm: { x: 50, y: 150, w: 800, c: '#ffffff' }, from: 0.9, line: 0.6, lines: [560, 640, 720, 800, 880], lineA: 0.5, lineC: '#ffffff', lineX: 210, lineW: 480,
      layers: [
        { x: 0, y: 0, w: 900, h: 1200, fills: [{ t: 'L', tf: [[0, 1, 0], [-1, 0, 1]], stops: [[0, '#f8dccb', 1], [1, '#f3c6ac', 1]] }] },
        SPHERE,
        { shape: 'E', x: 500, y: -160, w: 560, h: 554, blur: 110, fills: [{ t: 'S', c: '#ffe6a8', o: 0.4 }] }
      ]
    },
    sky: {     // 3B 파랑 바탕 주황 구
      name: 'Sky', ko: '하늘', wm: { x: 50, y: 150, w: 800, c: '#ffffff', under: true }, from: 0.95, line: 0.65, lines: [580, 660, 740, 820, 900], lineA: 0.5, lineC: '#ffffff', lineX: 210, lineW: 480,
      layers: [
        { x: 0, y: 0, w: 900, h: 1200, fills: [{ t: 'L', tf: [[0, 1, 0], [-1, 0, 1]], stops: [[0, '#bed4f8', 1], [1, '#b1caf3', 1]] }] },
        'WORDMARK',
        SPHERE
      ]
    },
    light: {   // 3C 세로 빛
      name: 'Light', ko: '빛', wm: { x: 257.38, y: 175, w: 385.23, c: '#ffffff' }, from: 0.95, line: 0.7, lines: [560, 640, 720, 800, 880], lineA: 0.55, lineC: '#ffffff', lineX: 210, lineW: 480,
      layers: [
        { x: 0, y: 0, w: 900, h: 1200, fills: [{ t: 'S', c: '#bcd5fa' }] },
        { shape: 'E', x: -234, y: -200, w: 468, h: 1600, blur: 90, fills: [{ t: 'S', c: '#a9c9fa' }] },
        { shape: 'E', x: 781, y: -200, w: 389, h: 1600, blur: 90, fills: [{ t: 'S', c: '#b8d3fb' }] },
        { shape: 'E', x: 674, y: -57, w: 428.76, h: 1465.85, blur: 82.45, fills: [{ t: 'S', c: '#a9c9fa' }] },
        { shape: 'E', x: -347, y: -93, w: 1071, h: 1466, blur: 82.45, fills: [{ t: 'S', c: '#a9c9fa' }] },
        { shape: 'E', x: 675, y: -57, w: 428, h: 1466, blur: 82.45, fills: [{ t: 'S', c: '#a9c9fa' }] },
        { x: 95, y: 0, w: 710, h: 1200, blur: 145.15, fills: [{ t: 'S', c: '#ffffff', o: 0.35 }, { t: 'R', o: 0.65, tf: [[0, 0.82, 0.06], [-0.82, 0, 0.91]], stops: [[0, '#ffffff', 1], [1, '#ffffff', 1]] }] },
        { x: 233, y: 109, w: 771, h: 771, r: 2913.1, blur: 122.48, fills: [{ t: 'S', c: '#ffffff' }, { t: 'R', o: 0.59, tf: [[0, 0.82, 0.06], [-0.82, 0, 0.91]], stops: [[0, '#ff6d1e', 1], [1, '#ffbe9b', 1]] }] },
        'LINE0',
        { x: -101, y: 562, w: 706, h: 685, blur: 126.14, fills: [{ t: 'S', c: '#ffffff' }, { t: 'R', o: 0.59, tf: [[0, 0.82, 0.06], [-0.82, 0, 0.91]], stops: [[0, '#ff6d1e', 1], [1, '#ffbe9b', 1]] }] }
      ]
    },
    sunset: {  // 3D 노을
      name: 'Sunset', ko: '노을', wm: { x: 257.38, y: 175, w: 385.23, c: '#ffa06c' }, from: 0.95, line: 0.7, lines: [400, 480, 560, 640, 720, 800], lineA: 1, lineC: '#ecdfd5', lineX: 90, lineW: 720,
      layers: [
        { x: 0, y: 0, w: 900, h: 1200, fills: [{ t: 'S', c: '#ffffff' }, { t: 'L', o: 0.64, tf: [[0, 1, 0], [-1, 0, 1]], stops: [[0, '#fbf6f1', 1], [0.42, '#fbf0e7', 1], [0.66, '#ffd3b6', 1], [0.86, '#ffa06a', 1]] }] },
        { shape: 'E', x: 430, y: 840, w: 630, h: 560, blur: 120, fills: [{ t: 'L', o: 0.78, tf: [[0, 1.27, 0], [-1.27, 0, 1.13]], stops: [[0, '#b9d3fa', 1], [1, '#91bdff', 1]] }] },
        { shape: 'E', x: -180, y: 900, w: 684, h: 500, blur: 110, fills: [{ t: 'R', o: 0.1, tf: [[0, 0.82, 0.18], [-0.82, 0, 0.91]], stops: [[0, '#ff8c4d', 1], [1, '#fff5ef', 1]] }] }
      ]
    }
  };
  const ORDER = ['none', 'peach', 'sky', 'light', 'sunset'];   // none = 프레임 없음(맨 앞)

  // 카드 바탕(사진 자리와 상관없는 부분)을 W x H 캔버스에 그린다. 같은 크기는 저장해 둔다.
  const cache = new Map();
  function background(id, W, H, opts) {
    opts = opts || {};
    const key = id + '|' + W + 'x' + H + '|' + (opts.guestbook ? 'gb' : 'ph');
    if (cache.has(key)) return cache.get(key);
    const D = DESIGNS[id], c = mk(W, H), g = c.getContext('2d'), S = W / CW;
    for (const L of D.layers) {
      if (L === 'WORDMARK') { if (opts.guestbook) wordmark(g, D.wm.x * S, D.wm.y * S, D.wm.w * S, D.wm.c); continue; }
      if (L === 'LINE0') { if (opts.guestbook) { g.save(); g.globalAlpha = D.lineA; g.fillStyle = D.lineC; g.fillRect(D.lineX * S, D.lines[0] * S, D.lineW * S, 2 * S); g.restore(); } continue; }
      if (L.blur) drawBlurred(g, S, W, H, L, L.blur);
      else { g.save(); g.setTransform(S, 0, 0, S, 0, 0); drawNode(g, L); g.restore(); }
    }
    cache.set(key, c);
    return c;
  }

  // 방명록 카드 원본 그대로(검증용)
  function guestbookCard(id, W) {
    const D = DESIGNS[id], H = W * CH / CW, S = W / CW, c = mk(W, H), g = c.getContext('2d');
    g.drawImage(background(id, W, H, { guestbook: true }), 0, 0);
    if (!D.wm.under) wordmark(g, D.wm.x * S, D.wm.y * S, D.wm.w * S, D.wm.c);
    g.fillStyle = D.lineC;
    D.lines.forEach((y, i) => { if (id === 'light' && i === 0) return; g.globalAlpha = D.lineA; g.fillRect(D.lineX * S, y * S, D.lineW * S, 2 * S); });
    g.globalAlpha = 1;
    fromLine(g, S, D);
    return c;
  }
  function fromLine(g, S, D, dy) {
    dy = dy || 0;
    g.save();
    g.globalAlpha = D.from; g.fillStyle = '#ffffff';
    g.font = '500 ' + (28 * S) + 'px Poppins, "Pretendard Variable", Pretendard, sans-serif';
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.fillText('from.', 300 * S, (1103.8 + dy) * S);
    g.globalAlpha = D.line; g.fillRect(388 * S, (1105 + dy) * S, 230 * S, 2 * S);
    g.restore();
  }

  /* ---------- 사진 프레임 ----------
     카드 구성(로고 위, from. 아래)을 지키고 쓰는 줄 자리에 사진(4:5)을 넣는다.
     큰 로고 카드(살구, 하늘)는 로고 아래부터, 작은 로고 카드(빛, 노을)는 로고 아래 여백을 두고 사진. */
  const PHOTO = {
    peach: { x: 158, y: 312, w: 584, h: 730 },
    sky: { x: 158, y: 312, w: 584, h: 730 },
    light: { x: 135, y: 268, w: 630, h: 787.5 },
    sunset: { x: 135, y: 268, w: 630, h: 787.5 }
  };
  function cover(g, img, x, y, w, h) {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const k = Math.max(w / iw, h / ih), sw = w / k, sh = h / k;
    g.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
  }
  function rrect(g, x, y, w, h, r) {
    g.beginPath();
    if (g.roundRect) { g.roundRect(x, y, w, h, r); return; }
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  // g: 그릴 곳, W: 폭(높이는 4:3 비율로 W*4/3), img: 사진(없으면 빈 자리)
  // img: 사진 한 장 또는 여러 장 배열(12/02 밤). 한 칸 프레임은 첫 장, 여러 칸 프레임은 칸마다 차례로 넣고 모자라면 처음부터
  function drawFrame(g, id, W, img, opts) {
    opts = opts || {};
    const imgs = Array.isArray(img) ? img.filter(Boolean) : (img ? [img] : []); img = imgs[0] || null;
    if (FIG[id]) { if (figReady(id)) return drawFig(g, id, W, imgs, opts); loadFig(); }   // 피그마에서 고친 프레임(맨 아래 FIG), 그림이 오기 전엔 아래 코드 그림
    if (DESIGNS[id] && DESIGNS[id].draw) {   // 12/02 추가 프레임: 폭 1080 좌표로 그림
      const D2 = DESIGNS[id], H2 = Math.round(W * D2.ratio), u = W / 1080;
      g.save(); g.scale(u, u); D2.draw(g, img, opts, u, imgs); g.restore();
      return { W, H: H2 };
    }
    const D = DESIGNS[id], H = Math.round(W * CH / CW), S = W / CW, P = PHOTO[id];
    g.save();
    g.drawImage(background(id, W, H), 0, 0, W, H);
    if (D.wm.under) wordmark(g, D.wm.x * S, D.wm.y * S, D.wm.w * S, D.wm.c);
    const x = P.x * S, y = P.y * S, w = P.w * S, h = P.h * S, r = 26 * S;
    // 그림자(대시보드 흰 카드 그림자를 카드 크기에 맞춤)
    g.save();
    g.shadowColor = 'rgba(150,70,30,0.16)'; g.shadowBlur = 40 * S; g.shadowOffsetY = 14 * S;
    rrect(g, x, y, w, h, r); g.fillStyle = 'rgba(255,255,255,0.9)'; g.fill();
    g.restore();
    g.save(); rrect(g, x, y, w, h, r); g.clip();
    if (img) cover(g, img, x, y, w, h); else { g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(x, y, w, h); }
    g.restore();
    // 유리 테두리(칩과 같은 흰 90% 머리카락 선)
    g.save(); rrect(g, x + 0.75 * S, y + 0.75 * S, w - 1.5 * S, h - 1.5 * S, r); g.lineWidth = 1.5 * S; g.strokeStyle = 'rgba(255,255,255,0.75)'; g.stroke(); g.restore();
    if (!D.wm.under) wordmark(g, D.wm.x * S, D.wm.y * S, D.wm.w * S, D.wm.c);
    fromLine(g, S, D, 0);
    g.restore();
    return { W, H };
  }


  /* ================= 추가 프레임(12/02) =================
     사용자 지시: 그라데이션 없이 우리 색만, 로고는 작은 글씨 워드마크를 구석에.
     브랜드 네 장(심볼, 다이얼, 기록 카드, 조각)과 희윤작업실3 체험형 > 포토프레임(6633:24988) 레퍼런스 여섯 종
     (별 벽, I♥NY 스트립을 I♥FNO로(12/02 밤 PNO에서 FNO로 바꿈), 별 네컷, 도트 네컷, 마름모, 폴라로이드 세 색).
     좌표는 폭 1080 기준이고 ratio = 높이 / 폭. 사진은 한 장만 오므로 여러 칸 프레임은 같은 사진을 되풀이한다. */
  const BC = { orange: '#FF8C4D', ink: '#4B403B', paper: '#F2F0ED', white: '#FFFFFF', cream: '#FFE6A8', pink: '#F7A99A', apricot: '#FFBF98', sky: '#B1CAF3', warm: '#E2D4CC', ivory: '#EFE6DE' };
  const FEN = 'Poppins, "Pretendard Variable", Pretendard, sans-serif';
  const FKO = '"Pretendard Variable", Pretendard, Poppins, sans-serif';
  const TAU = Math.PI * 2;
  function coverAt(g, img, x, y, w, h, fx, fy) {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    const k = Math.max(w / iw, h / ih), sw = w / k, sh = h / k;
    const sx = Math.min(iw - sw, Math.max(0, iw * fx - sw / 2)), sy = Math.min(ih - sh, Math.max(0, ih * fy - sh / 2));
    g.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }
  const hasImg = img => !!(img && (img.naturalWidth || img.width));
  const pickImg = (imgs, k, fb) => (imgs && imgs.length) ? imgs[k % imgs.length] : fb;   // 여러 칸: k번째 칸 사진
  // 사진 칸(fy = 얼굴이 오는 세로 위치, 가로로 긴 칸은 위쪽을 씀)
  function photoIn(g, img, x, y, w, h, r, fy) {
    g.save(); rrect(g, x, y, w, h, r || 0); g.clip();
    if (hasImg(img)) coverAt(g, img, x, y, w, h, 0.5, fy == null ? 0.42 : fy);
    else { g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(x, y, w, h); }
    g.restore();
  }
  function wmAt(g, x, y, w, color) { wordmark(g, x, y, w, color); return w * WM_H / WM_W; }
  // 작은 워드마크를 구석에(폭의 16%, 여백 5.5%)
  function wmCorner(g, W, H, corner, color, frac, margin) {
    const w = W * (frac || 0.16), h = w * WM_H / WM_W, m = W * (margin == null ? 0.055 : margin);
    wordmark(g, corner.indexOf('r') >= 0 ? W - m - w : m, corner.indexOf('b') >= 0 ? H - m - h : m, w, color);
    return { x: corner.indexOf('r') >= 0 ? W - m - w : m, y: corner.indexOf('b') >= 0 ? H - m - h : m, w, h };
  }
  function starPath(g, cx, cy, R, r, n, rot) {
    g.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = rot - Math.PI / 2 + i * Math.PI / n, d = i % 2 ? r : R;
      const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
      if (i) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.closePath();
  }
  // 하트(폭 w, 높이 0.9w, 왼쪽 위 기준)
  function heartPath(g, x, y, w) {
    const s = w / 100;
    g.beginPath(); g.moveTo(x + 50 * s, y + 90 * s);
    g.bezierCurveTo(x + 20 * s, y + 68 * s, x, y + 50 * s, x, y + 28 * s);
    g.bezierCurveTo(x, y + 12 * s, x + 12 * s, y, x + 27 * s, y);
    g.bezierCurveTo(x + 38 * s, y, x + 46 * s, y + 6 * s, x + 50 * s, y + 15 * s);
    g.bezierCurveTo(x + 54 * s, y + 6 * s, x + 62 * s, y, x + 73 * s, y);
    g.bezierCurveTo(x + 88 * s, y, x + 100 * s, y + 12 * s, x + 100 * s, y + 28 * s);
    g.bezierCurveTo(x + 100 * s, y + 50 * s, x + 80 * s, y + 68 * s, x + 50 * s, y + 90 * s);
    g.closePath();
  }
  const rand = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function shadowed(g, color, blur, dy, fn) { g.save(); g.shadowColor = color; g.shadowBlur = blur; g.shadowOffsetY = dy; fn(); g.restore(); }

  /* ---------- American Typewriter Semibold(I♥NY 로고 글꼴) 윤곽: 1000 단위, y 위쪽, 대문자 높이 671 ---------- */
  const AT = {F:{d:"M132 293V373L131 526Q131 584 98 584Q92 584 82 582Q65 579 54 579Q35 579 21.5 591.5Q8 604 8 624Q8 671 65 671Q67 671 71.5 671.0Q76 671 81 670L146 663Q165 661 185.5 660.0Q206 659 229 659Q254 659 335 662L447 666H446L497 669Q502 670 510.5 670.0Q519 670 527 670Q595 670 595 611Q595 601 593.5 588.0Q592 575 590 557Q588 539 586.5 526.0Q585 513 585 505Q585 497 585.5 489.0Q586 481 587 470Q588 459 588.5 447.0Q589 435 589 424Q589 371 538 371Q486 371 486 430Q486 437 486.0 447.5Q486 458 487 472Q487 475 487.5 478.5Q488 482 488 484Q489 493 489.0 500.5Q489 508 489 513Q489 556 470 564Q441 577 340 577Q259 577 249 565Q243 557 243 486V415Q243 398 248.0 393.5Q253 389 274 389H306Q352 389 352 421Q352 427 351.0 434.5Q350 442 349 450Q348 458 347.5 465.5Q347 473 347 478Q347 528 398 528Q447 528 447 472Q447 470 447.0 466.5Q447 463 446 459Q446 457 445.5 454.0Q445 451 445 447L439 395Q437 378 436.0 366.0Q435 354 435 346Q435 308 444 248Q447 227 447 207Q447 156 396 156Q347 156 347 210Q347 215 347.0 223.0Q347 231 348 240Q349 249 349.5 256.0Q350 263 350 268Q350 290 339 296Q334 300 306 300H276Q250 300 246 296Q243 293 243 263V149Q243 111 249.5 98.0Q256 85 275 85Q277 85 282.0 85.0Q287 85 294 86Q301 86 307.0 86.5Q313 87 317 87Q378 87 378 41Q378 21 363.0 8.0Q348 -5 327 -5Q316 -5 305.0 -3.5Q294 -2 279 0Q258 4 234.5 5.5Q211 7 186 7Q153 7 114 1L81 -4Q77 -4 74 -5H67Q8 -5 8 43Q8 87 54 87Q55 87 57.0 86.5Q59 86 62 86Q65 86 69.5 86.0Q74 86 80 85Q85 84 90.0 83.5Q95 83 99 83Q116 83 122.5 95.5Q129 108 130 141Z",w:619},I:{d:"M131 526Q131 584 98 584Q89 584 81 582Q64 579 52 579Q33 579 19.5 591.5Q6 604 6 624Q6 671 64 671Q67 671 72 671Q77 671 81 670L131 663Q145 661 159.5 660Q174 659 188 659Q201 659 217.5 660.5Q234 662 251 664L294 670Q298 671 302.5 671Q307 671 310 671Q369 671 369 624Q369 604 355 591.5Q341 579 323 579Q309 579 294 582Q284 584 276 584Q244 584 244 526V141Q244 83 276 83Q278 83 280.5 83Q283 83 288 84H295H294Q312 87 323 87Q369 87 369 43Q369 -5 310 -5H301Q299 -4 295 -4L244 4Q231 6 218.5 7Q206 8 194 8Q174 8 157 6.5Q140 5 124 3L80 -4Q76 -4 73 -5H63Q6 -5 6 43Q6 87 52 87Q53 87 55 86.5Q57 86 60 86Q63 86 68 85.5Q73 85 79 85Q84 84 88.5 83.5Q93 83 98 83Q131 83 131 141Z",w:382},P:{d:"M133 526Q133 584 100 584Q98 584 96 584Q94 584 89 583Q87 583 85 582.5Q83 582 81 582H83Q65 579 54 579Q7 579 7 624Q7 671 66 671Q71 671 75 671Q79 671 83 670H82L129 664Q153 661 185 661Q207 661 242 664H241Q280 668 310.5 669.5Q341 671 362 671Q428 671 471 661Q502 652 529.5 634.5Q557 617 576.5 593Q596 569 607.5 539.5Q619 510 619 477Q619 380 553.5 328.5Q488 277 362 277H293Q278 277 267 277Q256 277 251 278Q247 277 246.5 274.5Q246 272 246 262V243Q246 121 252 99Q256 83 279 83Q284 83 288 83.5Q292 84 297 85Q302 85 307.5 85.5Q313 86 316 86Q319 86 321 86.5Q323 87 325 87Q371 87 371 43Q371 -5 310 -5Q308 -4 306 -4Q304 -4 301.5 -4Q299 -4 297 -3L249 4Q229 7 191 7Q159 7 138 4L82 -4Q79 -4 76 -5H68Q8 -5 8 42Q8 62 21.5 74.5Q35 87 54 87Q68 87 83 84Q87 84 91 83.5Q95 83 100 83Q133 83 133 141ZM250 568Q246 563 246 523V381Q246 368 270 365Q276 365 280 364.5Q284 364 289 364Q294 364 301.5 364.5Q309 365 322 365Q353 366 381 368Q409 370 432 375Q505 394 505 474Q505 583 365 583Q260 583 250 568Z",w:637},N:{d:"M307 619 306 620Q338 553 365.5 496Q393 439 420 384.5Q447 330 474.5 273Q502 216 534 149V465Q534 539 533 544Q526 581 503 584Q502 583 493.5 582.5Q485 582 480 581Q473 580 466.5 579.5Q460 579 455 579Q436 579 422 592.5Q408 606 408 623Q408 671 468 671Q473 671 475.5 671.5Q478 672 483 670L525 664Q539 662 552.5 661Q566 660 577 660Q599 660 641 666L675 671Q679 671 682 672H690Q748 672 748 625Q748 579 693 579Q688 579 685.5 578.5Q683 578 680 580H673Q654 580 648.5 570Q643 560 641 526Q641 512 640 498.5Q639 485 639 471L637 373V117Q637 43 619 13.5Q601 -16 555 -16Q498 -16 461 59L240 517V141Q240 83 273 83Q275 83 281 83.5Q287 84 294 84Q300 85 310.5 86Q321 87 319 87Q366 87 366 42Q366 -5 306 -5H299Q297 -4 294.5 -4Q292 -4 291 -4L252 2H253Q236 4 221 5.5Q206 7 193 7Q183 7 166.5 5.5Q150 4 131 2L84 -4Q80 -4 77 -5H67Q10 -5 10 42Q10 85 57 85Q58 85 60 84.5Q62 84 65 84H84Q93 81 103 81Q135 81 135 139V206L136 291V373L135 525Q135 584 102 584Q97 584 92 583Q90 583 88.5 582.5Q87 582 85 582Q77 580 69 579.5Q61 579 56 579Q9 579 9 624Q9 671 66 671Q69 671 74 671Q79 671 84 670Q107 668 125.5 666.5Q144 665 156 665Q168 665 197 668Q225 671 242 671Q263 671 275.5 664Q288 657 296 643Z",w:764},O:{d:"M319 -21Q184 -21 104 76Q27 173 27 334Q27 496 105 592Q184 688 324 688Q459 688 536 595Q615 502 615 347Q615 179 535 80Q459 -21 319 -21ZM321 592Q236 592 190 525Q144 458 144 335Q144 210 190 142.5Q236 75 320 75Q400 75 448 143Q498 212 498 338Q498 461 452.5 526.5Q407 592 321 592Z",w:655}};
  let atP = null;
  function atRun(g, str, x, base, capH, color) {
    if (!atP) { atP = {}; for (const k in AT) atP[k] = new Path2D(AT[k].d); }
    const s = capH / 671; let cx = x;
    g.save(); g.fillStyle = color;
    for (const ch of str) { g.save(); g.translate(cx, base); g.scale(s, -s); g.fill(atP[ch]); g.restore(); cx += AT[ch].w * s; }
    g.restore(); return cx - x;
  }
  const atW = (str, capH) => { let w = 0; for (const ch of str) w += AT[ch].w; return w * capH / 671; };
  // I♥NY 로고 짜임 그대로 'I ♥ / FNO' 두 줄, 가운데 맞춤. top = 첫 줄 대문자 윗선
  function iLove(g, cx, top, capH, ink, heart) {
    GB(g, 'I love FNO');
    const wI = atW('I', capH), hw = capH * 1.22, gap = capH * 0.06, l1 = wI + gap + hw, x1 = cx - l1 / 2;
    atRun(g, 'I', x1, top + capH, capH, ink);
    g.fillStyle = heart; heartPath(g, x1 + wI + gap, top - capH * 0.06, hw); g.fill();
    const w2 = atW('FNO', capH);
    atRun(g, 'FNO', cx - w2 / 2, top + capH * 2.3, capH, ink);
    GE(g);
  }
  // 스트립 사진 칸 테두리: 바깥 줄과 안 줄 사이에 하트와 작은 I♥FNO를 번갈아(레퍼런스 IMG_9852)
  function heartBand(g, x, y, w, h, b, ink, heart) {
    GB(g, 'heart band');
    const s = b * 0.84, step = b * 1.08;
    const item = (cx, cy, i) => {
      if (i % 2) iLove(g, cx, cy - s * 0.3 * 1.15, s * 0.3, ink, heart);
      else { g.fillStyle = heart; heartPath(g, cx - s * 0.4, cy - s * 0.36, s * 0.8); g.fill(); }
    };
    const n = 2 * Math.round((w - b) / step / 2) + 1, m = 2 * Math.round((h - b) / step / 2) + 1;
    for (let i = 0; i < n; i++) { const cx = x + b / 2 + (w - b) * i / (n - 1); item(cx, y + b / 2, i); item(cx, y + h - b / 2, i); }
    for (let i = 1; i < m - 1; i++) { const cy = y + b / 2 + (h - b) * i / (m - 1); item(x + b / 2, cy, i); item(x + w - b / 2, cy, i); }
    g.save(); g.strokeStyle = ink; g.lineWidth = 2.6;
    g.strokeRect(x + 1.3, y + 1.3, w - 2.6, h - 2.6);
    g.strokeRect(x + b - 1.3, y + b - 1.3, w - 2 * b + 2.6, h - 2 * b + 2.6);
    g.restore();
    GE(g);
  }

  // 2x2 네컷(같은 사진 넷), 흰 인화지 테두리
  function fourCut(g, img, u, top, imgs) {
    const m = 64, gap = 44, b = 12, cw = (1080 - 2 * m - gap) / 2, ch = cw * 1.25;
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const x = m + i * (cw + gap), y = top + j * (ch + gap);
      shadowed(g, 'rgba(40,24,12,0.18)', 22 * u, 8 * u, () => { g.fillStyle = BC.white; g.fillRect(x - b, y - b, cw + 2 * b, ch + 2 * b); });
      photoIn(g, pickImg(imgs, j * 2 + i, img), x, y, cw, ch, 0);
    }
    return top + 2 * ch + gap;
  }
  function polaroid(color) {
    return function (g, img, info, u) {
      g.fillStyle = color; g.fillRect(0, 0, 1080, 1560);
      wmCorner(g, 1080, 1560, 'tl', BC.ink, 0.16, 0.06);
      // 레퍼런스 NOON 카드의 세로 글자 자리: 왼쪽 날짜, 오른쪽 번호
      g.save(); g.font = '600 24px ' + FEN; g.fillStyle = BC.ink; g.textBaseline = 'middle';
      g.translate(46, 316); g.rotate(-Math.PI / 2); g.textAlign = 'right'; g.fillText(info.date || '2026.12.05', 0, 0); g.restore();
      g.save(); g.font = '600 24px ' + FEN; g.fillStyle = BC.ink; g.textBaseline = 'middle';
      g.translate(1034, 316); g.rotate(Math.PI / 2); g.textAlign = 'left'; g.fillText('No. ' + (info.no || '0001'), 0, 0); g.restore();
      const pw = 800, b = 38, phh = 760, ph = b + phh + 168, px = 140, py = (1560 - ph) / 2 + 24;
      shadowed(g, 'rgba(40,30,20,0.2)', 34 * u, 12 * u, () => { g.fillStyle = BC.white; g.fillRect(px, py, pw, ph); });
      photoIn(g, img, px + b, py + b, pw - 2 * b, phh, 0, 0.4);
      const ly = py + b + phh + 98;
      g.font = '500 32px ' + FEN; g.fillStyle = 'rgba(75,64,59,0.85)'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText('from.', px + 74, ly);
      g.fillStyle = 'rgba(75,64,59,0.25)'; g.fillRect(px + 170, ly + 4, 400, 2.4);
    };
  }

  /* ---------- 마커 손글씨(레퍼런스 DAILY LIFE 느낌): 둥근 끝 굵은 획, 글자마다 살짝 기울고 흔들림 ---------- */
  const MK = {
    F: { w: 0.6, s: [[[0.12, 0.05], [0.1, 0.95]], [[0.12, 0.07], [0.56, 0.03]], [[0.12, 0.48], [0.46, 0.46]]] },
    R: { w: 0.7, s: [[[0.12, 0.05], [0.11, 0.95]], [[0.12, 0.07], [0.4, 0.04], [0.58, 0.14], [0.6, 0.29], [0.5, 0.43], [0.3, 0.5], [0.14, 0.5]], [[0.34, 0.52], [0.66, 0.95]]] },
    O: { w: 0.84, o: [0.42, 0.5, 0.34, 0.45] },
    M: { w: 0.96, s: [[[0.08, 0.95], [0.12, 0.05], [0.48, 0.6], [0.84, 0.05], [0.88, 0.95]]] },
    N: { w: 0.78, s: [[[0.1, 0.95], [0.11, 0.05], [0.68, 0.94], [0.69, 0.05]]] },
    W: { w: 1.06, s: [[[0.04, 0.05], [0.24, 0.95], [0.53, 0.38], [0.8, 0.95], [1.0, 0.05]]] },
    ' ': { w: 0.2 }
  };
  const MK_SP = 0.06, MK_LW = 0.165;
  const markerW = (str, h) => { let w = 0; for (const ch of str) w += MK[ch].w; return (w + (str.length - 1) * MK_SP) * h; };
  function markerWord(g, str, x, top, h, color, seed) {
    const R = rand(seed || 5);
    GB(g, str);
    g.save(); g.strokeStyle = color; g.lineWidth = h * MK_LW; g.lineCap = 'round'; g.lineJoin = 'round';
    let cx = x;
    for (const ch of str) {
      const L = MK[ch], lw = L.w * h;
      if (L.s || L.o) {
        g.save(); g.translate(cx + lw / 2, top + h / 2 + (R() - 0.5) * h * 0.06); g.rotate((R() - 0.5) * 0.09); g.translate(-lw / 2, -h / 2);
        if (L.o) {
          const ox = L.o[0], oy = L.o[1], rx = L.o[2], ry = L.o[3], p1 = R() * TAU, p2 = R() * TAU, a0 = -Math.PI / 2 - 0.25;
          g.beginPath();
          for (let i = 0; i <= 64; i++) { const a = a0 + i / 64 * (TAU + 0.35), k = 1 + 0.035 * Math.sin(2 * a + p1) + 0.02 * Math.sin(3 * a + p2); const px = (ox + Math.cos(a) * rx * k) * h, py = (oy + Math.sin(a) * ry * k) * h; if (i) g.lineTo(px, py); else g.moveTo(px, py); }
          g.stroke();
        }
        for (const st of (L.s || [])) {
          g.beginPath(); g.moveTo(st[0][0] * h, st[0][1] * h);
          for (let i = 1; i < st.length; i++) {
            const a = st[i - 1], b = st[i], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, bow = (R() - 0.5) * 0.06 * d;
            g.quadraticCurveTo((mx - dy / d * bow) * h, (my + dx / d * bow) * h, b[0] * h, b[1] * h);
          }
          g.stroke();
        }
        g.restore();
      }
      cx += lw + MK_SP * h;
    }
    g.restore();
    GE(g);
  }
  const GOCHI = '"Gochi Hand", "Pretendard Variable", Poppins, sans-serif';
  // 레퍼런스(DAILY LIFE 네 색): 위 FROM, 아래 NOW ON 큰 마커 글씨, 가운데 인스탁스 미니, 옆 세로 손글씨 메모와 낙서 선
  function markerFrame(color) {
    return function (g, img, info, u) {
      g.fillStyle = BC.paper; g.fillRect(0, 0, 1080, 1440);
      const h = 205;
      markerWord(g, 'FROM', 58, -64, h, color, 3);
      markerWord(g, 'NOW ON', (1080 - markerW('NOW ON', h)) / 2, 1440 - h * 0.68, h, color, 9);
      GB(g, 'doodles'); g.save(); g.strokeStyle = color; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(84, 214); g.bezierCurveTo(58, 290, 112, 352, 88, 430); g.bezierCurveTo(70, 488, 96, 520, 104, 560); g.stroke();
      g.beginPath(); g.moveTo(1018, 70); g.bezierCurveTo(1046, 140, 1000, 200, 1024, 262); g.bezierCurveTo(1034, 290, 1052, 300, 1046, 318); g.bezierCurveTo(1038, 340, 1012, 326, 1022, 306); g.bezierCurveTo(1030, 292, 1040, 330, 1030, 360); g.stroke();
      g.beginPath(); g.moveTo(74, 1262); g.bezierCurveTo(140, 1240, 210, 1228, 262, 1230); g.bezierCurveTo(196, 1250, 152, 1268, 150, 1274); g.bezierCurveTo(220, 1260, 290, 1248, 340, 1246); g.stroke();
      g.restore(); GE(g);
      // 인스탁스 미니(54 x 86 mm, 사진 46 x 62 mm)를 폭 580으로
      const cw = 580, ch = cw * 86 / 54, x0 = (1080 - cw) / 2, y0 = 232, side = cw * 4 / 54, topm = cw * 5.5 / 54, phw = cw - 2 * side, phh = phw * 62 / 46;
      shadowed(g, 'rgba(40,30,20,0.18)', 26 * u, 10 * u, () => { rrect(g, x0, y0, cw, ch, 26); g.fillStyle = BC.white; g.fill(); });
      g.save(); g.strokeStyle = 'rgba(75,64,59,0.1)'; g.lineWidth = 2; rrect(g, x0 + 1, y0 + 1, cw - 2, ch - 2, 25); g.stroke(); g.restore();
      photoIn(g, img, x0 + side, y0 + topm, phw, phh, 2, 0.4);
      const note = (x, y, text) => {
        g.save(); g.translate(x, y); g.rotate(-Math.PI / 2); g.font = '400 40px ' + GOCHI; g.fillStyle = color; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
        g.fillText(text, 0, 0); const w = g.measureText(text).width;
        g.strokeStyle = color; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(-6, 12); g.quadraticCurveTo(w / 2, 17, w + 8, 10); g.stroke();
        g.restore();
      };
      note(172, 1130, (info.date || '2026.12.05').replace(/\./g, '. '));
      note(950, 900, 'no. ' + (info.no || '0001'));
    };
  }

  // 오늘의 사진(today's photo 레퍼런스 구성: 큰 사진 한 장 + 2x2 작은 사진과 번호). 12/02 오후 사용자 지시로 원을 크게 세 개만, 배치는 레퍼런스와 다르게.
  // mirror = true면 큰 사진이 오른쪽
  function todayFrame(bg, dot, mirror) {
    return function (g, img, info, u, imgs) {
      g.save();
      if (mirror) { g.translate(1080, 0); g.scale(-1, 1); }
      g.fillStyle = bg; g.fillRect(0, 0, 1080, 810);
      g.fillStyle = dot;
      // 원은 레퍼런스보다 크게 세 개만: 오른쪽 위 구석, 오른쪽 아래 구석, 큰 사진 가장자리에서 반쯤 나옴(글자와 겹치지 않게)
      GB(g, 'circles'); for (const c of [[1150, -60, 210], [1130, 880, 230], [540, 450, 110]]) { g.beginPath(); g.arc(c[0], c[1], c[2], 0, TAU); g.fill(); } GE(g);
      g.restore();
      const L = mirror ? 540 : 0, R0 = mirror ? 0 : 540;   // 큰 사진 x, 오른쪽 판 x
      photoIn(g, pickImg(imgs, 0, img), L, 0, 540, 810, 0, 0.42);
      const xs = [R0 + 33, R0 + 302.3], ys = [122.5, 435.8], w = 200, h = 252;
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) photoIn(g, pickImg(imgs, 1 + j * 2 + i, img), xs[i], ys[j], w, h, 0, 0.4);
      g.fillStyle = 'rgba(242,240,237,0.78)'; g.textAlign = 'center'; g.textBaseline = 'middle';
      // 12/02 \ubc24 \uc0ac\uc6a9\uc790 \uc218\uc815: \uc704 \uae00\uc740 FROM / NOW ON, (1)~(4) \ubc88\ud638\ub294 \ube8c
      g.font = '300 23px ' + FEN; g.fillText('FROM', xs[0] + w / 2, 93); g.fillText('NOW ON', xs[1] + w / 2, 93);
      g.textAlign = 'left';
      wmAt(g, mirror ? 378 : 562, 752, 140, BC.paper);
    };
  }

  const MORE = {
    /* 프레임 없음(12/02 밤 사용자 요청): 사진만 그대로, 부스 사진과 같은 4:5 */
    none: { name: 'Original', ko: '프레임 없음', ratio: 1.25, draw(g, img, info, u) {
      if (hasImg(img)) coverAt(g, img, 0, 0, 1080, 1350, 0.5, 0.5); else { g.fillStyle = '#EBE6E1'; g.fillRect(0, 0, 1080, 1350); }
    } },
    /* 브랜드 1, 2. 오늘의 사진(사용자 레퍼런스 today's photo, 736x552를 1080x810으로 1.4674배):
       왼쪽 절반 큰 사진, 오른쪽 판에 2x2 작은 사진과 (1)~(4), 위에 today's / photo, 뒤에 반쯤 가려진 원 일곱 개.
       레퍼런스 갈색 #453424와 하늘 원 #CBD8F8을 잉크와 하늘로, 두 번째는 주황 바탕과 크림 원으로 */
    todayInk: { name: "Today's", ko: '잉크', ratio: 0.75, draw: todayFrame(BC.ink, BC.sky) },
    todayOrange: { name: "Today's", ko: '주황', ratio: 0.75, draw: todayFrame('#FF9B64', BC.cream, true) },
    todayPink: { name: "Today's", ko: '분홍', ratio: 0.75, draw: todayFrame(BC.ink, '#F3B1BA') },   // 12/02 밤 사용자가 피그마에서 만든 새 판(6690:1348)
    /* 브랜드 3. 구체 점: 기록 구체(Orb 6290:14215) 블롭 색 다섯(크림 분홍 살구 주황 하늘)을 엇갈린 점 무늬로 */
    orb: { name: 'Orb', ko: '구체 점', ratio: 4 / 3, draw(g, img, info, u) {
      g.fillStyle = BC.white; g.fillRect(0, 0, 1080, 1440);
      const cs = [BC.cream, BC.pink, BC.apricot, BC.orange, BC.sky], wm = { x: 59, y: 1440 - 59 - 24 };
      GB(g, 'dots'); for (let j = 0; j < 11; j++) for (let i = 0; i < 8; i++) {
        const x = i * 160 + (j % 2) * 80 - 20, y = j * 150 - 10;
        if (x < wm.x + 173 + 50 && y > wm.y - 50) continue;
        g.fillStyle = cs[(i + j * 2) % 5]; g.beginPath(); g.arc(x, y, 46, 0, TAU); g.fill();
      } GE(g);
      const px = 240, py = 345, pw = 600, ph = 750, b = 18;
      shadowed(g, 'rgba(64,46,31,0.14)', 40 * u, 14 * u, () => { g.fillStyle = BC.white; g.fillRect(px - b, py - b, pw + 2 * b, ph + 2 * b); });
      photoIn(g, img, px, py, pw, ph, 0);
      wmCorner(g, 1080, 1440, 'bl', BC.ink);
    } },
    /* 브랜드 4. 연결 체크: 로고의 두 도형(둥근 사각과 원)을 번갈아 놓은 체크 무늬, 하늘 바탕(방명록 3B #B1CAF3) */
    connect: { name: 'Connect', ko: '연결', ratio: 4 / 3, draw(g, img, info, u) {
      g.fillStyle = BC.sky; g.fillRect(0, 0, 1080, 1440);
      const s = 180, wm = { x: 59, y: 1440 - 59 - 24 };
      g.fillStyle = BC.white; GB(g, 'shapes');
      for (let j = 0; j < 8; j++) for (let i = 0; i < 6; i++) {
        const x = i * s + s / 2, y = j * s + s / 2;
        if (x < wm.x + 173 + 60 && y > wm.y - 60) continue;
        if ((i + j) % 2) { g.beginPath(); g.arc(x, y, 58, 0, TAU); g.fill(); }
        else { rrect(g, x - 56, y - 56, 112, 112, 26); g.fill(); }
      } GE(g);
      photoIn(g, img, 240, 345, 600, 750, 0);
      wmCorner(g, 1080, 1440, 'bl', BC.white);
    } },
    /* 손글씨 마커(사용자 레퍼런스 DAILY LIFE): 주황, 하늘(3D #91BDFF), 잉크 */
    markerOrange: { name: 'Marker', ko: '주황', ratio: 4 / 3, draw: markerFrame(BC.orange) },
    markerSky: { name: 'Marker', ko: '하늘', ratio: 4 / 3, draw: markerFrame('#91BDFF') },
    markerInk: { name: 'Marker', ko: '잉크', ratio: 4 / 3, draw: markerFrame(BC.ink) },
    /* 레퍼런스 1. 별 벽(IMG_9862): 어두운 판에 여덟 갈래 별 격자, 가운데 작은 사진 */
    sparkle: { name: 'Sparkle', ko: '반짝', ratio: 4 / 3, draw(g, img, info, u) {
      g.fillStyle = BC.ink; g.fillRect(0, 0, 1080, 1440);
      const wm = { x: 1080 - 59 - 173, y: 1440 - 59 - 24, w: 173, h: 24 };
      g.fillStyle = '#B4ACA7';
      const cols = 5, rows = 7, sx = 1080 / cols, sy = 1440 / rows; GB(g, 'sparkles');
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const x = sx * (i + 0.5), y = sy * (j + 0.5);
        if (x > wm.x - 70 && y > wm.y - 70) continue;
        starPath(g, x, y, 74, 30, 8, 0.13); g.fill();
      } GE(g);
      photoIn(g, img, (1080 - 470) / 2, (1440 - 588) / 2 - 8, 470, 588, 0);
      wmCorner(g, 1080, 1440, 'br', BC.paper);
    } },
    /* 레퍼런스 2. I♥NY 스트립(IMG_9852)을 I♥FNO로(12/02 밤 사용자 지시로 PNO에서 바꿈): 글꼴은 American Typewriter 그대로, 빨강은 주황으로 */
    fno: { name: 'I♥FNO', ko: '스트립', ratio: 3, draw(g, img, info, u, imgs) {
      g.fillStyle = BC.white; g.fillRect(0, 0, 1080, 3240);
      const m = 54, ww = 972, wh = 700, band = 40, gap = 52;
      for (let i = 0; i < 3; i++) {
        const y = m + i * (wh + gap);
        photoIn(g, pickImg(imgs, i, img), m + band, y + band, ww - 2 * band, wh - 2 * band, 0, 0.36);
        heartBand(g, m, y, ww, wh, band, BC.ink, BC.orange);
      }
      iLove(g, 540, 2440, 210, BC.ink, BC.orange);
      wmCorner(g, 1080, 3240, 'br', BC.ink, 0.16, 0.05);
    } },
    /* 레퍼런스 3. 별 네컷(IMG_9859): 남색 대신 주황 바탕에 흰 다섯 갈래 별 */
    stars: { name: 'Stars', ko: '별 네컷', ratio: 4 / 3, draw(g, img, info, u, imgs) {
      g.fillStyle = '#FFA776'; g.fillRect(0, 0, 1080, 1440);
      const R = rand(11); g.fillStyle = BC.white; GB(g, 'stars');
      for (let j = 0; j < 9; j++) for (let i = 0; i < 7; i++) {
        const x = (i + 0.25 + (j % 2) * 0.5) * 170 + (R() - 0.5) * 60, y = (j + 0.4) * 170 + (R() - 0.5) * 60, r = 34 + R() * 42;
        starPath(g, x, y, r, r * 0.42, 5, (R() - 0.5) * 0.9); g.fill();
      } GE(g);
      fourCut(g, img, u, 64, imgs);
      wmCorner(g, 1080, 1440, 'bl', BC.white);
    } },
    /* 레퍼런스 4. 도트 네컷(IMG_9860): 흰 바탕 검정 점을 종이색과 잉크색으로 */
    dots: { name: 'Dots', ko: '도트 네컷', ratio: 4 / 3, draw(g, img, info, u, imgs) {
      g.fillStyle = BC.paper; g.fillRect(0, 0, 1080, 1440);
      g.fillStyle = BC.ink; GB(g, 'dots');
      for (let j = 0; j < 13; j++) for (let i = 0; i < 10; i++) { g.beginPath(); g.arc(i * 120 + (j % 2) * 60 - 10, j * 120 - 20, 24, 0, TAU); g.fill(); } GE(g);
      fourCut(g, img, u, 64, imgs);
      const box = { x: 59 - 18, y: 1440 - 59 - 26 - 14, w: 173 + 36, h: 26 + 28 };
      rrect(g, box.x, box.y, box.w, box.h, box.h / 2); g.fillStyle = BC.paper; g.fill();
      wmCorner(g, 1080, 1440, 'bl', BC.ink);
    } },
    /* 레퍼런스 5. 마름모(IMG_9861 빈티스트): 연어색과 크림 마름모를 기록 구체 분홍과 종이색으로, 가운데 작은 사진 */
    harlequin: { name: 'Harlequin', ko: '마름모', ratio: 4 / 3, draw(g, img, info, u) {
      g.fillStyle = BC.paper; g.fillRect(0, 0, 1080, 1440);
      const dw = 135, dh = 230; g.fillStyle = '#B4C2D3'; GB(g, 'diamonds');
      for (let j = -1; j <= 1440 / dh + 1; j++) for (let i = -1; i <= 1080 / dw + 1; i++) {
        const cx = i * dw, cy = j * dh;
        g.beginPath(); g.moveTo(cx, cy - dh / 2); g.lineTo(cx + dw / 2, cy); g.lineTo(cx, cy + dh / 2); g.lineTo(cx - dw / 2, cy); g.closePath(); g.fill();
      } GE(g);
      const pw = 470, ph = 588, px = (1080 - pw) / 2, py = (1440 - ph) / 2 - 8;
      g.fillStyle = BC.ink; g.fillRect(px - 10, py - 10, pw + 20, ph + 20);
      photoIn(g, img, px, py, pw, ph, 0);
      const t = wmCorner(g, 1080, 1440, 'br', BC.ink);
      void t;
    } },
    /* 레퍼런스 6. 폴라로이드 카드(NOON & NIGHT): 초록 회색 노랑을 하늘 모래 크림으로 */
    polaroidSky: { name: 'Polaroid', ko: '하늘', ratio: 1560 / 1080, draw: polaroid(BC.sky) },
    polaroidOrange: { name: 'Polaroid', ko: '주황', ratio: 1560 / 1080, draw: polaroid('#FFA776') },   // 12/02 밤 사용자가 피그마에서 만든 새 판(6690:1327)
    polaroidSand: { name: 'Polaroid', ko: '모래', ratio: 1560 / 1080, draw: polaroid(BC.warm) },
    polaroidCream: { name: 'Polaroid', ko: '크림', ratio: 1560 / 1080, draw: polaroid(BC.cream) }
  };
  for (const k in MORE) DESIGNS[k] = MORE[k];
  // 순서는 사용자가 피그마 섹션(6683:1178)에 놓은 줄 순서(12/02 밤 다섯 번째): 방명록 넷 / 오늘의 사진 잉크 분홍 주황과 폴라로이드 넷과 구체 점 /
  // 도트 반짝 연결 별 마름모, I♥FNO 스트립, 마커 셋. 맨 앞 none(프레임 없음)은 피그마에 없는 받기 화면 전용
  ORDER.push('todayInk', 'todayPink', 'todayOrange', 'polaroidSky', 'polaroidOrange', 'polaroidCream', 'polaroidSand', 'orb', 'dots', 'sparkle', 'connect', 'stars', 'harlequin', 'fno', 'markerOrange', 'markerSky', 'markerInk');
  function size(id, W) { const D = DESIGNS[id]; return { W, H: Math.round(W * (D.ratio || CH / CW)) }; }

  /* ================= 피그마에서 고친 프레임(12/02 밤) =================
     사용자가 희윤작업실3 `포토프레임 코드판 19장 (12/02)` 섹션 6683:1178에서 직접 고친 15장은 피그마 그림을 그대로 쓴다.
     frames-figma/<id>_u.png = 사진 아래층(바탕, 무늬, 카드), <id>_o.png = 사진 위층(글씨, 워드마크, 투명 PNG). 둘 다 폭 1080 원본 크기.
     뽑는 법: 피그마 프레임을 복제해 사진 칸과 날짜, 번호 글자를 지우고 마지막 사진 앞뒤로 나눈 뒤, 검정과 흰 바탕에서 각각 1배로 찍어
     두 장의 차이로 위층 투명도를 되살림. 여기서는 사진 칸과 날짜, 번호 글자만 그린다.
     slots: [x, y, w, h, 모서리, 얼굴 세로 위치], dyn: { k 종류, s 피그마 예시 글, f 글꼴, c 색, m 피그마 변환(캔버스 transform 순서), ink 예시 글 잉크 상자 왼쪽 위 }.
     그림을 아직 못 받았으면 위의 코드 그림으로 대신 그린다. 피그마를 다시 고치면 PNG만 같은 방법으로 다시 뽑고 FIG_V를 올린다. */
  const FIG_V = '1202d';
  const FIG_BASE = (() => { try { const s = document.currentScript && document.currentScript.src; if (s) return s.replace(/[^/]*$/, '') + 'frames-figma/'; } catch (e) { } return '/booth-assets/frames-figma/'; })();
  const GOCHI40 = '400 40px "Gochi Hand"', POP24 = '600 24px Poppins';
  const MK_SLOT = [[293, 291.1, 494, 665.9, 2, 0.4]];
  const MK_DYN = c => [{ k: 'date', s: '2026. 12. 01', f: GOCHI40, c, m: [0, -1, 1, 0, 132, 1130], ink: [2, 9.7] }, { k: 'no', s: 'no. 0001', f: GOCHI40, c, m: [0, -1, 1, 0, 910, 900], ink: [2, 12.6] }];
  const TD_L = [[0, 0, 540, 810, 0, 0.42], [573, 122.5, 200, 252, 0, 0.4], [842.3, 122.5, 200, 252, 0, 0.4], [573, 435.8, 200, 252, 0, 0.4], [842.3, 435.8, 200, 252, 0, 0.4]];
  const TD_R = [[540, 0, 540, 810, 0, 0.42], [33, 122.5, 200, 252, 0, 0.4], [302, 122.7, 200, 252, 0, 0.4], [33, 435.8, 200, 252, 0, 0.4], [302.3, 435.8, 200, 252, 0, 0.4]];
  const ONE = [[240, 345, 600, 750, 0, 0.42]], MID = [[305, 418, 470, 588, 0, 0.42]];
  const FOUR = [[64, 64, 454, 567.5, 0, 0.42], [562, 64, 454, 567.5, 0, 0.42], [64, 675.5, 454, 567.5, 0, 0.42], [562, 675.5, 454, 567.5, 0, 0.42]];
  const POL = [[178, 359, 724, 760, 0, 0.4]];
  // 방명록 네 장(12/02 밤 사용자가 피그마에서 고침): 사진 칸은 모서리 31.2, 그림자와 흰 테두리는 피그마 층에 들어 있음. 아래층은 그라디언트라 JPEG
  const GB_A = [[189.6, 374.4, 700.8, 876, 31.2, 0.5]], GB_B = [[162, 321.6, 756, 945, 31.2, 0.5]];
  const POL_DYN = [{ k: 'date', s: '2026.12.01', f: POP24, c: '#4b403b', m: [0, -1, 1, 0, 28, 433.6], ink: [1.1, 8.1] }, { k: 'no', s: 'No. 0001', f: POP24, c: '#4b403b', m: [0, 1, -1, 0, 1052, 316], ink: [1.7, 8.2] }];
  const FIG = {   // node: 피그마 프레임 id, ue: 아래층 파일 확장자(기본 png)
    peach: { node: '6687:1188', ue: 'jpg', slots: GB_A, dyn: [] },
    sky: { node: '6687:1226', ue: 'jpg', slots: GB_A, dyn: [] },
    light: { node: '6687:1263', ue: 'jpg', slots: GB_B, dyn: [] },
    sunset: { node: '6687:1307', ue: 'jpg', slots: GB_B, dyn: [] },
    markerOrange: { node: '6684:1178', slots: MK_SLOT, dyn: MK_DYN('#ff8c4d') },
    markerSky: { node: '6684:1207', slots: MK_SLOT, dyn: MK_DYN('#91bdff') },
    markerInk: { node: '6684:1236', slots: MK_SLOT, dyn: MK_DYN('#4b403b') },
    todayInk: { node: '6684:1265', slots: TD_L, dyn: [] },
    todayOrange: { node: '6684:1296', slots: TD_R, dyn: [] },
    todayPink: { node: '6690:1348', slots: TD_L, dyn: [] },
    orb: { node: '6684:1327', slots: ONE, dyn: [] },
    connect: { node: '6684:1430', slots: ONE, dyn: [] },
    stars: { node: '6684:2378', slots: FOUR, dyn: [] },
    dots: { node: '6684:2622', slots: FOUR, dyn: [] },
    harlequin: { node: '6684:2778', slots: MID, dyn: [] },
    polaroidSky: { node: '6684:2896', slots: POL, dyn: POL_DYN },
    polaroidOrange: { node: '6690:1327', slots: POL, dyn: POL_DYN },
    polaroidCream: { node: '6684:2940', slots: POL, dyn: POL_DYN },
    polaroidSand: { node: '6684:2918', slots: POL, dyn: POL_DYN }
  };
  const figImg = {};
  let figLoading = null;
  const figReady = id => !!(figImg[id] && figImg[id].u);
  // 받기 화면이 처음에 부름. 다 받으면(못 받은 것은 빼고) 받은 프레임 id 목록으로 끝남
  function loadFig() {
    if (figLoading) return figLoading;
    // 한 번 실패하면 잠깐 뒤 한 번 더 받음(받는 중 연결이 끊긴 경우)
    const one = (src, again) => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => again ? res(null) : setTimeout(() => one(src + '&r=1', true).then(res), 600); im.src = src; });
    figLoading = Promise.all(Object.keys(FIG).map(id => Promise.all([one(FIG_BASE + id + '_u.' + (FIG[id].ue || 'png') + '?v=' + FIG_V), one(FIG_BASE + id + '_o.png?v=' + FIG_V)])
      .then(([u, o]) => { figImg[id] = { u, o }; }))).then(() => Object.keys(FIG).filter(figReady));
    return figLoading;
  }
  function dynValue(t, info) {
    if (t.k === 'date') {
      const d = String(info.date || '').match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
      return d ? t.s.replace(/^(\d{4})(\D+)(\d{1,2})(\D+)(\d{1,2})$/, (_, y, a, mo, b, dd) => d[1] + a + d[2].padStart(2, '0') + b + d[3].padStart(2, '0')) : t.s;
    }
    if (t.k === 'no') return info.no ? t.s.replace(/\d+/, String(info.no)) : t.s;
    return t.s;
  }
  // 피그마 예시 글의 잉크 상자 왼쪽 위에 맞춰 그림(숫자가 바뀌어도 기준선과 시작점은 같음)
  function dynText(g, t, info) {
    g.save(); g.transform(t.m[0], t.m[1], t.m[2], t.m[3], t.m[4], t.m[5]);
    g.font = t.f; g.fillStyle = t.c; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    const ms = g.measureText(t.s);
    g.fillText(dynValue(t, info), t.ink[0] + (ms.actualBoundingBoxLeft || 0), t.ink[1] + (ms.actualBoundingBoxAscent || 0));
    g.restore();
  }
  function drawFig(g, id, W, imgs, info) {
    const F = FIG[id], L = figImg[id], H = Math.round(W * (DESIGNS[id].ratio || CH / CW)), u = W / 1080;
    g.save(); g.drawImage(L.u, 0, 0, W, H); g.scale(u, u);
    F.slots.forEach((s, k) => photoIn(g, pickImg(imgs, k, null), s[0], s[1], s[2], s[3], s[4], s[5]));
    g.restore();
    g.save(); if (L.o) g.drawImage(L.o, 0, 0, W, H); g.scale(u, u);
    for (const t of F.dyn) dynText(g, t, info);
    g.restore();
    return { W, H };
  }

  // 부스(peach 840)도 피그마 그림을 쓰도록 불러오기를 바로 시작(받기 화면은 load()로 같은 약속을 기다림)
  try { if (typeof Image !== 'undefined') loadFig(); } catch (e) { }

  global.FNOFrames = { ORDER, DESIGNS, PHOTO, wordmark, wordmarkSVG, WM_W, WM_H, background, guestbookCard, drawFrame, size, gaussBlurCanvas, CW, CH, FIG, load: loadFig, figReady };
})(window);

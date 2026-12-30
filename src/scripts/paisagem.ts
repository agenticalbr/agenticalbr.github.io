/**
 * Paisagens em partículas da Agentical, geradas por código (canvas).
 * Uma cena por área do site, cada uma ligada ao argumento daquela área:
 *  - lago:        home, a calma de quem já tem cultura (noite, lua, reflexo)
 *  - constelacao: manifesto, as estrelas se ligam e formam o ∀ ("para todo")
 *  - vila:        produtos, seis casas acendem e um fio ciano liga todas
 *  - amanhecer:   CTA final, o sol nasce conforme a página rola
 * Fora da tela a animação pausa; com "reduzir movimento", fica um quadro parado.
 */

export type NomeCena = 'lago' | 'constelacao' | 'vila' | 'amanhecer';

const CEU = ['#323353', '#393b62', '#43467a', '#4b4f8c', '#5a61a3', '#646eb4', '#7f86c6', '#9ea3dc', '#bcbdeb', '#d6d6f5', '#e6e6fa', '#f4f4fd', '#ffffff'];
const CIANO = '#00d1ff';
const LUZ = '#e6e6fa';
const CHAO = '#2b2d50';
const NOITE = '#232440';
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16 - 0.5);

const hash = (x: number, y = 0) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const suave = (x: number, seed: number) => {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return hash(i, seed) * (1 - u) + hash(i + 1, seed) * u;
};
const relevo = (x: number, seed: number) =>
  suave(x * 0.035, seed) * 0.6 + suave(x * 0.09, seed + 7) * 0.28 + suave(x * 0.22, seed + 13) * 0.12;
const limita = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const bayer = (x: number, y: number) => BAYER[(((y % 4) + 4) % 4) * 4 + (((x % 4) + 4) % 4)];

type Brilho = { x: number; y: number; r: number; k: number };

interface Tela {
  cols: number;
  rows: number;
  px: (x: number, y: number, cor: string, alpha?: number, encolhe?: number) => void;
}

/** Cor do céu com pontilhado; curva > 1 deixa o topo escuro. */
function ceu(x: number, y: number, horiz: number, curva: number, brilho?: Brilho, extra = 0) {
  let t = Math.pow(limita(y / horiz), curva) + extra;
  if (brilho) {
    const d = Math.hypot(x - brilho.x, (y - brilho.y) * 1.1);
    t += Math.exp(-(d * d) / (brilho.r * brilho.r * 18)) * brilho.k;
  }
  const v = t * (CEU.length - 3) + bayer(x, y) * 1.1;
  return CEU[Math.round(limita(v, 0, CEU.length - 1))];
}

/** Água que reflete o que já foi pintado acima do horizonte, escurecendo para o fundo. */
function agua(tl: Tela, horiz: number, t: number, corAcima: (x: number, y: number) => string, faixa?: { x: number; r: number; forca: number }) {
  for (let y = horiz; y < tl.rows; y++) {
    const fundo = (y - horiz) / Math.max(1, tl.rows - horiz);
    const onda = Math.round(Math.sin(y * 0.9 + t * 1.4) * (1 + fundo * 2));
    for (let x = 0; x < tl.cols; x++) {
      const yr = Math.max(0, horiz - 1 - Math.round((y - horiz) * 0.9));
      const xr = limita(x + onda, 0, tl.cols - 1);
      let cor = corAcima(xr, yr);
      const idx = CEU.indexOf(cor);
      const passo = Math.round(fundo * 6 + bayer(x, y) * 1.2) + 1;
      cor = idx >= 0 ? CEU[Math.max(0, idx - passo)] : passo > 3 ? '#43467a' : cor;
      tl.px(x, y, cor);
      if (faixa && Math.abs(x - faixa.x) < faixa.r * (1 - fundo * 0.6) && hash(x, y + Math.floor(t * 3)) > 1 - faixa.forca) tl.px(x, y, LUZ);
      else if (hash(x * 3, y + Math.floor(t * 2.5)) > 0.992) tl.px(x, y, CIANO, 0.8);
    }
  }
}

function linhaPixels(x0: number, y0: number, x1: number, y1: number) {
  const pts: [number, number][] = [];
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, x = x0, y = y0;
  for (;;) {
    pts.push([x, y]);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
  return pts;
}

interface Cena {
  montar(cols: number, rows: number): void;
  desenhar(tl: Tela, t: number, progresso: number, parado: boolean): void;
}

// ---------- lago (home) ----------
function cenaLago(): Cena {
  let horiz = 0, topos: number[][] = [];
  const cores = [['#8e94d0', '#9ea3dc'], ['#5a61a3', '#646eb4'], ['#393b62', '#43467a']];
  return {
    montar(cols, rows) {
      horiz = Math.round(rows * 0.68);
      const e = rows / 60;
      topos = [
        Array.from({ length: cols }, (_, x) => horiz - Math.round((5 + relevo(x / e, 3) * 14) * e)),
        Array.from({ length: cols }, (_, x) => horiz - Math.round((2 + relevo(x / e + 40, 11) * 10) * e)),
        Array.from({ length: cols }, (_, x) => horiz - Math.round((0.5 + relevo(x / e + 90, 23) * 4) * e)),
      ];
    },
    desenhar(tl, t) {
      const lua = { x: Math.round(tl.cols * 0.72), y: Math.round(horiz * 0.5), r: Math.max(2.5, tl.rows / 22) };
      const brilho = { ...lua, k: 0.35 };
      const acima = (x: number, y: number) => {
        for (let k = topos.length - 1; k >= 0; k--) if (y >= topos[k][x]) return cores[k][0];
        return ceu(x, y, horiz, 2.2, brilho);
      };
      for (let y = 0; y < horiz; y++)
        for (let x = 0; x < tl.cols; x++) {
          let c = -1;
          for (let k = topos.length - 1; k >= 0; k--) if (y >= topos[k][x]) { c = k; break; }
          if (c >= 0) {
            const prof = (y - topos[c][x]) / Math.max(1, horiz - topos[c][x]);
            tl.px(x, y, y === topos[c][x] ? '#bcbdeb' : cores[c][prof + bayer(x, y) * 0.6 > 0.45 ? 1 : 0]);
            continue;
          }
          const dl = Math.hypot(x - lua.x, (y - lua.y) * 1.1);
          tl.px(x, y, dl < lua.r ? (dl < lua.r - 1 ? '#ffffff' : '#f1f1fd') : ceu(x, y, horiz, 2.2, brilho));
        }
      estrelasSobreCeu(tl, horiz * 0.42, t, (x, y) => topos.some((tp) => y >= tp[x]));
      agua(tl, horiz, t, acima, { x: lua.x, r: lua.r * 0.8, forca: 0.5 });
      margens(tl, horiz, t);
    },
  };
}

function estrelasSobreCeu(tl: Tela, ate: number, t: number, coberto: (x: number, y: number) => boolean) {
  const grande = tl.cols < 80 ? 1 : 1.5;
  for (let y = 0; y < ate; y++)
    for (let x = 0; x < tl.cols; x++)
      if (hash(x, y) > 0.985 && !coberto(x, y)) {
        const b = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.6 + hash(y, x) * 1.6) + hash(x + y) * 6));
        tl.px(x, y, '#ffffff', b, grande);
      }
}

function margens(tl: Tela, horiz: number, t: number) {
  const { cols, rows } = tl;
  for (let x = 0; x < cols; x++) {
    const esq = x / cols < 0.34 ? Math.round(horiz + 3 + (x / cols / 0.34) ** 1.6 * (rows - horiz)) : rows;
    const dp = (cols - x) / cols;
    const dir = dp < 0.22 ? Math.round(horiz + 2 + (dp / 0.22) ** 1.4 * (rows - horiz)) : rows;
    const topo = Math.min(esq, dir);
    for (let y = topo; y < rows; y++) tl.px(x, y, y - topo < 1 ? CHAO : NOITE);
    if (topo < rows && hash(x, 5) > 0.45) {
      const alt = 1 + Math.floor(hash(x, 9) * 3);
      const balanco = Math.sin(t * 1.2 + x * 0.5) > 0.6 ? 1 : 0;
      for (let k = 1; k <= alt; k++) tl.px(x + (k === alt ? balanco : 0), topo - k, CHAO);
    }
  }
}

// ---------- constelação (manifesto) ----------
function cenaConstelacao(): Cena {
  let horiz = 0, longe: number[] = [], perto: number[] = [];
  let vertices: [number, number][] = [], tracos: [number, number][][] = [];
  const CICLO = 14;
  return {
    montar(cols, rows) {
      horiz = Math.round(rows * 0.84);
      const e = rows / 60;
      longe = Array.from({ length: cols }, (_, x) => horiz - Math.round((3 + relevo(x / e + 15, 5) * 9) * e));
      perto = Array.from({ length: cols }, (_, x) => horiz - Math.round((0.5 + relevo(x / e + 70, 17) * 4) * e));
      // ∀ como no logo: dois braços que descem até um vértice e a barra perto do topo
      const estreito = cols < 80;
      const alt = Math.round(horiz * (estreito ? 0.26 : 0.4));
      const larg = Math.round(alt * 1.3);
      const x0 = estreito ? Math.round(cols / 2 - larg / 2) : Math.round(cols * 0.62);
      const y0 = Math.round(horiz * (estreito ? 0.56 : 0.2));
      const P = (u: number, v: number): [number, number] => [x0 + Math.round(u * larg), y0 + Math.round(v * alt)];
      const A = P(0, 0), B = P(1, 0), C = P(0.5, 1), D = P(0.14, 0.28), E = P(0.86, 0.28);
      vertices = [A, B, C, D, E];
      tracos = [linhaPixels(...A, ...C), linhaPixels(...C, ...B), linhaPixels(...D, ...E)];
    },
    desenhar(tl, t, _p, parado) {
      const fase = parado ? 0.7 : (t % CICLO) / CICLO;
      for (let y = 0; y < tl.rows; y++)
        for (let x = 0; x < tl.cols; x++) {
          if (y >= perto[x]) tl.px(x, y, y - perto[x] < 1 ? '#7f86c6' : NOITE);
          else if (y >= longe[x]) tl.px(x, y, y - longe[x] < 1 ? '#bcbdeb' : y - longe[x] < 3 && bayer(x, y) > 0 ? '#646eb4' : '#393b62');
          else tl.px(x, y, ceu(x, y, horiz, 3.4, { x: tl.cols * 0.3, y: horiz, r: tl.rows / 10, k: 0.2 }));
        }
      estrelasSobreCeu(tl, horiz * 0.85, t, (x, y) => y >= longe[x]);

      // luzes das casas na encosta: "todas as pessoas"
      for (let x = 0; x < tl.cols; x++) {
        const y = perto[x] + 1 + Math.floor(hash(x, 41) * 3);
        if (hash(x, 31) > 0.86 && y < tl.rows) {
          const acesa = Math.sin(t * 0.7 + hash(x, 7) * 20) > -0.6;
          if (acesa) tl.px(x, y, hash(x, 3) > 0.8 ? CIANO : LUZ, 0.9);
        }
      }

      // as estrelas do ∀ brilham, depois os traços se desenham, seguram e somem
      const some = fase > 0.88 ? 1 - (fase - 0.88) / 0.12 : 1;
      const acende = limita(fase / 0.12);
      const grande = tl.cols < 80 ? 0 : -1;
      vertices.forEach(([x, y], i) => {
        const pulso = 0.75 + 0.25 * Math.sin(t * 2 + i);
        tl.px(x, y, '#ffffff', (0.4 + 0.6 * acende) * pulso, grande);
      });
      const total = tracos.reduce((s, tr) => s + tr.length, 0);
      let feitos = Math.floor(limita((fase - 0.15) / 0.4) * total);
      for (const tr of tracos) {
        const n = Math.min(tr.length, feitos);
        for (let i = 1; i < n - (n === tr.length ? 1 : 0); i++) tl.px(tr[i][0], tr[i][1], CIANO, 0.9 * some);
        if (n > 0 && n < tr.length) tl.px(tr[n - 1][0], tr[n - 1][1], '#ffffff', some);
        feitos -= n;
      }
    },
  };
}

// ---------- vila (produtos) ----------
function cenaVila(destaque: number): Cena {
  let horiz = 0, chao = 0, morros: number[] = [];
  let casas: { x: number; w: number; h: number; janelas: [number, number][] }[] = [];
  let fio: [number, number][] = [];
  const CICLO = 12;
  return {
    montar(cols, rows) {
      horiz = Math.round(rows * 0.62);
      chao = horiz + Math.max(3, Math.round(rows * 0.12));
      const e = rows / 60;
      morros = Array.from({ length: cols }, (_, x) => horiz - Math.round((1 + relevo(x / e + 33, 9) * 8) * e));
      const n = 6;
      const passo = cols / n;
      const esc = Math.max(0.8, Math.min(1.8, rows / 28));
      casas = Array.from({ length: n }, (_, i) => {
        const w = Math.round((5 + Math.floor(hash(i, 2) * 4)) * esc);
        const h = Math.round((4 + Math.floor(hash(i, 8) * 7)) * esc);
        const x = Math.round(passo * i + passo / 2 - w / 2);
        const janelas: [number, number][] = [];
        for (let jy = chao - h + 1; jy < chao - 1; jy += 2)
          for (let jx = x + 1; jx < x + w - 1; jx += 2) janelas.push([jx, jy]);
        return { x, w, h, janelas };
      });
      const yFio = chao + 2;
      fio = [];
      const ini = casas[0].x + Math.floor(casas[0].w / 2), fim = casas[n - 1].x + Math.floor(casas[n - 1].w / 2);
      for (const c of casas) { const cx = c.x + Math.floor(c.w / 2); fio.push([cx, chao]); fio.push([cx, chao + 1]); }
      for (let x = ini; x <= fim; x++) fio.push([x, yFio]);
      fio.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    },
    desenhar(tl, t, _p, parado) {
      const fase = parado ? 0.8 : (t % CICLO) / CICLO;
      const brilho = { x: tl.cols * 0.2, y: horiz, r: tl.rows / 6, k: 0.4 };
      for (let y = 0; y < tl.rows; y++)
        for (let x = 0; x < tl.cols; x++) {
          if (y >= horiz) tl.px(x, y, y > chao + 4 ? NOITE : bayer(x, y) + (y - horiz) / (chao - horiz + 4) > 0.5 ? NOITE : CHAO);
          else if (y >= morros[x]) tl.px(x, y, y - morros[x] < 1 ? '#9ea3dc' : '#43467a');
          else tl.px(x, y, ceu(x, y, horiz, 2.4, brilho));
        }
      estrelasSobreCeu(tl, horiz * 0.5, t, () => false);

      const apaga = fase > 0.93;
      casas.forEach((c, i) => {
        // telhado em degraus e corpo
        const meio = c.x + (c.w - 1) / 2;
        for (let k = 0; k <= Math.ceil(c.w / 2); k++)
          for (let x = c.x; x < c.x + c.w; x++)
            if (Math.abs(x - meio) <= c.w / 2 - k) tl.px(x, chao - c.h - k, Math.abs(x - meio) > c.w / 2 - k - 1 ? '#bcbdeb' : '#5a61a3');
        for (let y = chao - c.h; y < chao; y++) for (let x = c.x; x < c.x + c.w; x++) tl.px(x, y, x === c.x || x === c.x + c.w - 1 ? '#7f86c6' : '#43467a');
        const ligada = i === destaque || (!apaga && fase > 0.05 + i * 0.08);
        c.janelas.forEach(([x, y], j) => {
          const acesa = ligada && (i === destaque || hash(x, y) < limita((fase - 0.05 - i * 0.08) / 0.08) + 0.2);
          const pisca = 0.85 + 0.15 * Math.sin(t * 3 + j);
          tl.px(x, y, acesa ? (i === destaque ? CIANO : LUZ) : '#2f3156', acesa ? pisca : 1);
        });
      });

      // fio ciano liga as casas, depois pulsos de luz correm por ele
      const ate = apaga ? 0 : Math.floor(limita((fase - 0.55) / 0.2) * fio.length);
      for (let i = 0; i < ate; i++) tl.px(fio[i][0], fio[i][1], CIANO, 0.5);
      if (fase > 0.75 && !apaga) {
        for (let k = 0; k < 3; k++) {
          const i = Math.floor(((t * 18 + k * fio.length / 3) % fio.length));
          tl.px(fio[i][0], fio[i][1], '#ffffff');
        }
      }
    },
  };
}

// ---------- amanhecer (CTA final) ----------
function cenaAmanhecer(): Cena {
  let horiz = 0;
  return {
    montar(cols, rows) {
      horiz = Math.round(rows * 0.64);
    },
    desenhar(tl, t, p) {
      const r = Math.max(3, tl.rows / 14);
      const sol = { x: Math.round(tl.cols * (tl.cols < 80 ? 0.5 : 0.7)), y: Math.round(horiz + r * 0.9 - p * r * 1.9), r };
      const brilho = { ...sol, k: 0.08 + 0.17 * p };
      const extra = p * 0.04;
      const acima = (x: number, y: number) => {
                if (Math.hypot(x - sol.x, (y - sol.y) * 1.1) < sol.r) return '#ffffff';
        return ceu(x, y, horiz, 2.8 - p * 0.6, brilho, extra);
      };
      for (let y = 0; y < horiz; y++) for (let x = 0; x < tl.cols; x++) {
        const noSol = Math.hypot(x - sol.x, (y - sol.y) * 1.1) < sol.r;
        tl.px(x, y, acima(x, y), 1, noSol ? -2.5 : 0); // sol com partículas maiores
      }
      estrelasSobreCeu(tl, horiz * 0.4 * (1 - p), t, () => false);
      agua(tl, horiz, t, acima, sol.y < horiz ? { x: sol.x, r: sol.r * (0.6 + p * 0.6), forca: 0.3 + p * 0.4 } : undefined);
    },
  };
}

const FABRICA: Record<NomeCena, (destaque: number) => Cena> = {
  lago: cenaLago,
  constelacao: cenaConstelacao,
  vila: cenaVila,
  amanhecer: cenaAmanhecer,
};

export function iniciarPaisagem(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const host = canvas.parentElement as HTMLElement;
  const nome = (canvas.dataset.cena || 'lago') as NomeCena;
  const cena = (FABRICA[nome] || cenaLago)(Number(canvas.dataset.destaque ?? -1));
  const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rolagem = nome === 'amanhecer';

  let w = 0, h = 0, cel = 10, escala = 1, cols = 0, rows = 0;
  let raf = 0, visivel = true, ultimo = 0;

  // Partículas: cada célula vira um ponto fino, como o campo do hero.
  // Quanto mais clara a cor, maior e mais opaco o ponto; o fundo escuro some.
  const lum = new Map<string, number>();
  const luminancia = (cor: string) => {
    let v = lum.get(cor);
    if (v === undefined) {
      const n = parseInt(cor.slice(1), 16);
      v = (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
      lum.set(cor, v);
    }
    return v;
  };
  const mouse = { x: -9999, y: -9999, alvoX: -9999, alvoY: -9999, ativo: false };
  const RAIO = 130;
  let agora = 0;

  const tela: Tela = {
    get cols() { return cols; },
    get rows() { return rows; },
    px(x, y, cor, alpha = 1, encolhe = 0) {
      if (x < 0 || y < 0 || x >= cols || y >= rows) return;
      let cx = x * cel + cel / 2, cy = y * cel + cel / 2;
      // ondulação leve, para a paisagem respirar sem perder a forma
      cx += Math.sin(cy * 0.02 + agora * 0.7) * 1.6;
      cy += Math.cos(cx * 0.018 + agora * 0.5) * 1.2;
      const l = luminancia(cor);
      const ciano = cor === CIANO;
      const n = Math.max(0, (l - 0.17) / 0.83); // o marinho do fundo vale zero
      let tam = (ciano ? 2.4 : 1.1 + n * 2.3) * escala * (1 - encolhe * 0.12);
      let a = alpha * (ciano ? 1 : 0.3 + n * 0.7);
      let perto = 0;
      if (mouse.ativo) {
        const mx = cx - mouse.x, my = cy - mouse.y;
        const d = Math.hypot(mx, my);
        if (d < RAIO) {
          perto = 1 - d / RAIO;
          const f = perto * perto * 18;
          cx += (mx / (d || 1)) * f;
          cy += (my / (d || 1)) * f;
          a = Math.min(1, a + perto * 0.6);
          tam += perto * 1.2;
        }
      }
      ctx.globalAlpha = a;
      ctx.fillStyle = perto > 0.35 ? CIANO : cor;
      ctx.fillRect(cx - tam / 2, cy - tam / 2, tam, tam);
    },
  };

  function progresso() {
    if (!rolagem) return 1;
    if (reduzir) return 0.7;
    const r = host.getBoundingClientRect();
    const vh = window.innerHeight;
    return limita((vh - r.top) / (r.height * 0.95));
  }

  function montar() {
    const r = host.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = r.width; h = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    cel = w < 640 ? 8 : 10;
    escala = w < 640 ? 0.85 : 1;
    cols = Math.ceil(w / cel);
    rows = Math.ceil(h / cel);
    cena.montar(cols, rows);
  }

  function desenhar(tempo: number) {
    agora = tempo / 1000;
    mouse.x += (mouse.alvoX - mouse.x) * 0.15;
    mouse.y += (mouse.alvoY - mouse.y) * 0.15;
    ctx!.clearRect(0, 0, w, h);
    cena.desenhar(tela, tempo / 1000, progresso(), reduzir);
    ctx!.globalAlpha = 1;
  }

  function loop(tempo: number) {
    if (!visivel) return;
    // ~30 quadros por segundo: suave o bastante para as partículas
    if (tempo - ultimo > 32) { desenhar(tempo); ultimo = tempo; }
    raf = requestAnimationFrame(loop);
  }

  montar();
  if (reduzir) desenhar(0);
  else {
    const alvo = host.closest('section') || host;
    alvo.addEventListener('pointermove', (e) => {
      const r = host.getBoundingClientRect();
      mouse.alvoX = (e as PointerEvent).clientX - r.left;
      mouse.alvoY = (e as PointerEvent).clientY - r.top;
      if (!mouse.ativo) { mouse.x = mouse.alvoX; mouse.y = mouse.alvoY; }
      mouse.ativo = true;
    });
    alvo.addEventListener('pointerleave', () => { mouse.ativo = false; });
    new IntersectionObserver(([e]) => {
      visivel = e.isIntersecting && !document.hidden;
      cancelAnimationFrame(raf);
      if (visivel) raf = requestAnimationFrame(loop);
    }).observe(host);
  }

  let to = 0;
  new ResizeObserver(() => {
    clearTimeout(to);
    to = window.setTimeout(() => { montar(); desenhar(reduzir ? 0 : performance.now()); }, 120);
  }).observe(host);
}

// Arte do jogo "Objetos antigos": cada objeto desenhado em SVG na mão, no mesmo estilo dos
// outros jogos (contorno grosso, cores chapadas e uma sombra dura por baixo), para a página
// não depender de nenhum arquivo externo. Todos os desenhos usam a mesma régua: 400 x 400.

export const TINTA = "#1b1d4d";
export const LADO = 400;

const n = (v: number) => Math.round(v * 10) / 10;

const C = {
  madeira: "#c98a4b",
  madeiraEsc: "#9b6030",
  madeiraClara: "#e6b57f",
  ferro: "#4f566b",
  ferroClaro: "#747d94",
  ferroEsc: "#353a50",
  metal: "#c7ced9",
  metalEsc: "#8d96a8",
  metalClaro: "#eef1f6",
  latao: "#e3ac40",
  lataoClaro: "#f7d983",
  lataoEsc: "#b37d1c",
  preto: "#30334d",
  pretoClaro: "#4d5272",
  creme: "#f6ead0",
  branco: "#ffffff",
  vermelho: "#e24a3f",
  vermelhoEsc: "#b32a22",
  vermelhoClaro: "#f39a8f",
  azul: "#3b6fd2",
  azulEsc: "#264c9e",
  azulClaro: "#9dbcf2",
  verdeAgua: "#5fb39a",
  verdeAguaClaro: "#9ad6c1",
  laranja: "#f39a3d",
  vidro: "#e3f3fc",
  chama: "#ffad2b",
  chamaClara: "#fff3a6",
  brasa: "#ff7b2e",
  rosa: "#f4aabb",
  lcd: "#bcdc92",
  lcdEsc: "#3e5124",
  amarelo: "#f5c33b",
  bombril: "#bfc4ce",
  filme: "#7a3f22",
  cafe: "#6b3b1f",
};

// ---------------------------------------------------------------- formas básicas (viram "d" de path)

function ret(x: number, y: number, w: number, h: number, r = 0): string {
  if (!r) return `M${n(x)},${n(y)} H${n(x + w)} V${n(y + h)} H${n(x)} Z`;
  r = Math.min(r, w / 2, h / 2);
  return (
    `M${n(x + r)},${n(y)} H${n(x + w - r)} Q${n(x + w)},${n(y)} ${n(x + w)},${n(y + r)} V${n(y + h - r)} ` +
    `Q${n(x + w)},${n(y + h)} ${n(x + w - r)},${n(y + h)} H${n(x + r)} Q${n(x)},${n(y + h)} ${n(x)},${n(y + h - r)} ` +
    `V${n(y + r)} Q${n(x)},${n(y)} ${n(x + r)},${n(y)} Z`
  );
}
function elipse(cx: number, cy: number, rx: number, ry = rx): string {
  return `M${n(cx - rx)},${n(cy)} A${n(rx)},${n(ry)} 0 1 0 ${n(cx + rx)},${n(cy)} A${n(rx)},${n(ry)} 0 1 0 ${n(cx - rx)},${n(cy)} Z`;
}
/** Contorno "de nuvem": liga os pontos com arcos para fora (palha de aço, por exemplo). */
function nuvem(cx: number, cy: number, r: number, pontas: number, curvatura = 0.62): string {
  const p: [number, number][] = [];
  for (let i = 0; i < pontas; i++) {
    const a = (i / pontas) * Math.PI * 2;
    const rr = r * (i % 2 ? 0.92 : 1);
    p.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
  }
  let d = `M${n(p[0][0])},${n(p[0][1])}`;
  for (let i = 1; i <= p.length; i++) {
    const [x0, y0] = p[i - 1];
    const [x1, y1] = p[i % p.length];
    const rr = n(Math.hypot(x1 - x0, y1 - y0) * curvatura);
    d += ` A${rr},${rr} 0 0 1 ${n(x1)},${n(y1)}`;
  }
  return d + " Z";
}

/** Monta o SVG de um objeto em camadas, já com a sombra dura por baixo. */
class Arte {
  private sombra: string[] = [];
  private camadas: string[] = [];

  /** Forma fechada e preenchida, com contorno. */
  forma(d: string, cor: string, contorno = 7): this {
    this.sombra.push(`<path d="${d}" fill="${TINTA}" stroke="${TINTA}" stroke-width="${contorno}"/>`);
    this.camadas.push(`<path d="${d}" fill="${cor}" stroke="${TINTA}" stroke-width="${contorno}"/>`);
    return this;
  }

  /** Tubo: um traço grosso com contorno (alças, hastes, fios). */
  tubo(d: string, largura: number, cor: string, contorno = 6): this {
    this.sombra.push(`<path d="${d}" fill="none" stroke="${TINTA}" stroke-width="${largura}"/>`);
    this.camadas.push(
      `<path d="${d}" fill="none" stroke="${TINTA}" stroke-width="${largura}"/>` +
        `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${n(largura - contorno * 2)}"/>`
    );
    return this;
  }

  /** Linha de detalhe por cima. */
  traco(d: string, cor: string, largura = 5, opacidade = 1): this {
    this.camadas.push(
      `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${largura}"${opacidade < 1 ? ` opacity="${opacidade}"` : ""}/>`
    );
    return this;
  }

  /** Mancha sem contorno (brilho, sombra interna). */
  mancha(d: string, cor: string, opacidade = 1): this {
    this.camadas.push(`<path d="${d}" fill="${cor}" stroke="none"${opacidade < 1 ? ` opacity="${opacidade}"` : ""}/>`);
    return this;
  }

  /** Texto (sem sombra). */
  texto(x: number, y: number, txt: string, tamanho: number, cor: string, extra = ""): this {
    this.camadas.push(
      `<text x="${x}" y="${y}" font-size="${tamanho}" fill="${cor}" text-anchor="middle" font-family="system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif" font-weight="900"${extra ? " " + extra : ""}>${txt}</text>`
    );
    return this;
  }

  /** Abre um grupo com transform (vale para a sombra também); fechar com fim(). */
  grupo(transform: string): this {
    this.sombra.push(`<g transform="${transform}">`);
    this.camadas.push(`<g transform="${transform}">`);
    return this;
  }
  fim(): this {
    this.sombra.push("</g>");
    this.camadas.push("</g>");
    return this;
  }

  svg(): string {
    return (
      `<svg viewBox="0 0 ${LADO} ${LADO}" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">` +
      `<g transform="translate(0 10)" opacity="0.2">${this.sombra.join("")}</g>${this.camadas.join("")}</svg>`
    );
  }
}

// ---------------------------------------------------------------- fáceis

function disquete(): string {
  return new Arte()
    .forma("M74,54 H310 L346,90 V326 Q346,346 326,346 H74 Q54,346 54,326 V74 Q54,54 74,54 Z", "#3a62c9")
    .mancha("M70,66 H96 V334 H70 Q66,334 66,330 V70 Q66,66 70,66 Z", "#6289e0", 0.7)
    .forma(ret(122, 54, 164, 100, 8), C.metal)
    .forma(ret(232, 74, 30, 60, 3), C.preto, 5)
    .mancha(ret(132, 64, 88, 8, 3), C.metalClaro)
    .forma("M92,196 Q92,186 102,186 H298 Q308,186 308,196 V346 H92 Z", C.branco)
    .forma("M92,196 Q92,186 102,186 H298 Q308,186 308,196 V214 H92 Z", C.vermelho, 5)
    .traco("M118,250 H282 M118,284 H282 M118,318 H246", "#c9cfdd", 5)
    .forma(ret(318, 314, 16, 16, 2), C.preto, 4)
    .svg();
}

function fitaCassete(): string {
  const dentes = (cx: number, cy: number) => {
    let d = "";
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      d += `M${n(cx + 8 * Math.cos(a))},${n(cy + 8 * Math.sin(a))} L${n(cx + 14 * Math.cos(a))},${n(cy + 14 * Math.sin(a))} `;
    }
    return d;
  };
  return new Arte()
    .forma(ret(38, 96, 324, 220, 20), "#3d415f")
    .forma(ret(56, 114, 288, 136, 10), C.creme, 5)
    .mancha("M58,148 H342 V176 H58 Z", C.laranja)
    .mancha("M58,176 H342 V190 H58 Z", C.vermelho)
    .traco("M82,132 H230", "#cdbb98", 6)
    .forma(elipse(316, 132, 12), C.branco, 4)
    .texto(316, 139, "A", 17, TINTA)
    .forma("M128,166 H272 Q300,166 300,194 Q300,222 272,222 H128 Q100,222 100,194 Q100,166 128,166 Z", "#5b3b2a", 5)
    .mancha(elipse(150, 194, 31), "#7b5038")
    .mancha(elipse(250, 194, 24), "#7b5038")
    .forma(elipse(150, 194, 17), C.branco, 4)
    .forma(elipse(250, 194, 17), C.branco, 4)
    .traco(dentes(150, 194) + dentes(250, 194), "#3d415f", 4)
    .forma("M112,316 L128,268 H272 L288,316 Z", "#2a2d45", 5)
    .forma(elipse(154, 296, 8), C.preto, 4)
    .forma(elipse(246, 296, 8), C.preto, 4)
    .forma(ret(186, 282, 10, 16, 2), C.preto, 3)
    .forma(ret(204, 282, 10, 16, 2), C.preto, 3)
    .forma(elipse(58, 296, 7), C.metal, 4)
    .forma(elipse(342, 296, 7), C.metal, 4)
    .svg();
}

function telefoneDeDisco(): string {
  // furos do disco: o 1 perto das 2 horas e o 0 perto das 5, de 30 em 30 graus pelo alto
  const cx = 200, cy = 270;
  const a = new Arte();
  // fio enrolado, do fone até a base
  let fio = "M66,198";
  for (let i = 0; i < 9; i++) {
    const y = 210 + i * 13;
    fio += ` C48,${y - 6} 40,${y + 10} 56,${y + 8} C66,${y + 6} 62,${y - 4} 52,${y + 2}`;
  }
  fio += " C46,330 60,334 70,330";
  a.tubo(fio, 9, C.vermelhoEsc, 3);
  a.forma(ret(50, 324, 300, 28, 12), C.vermelhoEsc)
    .forma("M62,336 C60,294 72,240 98,212 C112,198 130,194 152,194 H248 C270,194 288,198 302,212 C328,240 340,294 338,336 Z", C.vermelho)
    .mancha("M104,222 C118,206 134,204 152,204 H178 C140,214 116,240 106,290 C100,270 98,240 104,222 Z", C.vermelhoClaro, 0.6)
    .forma("M100,204 Q100,186 116,184 H140 Q156,186 156,204 Z", C.vermelhoEsc, 6)
    .forma("M244,204 Q244,186 260,184 H284 Q300,186 300,204 Z", C.vermelhoEsc, 6)
    .forma(
      "M54,184 C50,150 66,132 96,130 H128 C140,130 146,124 152,118 C176,96 224,96 248,118 C254,124 260,130 272,130 H304 C334,132 350,150 346,184 C344,196 334,202 320,202 H286 C276,202 270,196 268,186 L264,172 C240,154 160,154 136,172 L132,186 C130,196 124,202 114,202 H80 C66,202 56,196 54,184 Z",
      C.vermelho
    )
    .mancha("M164,112 C188,100 212,100 236,112 C212,108 188,108 164,112 Z", C.vermelhoClaro, 0.9)
    .mancha("M68,150 C74,140 86,138 98,138 C86,144 78,152 74,166 C68,164 66,158 68,150 Z", C.vermelhoClaro, 0.8)
    .forma(elipse(cx, cy, 66), C.metalClaro, 6);
  for (let i = 0; i < 10; i++) {
    const g = ((60 - i * 30) * Math.PI) / 180;
    const x = cx + 45 * Math.sin(g), y = cy - 45 * Math.cos(g);
    a.forma(elipse(x, y, 11), C.branco, 4);
    a.texto(n(x), n(y + 5), String((i + 1) % 10), 13, TINTA);
  }
  const t = (118 * Math.PI) / 180;
  a.tubo(`M${n(cx + 54 * Math.sin(t))},${n(cy - 54 * Math.cos(t))} L${n(cx + 76 * Math.sin(t))},${n(cy - 76 * Math.cos(t))}`, 10, C.metalEsc, 3);
  a.forma(elipse(cx, cy, 20), C.branco, 4).forma(elipse(cx, cy, 6), C.vermelho, 3);
  return a.svg();
}

function maquinaDeEscrever(): string {
  const a = new Arte()
    .forma(ret(132, 30, 136, 126), C.branco, 6)
    .traco("M148,56 H250 M148,76 H252 M148,96 H228 M148,116 H244", "#9aa3b8", 5)
    .tubo("M58,130 C44,110 46,90 64,78", 12, C.metal, 4)
    .forma(elipse(66, 76, 9), C.metal, 4)
    .forma("M80,132 H320 Q336,132 336,148 Q336,164 320,164 H80 Q64,164 64,148 Q64,132 80,132 Z", C.preto)
    .forma(elipse(50, 148, 20), C.pretoClaro)
    .forma(elipse(350, 148, 20), C.pretoClaro)
    .forma("M86,164 H314 L350,300 Q356,334 322,334 H78 Q44,334 50,300 Z", C.verdeAgua)
    .mancha("M92,174 H130 L104,318 H74 Q64,318 66,306 Z", C.verdeAguaClaro, 0.7)
    .forma("M148,164 A52,42 0 0 0 252,164 Z", C.preto, 5);
  const fileira = (y: number, x0: number, x1: number, q: number) => {
    for (let i = 0; i < q; i++) a.forma(elipse(x0 + ((x1 - x0) * i) / (q - 1), y, 10.5), C.creme, 4);
  };
  fileira(226, 108, 292, 9);
  fileira(256, 96, 304, 9);
  fileira(286, 106, 294, 8);
  a.forma(ret(124, 304, 152, 18, 9), C.creme, 4);
  return a.svg();
}

function gramofone(): string {
  // corneta: um cone que abre do pescoço (perto do braço) até a boca, em cima à esquerda
  const N = { x: 286, y: 236 }, M = { x: 150, y: 108 };
  const L = Math.hypot(M.x - N.x, M.y - N.y);
  const u = { x: (M.x - N.x) / L, y: (M.y - N.y) / L };
  const p = { x: -u.y, y: u.x };
  const raio = (s: number) => 11 + 99 * Math.pow(s / L, 2.4);
  const lado = (sinal: number) => {
    const pts: string[] = [];
    for (let i = 0; i <= 14; i++) {
      const s = (L * i) / 14;
      pts.push(`${n(N.x + u.x * s + sinal * p.x * raio(s))},${n(N.y + u.y * s + sinal * p.y * raio(s))}`);
    }
    return pts;
  };
  const e = lado(1), d = lado(-1);
  const corneta = `M${e[0]} L${e.slice(1).join(" L")} L${d.slice().reverse().join(" L")} Z`;
  const ang = (Math.atan2(p.y, p.x) * 180) / Math.PI;
  const boca = `M${n(M.x - p.x * 110)},${n(M.y - p.y * 110)} A110,36 ${n(ang)} 1 0 ${n(M.x + p.x * 110)},${n(M.y + p.y * 110)} A110,36 ${n(ang)} 1 0 ${n(M.x - p.x * 110)},${n(M.y - p.y * 110)} Z`;
  const dentro = `M${n(M.x - p.x * 84 + u.x * 4)},${n(M.y - p.y * 84 + u.y * 4)} A84,24 ${n(ang)} 1 0 ${n(M.x + p.x * 84 + u.x * 4)},${n(M.y + p.y * 84 + u.y * 4)} A84,24 ${n(ang)} 1 0 ${n(M.x - p.x * 84 + u.x * 4)},${n(M.y - p.y * 84 + u.y * 4)} Z`;
  // costuras da corneta
  const costura = (f: number) => {
    const pts: string[] = [];
    for (let i = 2; i <= 14; i++) {
      const s = (L * i) / 14;
      pts.push(`${n(N.x + u.x * s + f * p.x * raio(s))},${n(N.y + u.y * s + f * p.y * raio(s))}`);
    }
    return `M${pts.join(" L")}`;
  };
  return new Arte()
    .forma(ret(96, 280, 208, 72, 6), C.madeira)
    .mancha(ret(112, 296, 176, 44, 4), C.madeiraEsc, 0.35)
    .tubo("M304,316 H334 V336", 9, C.metal, 3)
    .forma(elipse(334, 340, 8), C.madeiraEsc, 4)
    .forma(ret(86, 268, 228, 16, 4), C.madeiraEsc, 6)
    .forma(elipse(196, 266, 92, 15), C.preto, 6)
    .mancha(elipse(196, 264, 70, 10), C.pretoClaro, 0.6)
    .forma(elipse(196, 266, 20, 5), C.vermelho, 3)
    .tubo("M290,262 L236,256", 10, C.latao, 3)
    .forma(elipse(228, 252, 14), C.metal, 5)
    .tubo("M290,262 C296,252 294,244 286,236", 16, C.latao, 4)
    .forma(corneta, C.latao, 6)
    .traco(costura(0.45) + " " + costura(-0.45), C.lataoEsc, 4, 0.8)
    .forma(boca, C.lataoClaro, 6)
    .mancha(dentro, C.lataoEsc, 0.85)
    .svg();
}

function lampiao(): string {
  return new Arte()
    .tubo("M118,152 C118,36 282,36 282,152", 9, C.metalEsc, 3)
    .forma(ret(174, 56, 52, 16, 8), C.madeira, 5)
    .tubo("M112,300 V178 Q112,150 142,142", 20, C.vermelho, 6)
    .tubo("M288,300 V178 Q288,150 258,142", 20, C.vermelho, 6)
    .forma("M168,122 H232 L224,100 H176 Z", C.vermelhoEsc, 6)
    .forma("M136,154 H264 L248,120 H152 Z", C.vermelho)
    .forma("M150,290 C112,252 112,190 150,154 H250 C288,190 288,252 250,290 Z", C.vidro)
    .mancha(elipse(200, 238, 54, 58), C.chamaClara, 0.45)
    .mancha("M152,176 C140,200 138,236 150,262 C144,236 146,204 160,180 Z", C.branco, 0.9)
    .forma("M200,268 C176,250 182,222 200,194 C218,222 224,250 200,268 Z", C.chama, 4)
    .mancha("M200,258 C190,248 192,232 200,218 C208,232 210,248 200,258 Z", C.chamaClara)
    .traco("M170,158 C152,200 152,246 170,286 M230,158 C248,200 248,246 230,286", C.metalEsc, 4)
    .forma(ret(146, 284, 108, 18, 4), C.metal, 6)
    .forma("M96,334 C96,308 120,298 150,298 H250 C280,298 304,308 304,334 C304,352 290,358 270,358 H130 C110,358 96,352 96,334 Z", C.vermelho)
    .mancha("M112,330 C112,316 126,308 150,308 H190 C150,312 128,320 124,344 C116,342 112,338 112,330 Z", C.vermelhoClaro, 0.7)
    .tubo("M262,302 L284,288", 8, C.metal, 3)
    .forma(elipse(288, 284, 10), C.metal, 5)
    .svg();
}

// ---------------------------------------------------------------- médios

function ferroACarvao(): string {
  const a = new Arte()
    .tubo("M170,206 V126", 18, C.ferro, 6)
    .tubo("M322,206 V126", 18, C.ferro, 6)
    .forma(ret(126, 94, 236, 42, 21), C.madeira)
    .mancha(ret(146, 102, 196, 8, 4), C.madeiraClara, 0.9)
    .forma("M44,302 C52,254 86,214 136,202 H344 Q358,202 358,216 V302 Z", C.ferro)
    .mancha("M74,280 C86,248 108,226 140,214 H172 C130,228 104,252 92,288 Z", C.ferroClaro, 0.6)
    .traco("M112,228 H358", C.ferroEsc, 5)
    .forma("M104,210 C98,190 110,174 124,178 C128,166 140,166 142,178 C152,176 156,188 146,194 L140,210 Z", C.ferroClaro, 5)
    .forma("M32,302 H362 Q368,302 368,308 V312 Q368,320 360,320 H46 Q30,320 30,310 Q30,302 32,302 Z", C.ferroEsc);
  for (const x of [148, 190, 232, 274, 316]) {
    a.forma(elipse(x, 266, 11), C.brasa, 4).mancha(elipse(x - 2, 263, 4), C.chamaClara);
  }
  return a.svg();
}

function moedorDeCafe(): string {
  const grao = (x: number, y: number, g: number) =>
    `<g transform="translate(${x} ${y}) rotate(${g})"><ellipse rx="10" ry="7" fill="${C.cafe}" stroke="${TINTA}" stroke-width="3"/><path d="M-7,0 C-2,-3 2,3 7,0" fill="none" stroke="${TINTA}" stroke-width="2.5"/></g>`;
  const a = new Arte()
    .forma("M106,186 L138,164 H318 L286,186 Z", C.madeiraClara)
    .forma("M286,186 L318,164 V328 L286,352 Z", C.madeiraEsc)
    .forma(ret(106, 186, 180, 166, 2), C.madeira)
    .traco("M122,214 C150,222 170,206 196,214 M140,250 C170,258 200,242 230,252 M118,282 C140,276 150,286 170,280", C.madeiraEsc, 4, 0.55)
    .forma(ret(132, 296, 128, 44, 4), C.madeiraEsc, 6)
    .forma(elipse(196, 318, 9), C.latao, 4)
    .forma("M146,156 H278 C274,184 256,194 212,194 C168,194 150,184 146,156 Z", C.latao)
    .forma(elipse(212, 156, 66, 13), C.lataoEsc, 6);
  a.mancha("M152,164 C162,180 180,186 196,186 C176,180 164,172 158,160 Z", C.lataoClaro, 0.9);
  return a
    .tubo("M212,156 V112", 12, C.ferro, 4)
    .tubo("M212,112 C250,94 282,96 304,104", 14, C.ferro, 5)
    .forma(ret(292, 58, 26, 50, 13), C.madeira, 6)
    .forma(elipse(212, 112, 11), C.ferroClaro, 5)
    .svg()
    .replace("</svg>", grao(186, 152, 20) + grao(236, 150, -30) + grao(210, 160, 70) + "</svg>");
}

function tabuaDeLavar(): string {
  const a = new Arte()
    .forma(ret(88, 30, 40, 346, 8), C.madeira)
    .forma(ret(272, 30, 40, 346, 8), C.madeira)
    .forma("M80,114 V52 C120,22 280,22 320,52 V114 Z", C.madeiraClara)
    .traco("M112,70 C150,58 250,58 288,70", C.madeiraEsc, 4, 0.5)
    .forma(ret(88, 318, 224, 30, 4), C.madeira)
    .forma(ret(128, 114, 144, 204), C.metal, 6);
  let linhas = "", brilho = "";
  for (let y = 126; y <= 306; y += 15) {
    linhas += `M128,${y} H272 `;
    brilho += `M130,${y + 6} H270 `;
  }
  return a.traco(brilho, C.metalClaro, 4).traco(linhas, C.metalEsc, 5).svg();
}

function pilao(): string {
  return new Arte()
    .forma("M112,150 H288 C292,200 272,232 256,250 C248,262 252,280 266,300 L282,338 Q286,354 270,354 H130 Q114,354 118,338 L134,300 C148,280 152,262 144,250 C128,232 108,200 112,150 Z", C.madeira)
    .mancha("M126,160 H158 C156,200 168,230 158,250 C150,240 128,214 126,160 Z", C.madeiraClara, 0.6)
    .traco("M144,250 Q200,264 256,250 M136,300 Q200,314 264,300", C.madeiraEsc, 5)
    .traco("M190,180 C196,210 206,226 204,244 M226,276 C232,300 228,320 236,340", C.madeiraEsc, 4, 0.5)
    .forma(elipse(200, 150, 88, 17), C.madeiraEsc, 7)
    .tubo("M216,156 L304,36", 34, C.madeiraClara, 7)
    .traco("M234,118 L280,56", C.branco, 5, 0.5)
    .traco("M112,150 A88,17 0 0 0 288,150", TINTA, 7)
    .svg();
}

function penico(): string {
  // urinol esmaltado: baixo e largo, borda virada e uma alça do lado
  return new Arte()
    .tubo("M306,226 C362,220 378,266 352,292 C340,304 322,306 304,298", 24, C.branco, 6)
    .traco("M310,226 C358,222 370,262 350,284", C.azul, 4)
    .forma("M76,206 H324 C330,262 316,300 292,318 C278,328 256,332 232,332 H168 C144,332 122,328 108,318 C84,300 70,262 76,206 Z", C.branco)
    .traco("M112,322 C140,334 260,334 288,322", C.azul, 7)
    .mancha("M94,222 H122 C118,262 124,296 140,318 C112,304 96,270 94,222 Z", "#e4ebf7")
    .forma(elipse(200, 206, 150, 32), C.branco)
    .traco("M54,206 A146,28 0 1 0 346,206 A146,28 0 1 0 54,206", C.azul, 7)
    .forma(elipse(200, 206, 120, 19), "#dfe6f3", 5)
    .mancha("M266,262 c6,-4 12,2 8,8 c-3,6 -12,4 -10,-2 Z", C.pretoClaro, 0.9)
    .mancha("M134,290 c5,-3 10,1 7,6 c-3,5 -10,3 -8,-2 Z", C.pretoClaro, 0.9)
    .svg();
}

function antenaComBombril(): string {
  const palha = (cx: number, cy: number) =>
    `M${cx - 26},${cy - 6} c10,-16 30,-14 34,0 c4,14 -16,20 -22,8 c-6,-12 14,-24 26,-12 c12,12 -2,30 -16,24 ` +
    `M${cx - 30},${cy + 12} c12,-8 24,4 16,14 c-8,10 -24,0 -14,-10 M${cx + 6},${cy - 26} c10,4 14,18 4,22`;
  return new Arte()
    .tubo("M196,292 L150,214", 16, C.metal, 5)
    .tubo("M150,214 L84,100", 11, C.metal, 4)
    .tubo("M204,292 L250,214", 16, C.metal, 5)
    .tubo("M250,214 L316,100", 11, C.metal, 4)
    .forma(nuvem(80, 86, 46, 11), C.bombril, 6)
    .traco(palha(80, 86), C.metalEsc, 3.5)
    .forma(nuvem(320, 86, 46, 11), C.bombril, 6)
    .traco(palha(320, 86), C.metalEsc, 3.5)
    .forma(ret(110, 338, 180, 20, 8), C.pretoClaro)
    .forma("M124,342 C124,302 156,286 200,286 C244,286 276,302 276,342 Z", C.preto)
    .mancha("M140,330 C142,310 160,298 188,296 C164,304 152,316 150,334 Z", C.pretoClaro, 0.9)
    .forma(elipse(200, 318, 13), C.metal, 5)
    .svg();
}

function filmeDeCamera(): string {
  const a = new Arte()
    .forma("M240,166 H310 C342,166 354,188 354,220 V352 H304 V228 C304,216 298,212 288,212 H240 Z", C.filme, 6);
  for (let y = 238; y <= 336; y += 19) {
    a.forma(ret(311, y, 9, 11, 2), C.creme, 3).forma(ret(338, y, 9, 11, 2), C.creme, 3);
  }
  return a
    .forma(ret(176, 100, 40, 32, 4), C.pretoClaro, 6)
    .forma(ret(128, 128, 136, 206, 12), C.amarelo)
    .forma(ret(128, 128, 136, 28, 8), C.preto, 6)
    .forma(ret(128, 306, 136, 28, 8), C.preto, 6)
    .forma(ret(252, 160, 18, 60, 4), C.preto, 5)
    .mancha(ret(146, 176, 92, 112, 6), C.branco)
    .texto(192, 248, "36", 58, TINTA)
    .texto(192, 274, "POSES", 17, TINTA, 'letter-spacing="2"')
    .mancha(ret(136, 164, 10, 130, 4), "#fbe08a", 0.9)
    .svg();
}

// ---------------------------------------------------------------- difíceis

function pager(): string {
  return new Arte()
    .forma(ret(104, 92, 28, 36, 6), C.pretoClaro, 6)
    .forma(ret(84, 118, 232, 190, 30), C.preto)
    .mancha("M100,150 C100,134 110,128 124,128 H150 C126,134 114,150 112,178 Z", C.pretoClaro, 0.9)
    .forma(ret(106, 142, 188, 80, 10), C.pretoClaro, 5)
    .forma(ret(116, 152, 168, 60, 6), C.lcd, 4)
    .texto(200, 178, "LIGUE PRA", 21, C.lcdEsc, 'font-family="ui-monospace,Menlo,Consolas,monospace"')
    .texto(200, 202, "CASA", 21, C.lcdEsc, 'font-family="ui-monospace,Menlo,Consolas,monospace"')
    .forma(elipse(150, 264, 15), C.pretoClaro, 5)
    .forma(elipse(200, 264, 15), C.pretoClaro, 5)
    .forma(elipse(250, 264, 15), C.vermelho, 5)
    .svg();
}

function fichaDeOrelhao(): string {
  return new Arte()
    .forma(elipse(200, 202, 132), C.latao)
    .traco("M200,82 A120,120 0 1 1 199.9,82", C.lataoEsc, 6)
    .mancha("M108,140 C126,108 160,90 196,88 C164,100 136,122 120,152 Z", C.lataoClaro, 0.95)
    .forma(ret(116, 164, 168, 18, 9), C.lataoEsc, 5)
    .forma(ret(116, 222, 168, 18, 9), C.lataoEsc, 5)
    .mancha(ret(128, 168, 144, 5, 2), C.lataoClaro, 0.5)
    .mancha(ret(128, 226, 144, 5, 2), C.lataoClaro, 0.5)
    .svg();
}

function ovoDeCerzir(): string {
  return new Arte()
    .forma("M184,262 H216 L224,352 Q226,374 200,374 Q174,374 176,352 Z", C.madeira)
    .forma(ret(170, 250, 60, 22, 9), C.madeiraEsc, 6)
    .forma(elipse(200, 146, 96, 114), C.madeiraClara)
    .traco("M150,88 C172,120 170,180 150,222 M200,58 C220,110 222,190 204,248 M252,92 C236,130 236,182 254,218", C.madeira, 5, 0.75)
    .mancha("M136,90 C150,64 176,50 198,48 C174,62 156,82 148,112 Z", C.branco, 0.55)
    .svg();
}

function apagadorDeVela(): string {
  return new Arte()
    .tubo("M96,326 m-30,0 a30,30 0 1,0 60,0 a30,30 0 1,0 -60,0", 17, C.latao, 5)
    .tubo("M118,304 L290,118", 16, C.latao, 5)
    .tubo("M290,118 C304,118 308,130 302,142", 10, C.latao, 4)
    .forma("M262,224 L302,140 L342,224 C328,236 276,236 262,224 Z", C.latao)
    .mancha("M286,170 L300,150 L294,216 C286,218 278,216 274,214 Z", C.lataoClaro, 0.9)
    .forma(elipse(302, 226, 40, 11), C.lataoEsc, 6)
    .svg();
}

function mataBorrao(): string {
  return new Arte()
    .forma(ret(188, 156, 24, 52, 4), C.madeiraEsc, 6)
    .forma(elipse(200, 140, 32), C.madeira)
    .mancha("M184,124 C190,114 200,110 210,112 C200,118 194,126 192,136 Z", C.madeiraClara)
    .forma("M70,230 H330 C330,294 270,334 200,334 C130,334 70,294 70,230 Z", C.rosa)
    .traco("M106,262 c8,-10 14,8 22,-2 s12,8 20,-4 M148,290 c10,-8 16,6 26,-2 s10,6 18,-2 M212,300 c8,-8 14,6 22,-2", C.azulEsc, 4, 0.75)
    .mancha("M248,262 c10,-10 30,-6 30,6 c2,12 -14,10 -10,20 c-6,8 -20,2 -18,-8 c-12,-2 -10,-14 -2,-18 Z", C.azulEsc, 0.8)
    .forma(ret(72, 204, 256, 28, 6), C.madeira)
    .forma(ret(60, 222, 24, 36, 4), C.latao, 5)
    .forma(ret(316, 222, 24, 36, 4), C.latao, 5)
    .svg();
}

function tiraBotas(): string {
  // tábua vista de cima, com o "U" onde entra o calcanhar da bota e o calço por baixo
  const tabua =
    "M-150,-42 H124 Q142,-42 142,-26 V-17 H98 A17,17 0 0 0 98,17 H142 V26 Q142,42 124,42 H-150 Q-166,42 -166,26 V-26 Q-166,-42 -150,-42 Z";
  const giro = "rotate(-24)";
  return new Arte()
    .grupo("translate(206 236) " + giro)
    .forma(ret(44, -40, 50, 80, 6), C.madeiraEsc)
    .fim()
    .grupo("translate(200 216) " + giro)
    .forma(tabua, "#8a5424")
    .fim()
    .grupo("translate(200 200) " + giro)
    .forma(tabua, C.madeira)
    .traco("M-140,-22 H60 M-120,8 H70 M-150,26 H-20", C.madeiraEsc, 4, 0.45)
    .mancha("M-150,-34 H40 V-28 H-150 Z", C.madeiraClara, 0.8)
    .fim()
    .svg();
}

function chaveDeTelegrafo(): string {
  return new Arte()
    .traco("M334,318 C372,318 374,362 396,372", TINTA, 12)
    .traco("M334,318 C372,318 374,362 396,372", C.vermelho, 6)
    .traco("M322,330 C352,352 352,384 384,396", TINTA, 12)
    .traco("M322,330 C352,352 352,384 384,396", C.azul, 6)
    .forma(ret(46, 292, 308, 54, 8), C.madeira)
    .mancha(ret(56, 300, 288, 8, 4), C.madeiraClara, 0.8)
    .forma(elipse(318, 304, 10), C.latao, 5)
    .forma(elipse(340, 304, 10), C.latao, 5)
    .forma(ret(140, 254, 16, 40, 3), C.metal, 5)
    .tubo("M222,244 V292", 9, C.metal, 3)
    .forma(ret(262, 238, 44, 56, 4), C.lataoEsc)
    .tubo("M104,232 L300,258", 18, C.latao, 6)
    .forma(elipse(284, 258, 7), C.metal, 4)
    .forma(ret(96, 196, 20, 40, 4), C.preto, 6)
    .forma(elipse(106, 192, 46, 17), C.preto)
    .mancha(elipse(96, 186, 22, 6), C.pretoClaro)
    .svg();
}

// ---------------------------------------------------------------- lista

export type Nivel = "facil" | "medio" | "dificil";
export type Objeto = { id: string; nome: string; serve: string; nivel: Nivel; svg: string };

/**
 * Os objetos do jogo, do mais fácil ao mais difícil. "serve" é a resposta que aparece na tela
 * (curta, para ler no vídeo); quem decide se a pessoa acertou é quem está gravando.
 */
export const OBJETOS: Objeto[] = [
  { id: "disquete", nome: "Disquete", serve: "Guardar arquivos do computador", nivel: "facil", svg: disquete() },
  { id: "fita", nome: "Fita cassete", serve: "Gravar e ouvir música", nivel: "facil", svg: fitaCassete() },
  { id: "telefone", nome: "Telefone de disco", serve: "Telefonar: girava o disco para discar o número", nivel: "facil", svg: telefoneDeDisco() },
  { id: "maquina", nome: "Máquina de escrever", serve: "Escrever textos, letra por letra", nivel: "facil", svg: maquinaDeEscrever() },
  { id: "gramofone", nome: "Gramofone", serve: "Tocar música em disco", nivel: "facil", svg: gramofone() },
  { id: "lampiao", nome: "Lampião", serve: "Iluminar a casa à noite, queimando querosene", nivel: "facil", svg: lampiao() },
  { id: "ferro", nome: "Ferro a carvão", serve: "Passar roupa: ia carvão em brasa dentro", nivel: "medio", svg: ferroACarvao() },
  { id: "moedor", nome: "Moedor de café", serve: "Moer o café em grão, girando a manivela", nivel: "medio", svg: moedorDeCafe() },
  { id: "tabua", nome: "Tábua de lavar roupa", serve: "Esfregar a roupa para lavar", nivel: "medio", svg: tabuaDeLavar() },
  { id: "pilao", nome: "Pilão", serve: "Socar grãos e temperos (arroz, café, paçoca)", nivel: "medio", svg: pilao() },
  { id: "penico", nome: "Penico", serve: "Fazer xixi de noite sem sair do quarto", nivel: "medio", svg: penico() },
  { id: "antena", nome: "Antena com Bombril", serve: "Pegar o sinal da TV (o Bombril melhorava a imagem)", nivel: "medio", svg: antenaComBombril() },
  { id: "filme", nome: "Filme de câmera", serve: "Guardar as fotos da câmera até revelar", nivel: "medio", svg: filmeDeCamera() },
  { id: "pager", nome: "Pager (bip)", serve: "Receber recados escritos", nivel: "dificil", svg: pager() },
  { id: "ficha", nome: "Ficha de orelhão", serve: "Ligar do telefone público (orelhão)", nivel: "dificil", svg: fichaDeOrelhao() },
  { id: "ovo", nome: "Ovo de cerzir", serve: "Costurar furo de meia: ia dentro da meia", nivel: "dificil", svg: ovoDeCerzir() },
  { id: "apagador", nome: "Apagador de vela", serve: "Apagar vela sem soprar", nivel: "dificil", svg: apagadorDeVela() },
  { id: "mataborrao", nome: "Mata-borrão", serve: "Secar a tinta da caneta no papel", nivel: "dificil", svg: mataBorrao() },
  { id: "tirabotas", nome: "Tira-botas", serve: "Tirar a bota sem usar as mãos", nivel: "dificil", svg: tiraBotas() },
  { id: "telegrafo", nome: "Chave de telégrafo", serve: "Mandar mensagem em código Morse", nivel: "dificil", svg: chaveDeTelegrafo() },
];

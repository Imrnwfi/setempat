// Buang latar satu warna, seperti skrin hijau. Warna yang pekat dibandingkan ikut rona
// supaya bayang pada latar turut hilang; warna pucat dibuang dari tepi gambar sahaja.
const kroma = (r, g, b) => [-0.168736 * r - 0.331264 * g + 0.5 * b, 0.5 * r - 0.418688 * g - 0.081312 * b];
const licin = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const had = (peka) => [0.1 + 0.5 * peka, 0.38 + 0.5 * peka];

/** Baca warna di sekeliling tepi. Memulangkan { warna, tepu, sesuai }. */
export function kesanWarna(sumber, w, h) {
  const k = document.createElement('canvas');
  k.width = 160; k.height = Math.max(8, Math.round(160 * h / w));
  const c = k.getContext('2d', { willReadFrequently: true });
  c.drawImage(sumber, 0, 0, k.width, k.height);
  const d = c.getImageData(0, 0, k.width, k.height).data, tepi = [];
  for (let y = 0; y < k.height; y++) for (let x = 0; x < k.width; x++) {
    if (x > 2 && y > 2 && x < k.width - 3 && y < k.height - 3) continue;
    const i = (y * k.width + x) * 4; tepi.push([d[i], d[i + 1], d[i + 2]]);
  }
  const warna = [0, 1, 2].map((n) => tepi.map((p) => p[n]).sort((a, b) => a - b)[tepi.length >> 1]);
  const [kb, kr] = kroma(...warna), kuat = Math.hypot(kb, kr), tepu = kuat > 45;
  const dekat = tepi.filter((p) => {
    if (!tepu) return Math.hypot(p[0] - warna[0], p[1] - warna[1], p[2] - warna[2]) < 10;
    const [b, r] = kroma(...p); return Math.hypot(b - kb, r - kr) / kuat < 0.35;
  }).length / tepi.length;
  return { warna, tepu, sesuai: tepu ? kuat > 70 && dekat > 0.6 : dekat > 0.97 };
}

/** Topeng alfa untuk kanvas. Warna pucat hanya dibuang jika bersambung dengan tepi. */
export function topengWarna(kanvas, { warna, tepu }, peka) {
  const w = kanvas.width, h = kanvas.height, n = w * h;
  const d = kanvas.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h), p = d.data;
  const [kb, kr] = kroma(...warna), kuat = Math.hypot(kb, kr) || 1;
  if (tepu) {
    const [a, b] = had(peka);
    for (let i = 0; i < p.length; i += 4) { const [x, y] = kroma(p[i], p[i + 1], p[i + 2]); p[i + 3] = 255 * licin(a, b, Math.hypot(x - kb, y - kr) / kuat); }
  } else {
    const a = 0.015 + 0.2 * peka, b = a + 0.08, alfa = new Uint8Array(n), lawat = new Uint8Array(n), baris = new Int32Array(n);
    for (let i = 0; i < n; i++) alfa[i] = 255 * licin(a, b, Math.hypot(p[i * 4] - warna[0], p[i * 4 + 1] - warna[1], p[i * 4 + 2] - warna[2]) / 255);
    let akhir = 0;
    const tambah = (i) => { if (!lawat[i] && alfa[i] < 250) { lawat[i] = 1; baris[akhir++] = i; } };
    for (let x = 0; x < w; x++) { tambah(x); tambah(n - 1 - x); }
    for (let y = 0; y < h; y++) { tambah(y * w); tambah(y * w + w - 1); }
    for (let q = 0; q < akhir; q++) {
      const i = baris[q], x = i % w;
      if (x) tambah(i - 1); if (x < w - 1) tambah(i + 1); if (i >= w) tambah(i - w); if (i < n - w) tambah(i + w);
    }
    for (let i = 0; i < n; i++) p[i * 4 + 3] = lawat[i] ? alfa[i] : 255;
  }
  const t = document.createElement('canvas');
  t.width = w; t.height = h; t.getContext('2d').putImageData(d, 0, 0);
  return t;
}

/** Buang pantulan warna latar daripada tepi objek. Mengubah kanvas terus. */
export function bersihPantulan(kanvas, { warna, tepu }, peka) {
  if (!tepu) return;
  const c = kanvas.getContext('2d', { willReadFrequently: true }), w = kanvas.width;
  const [kb, kr] = kroma(...warna), kuat = Math.hypot(kb, kr), [a, b] = had(peka), m = warna.indexOf(Math.max(...warna)), o = [0, 1, 2].filter((x) => x !== m);
  for (let y = 0; y < kanvas.height; y += 256) { // berjalur supaya jimat memori
    const d = c.getImageData(0, y, w, Math.min(256, kanvas.height - y)), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const [x, z] = kroma(p[i], p[i + 1], p[i + 2]), j = Math.hypot(x - kb, z - kr) / kuat;
      if (j >= 1) continue;
      const al = licin(a, b, j);
      if (al > 0.05 && al < 1) for (let n = 0; n < 3; n++) p[i + n] = (p[i + n] - (1 - al) * warna[n]) / al;
      const lain = Math.max(p[i + o[0]], p[i + o[1]]);
      if (p[i + m] > lain) p[i + m] = lain + (p[i + m] - lain) * licin(0.6, 1, j);
    }
    c.putImageData(d, 0, y);
  }
}

/** Versi GPU bagi kiraan yang sama, untuk video. Memulangkan fungsi lukis atau null. */
export function kunciVideo(w, h) {
  const k = document.createElement('canvas'); k.width = w; k.height = h;
  const g = k.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!g) return null;
  const lorek = (j, s) => { const x = g.createShader(j); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); g.attachShader(prog, x); };
  const prog = g.createProgram();
  lorek(g.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);}');
  lorek(g.FRAGMENT_SHADER, `precision highp float;varying vec2 v;uniform sampler2D t;uniform vec3 k;uniform vec2 h;uniform vec3 m;
vec2 kr(vec3 c){return vec2(dot(c,vec3(-.168736,-.331264,.5)),dot(c,vec3(.5,-.418688,-.081312)));}
void main(){vec3 c=texture2D(t,v).rgb;vec2 q=kr(k);float d=distance(kr(c),q)/max(length(q),.001);float a=smoothstep(h.x,h.y,d);
if(a>.05&&a<1.)c=clamp((c-(1.-a)*k)/a,0.,1.);
if(d<1.){vec3 o=c*(1.-m);float l=max(o.r,max(o.g,o.b));float s=dot(c,m);if(s>l)c=o+m*(l+(s-l)*smoothstep(.6,1.,d));}
gl_FragColor=vec4(c*a,a);}`);
  g.linkProgram(prog); g.useProgram(prog);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), g.STATIC_DRAW);
  g.enableVertexAttribArray(0); g.vertexAttribPointer(g.getAttribLocation(prog, 'p'), 2, g.FLOAT, false, 0, 0);
  g.bindTexture(g.TEXTURE_2D, g.createTexture());
  for (const [n, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, n, v);
  const u = (n) => g.getUniformLocation(prog, n), uk = u('k'), uh = u('h'), um = u('m');
  const lukis = (sumber, warna, peka) => {
    const m = warna.indexOf(Math.max(...warna));
    g.viewport(0, 0, w, h);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, sumber);
    g.uniform3f(uk, ...warna.map((x) => x / 255)); g.uniform2f(uh, ...had(peka)); g.uniform3f(um, +(m === 0), +(m === 1), +(m === 2));
    g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    return k;
  };
  lukis.tutup = () => g.getExtension('WEBGL_lose_context')?.loseContext();
  return lukis;
}

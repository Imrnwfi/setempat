// Pemapar 3D: menjejak sinar melalui medan jarak ikon (WebGL2). Render hanya bila ada perubahan.
const PUNCAK = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const LOREK = `#version 300 es
precision highp float;precision highp sampler2D;
uniform sampler2D S,A,B,C;uniform vec2 R,U;uniform vec3 T,G;uniform mat3 M;uniform float L;out vec4 o;
// T: tebal tapak, timbul 1, timbul 2. G: kilau, bulat, jarak kamera
float tebal(float d,float z,float a,float b,float r){vec2 w=vec2(d+r,abs(z-(a+b)*.5)-(b-a)*.5+r);return min(max(w.x,w.y),0.)+length(max(w,0.))-r;}
vec3 lapis(vec3 p){
  vec2 q=clamp(p.xy,-.995,.995);float l=length(p.xy-q);vec3 d=texture(S,vec2(q.x,-q.y)*.5+.5).xyz+l;
  float r=G.y,a=T.x*.5;
  return vec3(tebal(d.x,p.z,-a,a,r),L>.5?tebal(d.y,p.z,a-.06,a+T.y,min(r,T.y*.62)):9.,L>1.5?tebal(d.z,p.z,a-.06,a+T.y+T.z,min(r,T.z*.62)):9.);
}
float peta(vec3 p){vec3 d=lapis(p);return min(d.x,min(d.y,d.z));}
vec3 normal(vec3 p){vec2 e=vec2(.0035,-.0035);return normalize(e.xyy*peta(p+e.xyy)+e.yyx*peta(p+e.yyx)+e.yxy*peta(p+e.yxy)+e.xxx*peta(p+e.xxx));}
float teduh(vec3 p,vec3 l){float t=.02,k=1.;for(int i=0;i<22;i++){float d=peta(p+l*t);k=min(k,.5+.5*d/(.11*t+.004));if(k<0.)break;t+=clamp(d,.014,.09);if(t>1.3)break;}k=max(k,0.);return k*k*(3.-2.*k);}
float sudut(vec3 p,vec3 n){float a=0.,s=1.;for(int i=1;i<6;i++){float h=.028*float(i);a+=(h-peta(p+n*h))*s;s*=.72;}return clamp(1.-3.4*a,0.,1.);}
vec3 linear(vec3 c){return pow(c,vec3(2.2));}
// Studio: kotak cahaya besar di atas kiri, jalur di kanan, lantai cerah
float studio(vec3 r){
  float a=smoothstep(.72,.9,dot(r,normalize(vec3(-.42,.72,.55))));
  float b=smoothstep(.10,.0,abs(r.x-.72))*smoothstep(-.5,.1,r.y)*smoothstep(.75,.3,r.y);
  return .12+.34*smoothstep(-.3,.9,r.y)+2.5*a+.8*b;
}
vec4 warna(vec2 f){
  vec2 v=(f-.5*R)/(.5*R.y);vec3 ro=M*vec3(0.,0.,G.z),rd=M*normalize(vec3(v*.235,-1.));
  float t=G.z-1.75,d=1.,m=1.,tm=t;for(int i=0;i<110;i++){d=peta(ro+rd*t);if(d<m){m=d;tm=t;}if(d<.0007)break;t+=d*.92;if(t>G.z+1.75)break;}
  float px=.47/R.y*tm,al=clamp(1.-(m-.0007)/px,0.,1.);if(al<=0.)return vec4(0.);t=tm; // tepi licin: sinar yang hampir kena dikira sebahagian
  vec3 p=ro+rd*t,n=normal(p),k=lapis(p);vec2 q=vec2(p.x,-p.y)*.5+.5;
  vec3 c=linear(k.z<=k.y&&k.z<=k.x?texture(C,q).rgb:k.y<=k.x?texture(B,q).rgb:texture(A,q).rgb);
  vec3 l=normalize(M*vec3(-.5,.78,.82));vec3 e=-rd;vec3 nv=n*M,rv=reflect(rd,n)*M; // cahaya ikut kamera supaya setiap sudut cantik
  float nl=max(dot(n,l),0.),s=teduh(p+n*.006,l),o1=sudut(p,n),nd=max(dot(n,e),0.);
  vec3 am=mix(vec3(.40,.40,.46),vec3(.60,.61,.64),nv.y*.5+.5);
  vec3 x=c*(am*mix(.35,1.,o1)+vec3(1.02,1.,.97)*nl*s*.98);
  x+=c*c*.16*pow(1.-nd,2.)*o1; // cahaya menembusi tepi plastik
  float fr=.05+.75*pow(1.-nd,5.),h=max(dot(n,normalize(l+e)),0.);
  x+=G.x*(studio(rv)*fr*mix(.3,1.,o1)*1.5+pow(h,90.)*.55*s);
  x=mix(x,1.-exp(-x*1.25),smoothstep(.62,1.5,max(x.r,max(x.g,x.b)))); // lembutkan bahagian terlalu terang
  return vec4(pow(clamp(x,0.,1.),vec3(1./2.2)),al);
}
void main(){vec2 f=gl_FragCoord.xy+U;vec4 a=vec4(0.);for(int i=0;i<AA;i++){vec2 j=AA==1?vec2(0.):(vec2(i%2,i/2)-.5)*.5;vec4 c=warna(f+j);a+=vec4(c.rgb*c.a,c.a);}o=a/float(AA);}`;

/** kanvas: tempat pratonton. Memulangkan { data(bentuk), lukis(tetapan, halus), gambar(tetapan, sisi) }. */
export function pemapar(kanvas) {
  const g = kanvas.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false }); if (!g) return null;
  const atur = {}, lorek = (j, s) => { const x = g.createShader(j); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(x)); return x; };
  for (const aa of [1, 4]) {
    const p = g.createProgram(); g.attachShader(p, lorek(g.VERTEX_SHADER, PUNCAK)); g.attachShader(p, lorek(g.FRAGMENT_SHADER, LOREK.replace('precision highp float;', `precision highp float;\n#define AA ${aa}\n`))); g.bindAttribLocation(p, 0, 'p'); g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw new Error(g.getProgramInfoLog(p));
    atur[aa] = { p, u: Object.fromEntries([...'SABCRUTGML'].map((n) => [n, g.getUniformLocation(p, n)])) };
  }
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  const tekstur = [0, 1, 2, 3].map((i) => { const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); for (const [n, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, n, v); return t; });
  let aras = 0;
  function siap({ p, u }, t, sisi, ux, uy) {
    const y = t.pusing * Math.PI / 180, x = t.condong * Math.PI / 180, [cy, sy, cx, sx] = [Math.cos(y), Math.sin(y), Math.cos(x), Math.sin(x)];
    g.useProgram(p); [...'SABC'].forEach((n, i) => g.uniform1i(u[n], i)); g.uniform2f(u.R, sisi, sisi); g.uniform2f(u.U, ux, uy); g.uniform1f(u.L, aras);
    const d = 0.1 + t.tebal / 100 * 0.5; g.uniform3f(u.T, d, 0.05 + t.tebal / 100 * 0.13, 0.04 + t.tebal / 100 * 0.1); g.uniform3f(u.G, t.kilau / 100 * 1.6, Math.min(0.055 * (t.tepi ?? 1), d * 0.4), 4.75);
    g.uniformMatrix3fv(u.M, false, [cy, 0, -sy, sy * sx, cx, cy * sx, sy * cx, -sx, cy * cx]);
  }
  return {
    hilang: () => g.isContextLost(),
    data(b) {
      aras = b.aras; g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tekstur[0]); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, b.n, b.n, 0, g.RGBA, g.FLOAT, b.sdf);
      b.warna.forEach((w, i) => { g.activeTexture(g.TEXTURE1 + i); g.bindTexture(g.TEXTURE_2D, tekstur[i + 1]); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, b.sisiWarna, b.sisiWarna, 0, g.RGBA, g.UNSIGNED_BYTE, w); });
    },
    lukis(t, sisi, halus) { if (kanvas.width !== sisi) kanvas.width = kanvas.height = sisi; g.viewport(0, 0, sisi, sisi); siap(atur[halus ? 4 : 1], t, sisi, 0, 0); g.drawArrays(g.TRIANGLES, 0, 3); },
    /** Gambar penuh dilukis sejubin demi sejubin supaya GPU telefon tak tergantung. */
    async gambar(t, sisi, jubin = 256) {
      const o = Object.assign(document.createElement('canvas'), { width: sisi, height: sisi }), c = o.getContext('2d'), fb = g.createFramebuffer(), rb = g.createRenderbuffer(), p = new Uint8Array(jubin * jubin * 4);
      g.bindRenderbuffer(g.RENDERBUFFER, rb); g.renderbufferStorage(g.RENDERBUFFER, g.RGBA8, jubin, jubin);
      for (let y = 0; y < sisi; y += jubin) for (let x = 0; x < sisi; x += jubin) {
        g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, rb); g.viewport(0, 0, jubin, jubin);
        siap(atur[4], t, sisi, x, y); g.drawArrays(g.TRIANGLES, 0, 3); g.readPixels(0, 0, jubin, jubin, g.RGBA, g.UNSIGNED_BYTE, p); g.bindFramebuffer(g.FRAMEBUFFER, null);
        const d = c.createImageData(jubin, jubin);
        for (let i = 0; i < jubin * jubin; i++) { const s = i * 4, k = ((jubin - 1 - ((i / jubin) | 0)) * jubin + i % jubin) * 4, a = p[s + 3]; if (a) { for (let n = 0; n < 3; n++) d.data[k + n] = p[s + n] * 255 / a; d.data[k + 3] = a; } }
        c.putImageData(d, x, sisi - y - jubin); await new Promise((r) => setTimeout(r));
      }
      g.deleteFramebuffer(fb); g.deleteRenderbuffer(rb); if (g.isContextLost()) throw new Error('GPU terputus'); return o;
    },
  };
}

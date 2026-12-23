/* ========================================
   farfalla_LUNA — IMMERSIVE STAGE（全ページ共通）
   背景画像 + 奥行きマップの中をカメラが進み、
   蝶がスクロールに合わせて案内する。
   WebGL2 が使えない環境・動きを減らす設定では
   何もせず、通常のページのまま表示する。
======================================== */
(() => {
  const root = document.documentElement;
  const canvas = document.getElementById("luna-stage");
  const DIR = "../images/immersive/";
  if (!canvas || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl) return;

  /* ---------- 小さな道具 ---------- */
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const keyed = (keys, p) => {                       // [[p, ...値], ...] をなめらかに補間
    if (p <= keys[0][0]) return keys[0].slice(1);
    for (let i = 1; i < keys.length; i++) if (p <= keys[i][0]) {
      const a = keys[i - 1], b = keys[i], t = smooth(a[0], b[0], p);
      return a.slice(1).map((v, k) => mix(v, b[k + 1], t));
    }
    return keys[keys.length - 1].slice(1);
  };

  /* ---------- 場面 ----------
     cam: [進み具合, 見る位置x, 見る位置y, 拡大, 前進量]
     fly: [進み具合, 横, 縦, 大きさ, 向き, 傾き]（縦画面 / 横画面）
     dim: 文字を読む間の背景の明るさ                      */
  const HOME = [
    { sel: ".hero", open: [-.82, .6, 2.6, 4.7], img: "hero", a: 1.5, water: -.3, dim: 1,
      cam: [[0, -.1, .12, 1.12, 0], [.5, -.1, .12, 1.12, .05], [1, -.08, .05, 1.3, .62]],
      flyP: [[0, .08, .5, .5, -.35, .75], [.5, .05, .46, .5, -.35, .75], [1, 0, .1, .42, .2, 1]],
      flyL: [[0, .56, .02, .52, -.45, .75], [.5, .56, .02, .52, -.45, .75], [1, .1, .05, .4, .2, 1]] },
    { sel: ".introduction", img: "sea", a: 1.777, water: -.24, dim: .34,
      cam: [[0, .1, 0, 1.12, 0], [.3, .75, .04, 1.12, .25], [1, 1.12, .1, 1.2, .62]],
      flyP: [[0, 0, .12, .8, .45, .7], [.24, .3, .5, .42, .5, .8], [.45, .74, .72, .17, .5, .8], [.85, -.7, .72, .17, -.5, .8], [1, 0, .2, .5, 0, .8]],
      flyL: [[0, 0, .05, .7, .45, .7], [.3, .66, .3, .34, .5, .8], [.8, -.68, .2, .3, -.5, .8], [1, 0, .1, .5, 0, .8]] },
    { sel: ".services", img: "atelier", a: 1.777, water: -9, dim: .72,
      stage: ".service-stage",
      cam: [[0, -.5, .05, 1.1, 0], [1, 1.1, .3, 1.2, .3]],
      steps: [[0, -1.0, .06, 1.12, .3], [1, .72, .06, 1.35, .3], [2, -.18, .02, 1.6, .34], [3, 1.12, .38, 1.3, .3]],
      flyP: [[0, 0, .1, .6, 0, .8], [1, .3, .4, .4, .4, .8]],
      flyL: [[0, 0, .1, .5, 0, .8], [1, .5, .2, .4, .4, .8]],
      flyStepsP: [[0, .05, .36, .62, -.5, .7], [1, -.18, .34, .72, .55, .55], [2, .5, .3, 1.35, -.35, .25], [3, .05, .4, .6, .2, .95]],
      flyStepsL: [[0, .4, .08, .6, -.5, .7], [1, .36, .1, .7, .55, .55], [2, .55, .05, 1.25, -.35, .25], [3, .4, .15, .55, .2, .95]] },
    { sel: ".works", img: "museum", a: 2, water: -9, dim: .55,
      stage: ".works-stage",
      cam: [[0, 0, 0, 1.08, 0], [1, 0, .02, 1.12, 1.15]],
      camP: [[0, -1.2, .02, 1.1, 0], [.3, -1.52, .03, 1.15, .35], [.72, 1.58, .03, 1.15, .4], [1, .9, 0, 1.1, .7]],
      flyP: [[0, 0, .2, .5, .3, .8], [.16, .66, .56, .2, .5, .7], [.5, -.66, .56, .2, -.5, .7], [.84, .66, .56, .2, .5, .7], [1, 0, .3, .4, 0, .9]],
      flyL: [[0, 0, .2, .4, .3, .8], [.16, .66, .6, .2, .5, .7], [.5, -.66, .6, .2, -.5, .7], [.84, .66, .6, .2, .5, .7], [1, 0, .3, .4, 0, .9]] },
    { sel: ".philosophy", img: "tree", a: .463, water: -9, dim: .5, flock: 1,
      cam: [[0, -.1, .8, 1.7, 0], [.3, .02, .2, 1.4, .15], [1, .03, .05, 1.12, .55]],
      flyP: [[0, 0, .1, .75, -.4, .7], [.26, -.2, .42, .4, -.4, .8], [.45, .72, .74, .17, .5, .8], [1, 0, .2, .45, 0, .8]],
      flyL: [[0, 0, .1, .6, -.4, .7], [.4, .62, .3, .32, .5, .8], [1, 0, .1, .45, 0, .8]] },
    { sel: ".why", img: "path", a: 2, water: -9, dim: .46,
      cam: [[0, -.75, 0, 1.12, 0], [1, .55, .16, 1.25, .8]],
      flyP: [[0, -.3, .15, .6, .4, .8], [.3, .7, .72, .17, .5, .8], [.9, -.7, .74, .17, -.5, .8], [1, 0, .3, .4, 0, .8]],
      flyL: [[0, -.3, .15, .5, .4, .8], [.35, .84, .62, .16, .5, .8], [1, 0, .2, .4, 0, .8]] },
    { sel: ".process", img: "hall", a: 1.777, water: -9, dim: .62, gain: 1.7,
      cam: [[0, -.75, .02, 1.1, 0], [1, .42, .1, 1.25, .85]],
      flyP: [[0, .2, .15, .6, -.4, .8], [.25, -.7, .74, .17, -.5, .8], [.9, .7, .74, .17, .5, .8], [1, 0, .2, .4, 0, .9]],
      flyL: [[0, .2, .15, .5, -.4, .8], [.35, -.84, .62, .16, -.5, .8], [1, 0, .1, .4, 0, .9]] },
    { sel: ".contact-cta", img: "hero", a: 1.5, water: -.3, dim: .68, dawn: 1, flock: 1,
      cam: [[0, -.1, .02, 1.5, .5], [1, -.42, .16, 1.08, 0]],
      flyP: [[0, 0, -.1, .7, 0, .9], [.45, 0, .5, .5, .3, .8], [.75, .05, .56, .4, -.3, .9], [1, -.3, .78, .12, -.4, 1.1]],
      flyL: [[0, 0, -.1, .6, 0, .9], [.45, 0, .55, .36, .3, .8], [1, -.4, .8, .1, -.4, 1.1]] }
  ];

  /* ---------- 下層ページの場面 ----------
     lead: 見出しやパネルの手前に景色だけを見せる長さ（画面の高さ単位）
     side: パネルの位置（横画面）。1=右、-1=左、0=中央。見せたい物は反対側に置く */
  const PIC = { hero: [1.5, -.3], sky: [2, -9], bridge: [2, .72], path: [2, -9], tree: [.463, -9], atelier: [1.777, -9],
                sea: [1.777, -.24], hall: [1.777, -9, 1.7], museum: [2, -9], studio: [1.777, -9, 1.35], journal: [1.777, -9] };
  const SPOT = {                                      // アトリエの中の見どころ
    desk: [-1.02, .02, 1.25], easel: [.84, .02, 1.45], dome: [-.14, -.1, 1.65], window: [1.14, .42, 1.45] };
  const go = (sel, img, from, to, o = {}) => {        // from / to: [x, y, 拡大, 前進量]
    const s = o.side || 0, k = o.flip || 1;
    return Object.assign({ sel, img, a: PIC[img][0], water: PIC[img][1], gain: PIC[img][2], dim: .5, lead: .8, inVh: 1,
      cam: [[0, ...from], [1, ...to]],
      flyP: [[0, 0, .1, .7, -.4 * k, .7], [.4, .1 * k, .2, .6, .35 * k, .8], [1.05, .72 * k, .74, .17, .5 * k, .8]],
      flyL: s ? [[0, 0, .05, .55, .3 * s, .8], [.7, -s * .52, .02, .62, .45 * s, .65], [1.6, -s * .55, .3, .4, .5 * s, .75]]
              : [[0, 0, .05, .55, -.4 * k, .7], [.8, .7 * k, .25, .3, .5 * k, .8]] }, o);
  };
  const spot = (sel, name, o) => { const [x, y, z] = SPOT[name]; return go(sel, "atelier", [x - .04, y, z, .12], [x + .04, y, z * 1.06, .34], o); };
  const top = (img, open, to, o = {}) => go(".page-hero", img, to, [to[0], to[1], to[2] * 1.06, (to[3] || 0) + .35], Object.assign({
      open: [...open, 2.6], lead: 0, dim: .74, still: .62,
      flyP: [[0, .05, .5, .5, -.35, .75], [.5, .05, .48, .5, -.35, .75], [1.2, 0, .15, .5, .2, .9]],
      flyL: [[0, .58, .3, .4, -.45, .75], [.5, .58, .3, .4, -.45, .75], [1.2, .1, .1, .4, .2, .9]] }, o));

  const PAGES = {
    home: HOME,
    about: [
      top("sky", [-.7, .3, 2.4], [-.3, .05, 1.12, 0]),
      go(".about-main > section:nth-of-type(2)", "bridge", [-.7, .1, 1.15, 0], [.35, 0, 1.2, .45], { dim: .44 }),
      go(".about-main > section:nth-of-type(3)", "path", [-.6, 0, 1.12, 0], [.5, .15, 1.25, .75], { flip: -1, dim: .46 }),
      go(".about-main > section:nth-of-type(4)", "tree", [-.1, .7, 1.6, 0], [.03, .05, 1.15, .45], { flock: 1, dim: .36 }),
      go(".about-main > section:nth-of-type(5)", "atelier", [-1, .05, 1.15, 0], [.9, .1, 1.3, .32], { flip: -1, dim: .44 }),
      go(".profile-section", "sea", [.4, 0, 1.12, 0], [1.1, .1, 1.2, .5], { dim: .4 }),
      go(".about-contact", "hero", [-.1, .02, 1.5, .5], [-.42, .16, 1.08, 0], { dim: .8, dawn: 1, flock: 1 })
    ],
    service: [
      top("atelier", [-1.02, .1, 2.2], [-.5, .05, 1.1, 0], { dim: .6 }),
      spot("#web-design", "desk", { side: 1 }),
      spot("#illustration", "easel", { side: -1, flip: -1 }),
      spot("#branding", "dome", { side: 1 }),
      spot("#digital-creative", "window", { side: -1, flip: -1 }),
      go(".creative-direction", "hero", [-.1, .02, 1.5, .5], [-.42, .16, 1.08, 0], { dim: .78, dawn: 1, flock: 1 })
    ],
    works: [
      top("tree", [-.16, .82, 3], [0, .3, 1.35, 0], { flock: 1, dim: .7 }),
      go(".works-intro", "tree", [.02, .1, 1.2, .1], [0, 0, 1.12, .5], { flock: 1, dim: .42 }),
      go(".works-stage", "museum", [0, 0, 1.08, 0], [0, .02, 1.12, 1.1], { stage: "self", frames: 1, dim: .6, inVh: 0, lead: .3,
        camP: [[0, -1.3, .02, 1.1, 0], [.3, -1.52, .03, 1.15, .35], [.72, 1.58, .03, 1.15, .4], [1, .9, 0, 1.1, .7]],
        flyP: [[0, 0, .1, .5, .3, .8], [.16, .66, .52, .18, .5, .7], [.5, -.66, .52, .18, -.5, .7], [.84, .66, .52, .18, .5, .7], [1, 0, .3, .4, 0, .9]],
        flyL: [[0, 0, .1, .4, .3, .8], [.16, .8, .5, .2, .5, .7], [.5, -.8, .5, .2, -.5, .7], [.84, .8, .5, .2, .5, .7], [1, 0, .3, .4, 0, .9]] }),
    ],
    price: [
      top("hall", [.42, .3, 2.2], [.3, .08, 1.1, 0], { dim: .7 }),
      go(".lunar-collection", "sea", [1.1, .34, 1.35, 0], [1.1, .3, 1.35, .3], { side: -1, dim: .78, moon: 1,
        flyP: [[0, 0, -.1, .6, -.4, .7], [.7, -.6, .2, .3, .4, .8], [1.4, -.74, .74, .17, .5, .8]] }),
      spot("#price-web", "desk", { side: 1, lead: .55 }),
      spot("#price-illustration", "easel", { side: -1, flip: -1, lead: .55 }),
      spot("#price-branding", "dome", { side: 1, lead: .55 }),
      spot("#price-sns", "window", { side: -1, flip: -1, lead: .55 }),
      spot("#price-options", "window", { side: 1, lead: .3 }),
      go(".price-payment", "hall", [-.75, .02, 1.1, 0], [0, .05, 1.15, .4], { dim: .5, lead: .6 }),
      go(".price-notes", "hall", [.1, .05, 1.15, .4], [.45, .12, 1.25, .8], { dim: .56, lead: .4, flip: -1 })
    ],
    journal: [
      top("journal", [.68, .55, 2.4], [.55, .1, 1.12, 0], { dim: .62 }),
      go(".journal-list", "journal", [-.7, -.1, 1.25, .1], [.95, .05, 1.2, .4], { dim: .55, lead: .7 })
    ],
    contact: [
      top("studio", [1.26, .65, 2.4], [1.08, .2, 1.12, 0], { dim: .62, still: .75 }),
      go("#main > section:nth-of-type(2)", "studio", [-.9, 0, 1.2, .1], [.2, .02, 1.2, .3], { dim: .55, lead: .7 }),
      go("#main > section:nth-of-type(3)", "hero", [-.1, .02, 1.5, .5], [-.42, .16, 1.08, 0], { dim: .8, dawn: 1, flock: 1 })
    ]
  };
  const SCENES = PAGES[Object.keys(PAGES).find(k => document.body.classList.contains(k))];
  if (!SCENES) return;
  SCENES.forEach(s => {
    s.el = document.querySelector(s.sel);
    s.st = s.stage === "self" ? s.el : s.stage && s.el && s.el.querySelector(s.stage);
    s.all = s.st ? [...s.st.querySelectorAll("article")] : [];
    s.items = s.all;
    if (s.sel === ".works") s.frames = 1;
  });
  const plans = [...document.querySelectorAll(".luna-plan")];
  const PHASE = [-2.3, -1.45, 0, .95, 2.2];           // 三日月 → 半月 → 満月 → 欠けていく月
  if (SCENES.some(s => !s.el)) return;

  /* ---------- シェーダー ---------- */
  const build = (v, f) => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, src]) => {
      const s = gl.createShader(t);
      gl.shaderSource(s, "#version 300 es\nprecision highp float;\n" + src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    gl.bindAttribLocation(p, 0, "a");
    gl.linkProgram(p);
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); }
    return { p, u };
  };

  const BG = [`in vec2 a;out vec2 p0;void main(){p0=a;gl_Position=vec4(a,0.,1.);}`, `
in vec2 p0;vec2 p;out vec4 o;uniform vec3 rip;
uniform sampler2D cA,dA,cB,dB,dawnT;
uniform vec3 camA,camB;uniform vec4 viewA,viewB;uniform vec4 infoA,infoB; // aspect, water, dawn, 明るさ
uniform float t,m,open;uniform vec2 moon,phase;
const float FAR=1./9.;
float hash(vec2 v){v=fract(v*vec2(123.34,456.21));v+=dot(v,v+45.32);return fract(v.x*v.y);}
float noise(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 v){return noise(v)*.55+noise(v*2.1+7.)*.3+noise(v*4.3+3.)*.15;}
vec2 uvOf(vec2 q,float A){return vec2(q.x/A,-q.y)*.5+.5;}
vec3 scene(sampler2D c,sampler2D dm,vec3 cam,vec4 view,vec4 info,float ph,out float depth){
 float A=info.x;vec2 r=view.xy+p*view.zw,q=r,pq=r;float pd=1.,d=0.;bool hit=false;
 for(int i=0;i<30;i++){
  float w=mix(1.,FAR,float(i)/29.),z=1./w,s=z-cam.z;
  if(s<.03)continue;
  q=(cam.xy+r*s)/z;
  d=textureLod(dm,uvOf(q,A),0.).r;
  float e=w-mix(FAR,1.,d);
  if(e<=0.){q=mix(pq,q,hit?clamp(pd/(pd-e),0.,1.):1.);break;}
  pd=e;pq=q;hit=true;
 }
 depth=d;
 float under=info.y-q.y;
 if(under>0.&&d<.78){
  float k=min(under*2.5,1.);
  q.x+=(sin(q.y*70.+t*1.7)+.6*sin(q.y*131.-t*2.3+q.x*6.))*.0045*k;
  q.y+=sin(q.x*24.+t*1.3+q.y*50.)*.003*k;
 }
 vec2 uv=uvOf(q,A);
 vec3 col=texture(c,uv).rgb,soft=textureLod(c,uv,5.).rgb;
 if(info.z>0.){col=mix(col,texture(dawnT,uv).rgb,info.z);soft=mix(soft,textureLod(dawnT,uv,5.).rgb,info.z);}
 float l=dot(col,vec3(.3,.5,.2)),ls=dot(soft,vec3(.3,.5,.2));
 float spark=smoothstep(.12,.42,l-ls)*(1.-smoothstep(.30,.50,ls));
 col+=col*spark*(.42*sin(t*1.9+noise(q*11.)*22.)-.02);
 col+=soft*soft*.22;
 float fog=fbm(q*vec2(1.6,3.2)+vec2(t*.035,0.));
 col+=mix(vec3(.10,.15,.32),vec3(.26,.15,.18),info.z)*smoothstep(.45,.85,fog)*(1.-d)*.45;
 float dn=info.z;
 if(dn>0.)col+=vec3(1.,.72,.45)*exp(-7.*length(vec2(q.x+.1,(q.y-info.y)*1.4)))*dn*.16;
 if(ph<8.){
  vec2 k=(q-vec2(1.101,.623))/.232;float rr=dot(k,k),z=sqrt(max(0.,1.-rr)),ill=.5+.5*cos(ph);
  float L=smoothstep(-.10,.24,-k.x*sin(ph)+z*cos(ph)),in_=smoothstep(1.05,.93,rr);
  col*=mix(mix(.42,1.,ill),mix(.05,1.,L),in_);
  col+=vec3(.075,.105,.21)*in_*(1.-L);
 }
 col*=info.w;
 return mix(col,1.-exp(-col*2.5),smoothstep(.55,1.1,max(col.r,max(col.g,col.b))));
}
void main(){
 p=p0;
 if(rip.x>0.){                                        // 広がる波紋で景色ごと揺らす
  vec2 c=vec2(p.x*rip.y,p.y-rip.z);c.y*=mix(2.2,1.,min(rip.x*1.4,1.));
  float d=length(c),R=rip.x*(rip.y+1.9),w=(sin((d-R)*30.)*exp(-abs(d-R)*3.2)+.35*sin(d*17.-t*5.)*step(d,R))*(1.-rip.x);
  p+=c/max(d,.05)*w*vec2(1./rip.y,1.)*.045;
 }
 float da=0.,db=0.;vec3 col=vec3(0.);
 if(m<1.)col=scene(cA,dA,camA,viewA,infoA,phase.x,da);
 if(m>0.){
  vec3 b=scene(cB,dB,camB,viewB,infoB,phase.y,db);
  float n=fbm(p*vec2(1.4,2.)+t*.05)*.62+(1.-da)*.38;
  float e=m*1.5-.25-n;
  float k=smoothstep(-.14,.14,e);
  col=mix(col,b,k)+vec3(.34,.5,1.)*exp(-e*e*42.)*.42*sin(m*3.1416);
 }
 vec2 s=p*vec2(.75,.9);
 col*=1.-.42*smoothstep(.35,1.5,dot(s,s));
 float md=length((p-moon.xy)*vec2(viewA.z/viewA.w,1.));
 col*=mix(smoothstep(open*2.6,open*2.6-.9,md),1.,smoothstep(.85,1.,open));
 col+=(hash(p*731.+fract(t))-.5)*.016;
 o=vec4(col,1.);
}`];

  // 蝶：左右の羽を中心軸で折って羽ばたかせる
  const WING = [`in vec2 a;out vec2 uv;out float lit;out float edge;
uniform vec4 pose;uniform vec3 rot;uniform float asp,flap,bend;
void main(){
 uv=vec2(a.x,-a.y)*.5+.5;
 float x=a.x,ax=abs(x),y=a.y*.667;
 float th=flap+bend*ax-.16*smoothstep(0.,-.7,a.y);
 vec3 v=vec3(cos(th)*x,y,sin(th)*ax);
 vec3 n=normalize(vec3(-sin(th)*sign(x),0.,cos(th)));
 float c=cos(rot.y),s=sin(rot.y);
 v=vec3(v.x,c*v.y-s*v.z,s*v.y+c*v.z);n=vec3(n.x,c*n.y-s*n.z,s*n.y+c*n.z);
 c=cos(rot.x);s=sin(rot.x);
 v=vec3(c*v.x+s*v.z,v.y,-s*v.x+c*v.z);n=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);
 c=cos(rot.z);s=sin(rot.z);
 v.xy=mat2(c,s,-s,c)*v.xy;
 float k=pose.z/(1.-v.z*.32);
 gl_Position=vec4(pose.xy+v.xy*k/vec2(asp,1.),0.,1.);
 lit=abs(n.z);edge=ax;
}`, `in vec2 uv;in float lit;in float edge;out vec4 o;
uniform sampler2D tex;uniform float alpha,t;uniform vec3 warm;
void main(){
 vec4 c=texture(tex,uv);if(c.a<.004)discard;
 float l=dot(c.rgb,vec3(.33))/max(c.a,.01);
 vec3 deep=mix(vec3(.05,.16,.74),vec3(.40,.14,.84),smoothstep(.25,.95,edge+.25*sin(uv.y*7.+t*.7)));
 vec3 hi=mix(vec3(.60,.90,1.),vec3(.88,.80,1.),1.-lit);
 vec3 col=mix(deep,hi,pow(smoothstep(.40,1.0,l),1.7))*(.62+.55*lit);
 col+=vec3(.5,.7,1.)*pow(1.-lit,3.)*.5;
 col*=warm;
 float al=min(c.a*1.25,1.)*alpha;
 o=vec4(col*al,al*.94);
}`];

  // オープニング：月が昇るようにロゴが湖から現れ、水面に揺れて映る
  const LAKE = [`in vec2 a;out vec2 p;void main(){p=a;gl_Position=vec4(a,0.,1.);}`, `
in vec2 p;out vec4 o;uniform sampler2D tex,sea;uniform float asp,t,k,hz,size;
float hash(vec2 v){v=fract(v*vec2(123.34,456.21));v+=dot(v,v+45.32);return fract(v.x*v.y);}
float noise(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
vec4 logo(vec2 c,float up,float lod){
 vec2 u=vec2(c.x,-(c.y-hz-up))/size*.5+.5;
 if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)return vec4(0.);
 return textureLod(tex,u,lod);
}
void main(){
 vec2 c=vec2(p.x*asp,p.y);
 vec2 e=vec2(c.x,(c.y-hz)*mix(2.2,1.,min(k*1.4,1.)));
 float d=length(e),R=k*(asp+1.9);
 if(k>0.)c+=e/max(d,.05)*sin((d-R)*30.)*exp(-abs(d-R)*3.)*.05;
 float rise=smoothstep(.15,2.2,t);rise=1.-pow(1.-rise,2.);
 float up=mix(-size*1.05,size*1.03,rise)+sin(t*.9)*.006,show=smoothstep(.1,1.1,t);
 float u=hz-c.y;vec2 mid=vec2(0.,hz+max(up,0.));
 vec3 col;
 if(u<0.){
  col=texture(sea,vec2(c.x/3.656+.5,.5-.5*c.y)).rgb*(.55+.45*rise);
  float gl=length(c-mid);
  col+=(vec3(.34,.42,.85)*exp(-gl*gl*1.3/(size*size))*.40+vec3(.9,.8,.5)*exp(-gl*3.2/size)*.10)*show;
  vec4 L=logo(c,up,0.);
  L*=smoothstep(0.,-.010,u);
  col=col*(1.-L.a*show)+L.rgb*show;
 }else{
  float persp=1./(u+.07);
  float w1=sin(persp*3.4+t*1.5+sin(c.x*5.+t*.6)*.7),w2=sin(u*74.-t*2.6+sin(c.x*7.-t*.5)*1.3),w3=noise(vec2(c.x*5.+t*.25,u*26.-t*.9))-.5;
  float amp=.006+u*.062;
  vec2 q=vec2(c.x+(w1*.30+w2*.42+w3*1.2)*amp,hz+u*1.03+(w2*.4+w3)*amp*.55);
  vec2 sq=vec2(c.x+(w2*.5+w3)*amp*.55,c.y+(w1*.3+w3)*amp*.25);
  vec3 S=texture(sea,vec2(sq.x/3.656+.5,.5-.5*sq.y)).rgb;
  float sl=dot(S,vec3(.3,.5,.2));
  vec3 spark=max(S-vec3(.30,.32,.42),0.);
  col=(S-spark)*(.55+.45*rise);
  vec4 L=logo(q,up,.6+u*1.6);
  float keep=(.92-.40*u)*show;
  col=col*(1.-L.a*keep)+L.rgb*keep*(.80+.25*w2*w1);
  col+=spark*rise*mix(.85,.42,L.a)*(.8+.3*sin(t*2.+c.y*60.));
  float rr=length(vec2(c.x,u*3.4));                    // 静かに広がる輪
  col+=vec3(.55,.68,1.)*pow(max(0.,sin(rr*24.-t*3.2)),16.)*exp(-rr*2.2)*.22*rise;
 }
 col*=1.-.45*smoothstep(.6,1.7,length(p*vec2(.8,1.)));
 col*=smoothstep(0.,.6,t);
 col+=(hash(p*731.+fract(t))-.5)*.012;
 float al=k>0.?smoothstep(-.10,.16,d-R):1.;
 vec3 rim=vec3(.62,.76,1.)*(exp(-abs(d-R)*26.)*.5+exp(-abs(d-R+.16)*34.)*.22)*(1.-k)*smoothstep(0.,.10,k);
 o=vec4(col*al+rim,al);
}`];

  // 光の粒・りんぷん・蝶のまわりの光
  const DOT = [`in vec4 a;out float al;uniform float dpr;
void main(){gl_Position=vec4(a.xy,0.,1.);gl_PointSize=max(a.z*dpr,1.);al=a.w;}`, `
in float al;out vec4 o;uniform vec3 tint;
void main(){float r=length(gl_PointCoord-.5)*2.;float g=pow(max(1.-r,0.),2.2)+smoothstep(.28,.0,r)*.8;o=vec4(tint*g*al,0.);}`];

  let bg, wing, dot, lake;
  try { bg = build(...BG); wing = build(...WING); dot = build(...DOT); lake = build(...LAKE); }
  catch (e) { console.warn("farfalla_LUNA stage:", e.message); return; }

  const vao = (data, size, usage) => {
    const v = gl.createVertexArray(), b = gl.createBuffer();
    gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, usage || gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, size, gl.FLOAT, false, 0, 0);
    return { v, b, n: data.length / size };
  };
  const quad = vao(new Float32Array([-1, -1, 3, -1, -1, 3]), 2);
  const grid = (() => {
    const o = [], X = 14, Y = 10;
    for (const side of [-1, 1]) for (let i = 0; i < X; i++) for (let j = 0; j < Y; j++) {
      const x0 = side * i / X, x1 = side * (i + 1) / X, y0 = -1 + 2 * j / Y, y1 = -1 + 2 * (j + 1) / Y;
      o.push(x0, y0, x1, y0, x0, y1, x1, y0, x1, y1, x0, y1);
    }
    return vao(new Float32Array(o), 2);
  })();
  const MOTES = 90, TRAIL = 70, TOTAL = MOTES + TRAIL + 1;
  const dots = vao(new Float32Array(TOTAL * 4), 4, gl.DYNAMIC_DRAW);

  /* ---------- 画像 ---------- */
  const tex = {};
  const load = (name, file, wrap) => new Promise((ok, ng) => {
    const im = new Image();
    im.decoding = "async";
    im.onload = () => {
      try {
        const t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, name === "fly" || name === "logo");
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
        tex[name] = t; ok();
      } catch (e) { ng(e); }                         // file:// で直接開いた場合など
    };
    im.onerror = () => ng(Error(file));
    im.src = DIR + file;
  });
  const loadScene = n => Promise.all([load(n, n + ".webp", gl.MIRRORED_REPEAT), load(n + "-d", n + "-d.png", gl.MIRRORED_REPEAT)]);

  /* ---------- 画面サイズ・場面の位置 ---------- */
  let W = 0, H = 0, asp = 1, dpr = 1, quality = 1, tops = [], mids = [];
  const resize = force => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (force || w !== W || Math.abs(h - H) > 2) {
      W = w; H = h; asp = W / H;
      dpr = Math.min(devicePixelRatio || 1, W < 700 ? 1.75 : 1.4) * quality;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    const y = scrollY;
    tops = SCENES.map(s => {
      const r = s.el.getBoundingClientRect(), q = s.st && s.st.getBoundingClientRect();
      return { top: r.top + y - (s.lead || 0) * H, h: r.height, st: q ? q.top + y : 0, sh: q ? q.height : 0 };
    });
    SCENES.forEach((s, i) => { if (s.lead != null && i < SCENES.length - 1) tops[i].h = Math.max(1, tops[i + 1].top - tops[i].top); });
    mids = plans.map(e => { const r = e.getBoundingClientRect(); return r.top + y + r.height / 2; });
    tops[tops.length - 1].h = root.scrollHeight - H / 2 - tops[tops.length - 1].top;
  };
  new ResizeObserver(() => resize()).observe(document.querySelector("main"));
  addEventListener("resize", () => resize());

  /* ---------- 状態 ---------- */
  let sy = scrollY, vy = 0, px = 0, py = 0, tx = 0, ty = 0, start = 0, last = 0, slow = 0, frames = 0;
  const f = { x: 0, y: .5, s: .1, yaw: 0, pitch: .8, roll: 0, phase: 0, vx: 0, vy: 0 };
  addEventListener("pointermove", e => { if (e.pointerType === "mouse") { tx = e.clientX / innerWidth * 2 - 1; ty = 1 - e.clientY / innerHeight * 2; } }, { passive: true });

  const motes = Array.from({ length: MOTES }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random(), k: Math.random() * 6.28 }));
  const trail = Array.from({ length: TRAIL }, () => ({ life: 0 }));
  let ti = 0;

  // 段階のある場面（SERVICES / WORKS）：一つずつ止まってから次へ進む
  const fitStage = () => SCENES.forEach(s => {
    if (s.stage !== "self") return;
    s.items = s.all.filter(e => !e.hidden);
    s.st.style.height = s.items.length * 125 + 40 + "vh";
    resize();
  });
  const stepOf = (i, y) => {
    const s = SCENES[i], o = tops[i], n = s.items.length;
    if (!n) return null;
    const p = (y - o.st) / Math.max(1, o.sh - H) * n - .5;
    const c = clamp(p, 0, n - 1), b = Math.floor(c);
    return { raw: p, v: b + smooth(.28, .72, c - b) };
  };

  const camera = (s, i, y, push, now) => {
    const o = tops[i], p = clamp((y + H / 2 - o.top) / o.h);
    let k = keyed(asp < 1 && s.camP || s.cam, p);
    const st = s.steps && stepOf(i, y);
    if (st) {
      const g = keyed(s.steps, st.v), inn = smooth(-1.1, -.2, st.raw);
      k = k.map((v, n) => mix(v, g[n], inn));
    }
    let [lx, ly, zoom, cz] = k;
    if (s.open) {                                    // オープニング：光から景色へ
      const w = s.open, q = 1 - smooth(w[3] > 4 ? .7 : 0, .7 + w[3], now - start);
      lx = mix(lx, w[0], q); ly = mix(ly, w[1], q); zoom = mix(zoom, w[2], q);
    }
    cz += push;
    let hy = Math.min(1, s.a / asp) / zoom, hx = hy * asp;
    if (asp > 1.1 && s.side) lx += s.side * hx * .46;
    lx = clamp(lx, -(s.a - hx), s.a - hx); ly = clamp(ly, -(1 - hy), 1 - hy);
    const sway = .035;
    const ox = Math.sin(now * .31) * sway + px * .09, oy = Math.sin(now * .23 + 1) * sway * .5 + py * .05;
    // 文字を読んでいる間は背景を落ち着かせる
    const inTop = clamp((y + H / 2 - o.top) / H), outEnd = clamp((o.top + o.h - y - H / 2) / H);
    let dim = mix(1, s.dim, smooth(.35, .8, inTop) * (i === SCENES.length - 1 ? 1 : smooth(.05, .4, outEnd)));
    if (i === 0) dim = home ? 1 : mix(s.still, 1, smooth(.1, .6, sy / H)) * dim;
    return { p, v: Math.max(0, (y + H / 2 - o.top) / H), ph: s.moon ? moonPhase(y) : 9, cam: [lx * cz + ox, ly * cz + oy, cz], view: [lx, ly, hx, hy],
             info: [s.a, s.water, s.dawn && tex.dawn ? smooth(.12, .62, p) : 0, dim * (s.gain || 1)] };
  };

  const moonPhase = y => {
    const c = y + H * .55;
    if (!mids.length) return 0;
    if (c <= mids[0]) return mix(-2.75, PHASE[0], smooth(mids[0] - H * 1.2, mids[0], c));
    for (let n = 1; n < mids.length; n++) if (c <= mids[n]) return mix(PHASE[n - 1], PHASE[n], smooth(mids[n - 1] + H * .15, mids[n] - H * .1, c));
    return PHASE[mids.length - 1];
  };

  /* ---------- HTML 側（SERVICES / WORKS）の動き ---------- */
  const moveItems = y => {
    SCENES.forEach((s, i) => {
      if (!s.items.length) return;
      const o = tops[i];
      if (y + H < o.st - H || y > o.st + o.sh + H) return;
      const st = stepOf(i, y), works = s.frames;
      s.items.forEach((el, n) => {
        let u = n - st.v;
        if (n === 0 && st.raw < 0) u = Math.min(1, -st.raw * (works ? 1.3 : 1.6));
        const side = n % 2 ? 1 : -1;
        let op, tf;
        if (works) {
          op = u >= 0 ? 1 - smooth(.45, 1.05, u) : 1 - smooth(.1, .62, -u);
          tf = u >= 0
            ? `translate3d(${side * u * 46}vw,${-u * 3}vh,${-u * 1500}px) rotateY(${-side * u * 42}deg)`
            : `translate3d(${side * u * 34}vw,${-u * 4}vh,${-u * 620}px) rotateY(${-side * u * 26}deg)`;
        } else {
          op = 1 - smooth(.12, .46, Math.abs(u));
          tf = `translate3d(0,${u * 9}vh,0)`;
        }
        el.style.opacity = op.toFixed(3);
        el.style.transform = tf;
        el.style.pointerEvents = op > .6 ? "auto" : "none";
        el.style.zIndex = Math.round(20 - Math.abs(u) * 10);
      });
    });
  };
  // キーボード操作で隠れている項目に移ったら、その場面まで進める
  SCENES.forEach((s, i) => s.items.forEach((el, n) => el.addEventListener("focusin", () => {
    if (!el.matches(":focus-within") || !el.querySelector(":focus-visible")) return;
    const o = tops[i];
    scrollTo({ top: o.st + (n + .5) / s.items.length * (o.sh - H), behavior: "smooth" });
  })));

  let await0 = null;
  const hero = SCENES[0].el, home = SCENES === HOME, wisteria = document.querySelector(".luna-wisteria");

  /* ---------- 毎フレーム ---------- */
  const drawWing = (x, y, s, yaw, pitch, roll, flap, bend, alpha, warm, now) => {
    gl.uniform4f(wing.u.pose, x, y, s, 0); gl.uniform3f(wing.u.rot, yaw, pitch, roll);
    gl.uniform1f(wing.u.flap, flap); gl.uniform1f(wing.u.bend, bend); gl.uniform1f(wing.u.alpha, alpha);
    gl.uniform3f(wing.u.warm, 1 + warm * .25, 1, 1 - warm * .05);
    gl.drawArrays(gl.TRIANGLES, 0, grid.n);
  };
  const bind = (unit, name) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex[name]); };

  /* 湖のオープニング（HOME のみ）。同じ訪問中に戻ってきたときは短くする */
  let lakeOn = false, ripple = 0, intro = null, loaded = false;
  const lakeY = () => -.203;
  const drawLake = (t, k) => {
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(lake.p); gl.bindVertexArray(quad.v);
    bind(0, "logo"); bind(1, "lake"); gl.uniform1i(lake.u.tex, 0); gl.uniform1i(lake.u.sea, 1);
    gl.uniform1f(lake.u.asp, asp); gl.uniform1f(lake.u.t, t); gl.uniform1f(lake.u.k, k);
    gl.uniform1f(lake.u.hz, lakeY()); gl.uniform1f(lake.u.size, Math.min(.45, asp * .80));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const lakeFrame = now => {                         // true の間は景色をまだ描かない
    if (!intro) return false;
    if (!intro.t0) intro.t0 = now - intro.skip;
    if (!intro.go) {
      if (scrollY > 0) scrollTo({ top: 0, behavior: "instant" });
      sy = 0;
      if (!loaded || now - intro.t0 < 3.5) { drawLake(now - intro.t0, 0); return true; }
      intro.go = start = now; last = 0;
      root.classList.remove("luna-loading", "luna-intro");
    }
    const k = clamp((now - intro.go) / 2.6);
    ripple = Math.max(.0001, 1 - Math.pow(1 - k, 1.7));
    return false;
  };
  const lakeAfter = now => {
    if (!intro) return;
    if (ripple >= .995) { intro = null; ripple = 0; return; }
    drawLake(now - intro.t0, ripple);
  };

  const frame = ms => {
    requestAnimationFrame(frame);
    if (document.hidden || root.classList.contains("luna-shell")) { last = 0; return; }
    const now = ms / 1000;
    if (lakeFrame(now)) return;
    if (!start) start = now;
    const dt = last ? Math.min(.05, now - last) : .016;
    if (last && now - start > 6) {                   // 重い端末では解像度を下げる
      slow += now - last; frames++;
      if (frames === 50) { if (slow / 50 > .026 && quality > .55) { quality *= .8; resize(true); } slow = frames = 0; }
    }
    last = now;
    render(now, dt);
    lakeAfter(now);
  };

  const render = (now, dt) => {
    const target = scrollY, before = sy;
    sy += (target - sy) * (1 - Math.exp(-dt * 7));
    if (Math.abs(target - sy) > H * 3) sy = target;
    vy = mix(vy, (sy - before) / dt / H, .15);
    px += (tx - px) * .05; py += (ty - py) * .05;
    moveItems(sy);

    /* 今の場面と次の場面 */
    const mid = sy + H / 2;
    let i = 0;
    while (i < SCENES.length - 1 && mid > tops[i + 1].top + H * (SCENES[i].img === SCENES[i + 1].img ? .5 : .3)) i++;
    let j = i, m = 0;
    if (i < SCENES.length - 1) { const w = SCENES[i].img === SCENES[i + 1].img ? .5 : .3; m = clamp((mid - tops[i + 1].top + H * w) / (H * w * 2)); if (m > 0) j = i + 1; }
    const ready = s => tex[s.img] && tex[s.img + "-d"];
    if (!ready(SCENES[i])) i = j = m = 0;
    if (j !== i && !ready(SCENES[j])) { j = i; m = 0; }
    const same = j !== i && SCENES[i].img === SCENES[j].img;
    if (same) m = clamp((mid - tops[j].top + H * .5) / H);
    let A = camera(SCENES[i], i, sy, same ? 0 : m * .3, now);
    const B = m > 0 ? camera(SCENES[j], j, sy, 0, now) : A, back = m;
    if (same) {
      const e = m * m * (3 - 2 * m), L = (a, b) => a.map((v, n) => mix(v, b[n], e));
      A = { p: A.p, v: A.v, ph: mix(A.ph, B.ph, e), cam: L(A.cam, B.cam), view: L(A.view, B.view), info: L(A.info, B.info) };
      A.cam[2] -= .22 * Math.sin(m * Math.PI) * Math.min(1, A.cam[2] * 4);   // 少し下がってから次へ
      m = 0;
    }

    gl.disable(gl.BLEND);
    gl.useProgram(bg.p); gl.bindVertexArray(quad.v);
    bind(0, SCENES[i].img); bind(1, SCENES[i].img + "-d"); bind(2, SCENES[j].img); bind(3, SCENES[j].img + "-d");
    gl.uniform1i(bg.u.cA, 0); gl.uniform1i(bg.u.dA, 1); gl.uniform1i(bg.u.cB, 2); gl.uniform1i(bg.u.dB, 3);
    bind(4, tex.dawn ? "dawn" : SCENES[j].img); gl.uniform1i(bg.u.dawnT, 4);
    gl.uniform3fv(bg.u.camA, A.cam); gl.uniform4fv(bg.u.viewA, A.view); gl.uniform4fv(bg.u.infoA, A.info);
    gl.uniform3fv(bg.u.camB, B.cam); gl.uniform4fv(bg.u.viewB, B.view); gl.uniform4fv(bg.u.infoB, B.info);
    gl.uniform1f(bg.u.t, now % 1000); gl.uniform1f(bg.u.m, m); gl.uniform2f(bg.u.phase, A.ph, B.ph);
    const age = now - start;
    gl.uniform1f(bg.u.open, SCENES[i].open && !lakeOn ? smooth(0, SCENES[i].open[3] * .72, age) : 1);
    gl.uniform3f(bg.u.rip, ripple, asp, lakeY());
    gl.uniform2f(bg.u.moon, ((SCENES[0].open[0]) - A.view[0]) / A.view[2], (SCENES[0].open[1] - A.view[1]) / A.view[3]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    /* 蝶の居場所 */
    const k = back > .5 ? j : i, S = SCENES[k], C = back > .5 ? B : A, tall = asp < 1;
    let g = keyed(tall ? S.flyP : S.flyL, S.inVh ? C.v : C.p);
    const st = S.flyStepsP && stepOf(k, sy);
    if (st) {
      const q = keyed(tall ? S.flyStepsP : S.flyStepsL, st.v), inn = smooth(-.9, -.1, st.raw);
      g = g.map((v, n) => mix(v, q[n], inn));
    }
    const wake = home ? smooth(1.5, 4.2, age) : smooth(.4, 1.8, age), unit = Math.min(asp, 1);
    const gx = g[0] + Math.sin(now * .8) * .035 + px * .04, gy = g[1] + Math.sin(now * 1.15 + 1) * .022;
    const ease = 1 - Math.exp(-dt * 3.2), ox = f.x, oy = f.y;
    f.x += (gx - f.x) * ease; f.y += (gy - f.y) * ease;
    f.s += (g[2] * unit * mix(.35, 1, wake) - f.s) * ease;
    f.vx = mix(f.vx, (f.x - ox) / dt, .1); f.vy = mix(f.vy, (f.y - oy) / dt, .1);
    f.yaw += (g[3] + clamp(f.vx * .5, -.7, .7) - f.yaw) * ease;
    f.pitch += (g[4] - f.pitch) * ease;
    f.roll += (clamp(-f.vx * .9, -.8, .8) + Math.sin(now * .7) * .07 - f.roll) * ease;
    const speed = Math.hypot(f.vx, f.vy);
    f.phase += dt * (4.2 + Math.min(speed * 7, 9));
    const beat = Math.sin(f.phase + Math.sin(f.phase) * .35);
    const flap = mix(1.35, .42 + beat * .56, (home ? smooth(1.8, 3.4, age) : smooth(.6, 1.6, age)));
    const dawn = mix(A.info[2], B.info[2], m);
    // 小さく飛んでいる（読書中の）ときは少し控えめに
    const alpha = wake;

    /* 光の粒とりんぷん */
    const D = new Float32Array(TOTAL * 4);
    motes.forEach((o, n) => {
      o.z += dt * (.012 + Math.abs(vy) * .16) * (vy < -.05 ? -1 : 1);
      if (o.z > 1) { o.z = 0; o.x = Math.random() * 2 - 1; o.y = Math.random() * 2 - 1; }
      if (o.z < 0) o.z = 1;
      const e = .55 / (1.12 - o.z), X = o.x * e + Math.sin(now * .3 + o.k) * .04, Y = o.y * e + Math.sin(now * .4 + o.k * 2) * .03;
      D.set([X, Y, 3 + e * e * 3.4, smooth(0, .2, o.z) * (1 - smooth(.86, 1, o.z)) * (.35 + .3 * Math.sin(now * 1.6 + o.k)) * smooth(2, 5, age)], n * 4);
    });
    if (Math.random() < dt * (10 + speed * 60) && wake > .4) {
      const a = Math.random() * 6.28, r = f.s * .5 * Math.random();
      trail[ti = (ti + 1) % TRAIL] = { x: f.x + Math.cos(a) * r / asp, y: f.y + Math.sin(a) * r, vx: f.vx * .12, vy: -.03 - Math.random() * .05, life: 1, r: 4 + Math.random() * 7 };
    }
    trail.forEach((o, n) => {
      if (o.life <= 0) return;
      o.life -= dt * .5; o.x += o.vx * dt + Math.sin(now * 3 + n) * .0006; o.y += (o.vy + vy * .25) * dt;
      D.set([o.x, o.y, o.r * (.5 + o.life * .6), Math.max(0, o.life) * .85], (MOTES + n) * 4);
    });
    D.set([f.x, f.y, f.s * H / 2 * 3.1 , .2 * alpha], (TOTAL - 1) * 4);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(dot.p); gl.bindVertexArray(dots.v);
    gl.bindBuffer(gl.ARRAY_BUFFER, dots.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D);
    gl.uniform1f(dot.u.dpr, dpr);
    gl.uniform3f(dot.u.tint, mix(.55, 1, dawn), mix(.74, .82, dawn), mix(1, .72, dawn));
    gl.drawArrays(gl.POINTS, 0, TOTAL);

    if (tex.fly) {
      gl.useProgram(wing.p); gl.bindVertexArray(grid.v);
      bind(0, "fly"); gl.uniform1i(wing.u.tex, 0);
      gl.uniform1f(wing.u.asp, asp); gl.uniform1f(wing.u.t, now % 1000);
      const fl = (SCENES[i].flock || 0) * (1 - m) * smooth(.02, .3, A.p) + (m > 0 ? (SCENES[j].flock || 0) * m * smooth(0, .3, B.p) : 0);
      if (fl > .02) for (let n = 0; n < 9; n++) {
        const a = now * (.12 + n * .013) + n * 2.4, z = .035 + (n * 37 % 10) * .006;
        drawWing(Math.sin(a) * .92, Math.sin(a * 1.7 + n) * .34 + .42 , z * (tall ? .8 : 1.1), Math.cos(a) * .7, .7, Math.cos(a) * -.4,
          .4 + Math.sin(now * (7 + n * .6) + n) * .7, .1, fl * .75, dawn, now);
      }
      drawWing(f.x, f.y, f.s, f.yaw, f.pitch, f.roll, flap, .3 * Math.cos(f.phase) * (home ? smooth(1.8, 3.4, age) : smooth(.6, 1.6, age)), alpha, dawn, now);
    }

    if (wisteria) {
      const hp = clamp(sy / hero.offsetHeight * 1.5);
      wisteria.style.opacity = ((home ? smooth(1.5, 4, age) : smooth(.3, 1.6, age)) * (1 - smooth(.45, .95, hp))).toFixed(3);
      wisteria.style.transform = `scale(${1 + hp * 1.5}) rotate(${Math.sin(now * .5) * .5}deg)`;
    }
  };

  /* ---------- ページ内リンクと絞り込み ---------- */
  const jump = (id, how) => {
    const el = id && document.getElementById(id);
    if (!el) return false;
    const i = SCENES.findIndex(s => s.items.includes(el));
    if (i < 0) { el.scrollIntoView({ behavior: how }); return true; }
    const o = tops[i], n = SCENES[i].items.indexOf(el);
    scrollTo({ top: o.st + (n + .5) / SCENES[i].items.length * (o.sh - H), behavior: how });
    return true;
  };
  document.querySelectorAll(".works-filter a").forEach(a => a.addEventListener("click", e => {
    e.preventDefault();
    setTimeout(() => {                               // works-filter.js の切り替えが済んでから
      fitStage();
      const s = SCENES.find(s => s.stage === "self");
      if (s && s.items[0]) jump(s.items[0].id, "instant");
    });
  }));

  /* ---------- 開始 ---------- */
  root.classList.add("luna-imm", "luna-loading");
  const giveUp = () => root.classList.remove("luna-imm", "luna-loading", "luna-intro");
  canvas.addEventListener("webglcontextlost", giveUp);
  fitStage();
  const nav = performance.getEntriesByType("navigation")[0];
  const fromTop = home && !location.hash && !(nav && nav.type === "back_forward");
  const toTop = () => { if (scrollY > 0) scrollTo({ top: 0, behavior: "instant" }); };
  if (fromTop) {
    try {
      history.scrollRestoration = "manual";
      addEventListener("pagehide", () => { history.scrollRestoration = "auto"; });
    } catch (e) {}
    toTop();
  }
  if (fromTop) Promise.all([load("logo", "logo-l.webp", gl.CLAMP_TO_EDGE), load("lake", "lake.webp", gl.MIRRORED_REPEAT)]).then(() => {
    if (loaded) return;                              // 景色が先に用意できたら、そのまま開く
    let seen = false;
    try { seen = !!sessionStorage.getItem("luna-opened"); sessionStorage.setItem("luna-opened", "1"); } catch (e) {}
    resize(true); lakeOn = true; intro = { t0: 0, go: 0, skip: seen && !(nav && nav.type === "reload") ? 1.9 : 0 };
    root.classList.add("luna-intro");
    if (!window.LUNA_TEST) requestAnimationFrame(frame);
  }).catch(() => {});
  if (home) await0 = new Promise(ok => setTimeout(ok, 600));
  Promise.all([await0, loadScene(SCENES[0].img), load("fly", "fly.webp", gl.CLAMP_TO_EDGE)]).then(async () => {
    resize(true);
    loaded = true;
    if (!intro) root.classList.remove("luna-loading");
    if (location.hash) { jump(decodeURIComponent(location.hash.slice(1)), "instant"); sy = scrollY; }
    if (window.LUNA_TEST) window.LUNA_TEST = { lake: (now, dt) => { if (!lakeFrame(now)) { render(now, dt); lakeAfter(now); } }, render, set: v => { start = v; }, jump: () => { sy = scrollY; resize(); } };
    else if (!intro) requestAnimationFrame(frame);
    for (const s of SCENES) {
      if (!tex[s.img]) await loadScene(s.img).catch(() => {});
      if (s.dawn && !tex.dawn) await load("dawn", "hero-dawn.webp", gl.MIRRORED_REPEAT).catch(() => {});
    }
    root.classList.add("luna-ready");
  }).catch(e => { console.warn("farfalla_LUNA stage:", e.message); giveUp(); });
})();

/* スマートフォン用メニュー */
(() => {
  const b = document.getElementById("luna-menu"), h = document.querySelector(".site-header");
  if (!b || !h) return;
  const set = v => { h.classList.toggle("is-open", v); b.setAttribute("aria-expanded", v); b.setAttribute("aria-label", v ? "メニューを閉じる" : "メニューを開く"); };
  b.addEventListener("click", () => set(!h.classList.contains("is-open")));
  addEventListener("keydown", e => { if (e.key === "Escape") set(false); });
  h.querySelector("nav").addEventListener("click", () => set(false));
})();

/* 「戻る」で開いたとき、離脱演出のまま真っ暗になるのを防ぐ */
addEventListener("pageshow", e => { if (e.persisted) document.documentElement.classList.remove("page-leaving"); });

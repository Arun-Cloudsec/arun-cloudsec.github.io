/* The harbour skyline. One tower per live tool, one district per category.
   Reads window.hub from index.html; the page works without this file. */
import * as THREE from './three/three.module.min.js';

const { live, CATEGORIES } = hub, stage = document.getElementById('stage'), tip = document.getElementById('tip');
const calm = matchMedia('(prefers-reduced-motion:reduce)');
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias:true, powerPreference:'high-performance' }); } catch(e) {}
if(renderer) build(); else stage.classList.add('still');

function build(){
const rnd = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const SPAN = 14.2, X = i => (i - (CATEGORIES.length - 1) / 2) * SPAN, FOV = 32, TAN = Math.tan(FOV * Math.PI / 360);
stage.append(renderer.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(FOV, 1, 1, 900), clock = new THREE.Clock();

/* ── Sky, hills and water, painted behind everything ── */
const U = { t:{value:0}, power:{value:calm.matches ? 1 : 0}, dim:{value:0}, hz:{value:-.36}, sx:{value:0}, asp:{value:1}, cx:{value:0} };
const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest:false, depthWrite:false, uniforms:U,
  vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader:`varying vec2 p;uniform float t,dim,hz,sx,asp,cx;
  float h(float n){return fract(sin(n*91.3)*4375.5);}
  float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
  float ridge(float x,float s){return n1(x*2.1+s)*.6+n1(x*5.+s*2.)*.27+n1(x*13.+s)*.08+n1(x*31.+s)*.03;}
  vec3 sky(float y){vec3 c=mix(vec3(1.,.64,.42),vec3(.80,.39,.47),smoothstep(.16,.42,y));c=mix(c,vec3(.36,.27,.52),smoothstep(.38,.68,y));c=mix(c,vec3(.12,.15,.37),smoothstep(.62,1.05,y));return mix(c,vec3(.04,.065,.20),smoothstep(1.,1.6,y));}
  vec3 land(float x,float y){vec3 c=sky(y);
    vec2 g=floor(vec2(x,y)*150.);float s=h(g.x*1.7+g.y*57.);vec2 q=fract(vec2(x,y)*150.)-.5;c+=step(.9975,s)*smoothstep(.45,.0,length(q))*smoothstep(.55,1.1,y)*.8;
    float a=.10+.25*ridge(x*.8+cx*.0016,3.);c=mix(c,vec3(.34,.25,.45),smoothstep(.004,-.004,y-a));
    float b=.03+.24*ridge(x+cx*.003,9.);c=mix(c,vec3(.15,.15,.33),smoothstep(.004,-.004,y-b));return c;}
  void main(){float x=(p.x-sx)*asp,y=p.y-hz;vec3 c;
    if(y>0.)c=land(x,y);
    else{float d=-y,w=sin(d*260./(d*3.+.25)+x*3.+t*.9)*.5+.5,k=.010+.05*d;
      c=land(x+(w-.5)*k*1.6,d*1.05+(w-.5)*k);c*=mix(vec3(.72,.70,.86),vec3(.20,.26,.52),smoothstep(0.,.5,d));c+=pow(w,12.)*.05*(1.-smoothstep(0.,.6,d));}
    gl_FragColor=vec4(c*(1.-.35*dim),1.);}` }));
back.frustumCulled = false; back.renderOrder = -1; scene.add(back);

/* ── Buildings: boxes with windows drawn in the shader ── */
const box = [], tops = [], env = [13, 17, 21, 31, 27, 24, 18];
const add = (x, z, y, w, h, d, o) => box.push({ x, z, y, w, h, d, tool:-1, tint:[.5,.6,.9], style:0, seed:rnd(box.length + 3) * 90, ...o });
live.forEach((a, i) => {
  const c = CATEGORIES.findIndex(c => c.id === a.cat), n = live.filter(b => b.cat === a.cat).length, k = live.filter((b, j) => b.cat === a.cat && j < i).length;
  const r = rnd(i + 1), gap = Math.min(2.6, 11.6 / n), x = X(c) + (k - (n - 1) / 2) * gap, z = k % 2 ? -3.4 : 1, w = Math.min(2.3, gap * (.80 + r * .16)) * (k % 2 ? 1.15 : 1);
  const h = env[c] * (.62 + .42 * rnd(i * 3 + 5)) * (k % 2 ? 1.08 : .84), tint = new THREE.Color(CATEGORIES[c].color).toArray(), style = [0, 1, 2, 0, 2][i % 5], o = { tool:i, tint, style, seed:i * 7.3 };
  /* Colours are used as plain screen values in the shaders. */
  const hex = CATEGORIES[c].color; for(let j = 0; j < 3; j++) tint[j] = parseInt(hex.slice(1 + j * 2, 3 + j * 2), 16) / 255;
  let top = h;
  if(i % 3 === 0){ add(x, z, 0, w, h * .62, w, o); add(x, z, h * .62, w * .76, h * .24, w * .76, o); add(x, z, h * .86, w * .5, h * .14, w * .5, o); }
  else if(i % 3 === 1){ add(x, z, 0, w, h * .9, w, o); add(x, z, h * .9, w * .62, h * .1, w * .62, o); }
  else add(x, z, 0, w, h, w * .8, o);
  if(i % 2 === 0){ add(x, z, top, .13, 3.2, .13, { ...o, style:3 }); top += 3.2; }
  tops.push(new THREE.Vector3(x, top, z));
});
for(let i = 0; i < 330; i++){ const f = i < 130, x = (rnd(i + 200) - .5) * (f ? 190 : 330), z = f ? -7 - rnd(i + 900) * 9 : -22 - rnd(i + 900) * 60;
  add(x, z, 0, 1.6 + rnd(i + 40) * 2.6, (f ? 3 : 5) + Math.pow(rnd(i + 70), 2) * (f ? 9 : 17), 2.4, {}); }
add(0, 4.2, 0, 400, .55, 3, { style:4 });

const N = box.length, geo = new THREE.BoxGeometry(1, 1, 1, 1, 22, 1); geo.translate(0, .5, 0);
const attr = (name, size, f) => geo.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(box.flatMap(f)), size));
attr('dim3', 3, b => [b.w, b.h, b.d]); attr('info', 3, b => [b.seed, b.style, b.y]); attr('tint', 3, b => b.tint); attr('glow', 1, () => [0]); attr('kind', 1, b => [b.tool < 0 ? 0 : 1]);
const glowA = geo.attributes.glow; glowA.setUsage(THREE.DynamicDrawUsage);
const mat = mirror => new THREE.ShaderMaterial({ side:mirror ? THREE.BackSide : THREE.FrontSide, uniforms:{ ...U, mir:{ value:mirror } },
  vertexShader:`attribute vec3 dim3,info,tint;attribute float glow,kind;uniform float t,mir;varying vec2 q;varying vec3 vt,vi,vw;varying vec2 sz;varying float g,k,face;
  void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);face=abs(normal.y)>.5?2.:abs(normal.x)>.5?1.:0.;
    float wd=face>.5?dim3.z:dim3.x;q=vec2((face>.5?position.z:position.x)*wd,position.y*dim3.y+info.z);sz=vec2(wd,dim3.y+info.z);vt=tint;vi=info;g=glow;k=kind;
    if(mir>.5){float d=w.y;w.y=-w.y;w.x+=(sin(d*1.9-t*1.5+w.z)*.16+sin(d*.8+t*.9)*.12)*min(1.,d*.35);}
    vw=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform float t,power,dim,mir;varying vec2 q;varying vec3 vt,vi,vw;varying vec2 sz;varying float g,k,face;
  float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4758.5);}
  void main(){float far=smoothstep(4.,-75.,vw.z);
    vec3 base=mix(vec3(.055,.075,.19),vec3(.25,.21,.40),far);if(face>.5&&face<1.5)base*=.7;
    vec3 c=base;float on=step(h(vec2(vi.x,3.)),power*1.15);
    if(vi.y>3.5){float b=smoothstep(.16,.05,length(vec2(fract(q.x*.55)-.5,(q.y-.38)*1.1)));c=vec3(.03,.045,.12)+vec3(1.,.72,.38)*b*power;}
    else if(face<1.5){
      vec2 cell=vec2(.36,.56),p=q/cell,id=floor(p),f=fract(p);float fw=max(fwidth(p.x),fwidth(p.y));
      float lit=step(k>.5?.36:.66,h(id+vi.x));lit*=step(h(id*1.7+vi.x),power*1.1);
      float m=smoothstep(.12,.2,f.x)*smoothstep(.9,.8,f.x)*smoothstep(.2,.3,f.y)*smoothstep(.85,.75,f.y);
      float win=mix(lit*m,(k>.5?.32:.15)*power,smoothstep(.35,.9,fw));
      vec3 wc=mix(vec3(1.,.80,.52),vec3(.74,.86,1.),step(.62,h(id.yy+vi.x)));if(k>.5)wc=mix(wc,vt,.45);
      c+=wc*win*mix(.85,.32,far);
      if(k>.5){float a=(.40+.75*g)*on,e=sz.x*.5-abs(q.x);
        c+=vt*a*smoothstep(.13,.04,e)*.8;
        if(vi.y>.5&&vi.y<1.5){float s=sz.x*1.5,v=abs(fract(q.y/s)-.5)*2.*sz.x-sz.x*.5;c+=vt*a*smoothstep(.13,.04,min(abs(v-q.x),abs(v+q.x)))*.75;}
        if(vi.y>1.5&&vi.y<2.5)c+=vt*a*smoothstep(.12,.05,abs(fract(q.y/3.4)-.5)*3.4)*.9;
        c+=vt*a*smoothstep(.45,.0,sz.y-q.y)*.9;
        if(vi.y>2.5)c=vt*(.5+.7*g)*on+vec3(1.,.2,.2)*step(sz.y-.35,q.y)*(.5+.5*sin(t*2.+vi.x));
        c+=vt*g*.10;}
    } else if(k>.5)c+=vt*(.25+.5*g)*on;
    c*=mix(1.,k>.5?mix(.30,1.,min(1.,g*2.)):.42,dim);
    if(mir>.5){float d=-vw.y;c=mix(c*vec3(.62,.66,.84),vec3(.06,.09,.23),smoothstep(0.,26.,d)*.8);c*=.86+.14*sin(d*5.+t*2.+vw.x*.6);}
    gl_FragColor=vec4(c,1.);}` });
const city = new THREE.Group(), M = new THREE.Matrix4(), towers = new THREE.InstancedMesh(geo, mat(0), N), water = new THREE.InstancedMesh(geo, mat(1), N);
box.forEach((b, i) => { M.makeScale(b.w, b.h, b.d).setPosition(b.x, b.y, b.z); towers.setMatrixAt(i, M); water.setMatrixAt(i, M); });
towers.frustumCulled = water.frustumCulled = false; city.add(water, towers); scene.add(city);

/* ── Searchlights, on for the chosen towers ── */
const beamGeo = new THREE.PlaneGeometry(1, 1, 1, 1); beamGeo.translate(0, .5, 0);
const beams = live.map((a, i) => { const c = CATEGORIES.find(c => c.id === a.cat).color, m = new THREE.Mesh(beamGeo, new THREE.ShaderMaterial({ transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, uniforms:{ o:{value:0}, c:{value:new THREE.Vector3(...[1, 3, 5].map(j => parseInt(c.slice(j, j + 2), 16) / 255))} },
  vertexShader:'varying vec2 v;void main(){v=uv;vec3 p=position;p.x*=.12+p.y*.9;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
  fragmentShader:'varying vec2 v;uniform float o;uniform vec3 c;void main(){float e=1.-abs(v.x-.5)*2.;gl_FragColor=vec4(c,o*.42*e*e*pow(1.-v.y,1.6));}' }));
  m.position.copy(tops[i]); m.scale.set(5, 60, 1); m.visible = false; city.add(m); return m; });

/* ── A junk crossing the harbour ── */
const junk = new THREE.Group(), flat = (pts, col, z) => { const s = new THREE.Shape(); pts.forEach((p, i) => i ? (p.length > 2 ? s.quadraticCurveTo(...p) : s.lineTo(...p)) : s.moveTo(...p)); const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 10), new THREE.ShaderMaterial({ side:THREE.DoubleSide, uniforms:{ c:{ value:new THREE.Vector3(...col) } }, vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader:'uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);}' })); m.position.z = z; return m; };
const boat = up => { const g = new THREE.Group(), s = up ? 1 : .5, red = [.80*s, .20*s, .19*s], dk = [.52*s, .10*s, .14*s], wood = [.16*s, .10*s, .13*s];
  g.add(flat([[-3.3,.75],[-2.4,-.1,-1.9,-.15],[1.9,-.15],[2.8,0,3.4,1.15],[2.3,.6],[-2.2,.45]], wood, .1));
  for(const [x, w, h] of [[-1.9, 1.25, 2.9], [.15, 1.75, 4.6], [2.1, 1.05, 2.7]]){
    g.add(flat([[x - w*.45,.75],[x - w*.62,h*.5,x - w*.2,h],[x + w*.32,h*.93],[x + w*.95,h*.45,x + w*.62,.8]], red, 0), flat([[x-.04,.4],[x-.04,h+.25],[x+.04,h+.25],[x+.04,.4]], wood, .02));
    for(let j = 1; j < 5; j++) g.add(flat([[x - w*.5, .75 + h*.2*j - .03],[x + w*.72, .8 + h*.17*j - .03],[x + w*.72, .8 + h*.17*j + .03],[x - w*.5, .75 + h*.2*j + .03]], dk, .03)); }
  g.add(flat([[2.9,1.2],[2.9,1.5],[3.15,1.5],[3.15,1.2]], [1*s,.75*s,.35*s], .2)); if(!up) g.scale.y = -1; return g; };
junk.add(boat(true), boat(false)); junk.position.z = 11; scene.add(junk);

/* ── Camera and state ── */
const glow = live.map(() => 0), P = { x:0, d:120, sx:0, sy:.18, hs:1 }, T = { ...P }; let W = 1, H = 1, small = false, dim = 0, hover = -1, first = true, mx = 0, px = 0;
function aim(){
  const asp = W / H, open = !!hub.shown, c = CATEGORIES.findIndex(c => c.id === hub.active), one = c >= 0 && !document.getElementById('q').value.trim();
  const wide = small ? 58 : SPAN * CATEGORIES.length * W / (W - 48), over = wide / (2 * TAN * asp);
  T.sy = small ? .27 : .19; T.d = over; T.x = 0; T.sx = 0;
  T.hs = Math.min(1.25, over * 2 * TAN * (.5 + T.sy) * (small ? .60 : .80) / 34);
  if(one){ T.x = X(c); T.sx = small ? 0 : .315; T.sy = small ? .32 : .24; T.d = Math.min(over, Math.max(13.8 / ((small ? .62 : .30) * 2 * TAN * asp), env[c] * 1.17 * T.hs / ((small ? .60 : .56) * 2 * TAN))); }
}
function size(){ W = stage.clientWidth || 1; H = stage.clientHeight || 1; small = innerWidth <= 860; renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2)); renderer.setSize(W, H, false); aim(); if(first || calm.matches) Object.assign(P, T); first = false; draw(); }
hub.changed = () => { aim(); if(calm.matches) Object.assign(P, T); draw(); };

const v3 = new THREE.Vector3();
function frame(dt){
  const e = calm.matches ? 1 : 1 - Math.exp(-dt * 3.2), f = calm.matches ? 1 : 1 - Math.exp(-dt * 6);
  for(const k in P) P[k] += (T[k] - P[k]) * e;
  U.power.value = Math.min(1, U.power.value + (calm.matches ? 1 : dt / 2.4));
  const some = hub.shown && hub.shown.length < live.length, at = hub.point >= 0 ? hub.point : hover;
  dim += ((some ? 1 : 0) - dim) * f; U.dim.value = dim;
  live.forEach((a, i) => { const want = i === at ? 1.7 : some ? (hub.shown.includes(a) ? (hub.point >= 0 ? .45 : .8) : 0) : .12; glow[i] += (want - glow[i]) * f;
    const b = beams[i], o = Math.max(0, glow[i] - .3); b.visible = o > .02; b.material.uniforms.o.value = o; b.rotation.z = Math.sin(U.t.value * .35 + i * 1.9) * .32; });
  box.forEach((b, i) => { if(b.tool >= 0) glowA.array[i] = glow[b.tool]; }); glowA.needsUpdate = true;
  px += (mx - px) * f; const drift = small && !hub.shown && !calm.matches ? Math.sin(U.t.value * .11) * 26 : 0;
  cam.aspect = W / H; cam.position.set(P.x + px * 2.4 + drift, 6.5, P.d); cam.setViewOffset(W, H, -P.sx * W, -P.sy * H, W, H); cam.updateMatrixWorld();
  city.scale.y = P.hs; U.hz.value = -2 * P.sy; U.sx.value = 2 * P.sx; U.asp.value = W / H; U.cx.value = cam.position.x;
  const bx = ((U.t.value * .8 + 48) % 150) - 75; junk.position.x = bx; junk.position.y = Math.sin(U.t.value * 1.1) * .06; junk.rotation.z = Math.sin(U.t.value * .8) * .012;
  renderer.render(scene, cam);
  if(at >= 0 && (hub.point >= 0 ? !small : true)){ v3.copy(tops[at]); v3.y = v3.y * P.hs + .6; v3.project(cam); tip.textContent = live[at].name; const w = tip.offsetWidth, x = (v3.x + 1) / 2 * W;
    tip.style.transform = `translate(${Math.max(8, Math.min(W - w - 8, x - w / 2))}px,${Math.max(84, (1 - v3.y) / 2 * H - 34)}px)`; tip.style.opacity = 1; } else tip.style.opacity = 0;
}
let raf = 0; const loop = () => { raf = requestAnimationFrame(loop); const dt = Math.min(.05, clock.getDelta()); U.t.value += dt; frame(dt); };
function draw(){ if(calm.matches) frame(1); }
function run(){ cancelAnimationFrame(raf); clock.getDelta(); if(calm.matches) frame(1); else if(!document.hidden) loop(); }
document.addEventListener('visibilitychange', run); calm.addEventListener('change', run);

/* ── Pointing at and choosing towers ── */
const ray = new THREE.Raycaster(), pt = new THREE.Vector2();
const pick = e => { const r = stage.getBoundingClientRect(); pt.set((e.clientX - r.left) / W * 2 - 1, 1 - (e.clientY - r.top) / H * 2); ray.setFromCamera(pt, cam); const h = ray.intersectObject(towers)[0]; return h ? box[h.instanceId].tool : -1; };
stage.addEventListener('pointermove', e => { if(e.pointerType === 'touch') return; mx = e.clientX / innerWidth * 2 - 1; hover = pick(e); stage.style.cursor = hover >= 0 ? 'pointer' : ''; draw(); });
stage.addEventListener('pointerleave', () => { hover = -1; draw(); });
stage.addEventListener('click', e => { const i = pick(e); if(i < 0) return; if(hub.active === live[i].cat || (hub.shown && hub.shown.includes(live[i]))) window.open(hub.url(live[i]), '_blank', 'noopener'); else hub.select(live[i].cat); });

new ResizeObserver(size).observe(stage); size(); run();
}

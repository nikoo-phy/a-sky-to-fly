/* ==== media.js ==== */
// Embedded cues edited from the supplied soundtrack.
window.SKY_MEDIA = {
  city: 'media/city.mp3',
  bird: 'media/bird.mp3',
  fallRise: 'media/fallRise.mp3',
  fallRiseReduced: 'media/fallRiseReduced.mp3',
  featherPeak: 'media/featherPeak.mp3',
  impact: 'media/impact.mp3',
  blackout: 'media/blackout.mp3',
  design: 'media/design.mp3',
};

/* ==== scenes.js ==== */
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const rnd = (a,b) => a + Math.random()*(b-a);
const clamp = (v,a,b) => v<a?a:v>b?b:v;


const GRAIN = (()=>{
  const c=document.createElement('canvas'); c.width=c.height=256;
  const x=c.getContext('2d'); const im=x.createImageData(256,256);
  for(let i=0;i<im.data.length;i+=4){
    const v=200+Math.random()*55;
    im.data[i]=v; im.data[i+1]=v*.98; im.data[i+2]=v*.94; im.data[i+3]=255;
  }
  x.putImageData(im,0,0); return c;
})();
const DROPS = (()=>{
  const c=document.createElement('canvas'); c.width=c.height=220;
  const x=c.getContext('2d');
  for(let i=0;i<110;i++){
    const px=rnd(0,220), py=rnd(0,220), r=rnd(1.4,6.5);
    const g=x.createRadialGradient(px-r*.3,py-r*.3,r*.1,px,py,r);
    g.addColorStop(0,'rgba(255,255,255,.22)');
    g.addColorStop(.55,'rgba(255,255,255,.06)');
    g.addColorStop(.86,'rgba(104,106,100,.11)');
    g.addColorStop(1,'rgba(104,106,100,0)');
    x.fillStyle=g; x.beginPath(); x.arc(px,py,r,0,7); x.fill();
  }
  return c;
})();
const BRUSH_CACHE = new Map();
function brushSprite(r){
  const key=Math.round(r);
  if(BRUSH_CACHE.has(key)) return BRUSH_CACHE.get(key);
  const d=Math.ceil(r*2)+4;
  const c=document.createElement('canvas'); c.width=c.height=d;
  const x=c.getContext('2d');
  const g=x.createRadialGradient(d/2,d/2,r*.2,d/2,d/2,r);
  g.addColorStop(0,'rgba(0,0,0,1)');
  g.addColorStop(.64,'rgba(0,0,0,1)');
  g.addColorStop(.88,'rgba(0,0,0,.59)');
  g.addColorStop(1,'rgba(0,0,0,0)');
  x.fillStyle=g; x.beginPath(); x.arc(d/2,d/2,r,0,7); x.fill();
  BRUSH_CACHE.set(key,c); return c;
}

class Wipe{
  constructor(cv,o={}){
    this.cv=cv; this.ctx=cv.getContext('2d');
    this.dpr=Math.min(devicePixelRatio||1,2);
    this.gx=112; this.gy=64; this.cells=new Uint8Array(this.gx*this.gy);
    this.erased=0; this.done=false;
    this.onProgress=o.onProgress||(()=>{});
    this.onDone=o.onDone||(()=>{});
    this.pointer=null; this.last=null; this.raf=0;
    this._bind(); this.fit();
  }
  reset(){
    this.done=false;
    this.cells.fill(0);
    this.erased=0;
    this.fit(false);
  }
  fit(keepPrevious=true){
    const r=this.cv.getBoundingClientRect();
    if(!r.width||!r.height) return;
    let previous;
    if(keepPrevious && this.erased){
      previous=document.createElement('canvas');
      previous.width=this.cv.width;
      previous.height=this.cv.height;
      previous.getContext('2d').drawImage(this.cv,0,0);
    }
    cancelAnimationFrame(this.raf);
    this.raf=0;
    this.queue.length=0;
    this.pointer=null;
    this.last=null;
    this.w=r.width; this.h=r.height;
    this.brush=Math.round(clamp(Math.min(this.w,this.h)*.19,48,125));
    this.cv.width=Math.round(this.w*this.dpr); this.cv.height=Math.round(this.h*this.dpr);
    this.ctx.setTransform(this.dpr,0,0,this.dpr,0,0);
    if(previous) this.ctx.drawImage(previous,0,0,this.w,this.h);
    else this.paint();
  }
  paint(){
    const {ctx,w,h}=this;
    ctx.save();
    ctx.clearRect(0,0,w,h);
    // The warmer, opaque dust makes the blue glass visible along each cleaned stroke.
    const dust=ctx.createLinearGradient(0,0,w,h);
    dust.addColorStop(0,'rgba(140,132,114,.78)');
    dust.addColorStop(.48,'rgba(159,151,132,.62)');
    dust.addColorStop(1,'rgba(124,121,106,.74)');
    ctx.fillStyle=dust;
    ctx.fillRect(0,0,w,h);
    // 竖向擦痕：有人擦过几下，没擦干净
    for(let i=0;i<26;i++){
      const x=rnd(-40,w+40), sw=rnd(20,95), a=rnd(.05,.22);
      const g=ctx.createLinearGradient(x,0,x+sw,0);
      g.addColorStop(0,'rgba(232,230,220,0)');
      g.addColorStop(.45,`rgba(228,226,216,${a})`);
      g.addColorStop(1,'rgba(232,230,220,0)');
      ctx.fillStyle=g; ctx.fillRect(x,0,sw,h);
    }
    // 局部脏斑
    for(let i=0;i<16;i++){
      const x=rnd(0,w), y=rnd(0,h), r=rnd(60,260), a=rnd(.12,.31);
      const g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,`rgba(98,91,76,${a})`);
      g.addColorStop(1,'rgba(98,91,76,0)');
      ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y,r,0,7); ctx.fill();
    }
    // 几处明显的指纹和污点：擦掉的就是这些
    for(let i=0;i<7;i++){
      const x=rnd(w*.08,w*.92), y=rnd(h*.12,h*.9), r=rnd(55,150);
      const g=ctx.createRadialGradient(x,y,r*.15,x,y,r);
      g.addColorStop(0,'rgba(198,194,182,.36)');
      g.addColorStop(.65,'rgba(198,194,182,.13)');
      g.addColorStop(1,'rgba(198,194,182,0)');
      ctx.fillStyle=g; ctx.beginPath(); ctx.arc(x,y,r,0,7); ctx.fill();
    }
    ctx.globalAlpha=.31;
    ctx.fillStyle=ctx.createPattern(DROPS,'repeat'); ctx.fillRect(0,0,w,h);
    ctx.globalAlpha=.12;
    ctx.fillStyle=ctx.createPattern(GRAIN,'repeat'); ctx.fillRect(0,0,w,h);
    ctx.globalAlpha=1;
    // 右上柔光
    const bl=ctx.createRadialGradient(w*.72,h*.18,0,w*.72,h*.18,w*.5);
    bl.addColorStop(0,'rgba(255,250,236,.14)');
    bl.addColorStop(1,'rgba(255,250,236,0)');
    ctx.fillStyle=bl; ctx.fillRect(0,0,w,h);
    ctx.restore();
  }
  _bind(){
    const pos=e=>{ const r=this.cv.getBoundingClientRect();
      return {x:e.clientX-r.left, y:e.clientY-r.top}; };
    this.queue=[];
    const flush=()=>{
      this.raf=0;
      if(!this.queue.length) return;
      let p=this.last;
      for(const q of this.queue){ this.stroke(p,q); p=q; }
      this.last=p; this.queue.length=0;
      this.report();
    };
    this.cv.addEventListener('pointerdown',e=>{
      if(this.done || this.pointer!==null || e.button!==0) return;
      this.cv.setPointerCapture(e.pointerId);
      this.pointer=e.pointerId; this.last=pos(e); this.queue.length=0;
      this.stroke(this.last,this.last); this.report();
    });
    this.cv.addEventListener('pointermove',e=>{
      if(this.pointer!==e.pointerId||this.done) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
      if(evs && evs.length){ for(const ce of evs) this.queue.push(pos(ce)); }
      else this.queue.push(pos(e));
      if(!this.raf) this.raf=requestAnimationFrame(flush);
    });
    const up=e=>{
      if(this.pointer!==e.pointerId) return;
      if(this.raf){ cancelAnimationFrame(this.raf); this.raf=0; }
      if(this.queue.length){
        let p=this.last;
        for(const q of this.queue){ this.stroke(p,q); p=q; }
        this.last=p; this.queue.length=0; this.report();
      }
      this.pointer=null; this.last=null;
    };
    this.cv.addEventListener('pointerup',up);
    this.cv.addEventListener('pointercancel',up);
    this.cv.addEventListener('lostpointercapture',up);
  }
  stroke(a,b){
    const ctx=this.ctx, B=this.brush, sp=brushSprite(B), size=B*2+4;
    const d=Math.hypot(b.x-a.x,b.y-a.y);
    const n=Math.min(48, Math.max(1, Math.ceil(d/Math.max(6,B*0.24))));
    ctx.save();
    ctx.globalCompositeOperation='destination-out';
    for(let i=0;i<=n;i++){
      const t=i/n, x=a.x+(b.x-a.x)*t, y=a.y+(b.y-a.y)*t;
      ctx.drawImage(sp, x-B-2, y-B-2, size, size);
      this.mark(x,y,B);
    }
    ctx.restore();
  }
  mark(x,y,r){
    const cx=Math.floor(x/this.w*this.gx), cy=Math.floor(y/this.h*this.gy);
    const rx=Math.max(1,Math.round(r/this.w*this.gx));
    const ry=Math.max(1,Math.round(r/this.h*this.gy));
    for(let j=-ry;j<=ry;j++){
      const jy=cy+j; if(jy<0||jy>=this.gy) continue;
      for(let i=-rx;i<=rx;i++){
        if((i/rx)**2+(j/ry)**2>1) continue;
        const ix=cx+i; if(ix<0||ix>=this.gx) continue;
        const k=jy*this.gx+ix;
        if(!this.cells[k]){ this.cells[k]=1; this.erased++; }
      }
    }
  }
  report(){
    const p=Math.min(1, this.erased/(this.gx*this.gy*.6));
    this.onProgress(p);
    if(p>=1 && !this.done){ this.done=true; this.onProgress(1); this.onDone(); }
  }
}

/* ══════════════ 裂痕 ══════════════ */
function drawCracks(pos){
  const cv=$('#crack'), area=$('#glass1');
  if(!cv||!area) return;
  const pr=area.getBoundingClientRect();
  const W=Math.round(pr.width), H=Math.round(pr.height);
  if(W<50||H<50) return;
  const dpr=Math.min(devicePixelRatio||1,2);
  cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr);
  const x=cv.getContext('2d');
  x.setTransform(dpr,0,0,dpr,0,0);
  const cx = pos ? pos.u*W : W*.62;
  const cy = pos ? pos.v*H : H*.4;

  const segs=[], rings=[], feathers=[];
  const base=Math.min(W,H);
  for(let i=0;i<14;i++){
    let a=(i/14)*Math.PI*2 + rnd(-.09,.09);
    const len=base*rnd(.12,.40), steps=Math.round(rnd(4,7));
    const pts=[[cx,cy]];
    let px=cx, py=cy;
    for(let s=0;s<steps;s++){
      a += rnd(-.30,.30);
      px += Math.cos(a)*(len/steps);
      py += Math.sin(a)*(len/steps);
      pts.push([px,py]);
      if(Math.random()<.24){
        const ba=a+rnd(.5,1.2)*(Math.random()<.5?-1:1), bl=len*rnd(.15,.4);
        const start=.82*(s+1)/steps;
        segs.push({pts:[[px,py],[px+Math.cos(ba)*bl, py+Math.sin(ba)*bl]],start,end:start+.18});
      }
    }
    segs.push({pts,start:0,end:.82});
  }
  for(let k=0;k<3;k++){
    const r=base*(.035+k*.05)*rnd(.9,1.15);
    const n=Math.round(rnd(14,20)), pts=[];
    for(let i=0;i<=n;i++){
      const a=(i/n)*Math.PI*2, rr=r*rnd(.82,1.2);
      pts.push([cx+Math.cos(a)*rr, cy+Math.sin(a)*rr]);
    }
    rings.push(pts);
  }
  for(let i=0;i<6;i++){
    const a=rnd(0,Math.PI*2), r0=rnd(6,16), r1=r0+rnd(18,42);
    feathers.push([cx+Math.cos(a)*r0, cy+Math.sin(a)*r0,
                   cx+Math.cos(a+.5)*r1, cy+Math.sin(a+.5)*r1]);
  }

  cv.classList.add('on');
  const t0=performance.now(), D=520;
  const drawPath=(pts,upto)=>{
    const n=pts.length-1;
    x.beginPath(); x.moveTo(pts[0][0],pts[0][1]);
    for(let i=1;i<=n;i++){
      if(i<=upto) x.lineTo(pts[i][0],pts[i][1]);
      else{
        const f=upto-(i-1);
        if(f>0) x.lineTo(pts[i-1][0]+(pts[i][0]-pts[i-1][0])*f,
                       pts[i-1][1]+(pts[i][1]-pts[i-1][1])*f);
        break;
      }
    }
  };
  function frame(){
    const p=Math.min(1,(performance.now()-t0)/D);
    const e=1-Math.pow(1-p,3);
    x.clearRect(0,0,W,H);
    const sg=x.createRadialGradient(cx,cy,1,cx,cy,base*.075);
    sg.addColorStop(0,`rgba(232,226,212,${.30*e})`);
    sg.addColorStop(.45,`rgba(158,148,130,${.13*e})`);
    sg.addColorStop(1,'rgba(0,0,0,0)');
    x.fillStyle=sg; x.beginPath(); x.arc(cx,cy,base*.075,0,7); x.fill();
    x.fillStyle=`rgba(248,245,236,${.65*e})`;
    x.beginPath(); x.arc(cx,cy,2.6*e,0,7); x.fill();
    if(p>.35){
      const f=(p-.35)/.65;
      x.lineCap='round';
      for(const [x0,y0,x1,y1] of feathers){
        x.beginPath(); x.moveTo(x0,y0);
        x.quadraticCurveTo((x0+x1)/2+8,(y0+y1)/2-6,x1,y1);
        x.strokeStyle=`rgba(206,196,178,${.22*f})`; x.lineWidth=1.1; x.stroke();
      }
    }
    x.lineCap='round'; x.lineJoin='round';
    for(const {pts,start,end} of segs){
      if(e<=start) continue;
      const reach=clamp((e-start)/(end-start),0,1);
      drawPath(pts, reach*(pts.length-1));
      x.strokeStyle=`rgba(39,70,82,${.57*e})`; x.lineWidth=2.6; x.stroke();
      x.strokeStyle=`rgba(255,255,255,${.18*e})`; x.lineWidth=3.4; x.stroke();
      x.strokeStyle=`rgba(240,238,230,${.72*e})`; x.lineWidth=1.1; x.stroke();
    }
    for(const pts of rings){
      drawPath(pts, e*(pts.length-1));
      x.strokeStyle=`rgba(39,70,82,${.42*e})`; x.lineWidth=2; x.stroke();
      x.strokeStyle=`rgba(255,255,255,${.12*e})`; x.lineWidth=2.6; x.stroke();
      x.strokeStyle=`rgba(234,232,224,${.44*e})`; x.lineWidth=.9; x.stroke();
    }
    if(p<1) requestAnimationFrame(frame);
  }
  frame();
}

/* ══════════════ 02 羽毛 ══════════════ */
function paintFeather(ctx,x,y,len,angle,alpha,tint){
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.globalAlpha=alpha;
  ctx.beginPath();
  ctx.moveTo(len*.1,-len*.53);
  ctx.bezierCurveTo(len*.28,-len*.38,len*.12,len*.22,0,len*.38);
  ctx.bezierCurveTo(-len*.21,len*.23,-len*.08,-len*.29,len*.1,-len*.53);
  ctx.fillStyle=['#d9ceb7','#b8b1a5','#f1e2c4'][tint];
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(len*.095,-len*.47);
  ctx.quadraticCurveTo(len*.025,-len*.05, -len*.02,len*.53);
  ctx.strokeStyle='#786c60';
  ctx.lineWidth=len*.024;
  ctx.stroke();
  ctx.beginPath();
  for(let v=-.23;v<.22;v+=.12){
    ctx.moveTo(len*.03,len*(v+.12));
    ctx.lineTo(-len*.08,len*v);
    ctx.moveTo(len*.03,len*(v+.12));
    ctx.lineTo(len*.13,len*(v+.04));
  }
  ctx.strokeStyle='#b2a08a';
  ctx.lineWidth=len*.016;
  ctx.stroke();
  ctx.restore();
}

class Feathers {
  constructor(pile,air,ground,onFull){
    this.onFull=onFull;
    this.pc=pile;
    this.ac=air;
    this.gc=ground;
    this.px=pile.getContext('2d');
    this.ax=air.getContext('2d');
    this.gx=ground.getContext('2d');
    this.items=[];
    this.t=0;
    this.spawnAcc=0;
    this.paintedW=0;
    this.paintedH=0;
    this.pileH=new Float32Array(100);
    this.sprites=[0,1,2].map(tint=>{
      const sprite=document.createElement('canvas');
      sprite.width=sprite.height=64;
      paintFeather(sprite.getContext('2d'),32,32,54,0,1,tint);
      return sprite;
    });
    this.groundPattern=this.makeGroundPattern();
    this.fit();
  }

  makeGroundPattern(){
    const tile=document.createElement('canvas');
    tile.width=240;
    tile.height=168;
    const ctx=tile.getContext('2d');
    ctx.fillStyle='#544b3c';
    ctx.fillRect(0,0,tile.width,tile.height);
    for(let i=0;i<360;i++){
      const x=rnd(0,tile.width),y=rnd(0,tile.height),size=rnd(20,46),angle=rnd(1.02,2.1);
      const tint=Math.floor(rnd(0,3));
      for(const xx of [x-tile.width,x,x+tile.width]){
        for(const yy of [y-tile.height,y,y+tile.height]){
          if(xx < -size || xx > tile.width+size || yy < -size || yy > tile.height+size) continue;
          paintFeather(ctx,xx,yy,size,angle,.4,tint);
        }
      }
    }
    return this.gx.createPattern(tile,'repeat');
  }

  fit(){
    const oldW=this.w,oldH=this.h;
    // The canvas sits in the lower panel, so use its layout size before or after the pan.
    this.w=this.pc.clientWidth;
    this.h=this.pc.clientHeight;
    if(!this.w || !this.h) return;
    let settled;
    if(oldW && oldH){
      settled=document.createElement('canvas');
      settled.width=this.pc.width;
      settled.height=this.pc.height;
      settled.getContext('2d').drawImage(this.pc,0,0);
    }
    const dpr=Math.min(devicePixelRatio||1,2);
    for(const [canvas,ctx] of [[this.pc,this.px],[this.ac,this.ax],[this.gc,this.gx]]){
      canvas.width=Math.round(this.w*dpr);
      canvas.height=Math.round(this.h*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
    }
    if(settled){
      this.px.drawImage(settled,0,0,this.w,this.h);
      this.pileH=this.pileH.map(height=>this.full ? this.h+18 : height*this.h/oldH);
      for(const item of this.items){
        item.x*=this.w/oldW;
        item.y*=this.h/oldH;
      }
    }
    this.paintGround();
  }

  spawn(pose={}){
    this.items.push({
      x:(pose.x ?? this.spawnX())*this.w,
      y:pose.y===undefined ? -28 : pose.y*this.h,
      speed:pose.speed ?? rnd(.15,.29),
      vx:rnd(-9,9),
      sway:rnd(.5,1.6),
      ph:rnd(0,7),
      rot:pose.rot ?? rnd(0,7),
      vr:rnd(-.85,.85),
      len:pose.len ?? rnd(19,47),
      tint:pose.tint ?? Math.floor(rnd(0,3))
    });
  }

  spawnX(){
    // Once the pile is tall, favour lower stretches so the last gaps fill in.
    if(!this.deep) return Math.random();
    let lane=Math.floor(Math.random()*this.pileH.length);
    for(let i=0;i<5;i++){
      const candidate=Math.floor(Math.random()*this.pileH.length);
      if(this.pileH[candidate]<this.pileH[lane]) lane=candidate;
    }
    return (lane+.5)/this.pileH.length;
  }

  stamp(ctx,x,y,len,angle,alpha,tint){
    const width=len*64/54;
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.globalAlpha=alpha;
    ctx.drawImage(this.sprites[tint],-width*.5,-width*.5,width,width);
    ctx.restore();
  }

  paintGround(){
    const {gx,w,h,pileH}=this;
    const shallowest=Math.min(...pileH);
    this.deep=shallowest>h*.45;
    const wasFull=this.full;
    this.full=shallowest>=h+9;
    if(this.full && !wasFull) this.onFull();
    this.gc.parentElement.classList.toggle('covered',shallowest>h*.91);
    const deepest=pileH.reduce((m,v)=>v>m?v:m,0);
    // The pile only ever grows, so once it is drawn the solid mass below the
    // shallowest lane never changes. Repaint just the silhouette band instead of
    // filling the whole canvas with the repeating pattern every few frames.
    const resized=this.paintedW!==w||this.paintedH!==h;
    const bandTop=Math.max(0,h-deepest-12), bandBottom=Math.min(h,h-shallowest+16);
    const band=!resized&&deepest>shallowest+2;
    this.paintedW=w; this.paintedH=h;
    gx.save();
    if(band){
      gx.beginPath();
      gx.rect(0,bandTop,w,bandBottom-bandTop);
      gx.clip();
    }
    gx.clearRect(0,0,w,h);
    gx.beginPath();
    gx.moveTo(0,h);
    gx.lineTo(0,h-Math.max(0,pileH[0]-8));
    for(let i=0;i<pileH.length;i++){
      gx.lineTo(w*(i+.5)/pileH.length,h-Math.max(0,pileH[i]-8));
    }
    gx.lineTo(w,h-Math.max(0,pileH[pileH.length-1]-8));
    gx.lineTo(w,h);
    gx.closePath();
    gx.fillStyle=this.groundPattern;
    gx.fill();
    gx.restore();
  }

  settle(feather,lane,floor){
    this.stamp(this.px,feather.x,floor-feather.len*.13,feather.len,Math.PI/2+rnd(-.42,.42),rnd(.58,.95),feather.tint);
    const spread=clamp(Math.round(feather.len*.65/this.w*this.pileH.length),1,9);
    for(let k=-spread;k<=spread;k++){
      const i=lane+k;
      if(i<0 || i>=this.pileH.length) continue;
      const add=feather.len*.32*(1-Math.abs(k)/(spread+1));
      this.pileH[i]=Math.min(this.h+18,this.pileH[i]+add);
    }
    this.dirty=true;
  }

  step(dt){
    if(!this.running) return;
    this.t+=dt;
    if(!this.second && this.t>=1.55){
      this.second=true;
      this.spawn({x:.34,y:.02,speed:.20});
    }
    if(!this.full && this.t>3.35){
      const density=clamp(this.w/910,.48,1.85);
      const rate=Math.min(124,Math.pow(this.t-3.35,1.39)*2.8)*density;
      this.spawnAcc+=rate*dt;
      while(this.spawnAcc>=1){
        this.spawn();
        this.spawnAcc--;
      }
    }

    this.ax.clearRect(0,0,this.w,this.h);
    const keep=[];
    for(const f of this.items){
      f.y+=Math.max(66,f.speed*this.h)*dt;
      f.x=clamp(f.x+(f.vx+Math.sin(this.t*f.sway+f.ph)*14)*dt,1,this.w-1);
      f.rot+=f.vr*dt;
      const lane=clamp(Math.floor(f.x/this.w*this.pileH.length),0,this.pileH.length-1);
      const floor=this.h-this.pileH[lane];
      if(f.y>=floor-4){
        this.settle(f,lane,floor);
      }else{
        this.stamp(this.ax,f.x,f.y,f.len,f.rot,.77,f.tint);
        keep.push(f);
      }
    }
    this.items=keep;
    if(this.dirty && (this.t-this.lastGround>.075 || !this.items.length)){
      this.paintGround();
      this.dirty=false;
      this.lastGround=this.t;
    }
    if(this.full && !this.items.length){
      this.stop();
      return;
    }
    this.raf=requestAnimationFrame(ts=>{
      const dt=this.last ? Math.min(.05,(ts-this.last)/1000) : .016;
      this.last=ts;
      this.step(dt);
    });
  }

  start(first){
    this.running=true;
    this.lastGround=0;
    this.spawn(first);
    this.step(.016);
  }

  stop(){
    this.running=false;
    cancelAnimationFrame(this.raf);
  }
}

/* ══════════════ 天平 ══════════════ */
const Balance = {
  started:false,
  set(angle){
    const rad = angle*Math.PI/180;
    const L = 162, cx=280, cy=156;
    const lx = cx - Math.cos(rad)*L, ly = cy - Math.sin(rad)*L;
    const rx = cx + Math.cos(rad)*L, ry = cy + Math.sin(rad)*L;
    $('#beamL').setAttribute('x2', lx.toFixed(1));
    $('#beamL').setAttribute('y2', ly.toFixed(1));
    $('#beamR').setAttribute('x2', rx.toFixed(1));
    $('#beamR').setAttribute('y2', ry.toFixed(1));
    $('#panL').setAttribute('transform', `translate(${lx.toFixed(1)},${ly.toFixed(1)})`);
    $('#panR').setAttribute('transform', `translate(${rx.toFixed(1)},${ry.toFixed(1)})`);
  },
  swing(){
    if(this.started) return;
    this.started = true;
    this.set(0);
    const t0 = performance.now(), D = 2600;
    const tick = now=>{
      const p = clamp((now-t0)/D,0,1);
      const damp = Math.pow(1-p, 2.1);
      // 140ms rise: the beam used to snap to 8° on the frame the camera lands,
      // which read as a hitch rather than a sway.
      const rise = Math.min(1, (now-t0)/140);
      this.set(9.4*Math.cos(p*Math.PI*3.1)*damp*rise);
      if(p<1) requestAnimationFrame(tick);
      else this.set(0);
    };
    requestAnimationFrame(tick);
  }
};
// Place both pans on the beam right away. Without this the pans keep their
// default transform and sit at the SVG origin, so one of them shows up in the
// corner while the camera is still panning down.
Balance.set(0);

/* ══════════════ 玻璃点阵 ══════════════ */
// The decal page is one pane of glass: a dot lattice over the whole surface, thinning
// out where the copy sits so the type reads directly on the glass.
const DotPane = {
  cv: null,
  fit() {
    const cv = this.cv || (this.cv = $('#decal-dots'));
    if (!cv) return;
    const { clientWidth: w, clientHeight: h } = document.querySelector('main');
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const copy = $('.pane-copy')?.getBoundingClientRect();
    const clear = copy && {
      cx: copy.left + copy.width / 2,
      cy: copy.top + copy.height / 2,
      rx: copy.width / 2 + 64,
      ry: copy.height / 2 + 56
    };

    ctx.fillStyle = '#fffaf0';
    for (let y = 17; y < h; y += 34) {
      for (let x = 17; x < w; x += 34) {
        let scale = 1;
        if (clear) {
          const t = Math.hypot((x - clear.cx) / clear.rx, (y - clear.cy) / clear.ry);
          scale = Math.min(1, Math.max(0, (t - .52) / .46));
          if (!scale) continue;
        }
        ctx.beginPath();
        ctx.arc(x, y, 3.1 * scale, 0, 7);
        ctx.fill();
      }
    }
  }
};

/* ==== decal-studio.js ==== */
/* Bird-shaped window decals.
   Every shape is described once, in a 100 × 100 box, and drawn twice:
   as inline SVG on the board and in the palette, and with Canvas 2D for
   the exported card. The dot lattice underneath is filled in on demand
   and skips whatever the decals already mark. */

const DECAL_ART = [
  { id: 'robin', name: 'Robin', w: 4.8, src: 'media/birds/robin.webp' },
  { id: 'bluetit', name: 'Blue tit', w: 4.6, src: 'media/birds/bluetit.webp' },
  { id: 'kingfisher', name: 'Kingfisher', w: 5.0, src: 'media/birds/kingfisher.webp' },
  { id: 'bullfinch', name: 'Bullfinch', w: 4.8, src: 'media/birds/bullfinch.webp' },
  { id: 'waxwing', name: 'Waxwing', w: 4.6, src: 'media/birds/waxwing.webp' },
  { id: 'whiteeye', name: 'White-eye', w: 4.8, src: 'media/birds/whiteeye.webp' },
  { id: 'flowerpecker', name: 'Flowerpecker', w: 4.7, src: 'media/birds/flowerpecker.webp' },
  { id: 'redstart', name: 'Redstart', w: 4.6, src: 'media/birds/redstart.webp' },
  { id: 'finch', name: 'Zebra finch', w: 4.8, src: 'media/birds/finch.webp' }
];

// Decals are painted illustrations, so they are loaded once and drawn as images.
// The inlined copies keep the card canvas clean when the page runs from disk.
const decalSrc = art => (window.BIRD_DATA && window.BIRD_DATA[art.id]) || art.src;

const DECAL_IMAGES = new Map();
let decalLoad;
function loadDecalArt() {
  if (decalLoad) return decalLoad;
  decalLoad = Promise.all(DECAL_ART.map(art => new Promise(resolve => {
    const img = new Image();
    img.onload = () => { DECAL_IMAGES.set(art.id, img); resolve(); };
    img.onerror = () => resolve();
    img.src = decalSrc(art);
  })));
  return decalLoad;
}

const DECAL_INK = '#1b2a24';

function decalSvg(art) {
  return `<img src="${decalSrc(art)}" alt="" draggable="false">`;
}

function paintDecal(context, art, centerX, centerY, size, rotation) {
  const img = DECAL_IMAGES.get(art.id);
  if (!img) return;
  // Fit inside the square cell, the same way the placed decal does.
  const scale = size / Math.max(img.naturalWidth, img.naturalHeight);
  const width = img.naturalWidth * scale;
  const height = img.naturalHeight * scale;
  context.save();
  context.translate(centerX, centerY);
  context.rotate(rotation * Math.PI / 180);
  context.drawImage(img, -width / 2, -height / 2, width, height);
  context.restore();
}

class DecalStudio {
  static columns = 26;
  static rows = 30;
  static maxDecals = 40;

  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext('2d');
    this.layer = $('#decal-layer');
    this.palette = $('#decal-palette');
    this.countLabel = $('#decal-count');
    this.undoButton = $('#undo-stroke');
    this.resetButton = $('#reset-design');
    this.picked = DECAL_ART[0].id;
    this.items = [];
    this.history = [];
    this.sequence = 1;
    this.cursor = null;
    this.keyboard = { x: DecalStudio.columns / 2, y: DecalStudio.rows / 2 };
    this.buildPalette();
    this.bind();
    loadDecalArt().then(() => this.requestPaint());
    new ResizeObserver(() => this.requestPaint()).observe(canvas);
    this.updateActions();
  }

  buildPalette() {
    this.palette.innerHTML = DECAL_ART.map(art => `
      <button class="decal-chip" type="button" data-id="${art.id}" aria-pressed="${art.id === this.picked}">
        ${decalSvg(art)}
        <span>${art.name}</span>
      </button>`).join('');
  }

  pick(id) {
    if (!DECAL_ART.some(art => art.id === id)) return;
    this.picked = id;
    for (const chip of this.palette.children) {
      chip.setAttribute('aria-pressed', String(chip.dataset.id === id));
    }
    this.requestPaint();
  }

  snapshot() {
    return this.items.map(item => ({ ...item }));
  }

  remember() {
    this.history.push({ items: this.snapshot() });
    if (this.history.length > 30) this.history.shift();
    this.updateActions();
  }

  updateActions() {
    this.undoButton.disabled = !this.history.length;
    this.resetButton.disabled = !this.items.length;
    this.countLabel.textContent = this.items.length
      ? `${this.items.length} decal${this.items.length > 1 ? 's' : ''} placed`
      : 'No decals yet';
  }

  /* ── placing and moving ─────────────────────────────── */

  artOf(item) {
    return item.art;
  }

  place(u, v) {
    if (this.items.length >= DecalStudio.maxDecals) return;
    const art = DECAL_ART.find(a => a.id === this.picked);
    if (!art) return;
    const half = art.w / 2;
    this.remember();
    const item = {
      art,
      uid: this.sequence++,
      x: clamp(u, half, DecalStudio.columns - half),
      y: clamp(v, half, DecalStudio.rows - half),
      rot: 0
    };
    this.items.push(item);
    this.mount(item);
    this.changed();
  }

  mount(item) {
    const el = document.createElement('div');
    el.className = 'decal';
    el.dataset.uid = item.uid;
    el.innerHTML = `${decalSvg(item.art)}<button class="decal-remove" type="button" aria-label="Remove this decal">×</button>`;
    this.layer.append(el);
    item.el = el;
    this.placeNode(item);

    el.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      try { el.setPointerCapture(event.pointerId); } catch (_) {}
      this.drag = {
        item, el, pointerId: event.pointerId,
        origin: this.point(event), fromX: item.x, fromY: item.y,
        moved: false, remembered: false
      };
      el.classList.add('dragging');
      this.select(item);
    });
    el.addEventListener('pointermove', event => {
      const drag = this.drag;
      if (!drag || drag.pointerId !== event.pointerId) return;
      const now = this.point(event);
      const dx = now.x - drag.origin.x;
      const dy = now.y - drag.origin.y;
      if (!drag.moved && Math.hypot(dx, dy) < .25) return;
      if (!drag.remembered) {
        this.remember();
        drag.remembered = true;
      }
      drag.moved = true;
      const half = item.art.w / 2;
      item.x = clamp(drag.fromX + dx, half, DecalStudio.columns - half);
      item.y = clamp(drag.fromY + dy, half, DecalStudio.rows - half);
      this.placeNode(item);
    });
    const end = event => {
      const drag = this.drag;
      if (!drag || drag.pointerId !== event.pointerId) return;
      el.classList.remove('dragging');
      this.drag = null;
      if (drag.moved) this.changed();
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', end);

    el.querySelector('.decal-remove').addEventListener('pointerdown', event => {
      event.stopPropagation();
    });
    el.querySelector('.decal-remove').addEventListener('click', event => {
      event.stopPropagation();
      this.remove(item);
    });
  }

  placeNode(item) {
    const { el } = item;
    if (!el) return;
    el.style.left = (item.x / DecalStudio.columns * 100) + '%';
    el.style.top = (item.y / DecalStudio.rows * 100) + '%';
    el.style.width = (item.art.w / DecalStudio.columns * 100) + '%';
    el.style.height = (item.art.w / DecalStudio.rows * 100) + '%';
    el.style.transform = `translate(-50%,-50%) rotate(${item.rot}deg)`;
  }

  select(item) {
    for (const node of this.layer.children) {
      node.classList.toggle('selected', node === item.el);
    }
  }

  remove(item) {
    this.remember();
    this.items = this.items.filter(other => other !== item);
    item.el?.remove();
    this.changed();
  }

  changed() {
    this.updateActions();
    this.requestPaint();
  }

  /* ── the dot lattice ────────────────────────────────── */

  covered(u, v) {
    for (const item of this.items) {
      const radius = item.art.w * .47;
      const dx = u - item.x;
      const dy = v - item.y;
      if (dx * dx + dy * dy < radius * radius) return true;
    }
    return false;
  }

  /* The dot pattern is the finished decal sheet, so it only appears on the card. */
  drawLattice(context, left, top, width, height) {
    const columns = DecalStudio.columns;
    const rows = DecalStudio.rows;
    context.save();
    context.translate(left, top);
    context.scale(width / columns, height / rows);
    context.fillStyle = DECAL_INK;
    context.beginPath();
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const u = x + .5;
        const v = y + .5;
        if (this.covered(u, v)) continue;
        context.moveTo(u + .125, v);
        context.arc(u, v, .125, 0, Math.PI * 2);
      }
    }
    context.fill();
    context.restore();
  }

  /* Used by the card in exhibition.js. */
  drawMarks(context, left, top, width, height) {
    this.drawLattice(context, left, top, width, height);
    for (const item of this.items) {
      paintDecal(
        context, item.art,
        left + item.x / DecalStudio.columns * width,
        top + item.y / DecalStudio.rows * height,
        item.art.w / DecalStudio.columns * width,
        item.rot
      );
    }
  }

  /* ── painting ───────────────────────────────────────── */

  requestPaint() {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.paint();
    });
  }

  paint() {
    const { canvas, context } = this;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (!width || !height) return;
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    if (!this.cursor) return;
    const u = this.cursor.x / DecalStudio.columns * canvas.clientWidth;
    const v = this.cursor.y / DecalStudio.rows * canvas.clientHeight;
    context.beginPath();
    context.arc(u, v, 11, 0, Math.PI * 2);
    context.strokeStyle = '#17231e8f';
    context.lineWidth = 1.4;
    context.stroke();
    context.beginPath();
    context.arc(u, v, 1.6, 0, Math.PI * 2);
    context.fillStyle = '#17231e';
    context.fill();
  }

  point(event) {
    const area = this.canvas.getBoundingClientRect();
    return {
      x: clamp((event.clientX - area.left) / area.width * DecalStudio.columns, 0, DecalStudio.columns),
      y: clamp((event.clientY - area.top) / area.height * DecalStudio.rows, 0, DecalStudio.rows)
    };
  }

  /* ── binding ────────────────────────────────────────── */

  bind() {
    const { canvas } = this;
    this.palette.addEventListener('click', event => {
      const chip = event.target.closest('.decal-chip');
      if (chip) this.pick(chip.dataset.id);
    });

    this.undoButton.addEventListener('click', () => this.undo());
    this.resetButton.addEventListener('click', () => this.resetGrid());

    // Place on release, so a swipe across the board can still scroll the page.
    canvas.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      this.tap = { id: event.pointerId, x: event.clientX, y: event.clientY };
      this.cursor = this.point(event);
      this.requestPaint();
    });
    canvas.addEventListener('pointerup', event => {
      const tap = this.tap;
      if (!tap || tap.id !== event.pointerId) return;
      this.tap = null;
      if (Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > 14) return;
      const point = this.point(event);
      this.place(point.x, point.y);
    });
    canvas.addEventListener('pointercancel', () => { this.tap = null; });
    canvas.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || this.drag) return;
      this.cursor = this.point(event);
      this.requestPaint();
    });
    canvas.addEventListener('pointerleave', () => {
      this.cursor = null;
      this.requestPaint();
    });
    canvas.addEventListener('focus', () => {
      this.cursor = this.keyboard;
      this.requestPaint();
    });
    canvas.addEventListener('blur', () => {
      this.cursor = null;
      this.requestPaint();
    });
    canvas.addEventListener('keydown', event => this.onKey(event));
  }

  onKey(event) {
    const step = event.shiftKey ? .25 : .6;
    if (event.key === 'Enter' || event.code === 'Space') {
      event.preventDefault();
      this.place(this.keyboard.x, this.keyboard.y);
      return;
    }
    if (event.key === 'Backspace' || event.key === 'Delete') {
      const last = this.items[this.items.length - 1];
      if (!last) return;
      event.preventDefault();
      this.remove(last);
      return;
    }
    const offset = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!offset) return;
    event.preventDefault();
    const [dx, dy] = offset;
    this.keyboard = {
      x: clamp(this.keyboard.x + dx * step, 0, DecalStudio.columns),
      y: clamp(this.keyboard.y + dy * step, 0, DecalStudio.rows)
    };
    this.cursor = this.keyboard;
    this.requestPaint();
  }

  /* ── history / reset ────────────────────────────────── */

  undo() {
    const previous = this.history.pop();
    if (!previous) return;
    this.items = previous.items;
    this.render();
    this.updateActions();
  }

  render() {
    this.layer.innerHTML = '';
    for (const item of this.items) this.mount(item);
    this.requestPaint();
  }

  resetGrid(startOver = false) {
    if (!startOver && this.items.length) this.remember();
    this.items = [];
    this.layer.innerHTML = '';
    if (startOver) this.history = [];
    this.changed();
  }
}

/* ==== media/birds/embed.js ==== */
// Generated from media/birds/*.webp by _tmp/birdcut/embed.mjs.
// Inlined so the decal canvas stays readable when the page is opened from disk.
window.BIRD_DATA = {
  robin: 'media/5f006970e973.webp',
  bluetit: 'media/e3dc4466585b.webp',
  kingfisher: 'media/f84442d0118d.webp',
  bullfinch: 'media/79e21d9d750f.webp',
  waxwing: 'media/2ec0a1b9c13c.webp',
  whiteeye: 'media/683380b40dd3.webp',
  flowerpecker: 'media/a03775cfdeb1.webp',
  redstart: 'media/94bfa4d8345d.webp',
  finch: 'media/4598a96d6b3f.webp'
};

/* ==== exhibition.js ==== */
const clips = window.SKY_MEDIA;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const soundButton = $('#sound');
const video = $('#story-video');
const soundtrack = {};
const impactAt = { u: .61, v: .42 };
let soundEnabled = true;
let autoplayBlocked = false;
let scene = 'idle';
let timers = [];
let wipe;
let feathers;
let comingIn = false;
let hasCracked = false;
let featherPeakActive = false;
let audioUnlocked = false;
const sceneBeds = { journey: 'city', design: 'design', ending: 'design' };

function after(ms, task) {
  timers.push(setTimeout(task, ms));
}

const SoundContext = window.AudioContext || window.webkitAudioContext;
const soundContext = SoundContext && location.protocol !== 'file:' ? new SoundContext() : null;

// One audio context unlocked by the visitor's tap lets later animation cues
// play on mobile even when their timing falls outside that tap.
function createCue(src, loop) {
  if (!soundContext) {
    const audio = new Audio(src);
    audio.preload = 'none';
    audio.loop = loop;
    return audio;
  }

  const gain = soundContext.createGain();
  gain.connect(soundContext.destination);
  let buffer;
  let playback;
  let offset = 0;
  let startedAt = 0;
  let request = 0;
  let pending = false;

  const cue = {
    loop,
    get paused() { return !playback && !pending; },
    get currentTime() { return playback ? offset + soundContext.currentTime - startedAt : offset; },
    set currentTime(value) { offset = value; },
    get volume() { return gain.gain.value; },
    set volume(value) { gain.gain.value = value; },
    load() {
      if (!buffer) {
        buffer = fetch(src)
          .then(response => {
            if (!response.ok) throw new Error('Sound unavailable');
            return response.arrayBuffer();
          })
          .then(bytes => soundContext.decodeAudioData(bytes))
          .catch(error => {
            buffer = undefined;
            throw error;
          });
      }
      return buffer;
    },
    async play() {
      if (!cue.paused) return;
      const playRequest = ++request;
      pending = true;
      try {
        const decoded = await cue.load();
        if (request !== playRequest || soundContext.state !== 'running') return;
        const player = soundContext.createBufferSource();
        player.buffer = decoded;
        player.loop = loop;
        player.connect(gain);
        player.onended = () => {
          if (playback === player) {
            playback = undefined;
            offset = 0;
          }
          player.disconnect();
        };
        playback = player;
        startedAt = soundContext.currentTime;
        player.start(startedAt, offset % decoded.duration);
      } finally {
        if (request === playRequest) pending = false;
      }
    },
    pause() {
      request++;
      pending = false;
      if (!playback) return;
      offset = cue.currentTime;
      const player = playback;
      playback = undefined;
      player.stop();
    }
  };
  return cue;
}

for (const [key, src] of Object.entries(clips)) {
  const loop = !['bird', 'impact', 'blackout', 'fallRise', 'fallRiseReduced'].includes(key);
  soundtrack[key] = createCue(src, loop);
}
if (soundContext) {
  for (const key of ['bird', 'city']) soundtrack[key].load().catch(() => {});
}

function resumeSoundContext() {
  if (soundContext && soundContext.state !== 'running') {
    soundContext.resume().then(syncBed).catch(() => {});
  }
}


function syncBed() {
  const key = scene === 'fall' && featherPeakActive ? 'featherPeak'
    : scene === 'journey' && hasCracked ? null : sceneBeds[scene];
  for (const [name, audio] of Object.entries(soundtrack)) {
    if (!audio.loop) continue;
    if (name !== key) stopClip(name);
    else if (soundEnabled && audioUnlocked && audio.paused) playClip(name);
  }
}

function showSoundState() {
  $('#sound-label').textContent = (!audioUnlocked || autoplayBlocked) ? 'Enable sound' : soundEnabled ? 'Mute sound' : 'Unmute sound';
}

function playClip(key) {
  const audio = soundtrack[key];
  if (!audio || !soundEnabled) return Promise.resolve(false);
  const startedIn = scene;
  return audio.play().then(() => {
    autoplayBlocked = false;
    showSoundState();
    return true;
  }).catch(error => {
    if (error.name === 'NotAllowedError' && startedIn === scene) {
      autoplayBlocked = true;
      showSoundState();
    }
    return false;
  });
}

function stopClip(key, reset = true) {
  const audio = soundtrack[key];
  if (!audio) return;
  audio.pause();
  if (reset) audio.currentTime = 0;
}

function changeScene(id, focusSelector) {
  timers.forEach(clearTimeout);
  timers = [];
  if (scene === 'fall') feathers?.stop();
  if (scene === 'story') {
    video.pause();
    if (video.readyState) video.currentTime = 0;
  }
  featherPeakActive = false;
  stopClip('fallRise');
  stopClip('fallRiseReduced');
  soundtrack.city.volume = 1;
  stopClip('impact');
  stopClip('blackout');
  if (!(scene === 'idle' && id === 'journey')) stopClip('bird');
  scene = id;
  document.body.dataset.stage = id;
  $$('.scene').forEach(section => {
    const active = section.id === id;
    section.inert = !active;
    section.classList.toggle('active', active);
    if (active) section.scrollTop = 0;
  });
  if (focusSelector) $(focusSelector).focus({ preventScroll: true });
  updatePager();
  syncBed();
}

function begin() {
  if (comingIn || scene !== 'idle') return;
  comingIn = true;
  const perch = $('#perched-bird');
  const origin = perch.getBoundingClientRect();
  const bird = $('#departure-bird');
  playClip('bird');
  $('#idle').classList.add('leave');
  $('#begin').disabled = true;
  perch.hidden = true;
  Object.assign(bird.style, {
    left: origin.left - origin.width * .035 + 'px',
    top: origin.top - origin.width * .30 + 'px',
    width: origin.width * 1.06 + 'px'
  });
  bird.hidden = false;
  const distance = origin.right + 40;
  const travel = bird.animate([
    { transform: 'translate(0,0)' },
    { transform: `translate(${-.19 * distance}px,-5vh) rotate(6deg)`, offset: .26 },
    { transform: `translate(${-.62 * distance}px,-13vh) rotate(8deg) scale(.91)`, offset: .67 },
    { transform: `translate(${-distance}px,-23vh) rotate(12deg) scale(.72)` }
  ], { duration: motion.matches ? 310 : 2050, easing: 'cubic-bezier(.37,.05,.43,1)', fill: 'forwards' });
  travel.finished.then(() => {
    bird.hidden = true;
    travel.cancel();
  });
  after(motion.matches ? 75 : 540, enterCity);
}

function fitCover() {
  const { clientWidth: stageWidth, clientHeight: stageHeight } = document.querySelector('main');
  const portrait = stageWidth <= stageHeight;
  const portraitZoom = stageHeight <= 620 ? 1.23 : 1.14;
  const scale = Math.max(stageWidth / 1672, stageHeight / 941) * (portrait ? portraitZoom : 1);
  const width = 1672 * scale;
  const height = 941 * scale;
  Object.assign($('#cover-plane').style, {
    width: width + 'px',
    height: height + 'px',
    left: (stageWidth - width) * (portrait ? .745 : .5) + 'px',
    top: (stageHeight - height) * (portrait ? 1 : .5) + 'px'
  });
}

function enterCity() {
  changeScene('journey');
  const journey = $('#journey');
  after(60, () => journey.classList.add('city'));
  after(motion.matches ? 480 : 3080, () => journey.classList.add('inside'));
  after(motion.matches ? 760 : 4380, prepareWipe);
}

function prepareWipe() {
  const journey = $('#journey');
  const progress = $('#wipe-progress');
  if (wipe) wipe.reset();
  else wipe = new Wipe($('#w1'), {
    onProgress(value) { progress.value = value; },
    onDone: finishWipe
  });
  journey.classList.add('wipe-ready');
  $('#wipe-guide').hidden = false;
}

function finishWipe() {
  const journey = $('#journey');
  if (scene !== 'journey' || !journey.classList.contains('wipe-ready')) return;
  setWiping(false);
  journey.classList.remove('wipe-ready');
  journey.classList.add('wipe-done');
  $('#wipe-guide').hidden = true;
  $('#wipe-progress').value = 1;
  wipe.done = true;
  const bird = $('#bird1');
  const duration = motion.matches ? 350 : 1330;
  const left = impactAt.u * 100 + '%';
  const top = impactAt.v * 100 + '%';
  after(motion.matches ? 140 : 460, () => {
    Object.assign(bird.style, { left, top });
    bird.hidden = false;
    stopClip('bird');
    playClip('bird');
    const approach = bird.animate([
      { left: '-6%', top: '30%', opacity: 0, transform: 'translate(-96%,-47%) scale(.22) rotate(-8deg)' },
      { left: '16%', top: '31%', opacity: 1, transform: 'translate(-96%,-47%) scale(.36) rotate(-5deg)', offset: .32 },
      { left: '42%', top: '37%', opacity: 1, transform: 'translate(-96%,-47%) scale(.73)', offset: .74 },
      { left, top, opacity: 1, transform: 'translate(-96%,-47%) scale(1.08)' }
    ], { duration, easing: 'cubic-bezier(.58,.06,.78,.7)', fill: 'both' });
    approach.finished.then(() => {
      approach.cancel();
      if (scene === 'journey' && journey.classList.contains('wipe-done')) strike();
    });
  });
}

function strike() {
  const journey = $('#journey');
  document.body.classList.add('impact-beat');
  hasCracked = true;
  syncBed();
  stopClip('bird');
  playClip('impact');
  journey.classList.add('shake');
  const bird = $('#bird1');
  bird.classList.add('recoil');
  after(470, () => { bird.hidden = true; });
  drawCracks(impactAt);
  after(2800, () => {
    journey.classList.remove('shake');
    changeScene('silence');
    // Wait for the black-screen transition before playing the sharpest transient.
    after(240, () => playClip('blackout'));
    after(6900, enterFall);
  });
}

function enterFall() {
  changeScene('fall');
  const fall = $('#fall');
  const segue = $('#segue-feather');
  const reduced = motion.matches;
  $('#fallbird').classList.add('go');
  const rise = reduced ? 'fallRiseReduced' : 'fallRise';
  playClip(rise);
  // Lay out the feather canvases and the balance while they are still off-screen, so the
  // first frame of the swing does not pay for canvas allocation and first paint.
  feathers = new Feathers($('#featherPile'), $('#featherAir'), $('#featherGround'), () => {
    featherPeakActive = false;
    syncBed();
  });
  after(reduced ? 3600 : 7250, () => {
    const context = segue.getContext('2d');
    context.clearRect(0,0,120,120);
    paintFeather(context,60,60,92,0,1,2);
    segue.hidden = false;
    $('#balance-layout').hidden = false;
    after(30, () => fall.classList.add('feather-born'));
  });
  after(reduced ? 4150 : 8240, () => {
    fall.classList.add('look-down');
    after(reduced ? 300 : 2330, () => {
      stopClip(rise);
      featherPeakActive = true;
      syncBed();
      Balance.swing();
      feathers.start({ x: .54, y: .62, speed: .15, len: segue.clientWidth * .552, rot: .314, tint: 2 });
      segue.hidden = true;
      $('#balance-title').focus({ preventScroll: true });
      after(8400, () => { $('#cont2').hidden = false; });
    });
  });
}

function enterSolution() {
  changeScene('solution', '#solution-title');
  DotPane.fit();
}

function enterStory() {
  changeScene('story', '#story-title');
  video.muted = !soundEnabled;
  if (!video.hasAttribute('src')) {
    video.src = 'media/story.mp4';
  }
  $('#story-placeholder').hidden = true;
  video.hidden = false;
  // Keep the native Play control available when the browser blocks autoplay.
  video.play().catch(() => {});
}

video.addEventListener('ended', () => {
  if (scene !== 'story') return;
  after(3000, () => {
    if (scene === 'story' && video.ended) enterSolution();
  });
});
video.addEventListener('error', () => {
  video.hidden = true;
  $('#story-placeholder').hidden = false;
});

function unlockSound() {
  resumeSoundContext();
  if (!audioUnlocked) {
    audioUnlocked = true;
    syncBed();
    showSoundState();
    if (soundContext) {
      for (const cue of Object.values(soundtrack)) cue.load().catch(() => {});
    }
  }
}

addEventListener('click', event => {
  if (!soundButton.contains(event.target)) unlockSound();
}, true);
addEventListener('keydown', event => {
  if (['ArrowLeft', 'ArrowRight'].includes(event.key)) unlockSound();
}, true);

soundButton.addEventListener('click', () => {
  soundEnabled = !audioUnlocked || autoplayBlocked || !soundEnabled;
  unlockSound();
  autoplayBlocked = false;
  video.muted = !soundEnabled;
  if (soundEnabled) syncBed();
  else Object.keys(soundtrack).forEach(key => stopClip(key, false));
  showSoundState();
});

const studio = new DecalStudio($('#design-board'));
const makeCardButton = $('#make-card');
let cardBlob;
let cardUrl;

function enterDesign() {
  changeScene('design', '#design-title');
  studio.requestPaint();
}

function designCard() {
  const card = document.createElement('canvas');
  card.width = 1080;
  card.height = 1350;
  const ctx = card.getContext('2d');
  ctx.fillStyle = '#f0eee4';
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = '#843b2b';
  ctx.font = '600 24px "Segoe UI", sans-serif';
  ctx.fillText('A SKY TO FLY   /   GROUP 5', 75, 90);
  ctx.fillStyle = '#17231e';
  ctx.font = '68px Georgia, serif';
  ctx.fillText('A pattern for', 75, 184);
  ctx.font = 'italic 68px Georgia, serif';
  ctx.fillText('a visible window.', 75, 252);

  const pane = { x: 210, y: 309, w: 660, h: 660 * DecalStudio.rows / DecalStudio.columns };
  ctx.fillStyle = '#2c4346';
  ctx.fillRect(pane.x - 9, pane.y - 9, pane.w + 18, pane.h + 18);
  const wash = ctx.createLinearGradient(0, pane.y, 0, pane.y + pane.h);
  wash.addColorStop(0, '#7b90ab');
  wash.addColorStop(.56, '#a6b7bf');
  wash.addColorStop(1, '#58778a');
  ctx.fillStyle = wash;
  ctx.fillRect(pane.x, pane.y, pane.w, pane.h);
  const hills = [[0,.82],[.08,.73],[.19,.72],[.36,.55],[.49,.66],[.63,.60],[.78,.68],[.9,.59],[1,.68],[1,1],[0,1]];
  ctx.fillStyle = '#3a566a76';
  ctx.beginPath();
  hills.forEach(([px, py], index) => {
    const method = index ? 'lineTo' : 'moveTo';
    ctx[method](pane.x + px * pane.w, pane.y + py * pane.h);
  });
  ctx.closePath();
  ctx.fill();
  studio.drawMarks(ctx, pane.x, pane.y, pane.w, pane.h);
  ctx.fillStyle = '#17231e';
  ctx.font = '510 29px "Segoe UI", sans-serif';
  ctx.fillText('Help birds see the glass.', 75, 1146);
  ctx.font = '25px "Segoe UI", sans-serif';
  ctx.fillText('Repeat visible marks on the outer pane, 5 cm apart or closer.', 75, 1192);
  ctx.fillStyle = '#843b2b';
  ctx.font = '600 22px "Segoe UI", sans-serif';
  ctx.fillText('EXHIBITION DECAL DESIGN', 75, 1260);
  return new Promise(resolve => card.toBlob(resolve, 'image/png'));
}

async function openCard() {
  if (makeCardButton.disabled) return;
  makeCardButton.disabled = true;
  try {
    await loadDecalArt();
    cardBlob = await designCard();
    if (!cardBlob) return;
    if (cardUrl) URL.revokeObjectURL(cardUrl);
    cardUrl = URL.createObjectURL(cardBlob);
    $('#card-image').src = cardUrl;
    $('#save-card').href = cardUrl;
    $('#share-status').textContent = '';
    changeScene('ending', '#ending-title');
  } finally {
    makeCardButton.disabled = false;
  }
}

async function shareCard() {
  const file = new File([cardBlob], 'a-sky-to-fly-my-decal.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ title: 'A Sky to Fly', files: [file] });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return;
    }
  }
  $('#save-card').click();
  $('#share-status').textContent = 'Card downloaded. Share the PNG with someone.';
}

function resetExhibition() {
  comingIn = false;
  hasCracked = false;
  document.body.classList.remove('impact-beat');
  $('#idle').classList.remove('leave');
  $('#perched-bird').hidden = false;
  $('#departure-bird').hidden = true;
  $('#begin').disabled = false;
  $('#journey').className = 'scene';
  $('#bird1').hidden = true;
  $('#bird1').classList.remove('recoil');
  $('#wipe-guide').hidden = true;
  $('#wipe-progress').value = 0;
  $('#crack').classList.remove('on');
  $('#featherPile').width = 0;
  $('#featherAir').width = 0;
  $('#featherGround').width = 0;
  feathers?.stop();
  feathers = null;
  resetFallScene();
  studio.resetGrid(true);
  changeScene('idle', '#begin');
  fitCover();
}

function resetFallScene() {
  $('#fall').classList.remove('feather-born', 'look-down');
  $('.balance-frame').classList.remove('covered');
  $('#segue-feather').hidden = true;
  $('#fallbird').classList.remove('go');
  $('#balance-layout').hidden = true;
  $('#cont2').hidden = true;
  Balance.started = false;
  Balance.set(0);
}

/* ── page turning ─────────────────────────────────────── */

const ORDER = ['idle', 'journey', 'fall', 'story', 'solution', 'design', 'ending'];

function pageTarget(dir) {
  const index = ORDER.indexOf(scene);
  return index < 0 ? null : ORDER[index + dir] ?? null;
}

function updatePager() {
  const prev = pageTarget(-1);
  const next = pageTarget(1);
  $('#page-prev').disabled = !prev;
  $('#page-next').disabled = !next;
  $('#pager').hidden = scene === 'silence';
}

function goTo(id) {
  if (id === scene || !ORDER.includes(id)) return;
  switch (id) {
    case 'idle':
      resetExhibition();
      break;
    case 'journey':
      hasCracked = false;
      changeScene('journey');
      $('#journey').classList.remove('wipe-done', 'shake');
      $('#bird1').classList.remove('recoil');
      document.body.classList.remove('impact-beat');
      $('#journey').classList.add('city', 'inside');
      $('#bird1').hidden = true;
      $('#crack').classList.remove('on');
      prepareWipe();
      break;
    case 'fall':
      resetFallScene();
      enterFall();
      break;
    case 'story':
      enterStory();
      break;
    case 'solution':
      enterSolution();
      break;
    case 'design':
      enterDesign();
      break;
    case 'ending':
      openCard();
      break;
  }
}

function turn(dir) {
  const target = pageTarget(dir);
  if (!target) return;
  if (scene === 'idle' && dir > 0) {
    begin();
    return;
  }
  goTo(target);
}

$('#page-prev').addEventListener('click', () => turn(-1));
$('#page-next').addEventListener('click', () => turn(1));
addEventListener('keydown', event => {
  if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return;
  if (event.target.closest?.('input, textarea, select, video, [contenteditable], #design-board')) return;
  if (event.key === 'ArrowRight') turn(1);
  else if (event.key === 'ArrowLeft') turn(-1);
  else return;
  event.preventDefault();
});

$('#idle').addEventListener('click', begin);
function setWiping(active) {
  soundtrack.city.volume = active ? .28 : 1;
}

$('#w1').addEventListener('pointerdown', () => {
  if (scene !== 'journey' || !$('#journey').classList.contains('wipe-ready')) return;
  unlockSound();
  $('#journey').classList.add('user-wiping');
  setWiping(true);
});
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  $('#w1').addEventListener(event, () => setWiping(false));
}
$('#wipe-access').addEventListener('click', finishWipe);
$('#cont2').addEventListener('click', enterStory);
$('#cont3').addEventListener('click', enterSolution);
$('#cont4').addEventListener('click', enterDesign);
makeCardButton.addEventListener('click', openCard);
let cardTap;
makeCardButton.addEventListener('pointerdown', event => {
  if (event.pointerType === 'touch') cardTap = { id: event.pointerId, x: event.clientX, y: event.clientY };
});
makeCardButton.addEventListener('pointercancel', () => { cardTap = null; });
makeCardButton.addEventListener('pointerup', event => {
  if (cardTap?.id !== event.pointerId) return;
  const { x, y } = cardTap;
  cardTap = null;
  // Touch browsers can suppress the click immediately after a drag.
  if (Math.hypot(event.clientX - x, event.clientY - y) < 10 &&
      makeCardButton.contains(document.elementFromPoint(event.clientX, event.clientY))) openCard();
});
$('#share-card').addEventListener('click', shareCard);
$('#edit-card').addEventListener('click', enterDesign);
$('#restart').addEventListener('click', resetExhibition);

let resizeTimer;
addEventListener('resize', () => {
  fitCover();
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (scene === 'journey' && wipe && !wipe.done) wipe.fit();
    if (scene === 'journey' && hasCracked) drawCracks(impactAt);
    if (scene === 'fall') feathers?.fit();
    DotPane.fit();
  }, 160);
});

fitCover();
DotPane.fit();
updatePager();
showSoundState();


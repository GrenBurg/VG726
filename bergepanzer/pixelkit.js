/* pixelkit — gedeelde pixel-renderer voor de K0T0R-spellen.
   Stijlregels: zie pixelkit/STYLE.md. Gebruik in een spel:
     <script src="../../pixelkit/pixelkit.js"></script>
     const {BAY,hx,cl,h2,ramp,cr,Sprite,eye,line,darken}=Pixelkit;
   Lichtrichting en randsterkte staan in Pixelkit.STIJL (één keer per spel instelbaar). */
(function(){
'use strict';
const STIJL={
 licht:[0.3,-0.78,0.55],   // rechtsboven en iets naar de kijker toe
 randOnder:0.5,             // outline onder een vorm (helderheid t.o.v. buurpixel)
 randElders:0.32,           // outline boven/links/rechts
 scheiding:0.72,            // donkere rand waar een voorste laag over een achterste valt
 lijn:0                     // tekenstijl: 0 = gerasterd (Jura, Offroad), 1 = lijnstijl, .5 = zachte lijnstijl (decor)
};
// Lijnstijl: bijna zwarte lijnen, weinig tinten per onderdeel, lichte bovenrand, koele schaduw en warm licht.
// Per sprite te kiezen met Sprite(W,H,{lijn}); anders geldt STIJL.lijn.
const LIJN={
 1:{onder:.16,elders:.1,dik:.36,dun:.6,stappen:5,koel:1,top:1},
 .5:{onder:.4,elders:.26,dik:.62,dun:.75,stappen:6,koel:.6,top:0}
};
const BAY=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const hx=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const cl=(v,a,b)=>v<a?a:v>b?b:v;
function h2(x,y){let h=(x*374761393+y*668265263)|0;h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return (h>>>0)/4294967296;}
function ramp(stops,n){const S=stops.map(hx),o=[];for(let i=0;i<n;i++){const p=i/(n-1)*(S.length-1),k=Math.min(S.length-2,Math.floor(p)),f=p-k;o.push(S[k].map((c,j)=>Math.round(c+(S[k+1][j]-c)*f)));}return o;}
function cr(pts,closed,sub){const o=[],n=pts.length;const g=i=>closed?pts[(i+n)%n]:pts[cl(i,0,n-1)];
 const last=closed?n:n-1;for(let i=0;i<last;i++){const p0=g(i-1),p1=g(i),p2=g(i+1),p3=g(i+2);for(let s=0;s<sub;s++){const t=s/sub,t2=t*t,t3=t2*t;
  o.push([0,1].map(j=>0.5*((2*p1[j])+(-p0[j]+p2[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t2+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*t3)));}}if(!closed)o.push(pts[n-1]);return o;}
// Rand (sel-out): elke lege pixel naast de vorm wordt een donkere versie van zijn buren.
// px = RGBA-array (W*H*4). Geeft een nieuwe array terug.
function rand(px,W,H,onder=STIJL.randOnder,elders=STIJL.randElders){
 const o2=new Uint8ClampedArray(px);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(px[i*4+3])continue;let s=[0,0,0],n=0,up=0;
  for(const [dx,dy] of [[0,1],[1,0],[-1,0],[0,-1]]){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=W||yy>=H)continue;const j=yy*W+xx;if(px[j*4+3]>200){s[0]+=px[j*4];s[1]+=px[j*4+1];s[2]+=px[j*4+2];n++;if(dy===1)up=1;}}
  if(n){const f=up?onder:elders;o2[i*4]=s[0]/n*f;o2[i*4+1]=s[1]/n*f;o2[i*4+2]=s[2]/n*f+6;o2[i*4+3]=255;}}
 return o2;
}
// Belichting voor een eigen normaal (nx,ny,nz; y omlaag): 0..1, met het licht uit STIJL.
function licht(nx,ny,nz){const L=STIJL.licht,ln=Math.hypot(L[0],L[1],L[2]),nl=Math.hypot(nx,ny,nz)||1;return Math.max(0,(nx*L[0]+ny*L[1]+nz*L[2])/(nl*ln));}
// Een plaatje (RGBA-array) met put/get/canvas, zoals Sprite.render() teruggeeft.
function img(o2,W,H){
 return {px:o2,W,H,put(x,y,c,a){x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=W||y>=H)return;const k=(y*W+x)*4,cc=typeof c==='string'?hx(c):c;const al=a===undefined?1:a;for(let j=0;j<3;j++)o2[k+j]=o2[k+j]*(1-al)+cc[j]*al;o2[k+3]=255;},
  get(x,y){x=Math.round(x);y=Math.round(y);const k=(y*W+x)*4;return [o2[k],o2[k+1],o2[k+2],o2[k+3]];},
  canvas(){const c=document.createElement('canvas');c.width=W;c.height=H;c.getContext('2d').putImageData(new ImageData(o2,W,H),0,0);return c;}};
}
// Kleurreeks als CSS-kleuren (voor fillStyle). stops = donker -> licht.
/* palet({naam:'#hex',...}): losse kleuren met een naam (oog, bek, lijn). Zo staan alle kleuren van een dier op één plek. */
function palet(o){return Object.freeze(o);}
function kleuren(stops){return ramp(stops,stops.length).map(c=>'rgb('+c.join(',')+')');}
// Ellips in harde pixels, rij voor rij. o.half: alleen bovenhelft; o.minY/o.maxY: afknippen.
function pxEll(g,cx,cy,rx,ry,style,o={}){if(rx<0.5||ry<0.5)return;g.fillStyle=style;const y0=Math.max(Math.floor(cy-ry),o.minY??-1e9),y1=Math.min(o.half?Math.floor(cy):Math.ceil(cy+ry),o.maxY??1e9);
 for(let y=Math.floor(y0);y<y1;y++){const t=(y+0.5-cy)/ry;if(Math.abs(t)>1)continue;const w=rx*Math.sqrt(1-t*t),x0=Math.round(cx-w),x1=Math.round(cx+w);if(x1>x0)g.fillRect(x0,y,x1-x0,1);}}
// Omtrek van een ellips in harde pixels.
function pxRing(g,cx,cy,rx,ry,style){g.fillStyle=style;const n=Math.max(8,Math.ceil((rx+ry)*3.2));let px=null,py=null;for(let i=0;i<n;i++){const a=i/n*Math.PI*2,x=Math.round(cx+Math.cos(a)*rx),y=Math.round(cy+Math.sin(a)*ry);if(x!==px||y!==py)g.fillRect(x,y,1,1);px=x;py=y;}}
// Zachte vlek (schaduw, inkt): trapjes van harde ellipsen in plaats van een verloop.
function pxSoft(g,cx,cy,rx,ry,rgb,a,steps=3,o={}){for(let k=0;k<steps;k++){const f=1-k/steps;pxEll(g,cx,cy,rx*f,ry*f,'rgba('+rgb.join(',')+','+(a/steps).toFixed(3)+')',o);}}
function Sprite(W,H,opties){
 const layers=[],Q=LIJN[opties&&opties.lijn!==undefined?opties.lijn:STIJL.lijn];
 const fill=(m,pts)=>{let y0=1e9,y1=-1e9;for(const p of pts){y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);}
  for(let y=Math.max(0,Math.floor(y0));y<=Math.min(H-1,Math.ceil(y1));y++){const yc=y+0.5,xs=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];if((a[1]<=yc&&b[1]>yc)||(b[1]<=yc&&a[1]>yc))xs.push(a[0]+(yc-a[1])/(b[1]-a[1])*(b[0]-a[0]));}
   xs.sort((p,q)=>p-q);for(let i=0;i+1<xs.length;i+=2)for(let x=Math.round(xs[i]);x<Math.round(xs[i+1]);x++)if(x>=0&&x<W)m[y*W+x]=1;}};
 return {W,H,layer(o){const L={o,m:new Uint8Array(W*H)};layers.push(L);return {poly:(p,smooth=true)=>fill(L.m,smooth?cr(p,true,5):p),
   ell:(cx,cy,rx,ry)=>{const p=[];for(let i=0;i<24;i++){const a=i/24*Math.PI*2;p.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry]);}fill(L.m,p);},mask:L.m};},
 render(opt){
  const dikte=[],col=new Float32Array(W*H*3),A=new Uint8Array(W*H),own=new Int16Array(W*H).fill(-1);
  const Lv=STIJL.licht,ln=Math.hypot(...Lv);const LX=Lv[0]/ln,LY=Lv[1]/ln,LZ=Lv[2]/ln;
  layers.forEach((Ly,li)=>{const o=Ly.o,m=Ly.m,d=new Float32Array(W*H);
   for(let i=0;i<d.length;i++)d[i]=m[i]?1e6:0;
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(!m[i])continue;let v=d[i];if(x>0)v=Math.min(v,d[i-1]+1);else v=1;if(y>0){v=Math.min(v,d[i-W]+1);if(x>0)v=Math.min(v,d[i-W-1]+1.414);if(x<W-1)v=Math.min(v,d[i-W+1]+1.414);}else v=Math.min(v,1);d[i]=v;}
   for(let y=H-1;y>=0;y--)for(let x=W-1;x>=0;x--){const i=y*W+x;if(!m[i])continue;let v=d[i];if(x<W-1)v=Math.min(v,d[i+1]+1);else v=Math.min(v,1);if(y<H-1){v=Math.min(v,d[i+W]+1);if(x<W-1)v=Math.min(v,d[i+W+1]+1.414);if(x>0)v=Math.min(v,d[i+W-1]+1.414);}else v=Math.min(v,1);d[i]=v;}
   if(Q){let q=0;for(let i=0;i<d.length;i++)if(d[i]>q)q=d[i];dikte[li]=q;}
   const R=o.R||4,hh=new Float32Array(W*H);for(let i=0;i<d.length;i++){if(!m[i])continue;const q=Math.min(1,(d[i]-0.5)/R);hh[i]=Math.sqrt(Math.max(0,1-(1-q)*(1-q)));}
   const top=new Int16Array(W).fill(-1),bot=new Int16Array(W);for(let x=0;x<W;x++)for(let y=0;y<H;y++)if(m[y*W+x]){if(top[x]<0)top[x]=y;bot[x]=y;}
   const H_=(x,y)=>(x<0||y<0||x>=W||y>=H)?0:hh[y*W+x];
   const RS=o.ramps.map(r=>r);
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(!m[i])continue;
    const gx=(H_(x+1,y)-H_(x-1,y))*0.5,gy=(H_(x,y+1)-H_(x,y-1))*0.5,k=o.bump||1.6;
    let nx=-gx*k,ny=-gy*k,nz=1;const nl=Math.hypot(nx,ny,nz);nx/=nl;ny/=nl;nz/=nl;
    const dif=Math.max(0,nx*LX+ny*LY+nz*LZ);
    const rz=2*dif*nz-LZ,spec=Math.pow(Math.max(0,rz),o.shin||14)*(o.spec||0);
    const t=bot[x]>top[x]?(y-top[x])/(bot[x]-top[x]):0.5;
    // which ramp (countershading bands)
    let ri=0;const cuts=o.cuts||[];const thr=(BAY[(y&3)*4+(x&3)]+0.5)/16;
    for(let c=0;c<cuts.length;c++){const cc=cuts[c]+(o.wavy?Math.sin(x*o.wavy)*0.04:0);const z=(t-cc)/0.09+0.5;if(z>1||(z>0&&z>thr))ri=c+1;}
    if(o.choose)ri=o.choose(x,y,t,ri);
    const rp=RS[ri];let lum=(o.amb||0.22)+(1-(o.amb||0.22))*dif;
    if(o.pat)lum+=o.pat(x,y,t,d[i])||0;
    lum=cl(lum,0,0.999);let p=lum*(rp.length-1)+spec*(rp.length);const lv=Math.floor(p),fr=p-lv;
    let idx=cl(lv+(fr>0.5+(thr-0.5)*0.6?1:0),0,rp.length-1);
    if(Q){const N=rp.length-1,S=Math.min(N,Q.stappen);let q=Math.round(Math.min(1,p/N*1.06)*S);if(Q.top&&dikte[li]>1.5&&q<S&&dif>.3&&!(y>0&&m[i-W]))q++;idx=cl(Math.round(q/S*N),0,N);}
    let c=rp[o.ipat?cl(idx+(o.ipat(x,y,t,d[i])||0),0,rp.length-1):idx];
    if(o.rays){const a=Math.atan2(y+0.5-o.rays[1],x+0.5-o.rays[0]);if(((Math.floor(a*o.rays[2]+100))&1)===0&&d[i]>1.1)c=c.map(v=>v*0.82);}
    if(Q){const u=idx/Math.max(1,rp.length-1),k=Q.koel;c=u<.45?[c[0]*(1-k*(.2-u*.44)),c[1]*(1-k*(.18-u*.4)),c[2]*(1-k*(.04-u*.09))+k*4*(1-u/.45)]:[c[0]*(1+k*.03),c[1]*(1+k*.01),c[2]*(1-k*.04)];}
    const al=o.alpha||1,k3=i*3;
    if(A[i]&&al<1){for(let j=0;j<3;j++)col[k3+j]=col[k3+j]*(1-al)+c[j]*al;}else{for(let j=0;j<3;j++)col[k3+j]=c[j];}
    A[i]=A[i]?255:Math.round(al*255);own[i]=li;}
  });
  // internal separation: pixels of a front layer bordering a lower layer pixel below/behind get darkened rim
  const out=new Uint8ClampedArray(W*H*4);
  for(let i=0;i<W*H;i++){out[i*4]=col[i*3];out[i*4+1]=col[i*3+1];out[i*4+2]=col[i*3+2];out[i*4+3]=A[i];}
  // lijnstijl: de lijn valt op de achterste laag, zodat het voorste onderdeel even groot blijft; dunne onderdelen krijgen een zachtere lijn
  if(Q){const L=new Float32Array(W*H).fill(1);
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,li=own[i];if(li<0||!layers[li].o.sep)continue;const f=dikte[li]>2.5?Q.dik:Q.dun;
    for(const [dx,dy] of [[0,1],[1,0],[-1,0],[0,-1]]){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=W||yy>=H)continue;const j=yy*W+xx;if(own[j]>=0&&own[j]<li&&!layers[li].m[j])L[j]=Math.min(L[j],f);}}
   for(let i=0;i<W*H;i++)if(L[i]<1)for(let c=0;c<3;c++)out[i*4+c]*=L[i];
  }else for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(own[i]<0)continue;const li=own[i];const o=layers[li].o;if(!o.sep)continue;
   const nb=[[0,1],[1,0],[-1,0],[0,-1]];for(const [dx,dy] of nb){const j=(y+dy)*W+(x+dx);if(x+dx<0||y+dy<0||x+dx>=W||y+dy>=H)continue;if(own[j]>=0&&own[j]<li&&!layers[li].m[j]){for(let c=0;c<3;c++)out[i*4+c]*=STIJL.scheiding;break;}}}
  return img(opt&&opt.rand===false?out:Q?rand(out,W,H,Q.onder,Q.elders):rand(out,W,H),W,H);
 }};
}
function eye(img,cx,cy,r,iris,pup){ // r in px
 if(r<1.1){img.put(cx,cy,pup);img.put(cx+1,cy,iris);img.put(cx,cy-1,'#e8f0f0',0.9);return;} // pixelkit:ok (glans in het oog)
 const I=hx(iris);
 for(let y=Math.floor(cy-r-1);y<=cy+r+1;y++)for(let x=Math.floor(cx-r-1);x<=cx+r+1;x++){const dd=Math.hypot(x+0.5-cx,y+0.5-cy);
  if(dd<=r+0.2){const sh=0.55+0.45*cl((cy-(y+0.5))/r*0.5+0.6,0,1);img.put(x,y,I.map(v=>v*sh));}}
 const pr=r*0.55;for(let y=Math.floor(cy-pr-1);y<=cy+pr+1;y++)for(let x=Math.floor(cx-pr-1);x<=cx+pr+1;x++)if(Math.hypot(x+0.5-cx-0.3,y+0.5-cy)<=pr+0.15)img.put(x,y,pup);
 img.put(cx+r*0.35-0.5,cy-r*0.45,'#f4fbff');if(r>2.4)img.put(cx-r*0.3,cy+r*0.4,'#ffffff',0.35); // pixelkit:ok (glans in het oog)
}
function line(img,pts,c,a){for(let i=0;i<pts.length-1;i++){const p=pts[i],q=pts[i+1],n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])));for(let s=0;s<n;s++){const t=s/n;img.put(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,c,a);}}}
function darken(img,x,y,f){const g=img.get(x,y);if(!g[3])return;img.put(x,y,[g[0]*f,g[1]*f,g[2]*f]);}
// Effen vlakken voor de verte: een groot, rondlopend veld met vaste tinten, zonder raster. Vormen zetten een tint (kleur() geeft het nummer),
// opruim() laat losse pixels opgaan in hun omgeving en naar(z) zet het veld over met z.zet(x,y,kleur).
function Vlak(W,H){
 const V=new Int16Array(W*H).fill(-1),K=[],i_=(x,y)=>y*W+((x%W)+W)%W;
 return {W,H,kleur(k){K.push(k);return K.length-1;},
  zet(x,y,n){x|=0;y|=0;if(y>=0&&y<H)V[i_(x,y)]=n;},
  lees(x,y){return y<0||y>=H?-1:V[i_(x|0,y|0)];},
  opruim(n=2){for(let k=0;k<n;k++){const O=V.slice();for(let y=1;y<H-1;y++)for(let x=0;x<W;x++){const i=y*W+x,q=O[i],a=O[x<W-1?i+1:i+1-W],b=O[x?i-1:i-1+W],c=O[i-W],d=O[i+W];
   if(a===q||b===q||c===q||d===q)continue;const vol=(a>=0)+(b>=0)+(c>=0)+(d>=0);if(q>=0&&vol&&vol<3)continue;V[i]=a===b||a===c||a===d?a:b===c||b===d?b:c===d?c:a;}}},
  naar(z){for(let y=0;y<H;y++)for(let x=0;x<W;x++){const q=V[y*W+x];if(q>=0)z.zet(x,y,K[q]);}}};
}
window.Pixelkit={Vlak,STIJL,rand,licht,img,kleuren,palet,pxEll,pxRing,pxSoft,BAY,hx,cl,h2,ramp,cr,Sprite,eye,line,darken};
})();

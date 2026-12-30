// Nút sáng tối kiểu nhật thực. Dựng theo nút mẫu ở https://togglesergi.framer.website/
// Nút: rãnh, mặt trời, mặt trăng vẽ trong một canvas nhỏ. Bầu trời: canvas phủ cả màn hình, chỉ hiện vài giây khi đổi chế độ
// (màu trời, tia hạt, sao), không nhận chuột nên không cản thao tác. Không có WebGL2 thì dùng bản CSS trong style.css.
// Đơn vị độ dài trong cảnh: nửa chiều cao rãnh = 1. Bảng màu và hằng số chuyển động đo từ video nút mẫu.
const Eclipse=(()=>{'use strict';
const A=1.1163,RM=.875,RS=.83;                             // vị trí hai đầu rãnh, bán kính trăng, bán kính mặt trời
const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),sm=(a,b,v)=>{const t=cl((v-a)/(b-a));return t*t*(3-2*t);};
// ---------- bảng màu theo độ sáng ----------
const LUT=(()=>{const h=s=>s.split(' ').map(c=>[1,3,5].map(i=>parseInt(('#'+c).slice(i,i+2),16)/255)),t=[0,.09,.18,.27,.36,.45,.54,.64,.73,.82,.91,1];
  const mk=(l,s)=>({t:l,c:h(s)});return {
   shade:mk(t,'101216 181c25 212534 292e3e 323a50 4a526c 5a6481 7a83a0 969eb3 bdc0ca cbcdd0 d6d6d6'),
   lit:mk(t,'101216 332626 3f3335 544650 615461 746b7d 837b92 9a98ab aca9ba c9c6cc d5d2d3 dfdbd8'),
   glow:mk([0,.09,.27,.4,.54,.64,.82,1],'000000 1e120c 321c0b 32200a 2e200c 291c0c 110e06 0c0b06'),
   sun:mk(t,'bd5226 c97c46 e0a15b f2cc77 f6df85 f9ec9e f8efae f7f2bf f9f6ca fbf7d9 fcfadf fdfce8'),
   edge:mk(t,'a8451f b3602f cc7f3c e6ad52 efc75c f3d668 f4dc78 f4e083 f5e58c f6e892 f7ea98 f7ec9e')};})();
const ramp=(name,v)=>{const {t,c}=LUT[name];v=Math.min(1,Math.max(0,v));let i=1;while(i<t.length-1&&v>t[i])i++;const f=(v-t[i-1])/(t[i]-t[i-1]);return c[i].map((q,j)=>c[i-1][j]+(q-c[i-1][j])*f);};
// Độ sáng theo khoảng cách tâm trăng – tâm mặt trời
const expo=d=>{const D=[.045,.056,.084,.14,.167,.223,.377,.516,.586,.74,.907,1.09,1.19,1.45,1.7],E=[0,.03,.13,.25,.31,.43,.55,.62,.66,.735,.8,.87,.91,.97,1];if(d<=D[0])return 0;for(let i=1;i<D.length;i++)if(d<D[i])return E[i-1]+(E[i]-E[i-1])*(d-D[i-1])/(D[i]-D[i-1]);return 1;};
// ---------- trạng thái và chuyển động ----------
class Sim{
 constructor(dark){this.time=0;this.rot=[1,0,0,0,1,0,0,0,1];this.snap(dark);}
 // Về thẳng trạng thái cuối, không hiệu ứng
 snap(dark){const s=this.side=dark?1:0;Object.assign(this,{x:s?A:-A,y:0,vx:0,vy:0,k:150,d:21,hover:null,drag:null,N:s,q:1-s,sq:1-s,e:1-s,L:1-s,dist:s?0:2*A,T:s?6:0,T2:s?6:0,stop:0,back:0,near:s,cor:.13*s,flash:0,wasTotal:!!s,star:0,darkFor:s?99:0,calm:true});}
 toggle(){this.side^=1;this.k=150;this.d=21;}
 grab(x,y){this.drag={ox:x-this.x,oy:y-this.y,sx:x,sy:y,x,y,moved:false};}
 move(x,y,slack){const g=this.drag;if(g){g.x=x;g.y=y;if(Math.hypot(x-g.sx,y-g.sy)>slack)g.moved=true;}this.hover=[x,y];}
 // Trả về true nếu đổi bên. Bấm không kéo = đổi; kéo thì theo vị trí và đà lúc thả tay
 release(cancel){const g=this.drag;if(!g)return false;this.drag=null;if(!g.moved){if(cancel)return false;this.toggle();return true;}
  this.k=30;this.d=9.2;const s=this.x+this.vx*.16>0?1:0,ch=s!==this.side;this.side=s;return ch;}
 step(dt){
  const home=this.side?A:-A,px=this.x,py=this.y;let tx=home,ty=0,k=this.k,d=this.d;
  if(this.drag){const g=this.drag,lim=(v,a,s,m)=>Math.abs(v)<=a?v:Math.sign(v)*(a+Math.min(m,(Math.abs(v)-a)*s));tx=lim(g.x-g.ox,A,.6,.5);ty=lim(g.y-g.oy,.05,.28,.25);k=520;d=40;}
  else if(this.hover){const [hx,hy]=this.hover,r=Math.hypot(hx-home,hy);if(r<1.5){const q=1-Math.max(0,r-.9)/.6;tx+=(hx-home)*.13*q;ty+=hy*.13*q;}}
  for(let i=0,n=Math.max(1,Math.ceil(dt/.004)),h=dt/n;i<n;i++){this.vx+=(-k*(this.x-tx)-d*this.vx)*h;this.vy+=(-k*(this.y-ty)-d*this.vy)*h;this.x+=this.vx*h;this.y+=this.vy*h;}
  const m=A+.55;if(Math.abs(this.x)>m){this.x=Math.sign(this.x)*m;this.vx*=.2;}
  this.roll(this.x-px,this.y-py);this.time+=dt;
  const D=this.dist=Math.hypot(this.x-A,this.y),e=this.e=expo(D);
  // Bầu trời "quen tối" dần khi bị che, và sáng lại đều trong khoảng 1 giây khi mặt trời ló ra
  if(e<.6)this.N+=(1-this.N)*(1-Math.exp(-dt/1.3))*Math.min(1,(.6-e)/.05);else this.N=Math.max(0,this.N-dt*.87*Math.min(1,(e-.6)/.12));
  this.q=1-this.N;this.sq=Math.pow(this.q,1.25)*(.5+.5*cl((e-.1)/.7));this.L=e*this.q;
  // Tuổi của các tia: tiến khi bị che, tua lui khi mặt trời ló ra
  const go=t=>Math.min(6,t+dt),bk=t=>Math.max(0,t-dt*(1+1.5*t)),hid=e<.76;
  if(hid){if(!this.T)this.stop=0;this.T=go(this.T);this.stop=Math.max(this.stop,D>.18?this.T:.16);}else{this.T=bk(this.T);if(!this.T)this.stop=0;}
  this.back+=((hid?0:1)-this.back)*(1-Math.exp(-dt/.07));this.T2=D<.24||(this.T2>0&&e<.6)?go(this.T2):bk(this.T2);
  const total=D<.1;if(total&&!this.wasTotal)this.flash=1;this.wasTotal=total||(this.wasTotal&&D<.3);this.flash*=Math.exp(-dt/.16);
  const near=this.near=cl((.30-D)/.17),goal=near*(.13+.36*cl((3.2-this.T)/1.4));this.cor+=(goal-this.cor)*(1-Math.exp(-dt/(goal>this.cor?.18:near?.22:.05)));
  // Sao hiện khi trời tối rồi tự tắt sau vài giây để không vướng mắt khi đọc
  this.darkFor=this.L<.05&&!this.drag?this.darkFor+dt:0;const s=cl((this.N-.4)/.3)*Math.max(0,1-this.L/.16)*(1-sm(3,4.4,this.darkFor));this.star+=(s-this.star)*(1-Math.exp(-dt/(s>this.star?.6:.18)));
  this.calm=!this.drag&&Math.abs(this.vx)+Math.abs(this.vy)<.002&&this.flash<.004&&(e>.99?!this.T&&!this.N:this.T>=6&&this.N>.985&&this.star<.004);
 }
 roll(dx,dy){const a=dx/RM,b=-dy/RM,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
  // R mới = Rx(b)·Ry(a)·R (lưu theo hàng)
  const M=[ca,0,sa, sb*sa,cb,-sb*ca, -cb*sa,sb,cb*ca],R=this.rot,o=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++)o.push(M[i*3]*R[j]+M[i*3+1]*R[3+j]+M[i*3+2]*R[6+j]);this.rot=o;}
}
// ---------- phần dùng chung của hai canvas ----------
const QUAD='in vec2 a;out vec2 v;uniform vec2 uRes,uC;uniform float uU;uniform vec4 uRect;void main(){vec2 p=mix(uRect.xy,uRect.zw,a);v=p;gl_Position=vec4((uC+p*uU)/uRes*2.-1.,0,1);}';
const NOISE=`float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const random=sd=>()=>{sd=sd+0x6D2B79F5|0;let t=Math.imul(sd^sd>>>15,1|sd);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
// Mặt trời chiếu xuống tường, bị mặt trăng che bớt: tỉ lệ ánh sáng tới điểm p
const SEEN=n=>`const float RM=${RM},RS=${RS},AX=${A};
  float seen(vec2 p){float s=0.,w=1e-4;for(int i=0;i<${n};i++){float f=float(i),a=f*2.39996;vec2 q=uS+RS*sqrt((f+.5)/${n}.)*vec2(cos(a),sin(a));float e=sm(RM-.17,RM+.03,length(q-uM))+1e-4;
   vec2 d=q-p;float t=clamp(dot(uM-p,d)/max(dot(d,d),1e-4),0.,1.);float c=length(p+t*d-uM);s+=e*sm(RM-.42,RM+.02,c);w+=e;}return s/w;}`;
class View{
 constructor(canvas){const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false});if(!gl)throw Error('webgl2');this.c=canvas;this.gl=gl;this.quad=this.buf([0,0,1,0,0,1,1,1]);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.dead=true;this.onlost?.();});}
 prog(vs,fs){const gl=this.gl,p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,'#version 300 es\nprecision highp float;\nfloat sm(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}\n'+s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h);}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name.replace('[0]','');u[n]=gl.getUniformLocation(p,n);}return {p,u};}
 buf(d){const gl=this.gl,b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.DYNAMIC_DRAW);return b;}
 vao(p,inst){const gl=this.gl,o=gl.createVertexArray();gl.bindVertexArray(o);const at=(n,b,st,off,div)=>{const l=gl.getAttribLocation(p.p,n);if(l<0)return;gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n==='a'?2:4,gl.FLOAT,false,st,off);gl.vertexAttribDivisor(l,div);};at('a',this.quad,0,0,0);if(inst){at('p1',inst,32,0,1);at('p2',inst,32,16,1);}return o;}
 use(p,o){const gl=this.gl;gl.useProgram(p.p);for(const [k,v] of Object.entries(o)){const l=p.u[k];if(!l)continue;Array.isArray(v)?v.length===9?gl.uniformMatrix3fv(l,true,v):gl[`uniform${v.length}fv`](l,v):gl.uniform1f(l,v);}}
 size(w,h){w=Math.round(w);h=Math.round(h);if(this.c.width!==w||this.c.height!==h){this.c.width=w;this.c.height=h;}}
}
// ---------- nút ----------
class ButtonView extends View{
 constructor(canvas){super(canvas);const gl=this.gl;
  this.bg=this.prog(QUAD,`in vec2 v;out vec4 o;uniform vec2 uM,uS;uniform vec3 uA,uD,uG,uSun,uEdge;uniform float uU,uL,uTot;
  ${SEEN(16)}
  void main(){vec2 p=v;float px=1./uU,r=length(p-uS),vis=seen(p);
   float g=exp(-(r-1.86)/.95);vec3 col=uA+vis*((uD-uA)*exp(-(r-4.6)/8.)+uG*vec3(.95,1.05,1.06)*(g<1.2?g:1.2+(g-1.2)*.52));
   vec2 q=p;q.x-=clamp(q.x,-AX,AX);float d=length(q)-1.;vec2 n=q/max(length(q),1e-4);float in_=sm(px,-px,d),b=max(-d,0.);
   float s=dot(n,normalize(vec2(-.55,.83))),warm=exp(-max(r-RS,0.)/1.1)*uL;
   vec3 slot=col*(1.-.20*(1.-uL)*(1.-uL));
   slot*=mix(vec3(1),mix(vec3(.66,.66,.67),vec3(.93,.86,.68),warm),max(s,0.)*exp(-b*b/.019));
   slot+=(col*.13+.012)*max(-s,0.)*exp(-b*b/.020)*(.35+.65*uL)*(1.-.62*exp(-max(r-RS,0.)/.7));
   float face=max(dot(-n,normalize(uS-p)),0.)*vis;slot+=uG*face*exp(-b*b/.016)*(.55+.9*min(g,1.6))*(1.-uL);
   slot+=max(-s,0.)*exp(-pow((b-1.5*px)/(1.4*px),2.))*(.10*uL+.012);
   float ao=exp(-max(length(p-uM-vec2(.03,-.08))-RM,0.)/.12)*(1.-.75*uTot);
   col=mix(col,slot,in_);col*=1.-ao*mix(vec3(.24,.24,.23),vec3(.10,.12,.17),1.-uL);
   float k=r/RS;vec3 sun=mix(uSun,uEdge,sm(.62,1.02,k)*sm(.62,1.02,k)*.85);
   col+=(uSun-col)*.35*uL*exp(-max(r-RS,0.)/.05)*step(RS,r);
   col=mix(col,sun,sm(RS+px,RS-px,r));
   col+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/200.;o=vec4(col*in_,in_);}`);
  this.moon=this.prog(QUAD,NOISE+`in vec2 v;out vec4 o;uniform vec2 uM,uS;uniform vec3 uA,uD,uG,uSun;uniform float uU,uL,uQ,uN,uTot,uCor,uRing,uDia,uTime;uniform mat3 uR;uniform sampler2D uTex;uniform vec4 uRect;
  const float RM=${RM},RS=${RS},PI=3.14159265;
  void main(){vec2 m=v-uM;float l=length(m),px=1./uU,a=sm(RM+px*.75,RM-px*.75,l);vec3 col=vec3(0);
   if(a>0.){vec2 u=min(l,RM*.9995)*m/max(l,1e-4)/RM;vec3 n=vec3(u,sqrt(max(1.-dot(u,u),0.)));vec3 t=n*uR;   // n·R = Rᵀn: hướng trong hệ của trăng
    vec2 uv=vec2(atan(t.x,t.z)/(2.*PI)+.5,asin(clamp(t.y,-1.,1.))/PI+.5);vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x-=round(dx.x);dy.x-=round(dy.x);vec4 k=textureGrad(uTex,uv,dx,dy);
    vec3 E=normalize(vec3(t.z,0.,-t.x)),Nn=cross(t,E);vec2 g=(k.gb-.5)*2.;vec3 b=normalize(n-(uR*(E*g.x+Nn*g.y))*.5);float alb=k.r;
    vec3 L=normalize(vec3(uS-uM,-.83));float dl=sm(.0,.42,dot(b,L));
    float sky=(.80+.25*b.y+.05*b.x-.07*(1.-n.z))*mix(.76,1.,sm(.5,2.1,length(uS-uM)));
    vec3 amb=mix(uA,uD*.74,uTot)*sky*(.50+.62*alb)*mix(vec3(1.),vec3(1.02,1.,.985),uL);
    amb*=mix(mix(.35,1.,sm(.0,.30,uL)),.62+1.35*uN,uTot);
    vec3 dir=mix(mix(uSun,vec3(1.,.80,.62),.5*(1.-uQ)),vec3(1.,.985,.94),sm(.3,1.,uQ)*.85)*mix(vec3(.74,.62,.64),vec3(1.06),uQ*uQ)*mix(alb*1.08,1.,.80*uQ);
    col=mix(amb,dir,dl);
    float in_=sm(0.,.10,RS-length(v-uS));col=mix(col,uSun,in_*sm(.42,.04,n.z)*sm(.18,.6,uL)*.85);
   }
   float x=l-RM,an=atan(m.y,m.x);
   float ray=.62+.75*fbm(vec3(cos(an)*3.2,sin(an)*3.2,uTime*.13))+.35*(ns(vec3(cos(an)*13.,sin(an)*13.,uTime*.2))-.5);
   float line=exp(-x*x/max(.00038,.3*px*px))*uRing*.88,halo=(exp(-abs(x)/.055)*.75+exp(-abs(x)/.20)*.62*ray+exp(-abs(x)/.6)*.17*ray)*(x>0.?1.:exp(x/.022))*uCor;
   vec3 add=vec3(1.,.975,.93)*(line+halo);
   vec2 dv=uS-uM;vec2 dn=dv/max(length(dv),1e-4);float f=length(v-(uM+dn*(RM-.005)));
   add+=uDia*(vec3(1.,.96,.86)*(exp(-f*f/.0022)*1.25+exp(-f/.05)*.75)+vec3(1.,.62,.36)*(exp(-f/.22)*.42+exp(-f/.62)*.24));
   vec2 e=min(v-uRect.xy,uRect.zw-v);add*=sm(0.,.8,min(e.x,e.y));o=vec4(col*a+add,max(a,max(add.r,max(add.g,add.b))));}`);
  // Bề mặt trăng: tính một lần ra ảnh (độ sáng, độ dốc theo hai hướng)
  const bake=this.prog('in vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a*2.-1.,0,1);}',NOISE+`in vec2 v;out vec4 o;uniform vec4 uK[64];const float PI=3.14159265;
  float H(vec3 p){float h=.05*fbm(p*3.+3.);for(int i=0;i<64;i++){float t=acos(clamp(dot(p,uK[i].xyz),-1.,1.))/uK[i].w;if(t<1.7)h+=uK[i].w*((t<1.?-.34*(1.-t*t):0.)+.17*exp(-pow((t-1.02)/.20,2.)));}return h;}
  void main(){float lo=(v.x-.5)*2.*PI,la=(v.y-.5)*PI;vec3 p=vec3(sin(lo)*cos(la),sin(la),cos(lo)*cos(la)),E=normalize(vec3(p.z,0.,-p.x)),N=cross(p,E);float e=.006,h=H(p);
   vec2 g=vec2(H(normalize(p+E*e))-H(normalize(p-E*e)),H(normalize(p+N*e))-H(normalize(p-N*e)))/(2.*e);
   float m=fbm(p*1.55+vec3(4.2,1.7,9.3)),w=fbm(p*5.+vec3(m*3.));float sea=sm(.43,.57,m+.11*(w-.5));
   float al=mix(1.,.62,sea)*(.80+.40*w);o=vec4(clamp(al,0.,1.),clamp(g*.5+.5,0.,1.),1);}`);
  this.vb=this.vao(this.bg);this.vm=this.vao(this.moon);const rnd=random(77),K=[],W=512;for(let i=0;i<64;i++){const z=rnd()*2-1,t=rnd()*6.2832,s=Math.sqrt(1-z*z),big=i<9;K.push(s*Math.cos(t),z,s*Math.sin(t),big?.12+rnd()*.08:.05+rnd()*rnd()*.05);}
  const tex=this.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texStorage2D(gl.TEXTURE_2D,Math.log2(W)+1,gl.RGBA8,W,W/2);for(const [k,v] of [['WRAP_S','REPEAT'],['WRAP_T','CLAMP_TO_EDGE'],['MIN_FILTER','LINEAR_MIPMAP_LINEAR']])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+k],gl[v]);
  const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);gl.viewport(0,0,W,W/2);gl.useProgram(bake.p);gl.uniform4fv(bake.u.uK,K);gl.bindVertexArray(this.vao(bake));gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fb);gl.bindTexture(gl.TEXTURE_2D,tex);gl.generateMipmap(gl.TEXTURE_2D);
 }
 draw(s,w,h){                                                   // w, h: kích thước nút (px CSS)
  if(this.dead)return;const gl=this.gl,dpr=cl(devicePixelRatio||1,1.5,3),m=-this.c.offsetLeft;this.size((w+2*m)*dpr,(h+2*m)*dpr);
  const W=this.c.width,H=this.c.height,U=h/2*dpr,C=[W/2,H/2],R=[-W/2/U,-H/2/U,W/2/U,H/2/U],M=[s.x,s.y],S=[A,0],L=s.L,tot=cl((.22-s.dist)/.14),sun=ramp('sun',s.sq);
  const base={uRes:[W,H],uC:C,uU:U,uRect:R,uM:M,uS:S,uA:ramp('shade',L),uD:ramp('lit',L),uG:ramp('glow',L),uSun:sun,uL:L,uTot:tot};
  gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  this.use(this.bg,{...base,uEdge:ramp('edge',s.sq)});gl.bindVertexArray(this.vb);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  const D=s.dist,dia=sm(.05,.12,D)*sm(.27,.15,D)*(1-.93*Math.pow(s.N,2.2));
  this.use(this.moon,{...base,uQ:s.q,uN:s.N,uCor:s.cor+s.flash*.2,uRing:s.near*(.40+.35*Math.min(1,s.cor+s.flash)),uDia:dia,uTime:s.time,uR:s.rot});gl.bindTexture(gl.TEXTURE_2D,this.tex);gl.bindVertexArray(this.vm);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 }
}
// ---------- bầu trời phủ cả màn hình ----------
class SkyView extends View{
 constructor(canvas){super(canvas);this.q=1;
  // Màu trời rất mịn nên vẽ ở cỡ 1/4 rồi phóng lên cho nhẹ máy. Bóng mặt trăng tính theo đúng tỉ lệ của nút (uK), nên tỏa ra từ nút.
  this.sky=this.prog(QUAD,`in vec2 v;out vec4 o;uniform vec2 uM,uS;uniform vec3 uA,uD,uG;uniform float uCover,uCor,uK;${SEEN(48)}
  void main(){float r=length(v-uS),vis=seen(uS+(v-uS)*uK),g=exp(-(r-1.2)/1.15);
   vec3 col=uA+vis*((uD-uA)*exp(-(r-4.6)/8.)+uG*vec3(.95,1.05,1.06)*(g<1.2?g:1.2+(g-1.2)*.52));
   float h=uCor*(exp(-r/.3)*.55+exp(-r/1.1)*.14),n=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
   o=vec4(min(col,1.)*uCover*(1.-h)+vec3(1.,.975,.93)*h+n,uCover+h*(1.-uCover)+n);}`);
  this.blit=this.prog('in vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a*2.-1.,0,1);}',`in vec2 v;out vec4 o;uniform sampler2D uTex;void main(){o=texture(uTex,v)+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;}`);
  // Tia hạt: vị trí tính thẳng từ "tuổi" nên tua lui được khi mặt trời ló ra
  this.rays=this.prog(`in vec2 a;in vec4 p1;in vec4 p2;out vec2 v;out vec4 c;uniform vec2 uRes,uC,uS;uniform float uU,uT,uT2,uStop,uL,uPx,uBack,uR0;
  vec3 ramp(float t){const vec3 K[7]=vec3[7](vec3(1.,.97,.80),vec3(1.,.86,.55),vec3(1.,.63,.38),vec3(1.,.49,.50),vec3(.90,.36,.62),vec3(.66,.47,.94),vec3(.55,.58,1.));const float S[7]=float[7](0.,.15,.38,.72,1.12,1.7,2.6);for(int i=1;i<7;i++)if(t<S[i])return mix(K[i-1],K[i],(t-S[i-1])/(S[i]-S[i-1]));return K[6];}
  vec2 pos(float t){float r=uR0+p1.y*(1.-exp(-1.6*t))/1.6+.045*t*p1.y,h=p1.x+p2.x*(1.-exp(-pow(t/.55,1.5)))+.16*t;return uS+r*vec2(cos(h),sin(h));}
  void main(){float T=p2.w>.5?uT2:uT,t=T-p1.z;float on=step(1e-4,t)*(p2.w>.5?1.:step(p1.z,uStop));float d=min(t,(.011+.012*p1.w)*(1.+3.*t));
   vec2 A=pos(max(t,0.)),B=pos(max(t-d,0.)),q=A-B;float ln=length(q);vec2 dir=ln>1e-5?q/ln:vec2(1,0),nn=vec2(-dir.y,dir.x);
   float w=uPx*(.62+.42*p1.w)*(1.-.10*min(t,2.5))/uU;vec2 P=mix(B,A,a.x)+dir*w*(a.x*2.-1.)+nn*w*(a.y*2.-1.)*1.6;v=vec2(a.x,a.y*2.-1.);
   float life=p2.y,al=on*sm(0.,.05,t)*(1.-sm(life*.55,life,t*(1.-.24*uBack)))*(.38+.62*fract(p1.w*7.31))*(1.+.3*uBack);float ct=mix(t,max(t,uT),uBack);ct=ct*(.84+.036*p1.y)+p2.z*min(1.,ct*1.6);vec3 col=ramp(max(ct,0.));
   vec3 day=mix(vec3(.96,.62,.26),mix(vec3(.95,.45,.27),col*.95,sm(.35,.9,ct)),sm(.0,.45,ct));col=mix(col,day,sm(.55,.95,uL));
   c=vec4(col,al);gl_Position=vec4((uC+P*uU)/uRes*2.-1.,0,1);if(on<.5)gl_Position=vec4(2,2,2,1);}`,
  `in vec2 v;in vec4 c;out vec4 o;void main(){float k=.3+.7*v.x,a=min(1.,c.a*sm(k,k*.2,abs(v.y))*sm(0.,.8,v.x)*sm(1.,.93,v.x+.05*v.y*v.y));o=vec4(c.rgb*a,a);}`);
  this.stars=this.prog(`in vec2 a;in vec4 p1;in vec4 p2;out vec2 v;out vec4 c;uniform vec2 uRes;uniform float uPx,uStar,uTime;void main(){float tw=.72+.28*sin(uTime*p2.y+p2.z),R=uPx*p1.z*(p1.w>.5?5.5:1.6);v=a*2.-1.;c=vec4(mix(vec3(1.,.93,.82),vec3(.82,.90,1.),p2.x),uStar*tw*1.1*p2.w*(p1.w>.5?1.:-1.));gl_Position=vec4(((p1.xy*uRes)+v*R)/uRes*2.-1.,0,1);}`,
  `in vec2 v;in vec4 c;out vec4 o;void main(){float r=length(v),k;if(c.a<0.)k=sm(1.,.1,r);else k=exp(-r*r*42.)*1.25+exp(-r*5.)*.22+.55*exp(-abs(v.x)*26.)*sm(1.,0.,abs(v.y))*sm(1.,0.,abs(v.y))+.55*exp(-abs(v.y)*26.)*sm(1.,0.,abs(v.x))*sm(1.,0.,abs(v.x));k*=abs(c.a);o=vec4(c.rgb*k,min(k,1.));}`);
  const rnd=random(20261230),S=[];for(let i=0;i<230;i++){const big=i<46;S.push(rnd(),rnd(),big?1.+rnd()*1.2:.45+rnd()*.5,big?1:0,rnd(),.5+rnd()*1.6,rnd()*6.28,big?.45+.55*rnd():.25+.45*rnd());}this.ns=S.length/8;
  this.vk=this.vao(this.sky);this.vt=this.vao(this.blit);const gl=this.gl;this.tex=gl.createTexture();this.fb=gl.createFramebuffer();this.rb=this.buf([0]);this.vr=this.vao(this.rays,this.rb);this.vs=this.vao(this.stars,this.buf(S));
 }
 // Hướng phóng: nút nằm ở góc nên hai luồng chính được xoay để quét qua phần trang nhìn thấy (to = hướng từ nút tới giữa trang)
 aim(to){if(this.to!==undefined&&Math.abs(to-this.to)<.12)return;this.to=to;const rnd=random(5),R=[],TAU=Math.PI*2,mid=to-1.9,bump=(g,c,w)=>{let d=(g-c)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return Math.exp(-d*d/(2*w*w));};
  const V=g=>3.2+8.3*Math.min(1,bump(g,mid-.62,.30)+bump(g,mid+.62,.36))+2.6*bump(g,mid,.9);
  const add=(n,two)=>{for(let i=0;i<n;i++){let g;do g=rnd()*TAU;while(two?V(g)<8:rnd()>.06+Math.pow(V(g)/11.5,1.4));const late=!two&&rnd()<.48,sp=V(g)*(.94+.12*rnd())*Math.pow(rnd(),.62)*(rnd()<.03?1.18:1);
   R.push(g,sp,two?rnd()*.10:late?.10+rnd()*1.35:rnd()*.09,rnd(),1.86+.2*(rnd()-.5),1.75+.17*sp+.7*rnd(),.5*(rnd()-.5),two?1:0);}};add(2700,false);add(150,true);
  this.nr=R.length/8;const gl=this.gl;gl.bindBuffer(gl.ARRAY_BUFFER,this.rb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(R),gl.DYNAMIC_DRAW);}
 // Có gì để vẽ không
 static busy(s,cover){return cover>.004||s.star>.004||(s.T>0&&s.T<5.4)||(s.T2>0&&s.T2<5.4);}
 draw(s,cover,sx,sy,r0){                                           // sx, sy: tâm mặt trời trên màn hình; r0: bán kính của nó (px CSS)
  if(this.dead)return;const gl=this.gl,w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(2.6e6/(w*h)))*this.q;this.size(w*dpr,h*dpr);
  const W=this.c.width,H=this.c.height,unit=cl(Math.hypot(w,h)/9.5,70,230),U=unit*dpr,C=[sx*dpr-A*U,(h-sy)*dpr],S=[A,0],L=s.L,px=dpr*cl(unit/150,.8,1.3);
  if(s.T<.1||this.to===undefined)this.aim(Math.atan2(sy-h/2,w/2-sx));
  gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const cor=Math.max(0,s.cor+s.flash*.2-.14);
  if(cover>.002||cor>.004){
   const tw=Math.ceil(W/4),th=Math.ceil(H/4);gl.bindTexture(gl.TEXTURE_2D,this.tex);
   if(this.tw!==tw||this.th!==th){this.tw=tw;this.th=th;gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,tw,th,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const [q,v] of [['MIN_FILTER','LINEAR'],['MAG_FILTER','LINEAR'],['WRAP_S','CLAMP_TO_EDGE'],['WRAP_T','CLAMP_TO_EDGE']])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+q],gl[v]);gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.tex,0);}
   gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb);gl.viewport(0,0,tw,th);gl.disable(gl.BLEND);const c=[C[0]/W*tw,C[1]/H*th],u=U*tw/W;
   this.use(this.sky,{uRes:[tw,th],uC:c,uU:u,uRect:[-c[0]/u,-c[1]/u,(tw-c[0])/u,(th-c[1])/u],uM:[s.x,s.y],uS:S,uA:ramp('shade',L),uD:ramp('lit',L),uG:ramp('glow',L),uCover:cover,uCor:cor,uK:unit*RS/r0});gl.bindVertexArray(this.vk);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.enable(gl.BLEND);this.use(this.blit,{});gl.bindVertexArray(this.vt);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
  if(s.star>.004){this.use(this.stars,{uRes:[W,H],uPx:dpr*1.05,uStar:s.star,uTime:s.time});gl.bindVertexArray(this.vs);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,this.ns);}
  if((s.T>0&&s.T<5.9)||(s.T2>0&&s.T2<5.9)){this.use(this.rays,{uRes:[W,H],uC:C,uU:U,uS:S,uT:s.T,uT2:s.T2,uStop:s.stop,uBack:s.back,uL:L,uPx:px,uR0:r0/unit});gl.bindVertexArray(this.vr);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,this.nr);}
 }
}
// ---------- gắn vào nút trong app ----------
// theme: {dark(), store(dark) lưu lựa chọn, show(dark) đổi giao diện đang hiện}
function mount(btn,theme){
 const sim=new Sim(theme.dark());let face=null,sky=null,shown=theme.dark(),raf=0,last=0,slow=16,held=false;
 const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,aria=()=>btn.setAttribute('aria-checked',String(!!sim.side));aria();
 const paint=()=>{if(face&&!face.dead&&!btn.hidden)face.draw(sim,btn.offsetWidth,btn.offsetHeight);};
 const show=d=>{if(d!==shown){shown=d;theme.show(d);}};
 const finish=()=>{cancelAnimationFrame(raf);raf=0;sim.snap(sim.side);show(!!sim.side);aria();if(sky)sky.c.hidden=true;btn.classList.remove('run');paint();};
 function frame(t){
  raf=0;const gap=last?t-last:16.7,dt=Math.min(.05,gap/1000);last=t;sim.step(dt);const L=sim.L;
  // Đổi giao diện đúng lúc trời che trang nhiều nhất, nên không thấy trang giật màu
  if(shown?L>.40:L<.34){const h=document.documentElement.classList;h.add('theme-swap');show(!shown);setTimeout(()=>h.remove('theme-swap'),60);}
  const cover=.97*(shown?sm(0,.36,L):sm(1,.42,L)),r=btn.getBoundingClientRect(),busy=!!sky&&!sky.dead&&SkyView.busy(sim,cover);
  if(sky)sky.c.hidden=!busy;btn.classList.toggle('run',busy);if(busy){const u=r.height/2;sky.draw(sim,cover,r.left+r.width/2+A*u,r.top+u,RS*u);slow=slow*.94+Math.min(gap,120)*.06;if(slow>27&&sky.q>.45){sky.q*=.78;slow=16;}}
  paint();if(sim.calm){show(!!sim.side);last=0;}else raf=requestAnimationFrame(frame);
 }
 const wake=()=>{if(!raf&&!btn.hidden){last=0;raf=requestAnimationFrame(frame);}};
 const flip=()=>{aria();theme.store(!!sim.side);if(still()||!face||face.dead)finish();else{addSky();wake();}};
 function addSky(){if(sky||still())return;try{const c=document.createElement('canvas');c.id='eclipseSky';c.hidden=true;c.setAttribute('aria-hidden','true');document.body.append(c);sky=new SkyView(c);sky.onlost=()=>{c.hidden=true;};}catch(e){console.warn('Bầu trời:',e.message);sky=null;document.getElementById('eclipseSky')?.remove();}}
 try{const c=document.createElement('canvas');c.setAttribute('aria-hidden','true');face=new ButtonView(c);btn.append(c);btn.classList.add('gl');face.onlost=()=>{btn.classList.remove('gl');finish();};paint();}catch(e){face=null;console.warn('Nút nhật thực:',e.message);}
 const at=v=>{const r=btn.getBoundingClientRect(),u=r.height/2;return [(v.clientX-r.left-r.width/2)/u,(r.top+u-v.clientY)/u];};
 btn.addEventListener('pointerdown',v=>{if(v.button||held)return;held=true;try{btn.setPointerCapture(v.pointerId);}catch{}if(face&&!still()){addSky();sim.grab(...at(v));wake();}});
 btn.addEventListener('pointermove',v=>{if(!face||still()||(!sim.drag&&v.pointerType!=='mouse'))return;sim.move(...at(v),4/(btn.offsetHeight/2));wake();});
 const up=(v,cancel)=>{if(!held)return;held=false;if(v.pointerType!=='mouse')sim.hover=null;
  if(sim.drag){if(sim.release(cancel))flip();else wake();}else if(!cancel){sim.toggle();flip();}};
 btn.addEventListener('pointerup',v=>up(v,false));btn.addEventListener('pointercancel',v=>up(v,true));
 btn.addEventListener('pointerleave',()=>{if(sim.hover){sim.hover=null;wake();}});
 btn.addEventListener('click',v=>{if(v.detail===0){sim.toggle();flip();}});                  // bàn phím, trình đọc màn hình
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&raf){sim.drag=null;finish();}});
 addEventListener('resize',()=>{raf||paint();});
 // Dựng sẵn bầu trời lúc rảnh để lần bấm đầu không bị khựng
 (self.requestIdleCallback||(f=>setTimeout(f,1200)))(()=>addSky(),{timeout:4000});
 return {sim,paint,sync(dark){if(!!sim.side!==dark||shown!==dark){sim.snap(dark);shown=dark;aria();btn.classList.remove('run');if(sky)sky.c.hidden=true;}paint();}};
}
return {mount,Sim};
})();

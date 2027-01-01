'use strict';
// The garden uses normalized ground coordinates. X runs east, Z toward the viewer, Y up.
// Nothing in the scene requires a server, a WebGL context or an external font.
const $=id=>document.getElementById(id), pi=Math.PI,T=pi*2,S=Math.sin,C=Math.cos,sq=x=>x*x,exp=Math.exp,
 clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=x=>(x=clamp(x),x*x*(3-2*x)),mix=(a,b,x)=>a+(b-a)*x,
 dist=(x,y)=>Math.hypot(x,y),choose=a=>a[Math.floor(r()*a.length)];
let seed=33;
const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),rnd=(a,b)=>a+r()*(b-a),coin=x=>r()<x,noise=()=>r()+r()+r()-1.5;
function hash(x,y){let n=Math.imul(x,1597334677)^Math.imul(y,3812015801);n=Math.imul(n^n>>>16,0x7feb352d);n=Math.imul(n^n>>>15,0x846ca68b);return ((n^n>>>16)>>>0)/4294967296}
function fb(x,y){let a=Math.floor(x),b=Math.floor(y),f=ease(x-a),h=ease(y-b);return mix(mix(hash(a,b),hash(a+1,b),f),mix(hash(a,b+1),hash(a+1,b+1),f),h)-.5}
const canvas=$('scene'),ctx=canvas.getContext('2d',{alpha:false}),motion=matchMedia('(prefers-reduced-motion: reduce)');
function layer(w,h,d=1){let c=document.createElement('canvas'); c.width=Math.ceil(w*d);c.height=Math.ceil(h*d);let g=c.getContext('2d',{willReadFrequently:true});g.scale(d,d);return g}
function line(g,p,c,w=1,closed=false){g.beginPath();g.moveTo(...p[0]);for(let j=1;j<p.length;j++)g.lineTo(...p[j]);if(closed)g.closePath();g.strokeStyle=c;g.lineWidth=w;g.stroke()}
function poly(g,p,c){g.beginPath();g.moveTo(...p[0]);for(let j=1;j<p.length;j++)g.lineTo(...p[j]);g.closePath();if(c){g.fillStyle=c;g.fill()}}
function oval(g,x,y,w,h,c,a=0){g.beginPath();g.ellipse(x,y,w,h,a,0,T);g.fillStyle=c;g.fill()}
function gray(n,a=1){let t=Math.round(n);return 'rgba('+t+','+(t+1)+','+t+','+a+')'}
function wash(g,x,y,w,h,ang,col){g.save();g.translate(x,y);g.rotate(ang);g.scale(w,h);let f=g.createRadialGradient(0,0,0,0,0,1);col.forEach((c,i)=>f.addColorStop(i/(col.length-1),c));g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore()}
function grad(g,y,end,cols){let f=g.createLinearGradient(0,y,0,end);cols.forEach((c,i)=>f.addColorStop(i/(cols.length-1),c));return f}
function stipple(g,am,dots){let {width:w,height:h}=g.canvas,d=g.getImageData(0,0,w,h),a=d.data;for(let i=0;i<a.length;i+=4){if(!a[i+3])continue;let n=noise()*am;if(coin(dots))n+=noise()*64; a[i]+=n;a[i+1]+=n;a[i+2]+=n}g.putImageData(d,0,0)}
function rgb(a,q=0){return 'rgb('+(a[0]+q|0)+','+(a[1]+q|0)+','+(a[2]+q|0)+')'}
function leaf(g,x,y,w,d,a,c){let u=C(a)*w,v=S(a)*w,n=C(a)*d,m=S(a)*d;poly(g,[[x,y],[x+u*.42+m,y+v*.42-n],[x+u,y+v],[x+u*.5-m,y+v*.5+n]],c)}
function maple(g,x,y,w,a,col){g.save();g.translate(x,y);g.rotate(a);line(g,[[0,w*.78],[0,-w*.12]],col,w*.061);for(let i=-3;i<=3;i++){let j=1-Math.abs(i)*.14;leaf(g,0,0,w*j,w*.156*j,-1.57+i*.61,col)}g.restore()}
const defs={
 tall:['立石',91,69,156],low:['臥石',122,57,61],pair:['雙峰',130,73,128],triad:['三尊',174,95,177],lean:['斜石',112,67,124],scatter:['散石',121,64,50],path:['飛石',166,74,22],cliff:['層巖',149,74,126],
 mound:['苔丘',155,101,42],field:['苔島',205,90,31],small:['點苔',81,60,19],fern:['蕨叢',63,57,60],
 pine:['黑松',69,59,320],maple:['楓',78,60,266],grass:['芒草',49,39,94],bamboo:['細竹',51,40,278],plum:['梅',65,55,206],
 iris:['菖蒲',69,50,112],hydrangea:['繡球花',91,67,123],camellia:['山茶',84,68,145],
 lamp:['石燈籠',58,55,152],bowl:['手水鉢',72,66,56],gate:['竹垣',158,45,116],bridge:['石橋',145,49,51],
 spout:['竹筧',83,40,101],bench:['木凳',113,43,57],tower:['石塔',63,61,209],parasol:['野點傘',136,136,217]
};
const catalogs={
 rock:['tall','low','pair','triad','lean','scatter','path','cliff'],
 moss:['mound','field','small','fern'],
 plant:['pine','maple','grass','bamboo','plum','iris','hydrangea','camellia'],
 prop:['lamp','bowl','gate','bridge','spout','bench','tower','parasol']
};
let uid=50;
function piece(type,u,v,s=1,a=0,i=++uid){return {type,u,v,s,a,i,seed:i*133+23}}
const presets=[
 {title:'松風',image:'pine.jpg',sand:'flow',place:'hills',items:
 [['field',.302,.614,1.10,-7],['pine',.243,.577,1.03,0],['triad',.324,.624,1.04,-7],['small',.249,.662,.98,8],['grass',.207,.632,.74,-5],['fern',.375,.654,.68,0],
 ['mound',.745,.361,.93,10],['lamp',.776,.37,1.10,22],['low',.715,.384,.78,-8],['grass',.804,.392,.72,0],
 ['scatter',.625,.772,.66,-10]]},
 {title:'秋鉢',image:'autumn.jpg',sand:'wave',place:'grove',season:2,light:2,items:
 [['field',.69,.668,1.26,6],['maple',.745,.627,1.25,14],['lean',.658,.664,1.12,-5],['bowl',.737,.74,1.05],['fern',.602,.71],['mound',.263,.414,.76],['lamp',.224,.412],['low',.297,.456,.81],['path',.36,.788,1,-16]]},
 {title:'聽雨',image:'rain.jpg',sand:'ring',place:'sea',weather:'rain',items:
 [['pair',.28,.47,1.22,0],['small',.257,.526],['grass',.343,.494,.9],['cliff',.704,.697,1.18,-9],['scatter',.532,.31,.7]]},
 {title:'花蔭',image:'flowers.jpg',sand:'flow',place:'temple',items:
 [['field',.289,.408,1.02,-9],['parasol',.278,.364,1.11],['bench',.33,.406,1,-5],['hydrangea',.173,.435,.92],
 ['mound',.758,.28,.89,6],['camellia',.677,.282,.92],['tower',.799,.275,1.03,15],['path',.411,.622,1.08,-24],
 ['small',.727,.762,1.39],['spout',.693,.717],['bowl',.774,.761],['iris',.617,.76],['fern',.842,.782,.75]]}
];
// Dimensions are creative choices for this garden. Never infer a size for a saved garden.
const sizes = [
 {id:'square', name:'一方庭', depth:2, width:2, mood:'方寸之間，自有天地', figure:.26, fixture:.28, furniture:.38},
 {id:'tsubo', name:'坪庭', depth:3, width:5, mood:'幽靜親近，適合細觀', figure:.485, fixture:.51, furniture:.57},
 {id:'tea', name:'茶庭', depth:5, width:8, mood:'草木石徑，日常之美', figure:.675, fixture:.78, furniture:.85},
 {id:'landscape', name:'山水庭', depth:10, width:15, mood:'山川流轉，遠近有致', figure:1},
 {id:'great', name:'大石庭', depth:10, width:25, mood:'海天遼闊，群島錯落', figure:1.03}
];
const sizeOf = id => sizes.find(size => size.id === id);
const dimensions = s => s.depth+' × '+s.width+' m';
function initial({items=[],sand='plain',place='hills',season=1,light=1,weather='calm'}=presets[0],size){
 const site=sizeOf(size);
 const compactShade=site&&site.width<=8&&items.some(([key])=>key==='parasol');
 const pieces=items.map(([type,u,v,s,a],i)=>{
  // Let the pine branch and the bench read from either edge of a rectangular garden.
  if(site){
   if(type==='pine'&&site.width!==site.depth)a=30;
   if(type==='bench')a=-22;
   // Leave room above the canopy and stone finial on the short plots.
   if(compactShade){
    if(v<.5)v+=.085;
    if(type==='parasol'){s=1.07;v+=.02}
    if(type==='tower')s=.88;
    if(type==='path')v+=.04
   }
  }
  return piece(type,u,v,s,a,i+1)
 });
 return {items:pieces,strokes:[],sand,space:1,direction:0,place,season,light,weather,mode:'garden',
  ...(site?{size}:{})}
}
// These are editable studies, kept separate from the four starting scenes.
// A square keeps the gesture upright when the screen turns.
// Change size and distance independently in the two-stone study.
const pairSizes=[[1.38,.68],[.72,1.46],[1.03,1.03]];
const pairPositions=[
 [[.33,.42],[.715,.69]],
 [[.407,.602],[.681,.615]],
 [[.72,.38],[.31,.735]]
];
const examples=[
 {theme:'靜心',title:'一圈一圈',image:'still.jpg',sand:'ring',light:0,
  copy:'石頭靠在一起，旁邊留一片白砂。目光跟著砂紋，慢慢繞回來。',
  items:[['mound',.355,.565,1.17,-12],['tall',.357,.55,1.5,-8],['low',.457,.605,.94,12],['grass',.283,.59,.82]]},
 {theme:'幽默',title:'誰在笑',image:'smile.jpg',place:'sea',
  copy:'兩顆石頭，底下一道彎。把一顆挪高一點，瞧，表情又變了。',
  items:[['tall',.35,.386,1.3,8],['tall',.65,.355,1.23,-13]],
  strokes:[{kind:'five',space:1.46,pts:Array.from({length:41},(_,i)=>{
   const t=i/20-1;
   return [.5+.246*t,.737-.145*t*t-.022*t]
  })}]},
 {theme:'投射',title:'你 我之間',image:'between.jpg',sand:'wave',place:'grove',season:2,light:2,
  copy:'如果一顆石頭是你，另一顆會是誰？試試一大一小，或讓它們並肩。',
  items:[['mound',.27,.366,1.15,12],['maple',.23,.36,1.04,-10],
   ['lean',...pairPositions[0][0],pairSizes[0][0],-5],['low',...pairPositions[0][1],pairSizes[0][1],12]],
  pair:['lean','low']}
];
function makeExample(example){
 const garden=initial(example,'square');
 garden.strokes=clone(example.strokes??[]);
 return garden
}
let G=initial(), W=1500,H=760,R=1,K=1,Z=1,portrait=false,view=0,entering=false,inside=false,panX=0,panY=0,paused=motion.matches,clock=0;
let selected=null,tool='',pending='',drag=null,brush='five';
const stone=t=>catalogs.rock.includes(t),green=t=>['mound','field','small'].includes(t),tree=t=>['pine','maple','plum','bamboo'].includes(t),
 isNight=()=>G.mode==='moon'||G.light===3,water=()=>G.mode==='water'||G.mode==='moon';
// The original surface is viewport-relative. Sized gardens instead fit a measured
// rectangle in the same sand plane. On a phone we look from the short side.
// Stored positions, rotations and rake strokes always refer to the long side.
let bed;
function layoutGarden(size,w,h,vertical){
 if(!size)return {width:w,depth:h/.68,slope:.68,turn:false};
 const turn=vertical&&size.width!==size.depth;
 const across=turn?size.depth:size.width, along=turn?size.width:size.depth;
 const slope=clamp(h*across/(w*along),size.width<=8?.65:.54,.82);
 const metre=Math.min(w/across,h/(slope*along));
 return {width:metre*across,depth:metre*along,turn,slope,metre,size}
}
function measureGarden(){
 bed=layoutGarden(sizeOf(G.size),W,H,portrait);
 Z=H/bed.slope;
 K=bed.size?bed.metre*bed.size.figure/130:portrait?.886:clamp(H/750,.61,1.16)
}
// A metre is 130 drawing units. Choose specimen sizes (including miniature
// trees) for each site, but keep furniture nearer to its human dimensions.
function objectUnit(type){
 if(!bed.size)return K;
 if(catalogs.prop.includes(type)){
  const factor=type==='bench'?bed.size.furniture:bed.size.fixture;
  return bed.metre*(factor??1)/130
 }
 return K
}
const angleOf=o=>o.a+(bed.turn?90:0);
function groundXZ(u,v){
 if(bed.turn)return [(.5-v)*bed.width,(u-.5)*bed.depth];
 return [(u-.5)*bed.width,(v-.5)*bed.depth]
}
function normalized(x,z){
 return bed.turn?[z/bed.depth+.5,.5-x/bed.width]:[x/bed.width+.5,z/bed.depth+.5]
}
function hand(x,y){
 if(!bed.size)return [x/W,y/H];
 return normalized(x-W/2,(y-H/2)/bed.slope)
}
function handDelta(dx,dy){
 if(!bed.size)return [dx/W,dy/H];
 const u=dx/bed.width,v=dy/(bed.depth*bed.slope);
 return bed.turn?[v,-u]:[u,v]
}
function onSand(x,y){
 if(!bed.size)return x>=0&&x<=W&&y>=0&&y<=H;
 const [u,v]=hand(x,y);
 return u>=0&&u<=1&&v>=0&&v<=1
}
function rakeGap(){
 // Keep the teeth readable even at the far end of a large courtyard.
 return bed.size?clamp(bed.metre*.075,7,30):clamp(13.3*K,8,16)
}
let cam={};
function camera(t){
 let D=Math.max(W*1.24,H*1.38),eye=.354,centre=.178;
 if(bed?.size){
  // A close seat looks down more steeply. Pull back for a deep or wide plot.
  const near=Math.sqrt(2/bed.size.width);
  D=Math.max(W*(1.33-.29*near),H*1.38,bed.depth*1.46);
  eye=.24+.23*near;
  centre=.135+.057*near
 }
 const theta=mix(Math.asin(bed?.slope??.68),Math.atan(H*eye/D),t);
 cam={D,si:S(theta),co:C(theta),k:t/D,cx:W*(.5+t*panX),cy:H*(.5+t*(centre+panY))};
}
function project(x,z,y=0){
 let {si,co,k,cx,cy}=cam,f=1/(1-(co*z+si*y)*k);
 return [cx+x*f,cy+(si*z-co*y)*f,f]
}
function groundPoint(x,y){
 let {si,co,k,cx,cy}=cam,z=(y-cy)/Math.max(.001,si+(y-cy)*co*k);
 return normalized((x-cx)*(1-z*co*k),z)
}
const at=(o,y=0)=>project(...groundXZ(o.u,o.v),y);
function own(o){
 let a=angleOf(o)*pi/180,co=C(a),si=S(a),k=o.s*objectUnit(o.type),[x,z]=groundXZ(o.u,o.v);
 return (u,v,h=0)=>project(x+(co*u-si*v)*k,z+(si*u+co*v)*k,h*k)
}
function depth(o){return groundXZ(o.u,o.v)[1]+defs[o.type][2]*o.s*objectUnit(o.type)*(tree(o.type)?.05:green(o.type)?(o.type==='small'?.12:-.92):o.type==='lamp'?.23:.22)}
function scaleAt(o){return at(o)[2]*objectUnit(o.type)*o.s}
function getObj(){return G.items.find(x=>x.i===selected)}


// Volumes are drawn in their own coordinate system at the current camera angle.
// Each relief has a fixed seed. A change of view recomputes facets, not a flattened cut-out.
const rockLists={
 tall:[[0,0,79,60,162,16]],low:[[0,0,115,57,66,-16],[78,25,42,26,31,-2]],
 pair:[[58,-16,70,54,88,-13],[-39,8,77,56,147,9],[-96,32,34,23,41,0]],
 triad:[[72,-14,79,58,83,-32],[-22,-2,89,74,179,20],[-112,16,49,45,72,11],[40,49,57,30,44,6],[114,44,29,25,26,1],[-65,58,27,18,18,-2]],
 lean:[[10,0,91,62,123,-63],[65,27,46,28,41,0]],
 scatter:[[-68,9,38,23,33,7],[4,-7,56,42,54,3],[72,16,24,17,21,4],[44,33,17,14,12,1],[-104,29,12,13,10,1]],
 path:Array.from({length:6},(_,i)=>[-144+i*57,S(i*2.1)*35,26+(i%3),24,14+i,1]),
 cliff:[[-80,-4,69,46,78,0],[25,-8,94,57,136,7],[105,12,43,47,91,-4],[-28,42,87,27,49,-3]],
 mound:[[0,0,153,95,45,0],[-86,32,69,51,24,0],[97,39,58,49,18,0]],
 field:[[0,0,192,101,31,0],[127,11,88,58,24,0],[-127,-6,81,87,41,0],[-31,64,79,48,20,0]],
 small:[[10,-2,64,51,27,0],[-43,18,39,33,19,0],[53,25,34,28,14,0]]
};
let sprites=new Map();
const mossColors=[[111,127,52],[79,89,39],[138,117,50],[106,101,68]];
function relief(g,P,b,style,lite){
 let [x,z,w,d,h,lean]=b,m=green(style),mesa=style==='cliff'||style==='path',
 off=r()*713,phase=r()*T,N=lite?22:Math.ceil(clamp(w*.85,32,92)),J=lite?10:Math.ceil(clamp((d+h)*.21,12,42)),
 front=[],tris=[],base=m?mossColors[G.season]:[57,59,57],wet=G.weather==='rain',snow=G.weather==='snow';
 function pt(a,t){
  let u=C(a),v=S(a),y=t,rr=mesa?Math.pow(1-Math.pow(t,8),.25):m?Math.sqrt(1-t*t):Math.pow(1-Math.pow(t,1.67),.55);
  let q=fb(3*u+off,3*v+t*1.4)+.47*fb(9*u,8*v+off+t*2)+.17*fb(u*20+off,v*19+t*4);
  let k=(1+.086*S(3*a+phase+t)+.064*C(5*a+.32)+.04*S(8*a-phase)+q*(m?.25:.22)) *rr;
  let X=x+lean*y+w*u*k+(mesa?S(t*9)*w*.05:0),Y=h*(y*(1+.14*k*S(a*3+phase)+.065*k*C(5*a))+q*(m?.11:.054)*rr),V=z+d*v*k;
  let p=P(X,V,Y);
  return [p[0],p[1],X,V,Y,q,k,u,v,t]
 }
 for(let j=0;j<=J;j++){
  let row=[];
  for(let i=0;i<N;i++){
   let t=j===0?0:j===J?1:clamp((j+noise()*.32)/J);
   let p=pt(T*(i+noise()*.27)/N,t);row.push(p);
  }
  if(j)for(let i=0;i<N;i++){
   let a=front[i],b=front[(i+1)%N],c=row[i],e=row[(i+1)%N];
   for(let [A,B,D] of [[a,b,c],[c,b,e]]){
    let area=(B[0]-A[0])*(D[1]-A[1])-(B[1]-A[1])*(D[0]-A[0]);
    if(area<-.001)continue;
    let X=(A[2]+B[2]+D[2])/3,U=(A[3]+B[3]+D[3])/3,Y=(A[4]+B[4]+D[4])/3;
    tris.push([A,B,D,U*cam.co+Y*cam.si,X,U,Y,Math.abs(area)])
   }
  }
  front=row;
 }
 tris.sort((a,b)=>a[3]-b[3]);
 g.lineWidth=1.1;g.lineJoin='round';
 for(let [a,b,c,dep,X,U,Y,area] of tris){
  let u=(X-x-lean*a[9])/w,v=(U-z)/d,t=Y/h,
   n=fb(X/39+off-Y*.009,U/26+Y*.008)+fb(X/14+off-Y*.023,U/11+Y*.013)*.45,
   branch=Math.floor((u+.16*S(v*5+t*3)+n*.25)*4)*.25,
   face=clamp((G.light===2?1:-1)*branch*.88-v*.35+t*.43+.33+n*.62),
   lev=m? (face-.54)*78+noise()*22+a[5]*39+12*S(u*5+v*3+off) : -39+107*Math.pow(face,2.45)+noise()*19+(t<.11?-8:0)+n*29;
  let snowcap=snow&&t+.4*face+n*.28>1.025;
  let color=snowcap?rgb([220,222,216],noise()*18+face*25):rgb(base,lev-(wet?16:0));
  g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c[0],c[1]);g.closePath();g.fillStyle=g.strokeStyle=color;g.stroke();g.fill();
  if(lite)continue;
  let cnt=Math.min(20,Math.floor(area*(m?.29:.14)+r()*.95));
  for(let i=0;i<cnt;i++){
   let s=r(),k=r()*(1-s),xx=a[0]+s*(b[0]-a[0])+k*(c[0]-a[0]),yy=a[1]+s*(b[1]-a[1])+k*(c[1]-a[1]);
   if(m){
    let rad=rnd(.33,1.87),color=snowcap?'#fafaffc9':coin(.54)?rgb(base,lev+rnd(-38,13)):rgb([base[0]+40,base[1]+35,base[2]+12],lev+rnd(-22,32));
    oval(g,xx,yy,rad,rad*rnd(.7,1.7),color,noise()*.54);
    if(coin(.026))leaf(g,xx,yy,rnd(2,7),.68,-1.58+noise()*.69,color)
   }else{
    let l=coin(.07)?rnd(2,10):rnd(.38,1.85),sx=(branch*.91-lean/h+noise()*.36)*l;
    let ink=coin(.47-face*.14)?'#090e10b8':coin(.17)?'#fffbe9b5':'#f1f0e342';
    if(l>2)poly(g,[[xx,yy],[xx+sx*.45+1,yy+l*.5],[xx+sx,yy+l]],ink);else oval(g,xx,yy,l*.49,l,ink,-sx/l)
   }
  }
 }
}
function dirt(g,P,w,d,kind,lite){
 let m=green(kind),n=lite?100:Math.round(w*d*.13);
 for(let i=0;i<n;i++){
  let a=r()*T,q=rnd(.4,1.12)+.12*S(a*5)+.04*noise(),k=rnd(.47,3.4),x=C(a)*q,z=S(a)*q;
  if(coin(.42+.27*C(a*9))||q>1.14&&coin(.84))continue;
  let [u,v]=P(x*w,z*d);
  oval(g,u,v,k,k*rnd(.42,.94),m?rgb(mossColors[G.season],noise()*42-22):gray(rnd(18,96),rnd(.58,1)),noise()*.45)
 }
}
function limb(g,P,knots,lite,tone='#302d24'){
 for(let j=1;j<knots.length;j++){
  let a=knots[j-1],b=knots[j],A=P(...a),B=P(...b),an=Math.atan2(B[1]-A[1],B[0]-A[0]),nx=S(an),ny=-C(an);
  let q=(p,k)=>[p[0]+nx*k,p[1]+ny*k];
  poly(g,[q(A,a[3]),q(B,b[3]),q(B,-b[3]),q(A,-a[3])],tone);oval(g,A[0],A[1],a[3],a[3],tone);
  if(!lite&&a[3]>.9)for(let i=0;i<a[3]*1.8;i++){
   let t=rnd(-.95,.96),k=r();
   line(g,[q(A,t*a[3]),q([mix(A[0],B[0],k),mix(A[1],B[1],k)],(t+noise()*.17)*mix(a[3],b[3],k)),q(B,(t+noise()*.093)*b[3])],coin(.48)?'#d4bc8a70':'#080d0bb8',rnd(.35,1.7))
  }
 }
}
function pine(g,P,lite){
 const trunk=[[0,0,0,16],[-7,1,38,14],[-32,8,73,11],[-49,7,86,10],[-51,6,106,10],[-39,3,140,8],[8,0,175,7],[14,1,202,6],[6,3,221,5],[13,6,249,4],[44,1,282,3],[44,0,321,1]];
 const arms=[[4,-89,20,116,46],[5,-128,-7,166,38],[6,129,-7,204,61],[6,68,-28,203,36],[8,-79,18,217,49],[8,-28,-15,231,36],[9,100,3,276,42],[10,8,5,280,35],[11,41,0,351,46]];
 let pads=[];
 for(let j=0;j<8;j++)limb(g,P,[[0,0,17,8],[C(j*2)*18,S(j*2)*10,8,5],[C(j*2)*43,S(j*2)*28,0,2]],lite);
 limb(g,P,trunk,lite,'#24241e');
 for(let [idx,x,z,h,w] of arms){
  let a=trunk[idx],mid=[mix(a[0],x,.55),z*.5,mix(a[2],h,.35)-6,3.2],elbow=[mix(a[0],x,.82),z*.82,h-21,2.15];
  limb(g,P,[[...a.slice(0,3),Math.min(a[3],4.7)],mid,elbow,[x,z,h,1.3]],lite);
  for(let i=0;i<9;i++){
   let u=i/8*2-1,v=noise(),b=x+u*w,c=z+v*w*.66,d=h+(1-u*u)*16+noise()*12,src=i<3&&x>a[0]||i>5&&x<a[0]?mid:elbow;
   let knee=[mix(src[0],b,.78),mix(src[1],c,.65),d-rnd(13,28),rnd(.65,1.55)];
   limb(g,P,[[...src.slice(0,3),rnd(1,2)],knee,[b,c,d,.7]],lite);
   for(let k=0;k<4;k++){
    let f=b+noise()*18,l=c+noise()*17,m=d+noise()*9;
    line(g,[P(...knee),P(f,l,m)],'#292a20',.88);
    pads.push([f,l,m,rnd(9,16)])
   }
  }
 }
 pads.sort((a,b)=>a[1]*cam.co+a[2]*cam.si-b[1]*cam.co-b[2]*cam.si);
 for(let [u,v,h,sz] of pads){
  let [x,y]=P(u,v,h),L=noise()*19+18*(h/330)-u*.06,base=G.season===3?[53,66,53]:[49,70,44];
  oval(g,x,y,sz*.81,sz*.38,rgb(base,L-18),noise()*.32);
  if(lite)continue;
  for(let j=0;j<19;j++){
   let a=r()*T,k=r(),xx=x+sz*C(a)*k,yy=y+sz*S(a)*k*.53,b=-pi/2+C(a)*1.5+noise()*.6,f=rnd(3,9),
    color=G.weather==='snow'&&yy<y-1?'#ecefe5':rgb(base,L+rnd(-32,24)-S(a)*20+(coin(.07)?46:0));
   for(let i=0;i<5;i++)leaf(g,xx,yy,f*rnd(.63,1.57),rnd(.45,1.35),b+noise()*1.22,color)
  }
 }
}
function broad(g,P,plum,lite){
 let leaves=[];
 function stem(x,z,h,d,a,b,w,n){
  let u=x+S(a)*d,v=z+S(b)*d,l=h+C(a)*d;
  limb(g,P,[[x,z,h,w],[mix(x,u,.45)+noise()*d*.16,mix(z,v,.4),mix(h,l,.45),w*.8],[u,v,l,w*.59]],lite);
  if(n>0)for(let i=0;i<(n===5?2:3);i++)stem(u,v,l,d*rnd(.56,.81),a+(i===0?-.55:i===1?.53:0)+noise()*.47,rnd(-.86,.86),w*.56,n-1);
  else leaves.push([u,v,l]);
 }
 stem(0,0,0,82,-.13,.03,8,5);
 let col=plum?[[229,171,161],[72,91,42],[174,110,42],[184,41,37]][G.season]:[[163,171,76],[82,108,45],[186,67,26],[88,64,39]][G.season];
 for(let [u,v,h] of leaves){
  let [x,y]=P(u,v,h),k=noise()*33;
  for(let i=0;i<(lite?3:plum?7:G.season===3?1:19);i++){
   let xx=x+noise()*23,yy=y+noise()*18,c=G.weather==='snow'&&yy<y?'#f7f6ee':rgb(col,k+noise()*39);
   if(plum||lite)oval(g,xx,yy,lite?7:3.5,lite?5:3.2,c);else maple(g,xx,yy,rnd(4,10),r()*T,c)
  }
 }
}
function plants(g,P,type,lite){
 let bamboo=type==='bamboo',fern=type==='fern',col=[[107,139,54],[82,101,45],[150,116,48],[132,120,80]][G.season];
 for(let j=0;j<(bamboo?7:fern?17:65);j++){
  let u=noise()*(bamboo?34:12),v=noise()*18,d=noise()*(bamboo?51:fern?55:44),h=bamboo?rnd(163,309):fern?rnd(14,58):rnd(33,96),c=rgb(col,noise()*45-18),p=[];
  for(let i=0;i<=12;i++){
   let a=i/12,x=u+d*a*a,y=h*(bamboo?a:a*(1.64-a*(fern?1.26:.76))),b=P(x,v+a*v,y);
   p.push(b);
   if(bamboo){
    if(i>4){let dir=coin(.5)?1:-1,e=P(x+dir*rnd(20,47),v,y+16);line(g,[b,e],c,1.1);
     for(let k=0;k<(lite?4:12);k++)leaf(g,e[0]+noise()*22,e[1]+noise()*12,rnd(18,43),rnd(1.2,3.6),dir===1?noise()*1.1:pi+noise()*1.18,rgb(col,noise()*47-12))}
    oval(g,...b.slice(0,2),3.4,1.6,'#403f22')
   }else if(fern){
    for(let n of [-1,1])leaf(g,b[0],b[1],12*S(pi*a)+1,1.97,-1.45+d*a*.02+n*.94,rgb(col,noise()*23))
   }
  }
  line(g,p,c,bamboo?rnd(2.2,5.5):rnd(.7,1.9));
  if(!bamboo&&!fern&&coin(.21)){
   let b=p[12];for(let k=0;k<20;k++)leaf(g,b[0]+noise()*3,b[1]+noise()*4,rnd(6,21),.88,-1.54+d*.015+noise()*.38,coin(.44)?'#eee6cb':'#b89757')
  }
 }
}

// 花木也使用庭面的三維座標，切換到緣側時仍能看到枝葉的前後。
function flowers(g,P,type,lite){
 const snow=G.weather==='snow',iris=type==='iris',tea=type==='camellia';
 const green=tea?[44,76,48]:[[86,117,53],[64,93,53],[124,107,49],[99,99,73]][G.season];
 if(iris){
  for(let i=0;i<54;i++){
   let x=noise()*26,z=noise()*20,d=noise()*43,h=rnd(44,106);
   poly(g,[P(x-3,z),P(x+d*.31-4,z,h*.62),P(x+d,z+4,h),P(x+d*.31+2,z,h*.62),P(x+3,z)],rgb(green,noise()*32));
  }
  for(let j=0;j<5;j++){
   let x=(j-2)*21,z=noise()*24,h=rnd(82,121);
   line(g,[P(x*.55,z),P(x*.7,z,h*.73),P(x,z,h)],'#485033',2.7);
   let [u,v]=P(x,z,h);
   for(let i=0;i<6;i++){
    let a=i*pi/3+j;
    oval(g,u+C(a)*8,v+S(a)*7,10,5.7,i%2?'#605086':'#9385b2',a);
    line(g,[[u,v],[u+C(a)*10,v+S(a)*9]],i%2?'#efe2a6':'#dbcdec',1.4);
   }
  }
  return
 }
 let clusters=Array.from({length:14},(_,j)=>{
  const a=j*2.4,d=Math.sqrt(j/14),x=59*d*C(a),z=48*d*S(a),h=(tea?119:95)-d*d*53+noise()*11;
  return {x,z,h,p:P(x,z,h)};
 }).sort((a,b)=>a.p[1]-b.p[1]);
 for(let {x,z,h} of clusters)limb(g,P,[[0,0,0,4],[x*.45,z*.45,h*.61,2],[x,z,h,1]],true);
 for(let {p:[u,v]} of clusters){
  for(let i=0;i<(lite?18:46);i++){
   let a=rnd(0,T),d=rnd(0,21),x=u+d*C(a),y=v+d*S(a)*.77;
   let col=snow&&y<v-9?'#e1e1dd':rgb(green,noise()*25+(v-y)*1.6);
   oval(g,x,y,rnd(8,15),tea?4.3:6.3,col,a);
   if(!lite)line(g,[[x,y],[x+9*C(a),y+9*S(a)]],'#d4dc9954',.7)
  }
  if(tea){
   for(let j=0;j<2;j++){
    let x=u+noise()*15,y=v+noise()*16;
    for(let i=0;i<9;i++)oval(g,x+6*C(i*2.4),y+5*S(i*2.4),5,4,rgb([159,49,42],noise()*26),i);
    oval(g,x,y,2.4,1.9,'#ffcd60')
   }
  }else{
   const col=choose([[98,119,163],[128,109,158],[104,144,172]]);
   for(let i=0;i<(lite?23:62);i++){
    const a=i*2.4,d=18*Math.sqrt(i/(lite?23:62)),x=u+C(a)*d,y=v-10+S(a)*d*.85;
    let c=snow&&y<v-18?'#f0f0ed':rgb(col,noise()*25+(v-y)*2.1);
    for(let j=0;j<4;j++)oval(g,x+2*C(j*pi/2),y+2*S(j*pi/2),2.5,1.8,c,j*pi/2);
    oval(g,x,y,.9,.9,'#f8dfbe')
   }
  }
 }
}
function objectArt(g,P,type,lite){
 function lathe(rings,n=8,x=0,z=0,wood=false){
  let ring=(h,r)=>Array.from({length:n},(_,j)=>{let a=(j+.5)*T/n;return P(x+r*S(a),z+r*C(a),h)}),A;
  for(let [h,w] of rings){
   let B=ring(h,w);
   if(A)for(let j=0;j<n;j++){
    let k=(j+1)%n,a=A[j],b=A[k],c=B[j],d=B[k];
    if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>0)continue;
    let light=106-62*S((j+1)*T/n)+noise()*21;
    let color=wood?rgb([118,87,52],light-93):gray(light);
    poly(g,[a,b,d,c],color);line(g,[a,b,d,c,a],'#191c1cd9',.85);
    if(!lite)for(let i=0;i<90;i++){
     let m=r(),u=r(),xx=mix(mix(a[0],b[0],m),mix(c[0],d[0],m),u),yy=mix(mix(a[1],b[1],m),mix(c[1],d[1],m),u);
     g.fillStyle=coin(.52)?'#181d1e8c':'#e8e1cc80';g.fillRect(xx,yy,rnd(.4,1.5),rnd(.5,1.9))
    }
   }
   A=B
  }
  poly(g,A,G.weather==='snow'?'#efeee6':wood?'#b19862':'#98988a');line(g,A,'#292922',.93,true)
 }
 if(type==='lamp'){
  lathe([[0,44],[10,43],[15,30],[23,19],[50,14],[54,21],[60,36],[66,36],[68,26]],6);
  lathe([[68,16],[110,16]],6);
  for(let i=0;i<6;i++){
   let a=i*T/6,x=S(a)*25,z=C(a)*25;
   if(P(x,z,69)[1]>P(0,0,69)[1])poly(g,[P(x,z,69),P(x,z,110),P(S(a+T/6)*25,C(a+T/6)*25,110),P(S(a+T/6)*25,C(a+T/6)*25,69)],isNight()||G.light===2?'#ffcc70':'#e5dab5');
   lathe([[67,4.6],[110,4.6]],5,x,z);
  }
  lathe([[108,27],[111,53],[115,56],[116,41],[125,24],[137,12]],6);
  lathe([[137,9],[145,12],[161,.7]],8);
 }else if(type==='bowl'){
  lathe([[1,48],[29,63],[52,68]],23);let ring=(d,h)=>Array.from({length:36},(_,i)=>P(d*C(i*T/36),d*S(i*T/36),h));
  poly(g,ring(53,52),'#353a35');poly(g,ring(46,52),'#75918d');line(g,ring(43,52).slice(3,14),'#e3f4ea',2.2);
  limb(g,P,[[-76,-48,45,5],[74,-24,61,6]],lite,'#977c49')
 }else if(type==='gate'){
  for(let i=-144;i<150;i+=12)lathe([[2,5],[87+noise()*12,5]],6,i,0,true);
  for(let i of [20,76])limb(g,P,[[-154,6,i,5],[154,6,i,5]],lite,'#4b3b29');
  for(let i of [-145,0,145])lathe([[0,9],[113,9]],9,i,9,true)
 }else if(type==='tower'){
  lathe([[0,59],[10,58],[14,49],[24,49],[30,36],[55,32]],4);
  for(let j=0;j<3;j++){
   const h=55+j*40,w=67-j*10;
   lathe([[h,31-j*3],[h+6,w],[h+11,w],[h+24,28-j*3],[h+26,22-j*3],[h+40,22-j*3]],4);
  }
  lathe([[174,13],[182,18],[190,9],[195,12],[211,1]],8)
 }else if(type==='bench'){
  for(let x of [-80,80])for(let z of [-26,26])lathe([[0,8],[46,8]],6,x,z,true);
  for(let z of [-24,24])limb(g,P,[[-92,z,32,5],[92,z,32,5]],lite,'#5e4732');
  for(let z of [-28,0,28]){
   const plank=[P(-111,z-13,56),P(111,z-13,56),P(111,z+13,56),P(-111,z+13,56)];
   for(let j=0;j<4;j++){
    let a=plank[j],b=plank[(j+1)%4];
    poly(g,[a,b,[b[0],b[1]+9],[a[0],a[1]+9]],j%2?'#513723':'#6d4d34');
   }
   poly(g,plank,G.weather==='snow'?'#ebe9df':'#b28b5c');
   for(let i=0;i<10;i++){
    let y=z+rnd(-12,12);
    line(g,[P(-110,y,56),P(0,y+noise()*3,56),P(110,y,56)],coin(.5)?'#462f2166':'#fff3bd55',1)
   }
  }
 }else if(type==='spout'){
  lathe([[0,13],[111,12]],10,-39,0,true);
  for(let h of [21,54,87])lathe([[h,13],[h+3,13]],10,-39,0,true);
  limb(g,P,[[-75,8,97,9],[57,8,76,9]],lite,'#928245');
  for(let x of [-52,-47,-42,-37])line(g,[P(x,8,102),P(x-4,9,83)],'#3c2c22',3);
  const waterLine=[P(57,8,74),P(66,8,68),P(72,8,52),P(75,8,30),P(76,8,1)];
  line(g,waterLine,'#63888ca8',4);line(g,waterLine,'#edffff',1.4);
  for(let j=0;j<12;j++)oval(g,...P(76+noise()*13,8+noise()*8,rnd(1,9)),1.8,2,'#e9fafa')
 }else if(type==='parasol'){
  lathe([[0,29],[11,29],[16,15]],8);
  lathe([[14,5],[205,4]],8,0,0,true);
  const top=P(0,0,207),rim=a=>P(C(a)*131,S(a)*131,150);
  const ribs=Array.from({length:36},(_,i)=>i*T/36).sort((a,b)=>rim(a)[1]-rim(b)[1]);
  for(let a of ribs){
   let u=rim(a),v=rim(a+T/36),col=G.weather==='snow'?[211,201,190]:[168,58,40];
   poly(g,[top,u,v],rgb(col,noise()*10-24*C(a)));
   line(g,[top,u],'#5526169c',1.7);line(g,[u,v],'#562516',2);
   for(let d of [.16,.88,.93])line(g,[u,v].map(p=>[mix(top[0],p[0],d),mix(top[1],p[1],d)]),'#ffe8b588',1.7);
  }
  lathe([[206,11],[212,10],[219,4]],9,0,0,true)
 }else if(type==='bridge'){
  for(let j of [-1,1])lathe([[0,32],[25,33]],7,108*j,0);
  for(let i=-6;i<=6;i++){let x=i*21,h=42-17*sq(i/6),p=(d,a)=>P(x+d,a,h);
   poly(g,[p(-11,-36),p(11,-36),p(11,36),p(-11,36)],gray(rnd(112,148)));
   poly(g,[p(-11,36),p(11,36),P(x+11,36,h-15),P(x-11,36,h-15)],gray(rnd(28,50)))
  }
 }
}
function makeSprite(type,s,angle,res,lite=false,tilt=0){
 let key=[type,s,angle,res,lite,cam.si.toFixed(3),tilt.toFixed(2),(green(type)||!stone(type))?G.season:0,G.light===2,G.weather==='snow'?2:G.weather==='rain'?1:0,isNight()].join('/');
 if(sprites.has(key))return sprites.get(key);
 let a=angle*pi/180,cs=C(a),sn=S(a),def=defs[type],rad=Math.ceil(Math.max(def[1]+def[2]*Math.abs(sn)+21,type==='pine'?225:tree(type)?260:type==='grass'?92:96)),up=Math.ceil(def[3]*cam.co+rad*cam.si+(tree(type)?90:23)),below=Math.ceil(rad*cam.si+25);
 let g=layer(2*rad,up+below,res);
 function P(u,v,y=0){let z=v*cs+u*sn;return [u*cs-v*sn+tilt*(z*cam.co+y*cam.si),z*cam.si*(type==='lamp'?.55:1)-y*cam.co]}
 g.translate(rad,up);g.lineJoin=g.lineCap='round';seed=s;
 if(rockLists[type]){
  let b=rockLists[type].slice().sort((a,b)=>(a[0]-b[0])*sn+(a[1]-b[1])*cs);
  if(type!=='path')dirt(g,P,def[1],def[2],type,lite);
  for(let j=0;j<b.length;j++){seed=s+37*rockLists[type].indexOf(b[j]);relief(g,P,b[j],type,lite)}
 }else if(type==='pine')pine(g,P,lite);
 else if(type==='maple'||type==='plum')broad(g,P,type==='plum',lite);
 else if(['bamboo','grass','fern'].includes(type))plants(g,P,type,lite);
 else if(catalogs.plant.includes(type))flowers(g,P,type,lite);
 else objectArt(g,P,type,lite);
 if(!lite)stipple(g,stone(type)?27:17,.052);
 if(isNight()){g.save();g.globalCompositeOperation='source-atop';g.fillStyle='#0a1c334d';g.fillRect(-rad,-up,rad*2,up+below);g.restore()}
 let art={c:g.canvas,x:rad,y:up,w:2*rad,h:up+below};
 if(sprites.size>55)sprites.delete(sprites.keys().next().value);
 sprites.set(key,art);return art
}
function sprite(o,lite=false){
 let [x,y,f]=at(o),scale=objectUnit(o.type)*o.s*f;
 let res=lite?.66:Math.round(clamp(R*scale,1.25,2.4)*4)/4;
 return makeSprite(o.type,o.seed,angleOf(o),res,lite,(x-cam.cx)*cam.k*.76)
}
function placeArt(g,art,x,y,scale){g.drawImage(art.c,x-art.x*scale,y-art.y*scale,art.w*scale,art.h*scale)}
function drawObjects(g,lite,t){
 let list=G.items.slice().sort((a,b)=>depth(a)-depth(b));
 for(let o of list){
  let [x,y,f]=at(o),k=objectUnit(o.type)*o.s*f,art=sprite(o,lite);
  if(x+art.x*k<0||x-art.x*k>W)continue;
  g.save();g.translate(x,y);
  if(catalogs.plant.includes(o.type)||o.type==='fern'){
   let wind=(G.weather==='wind'?3.6:1)*(.006*S(t*1.35+o.i)+.005*S(t*.73+o.i*.65));
   g.transform(1,0,wind,1,0,0)
  }
  placeArt(g,art,0,0,k);
  if(o.type==='lamp'&&(isNight()||G.light===2)){
   let yy=-86*cam.co*k;wash(g,0,yy,k*76,k*77,0,['#ffe6aadd','#ffbd5566','#ffba3800'])
  }
  g.restore()
 }
}


// Sand is combed on one plane. The view and the hand both use its coordinates.
let sand,texture,canopy,box,shadows,bg,ink;
function cluster(){
 let islands=[];
 for(let o of G.items){
  let [_,w,d]=defs[o.type],a=angleOf(o)*pi/180,[x,z]=groundXZ(o.u,o.v),k=o.s*objectUnit(o.type);
  let rx=k*dist(w*C(a),d*S(a)),rz=k*dist(d*C(a),w*S(a));
  let b={x,z,rx,rz};
  for(let i=islands.length-1;i>=0;i--){
   let q=islands[i];
   if(sq((b.x-q.x)/(b.rx+q.rx+48*K))+sq((b.z-q.z)/(b.rz+q.rz+44*K))<1.06){
    let x0=Math.min(q.x-q.rx,b.x-b.rx),x1=Math.max(q.x+q.rx,b.x+b.rx),z0=Math.min(q.z-q.rz,b.z-b.rz),z1=Math.max(q.z+q.rz,b.z+b.rz);
    if(x1-x0>W*.69)continue;
    b={x:(x1+x0)/2,z:(z1+z0)/2,rx:(x1-x0)*.5,rz:(z1-z0)*.5};islands.splice(i,1)
   }
  }
  islands.push(b)
 }
 return islands
}
function preparePaper(){
 seed=364;
 texture=layer(W,H,R);let g=texture;
 let count=W*H*.042;
 for(let j=0;j<count;j++){
  let x=r()*W,y=r()*H,q=(.47+y/H)*rnd(.38,1.58);
  oval(g,x,y,q*(.77+r()),q*rnd(.41,.95),coin(.6)?gray(rnd(28,128),rnd(.07,.34)):'rgba(255,255,254,.86)',noise()*.69);
 }
 ink=layer(W,H,R);let pix=ink.createImageData(ink.canvas.width,ink.canvas.height),a=pix.data;
 for(let j=0;j<a.length;j+=4){let n=noise(),value=n<0?17:255;a[j]=a[j+1]=a[j+2]=value;a[j+3]=Math.abs(n)*(coin(.044)?83:21)}
 ink.putImageData(pix,0,0);
 makeCanopy()
}
function makeCanopy(){
 seed=2260;
 let g=layer(W,H);
 function twig(x,y,a,d,w,n){
  let u=x+C(a)*d,v=y+S(a)*d;
  line(g,[[x,y],[mix(x,u,.48)+noise()*6,mix(y,v,.48)+noise()*6],[u,v]],'#192634',w);
  if(n)for(let i=-1;i<=1;i++)twig(u,v,a+i*rnd(.44,.96)+noise()*.38,d*rnd(.53,.76),w*.58,n-1);
  else for(let i=0;i<7;i++){let b=a+noise()*1.78;leaf(g,u+noise()*27,v+noise()*18,rnd(35,92),rnd(6,15),b,'#1c2930')}
 }
 twig(-42,-55,.36,188*K,17,4);twig(-110,84,.69,139*K,14,3);
 twig(W+31,H+39,-2.58,193*K,19,4);twig(W+10,H+14,-2.98,123*K,14,3);
 canopy=layer(W,H);canopy.filter='blur('+6*K+'px)';canopy.drawImage(g.canvas,0,0);canopy.filter='none'
}
function furrow(g,pts,th=1,mode=0,opacity=1){
 if(pts.length<2)return;
 let path=new Path2D(),u=pts[0];path.moveTo(u[0],u[1]);
 for(let j=1;j<pts.length;j++)path.lineTo(...pts[j]);
 g.save();g.globalAlpha*=opacity;
 let cols=mode===1?['#63544943','#fffef4','#473b2fb5']:['#5048392c','#fffffbf3','#372f238c'];
 for(let [i,w,off] of [[0,4.2,.48],[1,2.47,-1.74],[2,1.16,.34]]){
  g.save();g.translate(-off*.27*th,off*th);g.strokeStyle=cols[i];g.lineWidth=w*th;g.stroke(path);g.restore()
 }g.restore()
}
function rakeBase(wide=false,fast=false){
 const m=wide?2.23:1.024,h=wide?Math.max(2.53,1.29+cam.D*.434/H):1.024;
 box={w:W*m,h:H*h,x:-W*m*.5,y:wide?-H*1.29:-H*.512};
 let res=fast?.65:wide?Math.min(1,4100/box.h):R;
 let g=layer(box.w,box.h,res);sand=g;box.res=res;
 g.translate(-box.x,-box.y);g.fillStyle=grad(g,-H*.6,H*.56,['#d4d0c4','#efede3','#f5f2e9','#ebe8dd','#e1ddd2']);
 g.fillRect(box.x,box.y,box.w,box.h);
 wash(g,W*.104,H*.08,W*.53,H*.86,.41,['#fffef8bb','#fffffb00']);
 g.lineCap=g.lineJoin='round';seed=419;
 let step=rakeGap()*G.space,bodies=cluster(),a=(G.direction+(bed.turn?90:0))*pi/180,co=C(a),si=S(a),den=bed.slope;
 let islands=bodies.map(b=>{
  let w=b.rx+step*4.2,d=b.rz+step*5.5;
  return {x:b.x*co+b.z*si,y:(b.z*co-b.x*si)*den,w:dist(w*co,d*si),h:dist(w*si,d*co)*den}
 });
 const flow=G.sand==='flow'||G.sand==='ring',wave=G.sand==='wave';
 if(G.sand!=='plain'){
  g.save();g.transform(co,si*den,-si/den,co,0,0);
  let left=box.x-Math.abs(si)*box.h/den,top=box.y-Math.abs(si)*box.w*.5-83,maxy=box.h+box.y+Math.abs(si)*box.w*.5+90;
  for(let n=Math.floor(top/step);n<maxy/step;n++){
   let y=n*step,pts=[],amp=.91+S(.42*n)*.07,th=amp*clamp(.92+.37*y/H,.6,1.34),q=G.sand==='ring'?.27:1;
   let close=flow?islands:[];
   let idx=0;
   for(let x=left;x<-left+9;x+=fast?9:4.3){
    let sy=y+(flow?S(x*.0052+y*.006)*13+S(x*.009-y*.008)*3.0+12*S(y*.004-x*.003):wave?S(x*.012+y*.008)*24+9*C(y*.009+x*.017):0);
    for(let b of close){
     let dx=(x-b.x)/b.w,dy=sy-b.y;
     if(Math.abs(dx)>2.8)continue;
     let fade=exp(-sq(dx)*1.32),base=b.h*1.026*Math.sqrt(.5*((1-dx*dx)+Math.sqrt(sq(1-dx*dx)+.062))),k=b.h*fade*.53;
     let lift=Math.max(base,k)*ease((1.67-Math.abs(dx))*1.73),f=dy/b.h;
     let split=y+S(b.x*.0052+y*.006)*13+S(b.x*.009-y*.008)*3+12*S(y*.004-b.x*.003)-b.y;sy+=Math.sign(split)*(Math.sqrt(dy*dy+lift*lift)-Math.abs(dy))*.93+f*exp(-f*f*.39)*b.h*.41*fade;
    }
    let v=sy+.58*S(x*.034+n*.114)+.32*noise()+.21*S(n*1.4);
    if(idx++&&Math.abs(v-pts[pts.length-1][1])>step*1.67||!fast&&coin(.0025)){
     furrow(g,pts,th,0,q);pts=[]
    }
    pts.push([x,v]);idx=pts.length;
   }
   furrow(g,pts,th,0,q)
  }
  if(flow)for(let b of islands){
   wash(g,b.x,b.y,b.w*1.13,b.h*1.14,0,['#ebe9df','#efede4','#f0ede5','#efede3fa','#efede300']);
   for(let j=0;j<Math.ceil(b.h/step*1.15);j++){
    let k=1-j*step*.87/b.h,pts=[];
    if(k<.15)break;
    for(let i=0;i<=240;i++){
     let a=T*i/240,f=k*(1+.021*S(a*3+b.x)+.012*C(a*2+.54)+.005*S(a*7+j*.24))+.0018*noise();
     pts.push([b.x+b.w*f*C(a)+j*.18,b.y+b.h*f*S(a)+.32*noise()])
    }
    furrow(g,pts,.92)
   }
  }
  g.restore()
 }
 for(let p of G.strokes)drawRake(g,p);
 if(bed.size){
  // Carry the edge with the sand as the viewer changes seats.
  const w=bed.width,h=bed.depth*bed.slope;
  g.beginPath();g.rect(box.x,box.y,box.w,box.h);g.rect(-w/2,-h/2,w,h);
  g.fillStyle=wide?'#b7b19f30':'#c8c4b5ef';g.fill('evenodd');
  g.strokeStyle='#5b544973';g.lineWidth=3;g.strokeRect(-w/2-2,-h/2-2,w+4,h+4);
  g.strokeStyle='#fffef688';g.lineWidth=2;g.strokeRect(-w/2-5,-h/2-5,w+10,h+10)
 }
}
function drawRake(g,s){
 let pts=s.pts.map(([u,v])=>{
  if(!bed.size)return [(u-.5)*W,(v-.5)*H];
  const [x,z]=groundXZ(u,v);
  return [x,z*bed.slope]
 }),gap=(bed.size?rakeGap()*.78:10*K)*s.space,half=s.kind==='fine'?1:s.kind==='wide'?4:2;
 g.save();g.lineCap=g.lineJoin='round';
 if(s.kind==='circle'||pts.length===1){
  let [x,y]=pts[0],d=pts.length===1?74*K:clamp(dist(x-pts.at(-1)[0],(y-pts.at(-1)[1])/bed.slope),36*K,(bed.size?Math.max(bed.width,bed.depth):W)*.61);
  wash(g,x,y,d*1.24,d*.86,0,['#eeece3','#efede4','#efede5f8','#efede4ee','#eeeae000']);
  if(s.kind!=='erase')for(let j=d;j>3;j-=gap*1.28){
   let row=[];for(let i=0;i<=140;i++){let a=i*T/140;row.push([x+C(a)*j+.7*S(3*a+j*.01),y+S(a)*j*bed.slope+.58*S(7*a)])}furrow(g,row,1,1)
  }
 }else{
  for(let [k,c] of [[2,'#eeece35c'],[1,'#eeece3dd'],[.4,'#efede5']])line(g,pts,c,(half+k)*gap*2);
  if(s.kind!=='erase')for(let i=-half;i<=half;i++){
   let path=pts.map(([x,y],j)=>{let a=pts[Math.max(0,j-3)],b=pts[Math.min(j+3,pts.length-1)],d=Math.atan2(b[1]-a[1],b[0]-a[0]);return [x-i*gap*S(d),y+i*gap*C(d)+S(j*.31+i)*.59]});
   furrow(g,path,1.16,1)
  }
 }
 g.restore()
}
function farEdge(){
 const z=bed.size&&G.mode==='garden'?-bed.depth/2:box.y/bed.slope;
 return project(0,z)[1]
}
function layPlane(g,pc){
 let c=pc.canvas;
 if(!view){g.drawImage(c,box.x+W/2,box.y+H/2,box.w,box.h);return}
 let {cy,si,co,k,cx}=cam,last=farEdge(),bottom=H;
 for(let y=Math.max(0,last);y<Math.min(H,bottom);y+=1){
  let z=(y-cy)/(si+(y-cy)*co*k),zz=(y+1-cy)/(si+(y+1-cy)*co*k),f=1/(1-z*co*k);
  let sy=(z*bed.slope-box.y)*box.res,sh=(zz-z)*bed.slope*box.res;
  g.drawImage(c,0,Math.max(0,sy),c.width,Math.max(.5,sh),cx+box.x*f,Math.floor(y),box.w*f,1.33);
 }
}
// The sand plane and shadows are redrawn throughout a drag. Reuse their buffers.
function surface(previous,d){
 if(!previous?.reset||previous.canvas.width!==Math.ceil(W*d)||previous.canvas.height!==Math.ceil(H*d))return layer(W,H,d);
 previous.reset();previous.scale(d,d);return previous
}
function makeShadow(lite=false){
 let g=lite?surface(shadows,.73):layer(W,H,.73);
 let dark=G.weather==='rain'||G.weather==='snow',length=G.light===1?.52:1.15,sign=G.light===2?-1:1;
 for(let o of G.items){
  let [x,y,f]=at(o),k=objectUnit(o.type)*o.s*f,[,w,d,h]=defs[o.type],a=angleOf(o)*pi/180;
  g.save();g.translate(x,y);g.scale(k,k);
  let z=cam.si*f;
  if(o.type==='path'){for(let [u,v] of rockLists.path)wash(g,u*C(a)-v*S(a),(u*S(a)+v*C(a))*z,39,34*z+3,a*z,['#111319ce','#16181000']);g.restore();continue}
  wash(g,5,3,w*1.27,d*z*1.38+7,a*z,['#14190fe9','#191d12a1','#2623135a','#241c1000']);
  let long=h*length;
  wash(g,long*.47*sign,4+long*.27*z,w*.97+long*.72,d*z+7,(.3+a*.21)*z*sign,['#2227228a','#1a231f52','#17221800']);
  if(!dark&&o.type!=='path'){
   let shape=sprite(o,lite);
   g.globalAlpha=tree(o.type)?.27:.41;
   g.transform(1,0,-length*sign,-length*.44*z,0,0);
   placeArt(g,shape,0,0,1)
  }
  g.restore()
 }
 g.save();g.globalCompositeOperation='source-in';g.fillStyle=isNight()?'#081620':'#25271e';g.fillRect(0,0,W,H);g.restore();
 if(lite)shadows=g;
 else{shadows=surface(shadows,.73);shadows.filter='blur(2.4px)';shadows.drawImage(g.canvas,0,0,W,H);shadows.filter='none'}
}


// Distant scenery uses broken washes, progressively smaller trees and a receding value range.
const places={hills:'遠岫',grove:'竹牆',temple:'古塔',sea:'海隅',city:'屋頂'};
const modes={garden:'庭',mountain:'山',water:'水',moon:'月'};
let sky=null,plane=null,frameArt=null,celestial={};
function atmosphere(){
 if(isNight())return ['#102032','#344960','#91a6b5','#152839','#c2d5df'];
 if(G.weather==='rain')return ['#95a4a7','#d3d7d5','#e0e1da','#324548','#cdd8d9'];
 if(G.weather==='snow'||G.season===3)return ['#a2b2be','#dee1e1','#faf7ed','#344857','#e6e9ed'];
 if(G.light===2)return ['#988084','#dfae8d','#ffdeaf','#473431','#f9ce9a'];
 if(G.light===0)return ['#a3b6b6','#f1d7ba','#fff3d9','#435047','#f4dec5'];
 return [['#b3c4c3','#f1e7dd','#fbf1e2','#3d4745','#eadfd6'],['#a4b8bb','#e7e7de','#faf6e8','#304440','#dbe3dc'],['#b6b4a9','#ece0cc','#fcf1cf','#534436','#efe1ce']][G.season]
}
function fir(g,x,y,h,c){
 let u=noise()*.04*h;line(g,[[x,y],[x+u,y-h]],c,.047*h+.22);
 for(let j=0;j<9;j++){
  let k=j/10,b=x+u*(1-k),v=y-h+k*h*.85,w=h*(.05+k*.19);
  poly(g,[[b,v],[b-w*rnd(.55,1.24),v+h*.21],[b+.1*w,v+h*.163],[b+w*rnd(.45,1.19),v+h*.25]],c)
 }
}
function ridge(g,width,y,h,n,alpha,col,woods=false,peaks=null){
 let edge=[],start=r()*212;
 const ht=x=>{
  let u=x/width;
  let p=.52+.18*S(u*13+n*2.7)+.13*S(u*23.17-n*3.6);
  if(peaks)p=peaks.reduce((v,a)=>Math.max(v,a[1]*exp(-sq((u-a[0])/a[2]))),.025);
  return y-h*(p+.37*fb(u*15,n+start)+.176*fb(u*38,n+3)+.068*fb(u*117,start)+.032*fb(u*343,n)+.025*noise())
 };
 for(let x=0;x<=width+2;x+=1.66)edge.push([x,ht(x)]);
 g.save();g.globalAlpha=alpha;
 poly(g,[...edge,[width,y+h],[0,y+h]],grad(g,y-h,y+.11*h,[col,col,col+'a0',col+'00']));
 for(let j=1;j<edge.length-1;j++){
  let [x,b]=edge[j],l=fb(x*.017,n*1.9)*.52+fb(x*.067,n)*.27+.47,w=rnd(.3,2.1),d=Math.max(2,y-b)*l;
  g.globalAlpha=alpha*rnd(.14,.49)*clamp((y-b)/h*2.3);
  if(!woods){
   let side=edge[Math.min(edge.length-1,j+12)][1]>b?1:-1;
   line(g,[[x,b],[x+side*d*.12+noise()*3,b+d*.38],[x+side*d*.31+noise()*4,b+d]],col,w);
   for(let i=0;i<4;i++){let t=r();oval(g,x+t*side*d*.31+noise()*4,b+t*d,rnd(.32,1.66),rnd(.4,2.1),col)}
  }else if(coin(.57)){
   g.globalAlpha=alpha*rnd(.35,1);
   fir(g,x,b+4,rnd(7,26)*(.87+S(x*.021)*.23),col)
  }
 }
 g.restore()
}
function disc(g,x,y,d,night=false){
 wash(g,x,y,d*3.6,d*3.6,0,night?['#fffadca1','#fff8dc32','#eff5ff00']:['#fff5ceba','#ffecb800']);
 oval(g,x,y,d,d,night?'#fffae4':G.light===2?'#ffe8ac':'#d57650');
 g.save();g.clip();
 for(let i=0;i<d*d*.96;i++)oval(g,x+noise()*d,y+noise()*d,rnd(.25,1.77),rnd(.38,1.92),coin(.42)?'#fffef031':'#6c514015');g.restore()
}
function pagoda(g,x,y,s,c){
 g.save();g.translate(x,y);g.scale(s,s);g.fillStyle=c;g.fillRect(-22,-148,44,148);g.fillRect(-1.8,-201,3.6,62);
 for(let i=0;i<8;i++)oval(g,0,-192+i*4,2+i*.44,1.24,c);
 for(let k=0;k<5;k++){
  let v=-18-k*29,w=55-k*5;
  g.beginPath();g.moveTo(-w,v-11);g.quadraticCurveTo(-w*.86,v-1,0,v-(k===4?32:22));g.quadraticCurveTo(w*.83,v-1,w,v-11);g.lineTo(w-7,v-3);g.lineTo(0,v+2);g.lineTo(-w+7,v-3);g.fill();
  for(let i=-3;i<=3;i++){g.fillRect(i*9-1,v,2,7);g.fillStyle='#f7db9a88';g.fillRect(i*5-1,v+5,1.4,7);g.fillStyle=c}
 }
 g.restore()
}
function distant(){
 seed=6202;
 let width=W*1.32,h=H,margin=W*.16,f=G.place,night=isNight(),mount=G.mode==='mountain',cloud=G.weather==='rain'||G.weather==='snow';
 let g=layer(width,H,Math.min(R,1.32));sky=g;
 let [top,mid,paper,dark,air]=atmosphere();
 g.fillStyle=grad(g,0,h*.55,[top,mid,paper]);g.fillRect(0,0,width,H);
 let x=margin+W*(f==='temple'?.53:portrait?.59:.64),y=h*(night?.225:.256),rad=Math.min(H*.072,W*.085)*(night?1.19:.84);
 celestial={x:x-margin,y,r:rad};
 if(!cloud||night)disc(g,x,y,rad,night);
 if(night)for(let i=0;i<200;i++){let y=r()*h*.34;oval(g,r()*width,y,rnd(.31,1.3),.78,'#fffbee80')}
 for(let i=0;i<53;i++){
  let b=rnd(.1,.53)*h;
  wash(g,r()*width,b,rnd(46,470),rnd(1.3,16),noise()*.018,[air+'60',air+'00'])
 }
 if(f!=='sea'||mount){
  ridge(g,width,h*.481,h*.35,1,.22,dark);
  ridge(g,width,h*.48,h*.303,4,.34,dark);
  if(mount){
   let peaks=G.items.filter(o=>stone(o.type)).map(o=>[((bed.size?.5+groundXZ(o.u,o.v)[0]/W:o.u)+.16)/1.32,clamp(.32+defs[o.type][3]*o.s/368,.3,.88),.042+o.s*.041]);
   if(!peaks.length)peaks=[[.36,1,.13],[.68,.68,.14]];
   ridge(g,width,h*.55,h*.46,7,.76,dark,false,peaks);
  }
  ridge(g,width,h*.54,h*(f==='city'?.195:.23),8,.48,dark);
 }else{
  ridge(g,width,h*.52,h*.25,4,.31,dark,false,[[.18,.78,.17],[.91,.63,.12]]);
  g.fillStyle=grad(g,h*.468,h*.6,[dark+'76',air+'82']);g.fillRect(0,h*.468,width,h*.14);
  for(let i=0;i<450;i++)line(g,[[r()*width,h*.468+r()*h*.096]].flatMap(([x,y])=>[[x,y],[x+rnd(5,89),y]]),air+'a0',rnd(.39,1.28))
 }
 if(f==='city'){
  g.save();g.globalAlpha=.6;
  for(let i=0;i<56;i++){
   let a=i*width/56,b=h*rnd(.356,.51),w=rnd(32,91);
   g.fillStyle=dark;g.fillRect(a,b,w,h*.58-b);
   if(coin(.5)){g.fillRect(a+5,b-19,16,22);oval(g,a+13,b-19,8,2,dark);line(g,[[a+26,b],[a+26,b-39]],dark,1)}
   for(let z=b+5;z<h*.52;z+=11)for(let u=5;u<w-9;u+=11){g.fillStyle=coin(.15)?'#ffe7a7':'#d9dad362';g.fillRect(a+u,z,6,4)}
  }g.restore()
 }
 if(f==='temple')pagoda(g,margin+W*(bed.size&&!portrait?.894:.808),h*.49,h/591,dark);
 if(f!=='sea')ridge(g,width,h*.583,h*(f==='grove'?.32:.16),10,.74,dark,true);
 if(f==='grove'){
  for(let i=0;i<66;i++){
   let a=r()*width,b=rnd(.02,.4)*h,k=noise()*73;
   g.save();g.globalAlpha=rnd(.21,.78);line(g,[[a,h*.5],[a+k,b]],dark,rnd(3,10));
   for(let j=0;j<9;j++){let t=r(),x=a+k*t,y=mix(h*.5,b,t),d=coin(.5)?1:-1;
    line(g,[[x,y],[x+d*36,y-14]],dark,1.1);for(let l=0;l<9;l++)leaf(g,x+d*32+noise()*23,y-18+noise()*14,rnd(21,57),rnd(1.5,5.5),d>0?noise()*1.2:pi+noise()*1.17,dark)
   }g.restore()
  }
  const wall=bed.size?clamp(1.55*bed.metre*project(0,-bed.depth/2)[2]/(h*.157),.62,1.38):1;
  if(bed.size){g.save();g.translate(0,h*.56*(1-wall));g.scale(wall,wall)}
  g.fillStyle=grad(g,h*.42,h*.56,night?['#39444d','#697677']:['#b8ac99','#e1d5bb']);g.fillRect(0,h*.42,width/wall,h*.2);
  g.fillStyle=dark;g.fillRect(0,h*.403,width/wall,h*.022);
  for(let j=0;j<width/wall;j+=15){oval(g,j,h*.413,8,h*.011,dark);oval(g,j,h*.412,4,h*.005,'#f7ecde6d')}
  for(let j=0;j<width/wall;j+=300){g.fillRect(j,h*.422,11,h*.14);g.fillRect(j-2,h*.522,15,h*.04)}
  if(bed.size)g.restore()
 }
 for(let i=0;i<26;i++)wash(g,r()*width,h*rnd(.411,.559),rnd(129,431),rnd(2,31),.004,[air+'5c',air+'00']);
 stipple(g,12,.026);
}
function veranda(){
 let g=layer(W,H,R);frameArt=g;seed=77;
 const post=bed.size?clamp(.16*bed.metre/W,.026,.059):.05;
 let y=H*(bed.size?.96-.64*post:.928);
 g.fillStyle=grad(g,y,H,['#261e18','#77614a','#32251e']);g.fillRect(0,y,W,H-y);
 for(let i=0;i<1600;i++){
  let x=r()*W,k=r(),b=mix(y,H,k),w=rnd(.14,1.55);
  line(g,[[x,b],[x+(x-W*.5)*.019+noise()*1.5,b+H*.021]],coin(.48)?'#c7b39732':'#130d0b58',w)
 }
 for(let x=W*.5-Math.ceil(W/235)*161;x<W;x+=161){
  let u=x+(x-W*.5)*.142;
  line(g,[[x,y],[u,H]],'#100e0c',3);line(g,[[x+2,y],[u+3,H]],'#ead2ad66',1.4)
 }
 g.fillStyle='#1e1913';g.fillRect(0,y-3,W,4);
 for(let x of bed.size?[-.24*post*W,W*(1-.74*post)]:[-.012*W,W*.963]){
  let w=post*W;
  let f=g.createLinearGradient(x,0,x+w,0);['#1b1814','#443326','#201b16','#14120e'].forEach((c,i)=>f.addColorStop(i/3,c));
  g.fillStyle=f;g.fillRect(x,0,w,y+13);
  for(let i=0;i<89;i++){let u=x+r()*w,v=r()*hSafe();line(g,[[u,v],[u+noise(),v+rnd(20,180)]],'#c0a67e19',rnd(.31,1.6))}
 }
 function hSafe(){return y-92}
 stipple(g,14,.03)
}
function groundScene(lite=false){
 let g=surface(plane,lite?.72:R);plane=g;
 if(!view){layPlane(g,sand);return}
 let horizon=farEdge(),delta=horizon-H*(.678-1.89706*S(Math.atan(.354*H/cam.D))/(1+1.89706*C(Math.atan(.354*H/cam.D))*H/cam.D)),night=isNight();
 if(bed.size&&G.mode==='garden')delta=horizon-H*(G.place==='grove'?.56:.5);
 let [top,mid,paper,dark,air]=atmosphere();
 g.fillStyle=top;g.fillRect(0,0,W,H);
 g.drawImage(sky.canvas,W*(-.16+panX*.42),delta,W*1.32,H);
 if(water()&&view>.98){
  g.fillStyle=grad(g,horizon,H,night?['#708795','#314d5d','#132938']:['#ced6cb','#789a9b','#395e63']);g.fillRect(0,horizon,W,H-horizon);
  g.save();g.beginPath();g.rect(0,horizon,W,H);g.clip();g.translate(0,2*horizon);g.scale(1,-1);g.globalAlpha=.44;
  g.drawImage(sky.canvas,W*(-.16+panX*.42),delta,W*1.32,H);g.restore();
  g.globalAlpha=.123;layPlane(g,sand);g.globalAlpha=1
 }else{
  g.fillStyle=paper;g.fillRect(0,horizon,W,H-horizon);
  layPlane(g,sand);
  let fog=G.mode==='mountain',tone=night?'#2d4354':fog?air:paper;
  g.fillStyle=grad(g,horizon,H,[tone+(fog?'f2':'86'),tone+(fog?'ab':'00'),tone+'00']);g.fillRect(0,horizon,W,H-horizon)
 }
 if(horizon>0){
  g.fillStyle=grad(g,horizon-11,horizon+16,[dark+'00',dark+'50',dark+'00']);g.fillRect(0,horizon-11,W,27)
 }
 if(water()&&view>.98){
  let pool=layer(W,H);
  for(let o of G.items.slice().sort((a,b)=>depth(a)-depth(b))){
   let [x,y,f]=at(o);
   pool.save();pool.translate(x,y+2);pool.scale(1,-.86);
   placeArt(pool,sprite(o),0,0,objectUnit(o.type)*o.s*f);pool.restore()
  }
  seed=123;
  for(let i=Math.max(0,Math.floor(horizon));i<H;i+=2){
   let u=1-(i-horizon)/(H-horizon),d=(1.3+6*(1-u))*(S(i*.36)+noise()*1.7);
   g.globalAlpha=clamp(u*.76)*rnd(.76,1);g.drawImage(pool.canvas,0,i,W,2,d,i,W,2)
  }
  g.globalAlpha=1;
  for(let i=0;i<1640;i++){
   let x=r()*W,y=mix(horizon,H,r());
   line(g,[[x,y],[x+rnd(2,65),y+noise()]],coin(.6)?'#faf7de35':'#122f3941',rnd(.31,1.27))
  }
 }
}


let scratches=[],shoal=[],ac=null,volume=null,white=null,enabled=false,lastChime=0;
const sound=$('sound'),label=$('audioText');
function stateOfSound(){
 sound.setAttribute('aria-pressed',enabled);label.textContent=enabled?'靜音':'聲音';
 sound.setAttribute('aria-label',enabled?'關閉聲音':'開啟聲音')
}
function prep(){
 if(!enabled)return false;
 try{
  if(!ac){
   const Context=window.AudioContext||window.webkitAudioContext;if(!Context)throw Error('no audio');
   ac=new Context();volume=ac.createGain();volume.gain.value=.52;volume.connect(ac.destination);
   white=ac.createBuffer(1,Math.floor(ac.sampleRate*5.35),ac.sampleRate);
   let chan=white.getChannelData(0);for(let i=0;i<chan.length;i++)chan[i]=Math.random()*2-1
  }
  if(ac.state==='suspended'||ac.state==='interrupted')ac.resume().catch(()=>{});return true
 }catch(_){enabled=false;stateOfSound();label.textContent='無聲模式';return false}
}
function panNode(g,p){
 if(ac.createStereoPanner){let b=ac.createStereoPanner();b.pan.value=Math.min(1,Math.max(-1,p));g.connect(b);b.connect(volume)}else g.connect(volume)
}
function play(type,freq,strength,duration,pan=0,at=0,slide=1){
 if(!ac||!enabled||document.hidden)return;
 const now=ac.currentTime+at+.005,env=ac.createGain();
 let src;
 if(type==='hiss'){
  src=ac.createBufferSource();src.buffer=white;let filter=ac.createBiquadFilter();filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=.86;src.connect(filter);filter.connect(env);
 }else{
  src=ac.createOscillator();src.type=type;src.frequency.setValueAtTime(freq,now);src.frequency.exponentialRampToValueAtTime(freq*slide,now+Math.min(duration*.82,.19));src.connect(env)
 }
 let rise=Math.min(.016,duration/13);
 env.gain.setValueAtTime(.00001,now);env.gain.exponentialRampToValueAtTime(strength,now+rise);env.gain.exponentialRampToValueAtTime(.00001,now+duration);
 panNode(env,pan);if(type==='hiss')src.start(now,Math.random()*Math.max(.01,5.2-duration));else src.start(now);src.stop(now+duration+.02)
}
function setWind(){
 if(bg){const old=bg;bg=null;const t=ac.currentTime;old.g.gain.setTargetAtTime(.00001,t,.13);old.src.stop(t+.94);old.lfo.stop(t+.94)}
 if(!enabled||!ac||document.hidden)return;
 let src=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),lfo=ac.createOscillator(),depth=ac.createGain();
 src.buffer=white;src.loop=true;f.type='bandpass';f.frequency.value=G.weather==='rain'?1420:G.mode==='water'?590:330;f.Q.value=.73;src.connect(f);f.connect(g);g.connect(volume);
 lfo.frequency.value=.091;depth.gain.value=135;lfo.connect(depth);depth.connect(f.frequency);lfo.start();src.start();g.gain.value=.00001;g.gain.setTargetAtTime(G.weather==='rain'?.137:G.weather==='wind'?.148:.070,ac.currentTime,.92);bg={src,g,lfo}
}
function bowl(f,p=0,amp=.16){
 [[1,1,4.8],[1.011,.21,4.31],[2.818,.24,3.46],[4.295,.085,1.61],[6.76,.027,1.15]].forEach(([m,v,d])=>play('sine',f*m,amp*v,d,p));
 play('hiss',1180,.069,.145,p)
}
function sift(p=0){play('hiss',1780+Math.random()*1230,.119,.219,p);play('hiss',570,.083,.16,p,.043);play('sine',332+Math.random()*84,.024,.104,p,.005,.63)}

function toggleSound(){
 enabled=!enabled;
 if(enabled&&prep()){volume.gain.setTargetAtTime(.56,ac.currentTime,.08);setWind();bowl(293.66,0,.093);lastChime=clock}
 else if(ac){volume.gain.setTargetAtTime(.00001,ac.currentTime,.026);setWind()}
 stateOfSound()
}
function soundscape(t){
 if(!enabled||t-lastChime<(G.weather==='rain'?1.6:water()?4.4:11.4))return;
 lastChime=t;let p=rnd(-.8,.8);
 if(water()||G.weather==='rain'){play('sine',rnd(570,970),.027,.45,p,0,1.6);play('hiss',810,.06,.21,p)}
 else if(G.season!==3&&!isNight()){
  play('sine',1530,.012,.37,p,0,1.41);play('sine',2210,.017,.42,p,.21,.78);play('sine',1910,.008,.23,p,.55,.91)
 }else if(inside)bowl(196,p,.034)
}
document.addEventListener('visibilitychange',()=>{if(ac){if(document.hidden)ac.suspend().catch(()=>{});else if(enabled)ac.resume().catch(()=>{})}});
function touch(x,y,t,scale=1){
  for(let f of shoal){if(f.fade==null)f.fade=t}
  scratches.push({x,y,t,scale});if(scratches.length>21)scratches.shift()
 }
 function release(x,y,t,long=true,shift=0){
  const dir=x>W*.49?-1:1;
  // The same shoal recedes with the ground plane once the visitor sits down.
  const depthFactor=inside?mix(.65,.92,clamp((y/H-panY-.53)/.39)):1;
  const length=Math.min(W*(portrait?.076:.055),H*.126)*depthFactor;
  const fish=(delay,size,offset,which)=>{
   let f={x,y,shift,t:t+delay,dir,size,offset,which,phase:r()*T,body:[]};
   for(let i=0;i<(which?780:1150);i++){
    let u=r(),v=(r()-.5)*1.8,tail=u>.798;
    let width=tail?(.034+(u-.798)*.529):(.118*Math.pow(Math.max(.00001,S(pi*u/.88)),.47)*(1.16-.72*u));
    if(tail&&Math.abs(v)<(u-.891)*6.3)continue;
    let z=v*width;
    if(i%8===0&&u>.247&&u<.448){z=(coin(.5)?1:-1)*(.10+(u-.247)*.30)*rnd(.60,1.12);u+=.032}
    if(i%12===0&&u>.55&&u<.69)z*=(1.8+r()*.45);
    f.body.push([u,z,noise(),noise(),rnd(.41,1.47),rnd(.2,.97)])}
   shoal.push(f)};
  fish(.52,length,0,0);
  if(long)fish(1.13,length*.66,length*(inside?.48:.62)*(y>H*(inside?.74+panY:.66)?-1:1),1);
  if(shoal.length>6)shoal.splice(0,shoal.length-6)
 }
 function swimmer(f,t){
  let dt=t-f.t;if(dt<=0||dt>8.45)return;
  let a=ease(dt/1.66)*(1-ease((dt-4.33)/3.66));if(f.fade!=null)a*=1-ease((t-f.fade)/.78);if(a<.002)return;
  let length=f.size/(f.which?.66:1),speed=length*(f.which?.53:.6);
  let d=(dt+.14*S(dt*1.77))*speed,phase=dt*.966+f.which*.71;
  let drift=f.y>H*(inside?.733+panY:.47)?-.085:.085;
  let amplitude=length*(inside?.12:.285),vy=length*drift+f.shift;
  let xc=f.x+f.dir*d,yc=f.y+f.offset+amplitude*(S(phase)-S(f.which*.71))+vy*dt;
  let ang=Math.atan2(amplitude*.966*C(phase)+vy,f.dir*speed*(1+.2478*C(dt*1.77))),beat=dt*4.86+f.phase;
  let dissolve=1-a;
  ctx.save();ctx.translate(xc,yc);ctx.rotate(ang);
  ctx.globalAlpha=a*.45;wash(ctx,-f.size*.04,3,f.size*.53,f.size*.154,0,['#242927bd','#2429277b','#24292700']);
  ctx.fillStyle=isNight()?'#f6deac':'#101719';
  for(let [u,v,ox,oy,rr,alpha] of f.body){
   let z=f.size*((.416-u)+dissolve*ox*.56);
   let q=(v+(.009+.16*u*u*u)*S(beat-5.82*u)+dissolve*oy*.64)*f.size;
   ctx.globalAlpha=a*alpha*.78;let w=rr*Math.pow(f.size/82.5,.65)*.91;
   ctx.fillRect(z,q,w*1.49,w*1.23)
  }
  if(a>.81){
   let eye=f.size*.321,wy=f.size*(.032+.01*S(beat-.55));ctx.globalAlpha=(a-.81)*3.5;
   let dot=f.size*.0095,glint=isNight()?'#364046':'#fffef4';
   oval(ctx,eye,wy,dot,dot,glint);oval(ctx,eye,wy-.064*f.size,dot,dot,glint)
  }
  ctx.globalAlpha=1;ctx.restore()
 }

function scatter(t){
 if(!paused){
  for(let p of scratches){
   let dt=t-p.t,v=1-ease(dt/3.5);if(v<=0||dt<0)continue;
   let amp=10+23*ease(dt/2.3);
   ctx.save();ctx.globalAlpha=v*p.scale*.75;ctx.fillStyle=isNight()?'#f8edd8':'#393b3b';
   for(let n=0;n<89;n++){
    let a=n*9.14+p.t*174,d=S(n*152.4872)*(7+amp),j=n%5;
    let x=p.x+C(a)*d*1.41+dt*S(n*98)*15,y=p.y+S(a)*d*.93-2.22*dt;
    ctx.fillRect(x,y,.78+j*.23,.5+j*.19)
   }
   if(p.scale>.75)for(let j=0;j<3;j++){
    let radius=(dt*51+6-j*9)*K;if(radius<1)continue;
    waveRing(p.x,p.y,radius,radius*(.61-.36*view),v*.76)
   }
   ctx.restore()
  }
 }
 for(let f of shoal)swimmer(f,t)
}
function waveRing(x,y,w,d,a){ctx.save();ctx.globalAlpha=a;ctx.strokeStyle=isNight()||water()?'#f8f2d9':'#504e42';ctx.beginPath();ctx.ellipse(x,y,w,d,0,0,T);ctx.lineWidth=1.18;ctx.stroke();ctx.restore()}
function climate(g,t){
 let night=isNight(),wind=G.weather==='wind',rain=G.weather==='rain',snow=G.weather==='snow';
 let b=.5+.25*S(t*.576+.5)+.25*S(t*.346+2);
 if(!night){
  g.save();g.globalAlpha=(.147+.085*b)*(1-view*.87)*(rain?.37:1);
  let v=wind?2.6:.86;
  g.drawImage(canopy.canvas,26*S(.36*t*v)-29,18*C(.49*t*v)-19,W+58,H+39);g.restore();
  if(!rain){
   wash(g,W*(.53+.15*C(t*.157)),H*.46,W*.24,H*1.46,.51+.063*S(t*.22),['#fffde82a','#fffffa00']);
   wash(g,0,0,W*.52,H*.7,-.71,['#23313e32','#24364100']);
   wash(g,W,H,W*.46,H*.55,0,['#222d3635','#262f3900'])
  }
 }
 g.save();
 if(night){
  if(!water())g.globalAlpha=.88;
  g.fillStyle=water()?'#0c193855':'#06173233';g.fillRect(0,0,W,H);
  for(let o of G.items.filter(o=>o.type==='lamp')){
   let [x,y,f]=at(o),s=f*o.s*objectUnit(o.type);
   wash(g,x,y-86*cam.co*s,81*s,78*s,0,['#ffdea864','#ffb54432','#ffbf4400']);
   wash(g,x,y+10,176*s,49*s,0,['#ffcf8182','#ffb74400'])
  }
 }else{
  let c=rain?'#35495c45':snow?'#ebf4ff52':G.light===2?'#d4793352':G.light===0?'#f6c67a38':G.season===2?'#d5a4491b':G.season===3?'#aecde13a':'#ffffff00';
  g.globalCompositeOperation=rain?'source-over':'multiply';g.fillStyle=c;g.fillRect(0,0,W,H);
  if(G.light===0||G.light===2){
   g.globalCompositeOperation='source-over';
   wash(g,G.light===0?0:W,H*.23,W*.83,H*1.33,0,['#ffe8ab99','#fec67500'])
  }
 }
 g.restore()
}
function elements(g,t){
 let night=isNight(),wind=G.weather==='wind',rain=G.weather==='rain',snow=G.weather==='snow';
 seed=127;
 if(!water()&&G.items.length)for(let i=0;i<(G.season===3?3:G.season===2?38:14);i++){
  let x=choose([.13,.45,.82,.92])+noise()*.073,y=choose([.48,.82,.23])+noise()*.15;
  let [xx,yy,f]=project((x-.5)*W,(y-.5)*Z),k=rnd(6,12.4)*K*f;
  if(G.season===0)oval(g,xx,yy,k*.66,k*.4,'#d89882',r()*T);
  else maple(g,xx,yy,k,r()*T,choose(['#ac3d20','#bb5824','#92502a']))
 }
 seed=244;
 if(!rain&&!snow&&(wind||G.season===2||G.season===0)){
  for(let i=0;i<(wind?24:9);i++){
   let b=(r()+t*rnd(.033,.076)*(wind?2:1))%1,u=r(),x=((u+b*(wind?.77:.22)+S(t*1.6+i)*.013)%1)*W,y=(b*1.1-.05)*H;
   if(G.season===2)maple(g,x,y,(6+r()*7)*K,t*2.4+i,'#ac4727');
   else oval(g,x,y,7*K,2.8*K,G.season===0?'#f4bdb0':'#858543',t*1.4+i)
  }
 }
 if(view>.96&&!rain&&!snow&&!night){
  for(let j=0;j<5;j++){
   let u=(.47+t*.022)%1,x=W*(u*1.32-.16)+j*23*K+panX*W*.3,y=H*(.235+panY)+Math.abs(j-2)*10*K+8*S(t*.77+j*.46),w=(9+2*C(j))*K,d=w*.69*S(t*4+j*.96);
   g.beginPath();g.moveTo(x-w,y-d);g.quadraticCurveTo(x-w*.62,y-d-3,x,y);g.quadraticCurveTo(x+w*.6,y-d-2,x+w,y-d);
   g.strokeStyle='#2c3636cf';g.lineWidth=1.62*K;g.stroke()
  }
 }
 if(night&&!rain&&!snow){
  for(let i=0;i<22;i++){
   let x=W*r()+S(t*.44+i)*25,y=H*(.52+r()*.36)+C(t*.68+i*413)*14;
   g.save();g.globalAlpha=.86*sq(S(t*.68+3.7*i));
   wash(g,x,y,11,11,0,['#ffed8cbd','#e3e64d00']);oval(g,x,y,1.71,1.71,'#fffec7');g.restore()
  }
 }
 if(rain||snow)for(let i=0;i<(rain?218:128);i++){
  let k=r(),u=(t*(rain?.8+.87*k:.048+.117*k)+r())%1,x=(r()*W+(1-u)*(rain?69:132)+S(t*.91+i)*(snow?27:1))%W,y=u*(H+82)-41;
  if(snow){oval(g,x,y,1+k*3.2,1+k*3.1,'#fffef8dc')}
  else{
   g.save();g.globalAlpha=.24+.55*k;line(g,[[x,y],[x-2-k,y+10+k*19]],i%3?'#fffefb':'#49535b',.58+.84*k);g.restore()
  }
 }
 if(rain||water())for(let j=0;j<(rain?33:6);j++){
  let x=r()*W,y=H*(view?.58+r()*.32:r()),dt=(t*rnd(.44,1.14)+r())%1,w=dt*(rain?22:56);
  waveRing(x,y,w,w*(.64-view*.41),.64*(1-dt));if(dt>.28)waveRing(x,y,w*.61,w*(.41-view*.28),.47*(1-dt))
 }
}
function glints(g,t){
 seed=341;let sun=celestial.x+W*panX*.42,j=farEdge();
 for(let i=0;i<210;i++){
  let f=r(),y=mix(j,H,f),x=sun+noise()*(29+141*f)+S(i+1.3*t)*16;
  g.globalAlpha=(1-f*.66)*(.44+.36*S(2.4*t+i*.87));line(g,[[x,y],[x+rnd(3,34),y]],'#fff6ce',rnd(.54,2))
 }
 g.globalAlpha=1
}
function render(t=clock,lite=false){
 ctx.setTransform(R,0,0,R,0,0);
 ctx.drawImage(plane.canvas,0,0,W,H);rippling(t);bending(t);
 ctx.save();ctx.globalAlpha=1-.87*view;ctx.drawImage(texture.canvas,0,0,W,H);ctx.restore();
 if(isNight()&&!water()){
  ctx.save();ctx.globalCompositeOperation='multiply';ctx.fillStyle='#607594';
  ctx.fillRect(0,view?Math.max(0,farEdge()-1):0,W,H);ctx.restore()
 }
 if(view>.98&&water())glints(ctx,t);
 scatter(t);
 ctx.save();ctx.globalAlpha=water()?.6:1;ctx.drawImage(shadows.canvas,0,0,W,H);ctx.restore();
 drawObjects(ctx,lite,t);climate(ctx,t);
 if(G.mode==='mountain'&&view>.8){
  for(let i=0;i<7;i++)wash(ctx,((i*.233+t*.016)%1.6-.3)*W,H*(.675+panY+.075*S(i*4)),W*.43,H*.086,0,['#eceddf7d','#fffef400'])
 }
 elements(ctx,t);
 ctx.drawImage(ink.canvas,0,0,W,H);
 if(view>.78&&G.mode==='garden'){
  ctx.save();ctx.globalAlpha=ease((view-.78)/.22);ctx.drawImage(frameArt.canvas,0,0,W,H);ctx.restore()
 }
 playFade()
}
function rebuild(paper=true){
 camera(view);
 if(view)distant();
 if(paper)rakeBase(inside);
 makeShadow();groundScene();render()
}
let surfaceSize='';
function resize(){
 const b=stage.getBoundingClientRect(),size=[b.width,b.height,devicePixelRatio,G.size].join('/');
 if(!b.width||!b.height||size===surfaceSize)return false;
 surfaceSize=size;portrait=innerWidth<innerHeight&&b.width<b.height*1.2;
 fade=frameCopy=null;
 W=portrait?Math.min(900,1550*b.width/b.height):1500;H=W*b.height/b.width;R=clamp(devicePixelRatio*b.width/W,1.07,1.67);
 measureGarden();
 canvas.width=Math.round(W*R);canvas.height=Math.round(H*R);preparePaper();veranda();rebuild();
 if(selected)showInspector();
 if(tool==='sand'&&bed.size)menu();
 return true
}
let last=0;
function tick(now){
 if(!entering&&!paused&&!document.hidden&&!films.open&&now-last>=41){
  clock+=Math.min(.08,(now-last)/1000);last=now;render();soundscape(clock)
 }
 requestAnimationFrame(tick)
}


// Refract the combed surface itself after the hand lifts. Only the touched patch is sampled.
let fade=null,frameCopy=null;
function rememberFrame(){
 if(paused||motion.matches){fade=frameCopy=null;return}
 frameCopy=layer(canvas.width,canvas.height);frameCopy.drawImage(canvas,0,0)
}
function startFade(ms=815){
 if(frameCopy){fade={c:frameCopy.canvas,t:performance.now(),ms};frameCopy=null}
}
function playFade(){
 if(!fade)return;
 let f=(performance.now()-fade.t)/fade.ms;
 if(f>1||paused||drag){fade=null;return}
 ctx.save();ctx.globalAlpha=1-ease(f);ctx.drawImage(fade.c,0,0,W,H);ctx.restore()
}
function bending(t){
 if(entering||paused||drag||!scratches.length)return;
 let p=scratches.at(-1),dt=t-p.t;if(dt<.01||dt>4.5)return;
 let f=1-view*.53,a=K*ease(dt*5)*(1-ease(dt/4.5)),radius=K*(116+dt*52);
 let x0=Math.max(0,Math.floor((p.x-radius)*R)),y0=Math.max(0,Math.floor((p.y-radius*f)*R)),
 w=Math.min(canvas.width-x0,Math.ceil(radius*2*R)),h=Math.min(canvas.height-y0,Math.ceil(radius*f*2*R));
 if(w<=0||h<=0)return;
 let orig=plane.getImageData(x0,y0,w,h),target=plane.createImageData(w,h),src=new Uint32Array(orig.data.buffer),dst=new Uint32Array(target.data.buffer);
 let amp=new Float32Array(Math.ceil(radius)+3);
 for(let i=0;i<radius;i++)amp[i]=a*S((i-77*dt)*.058)*exp(-sq((i-K*dt*54)/60))*8*R*ease((radius-i)/44);
 for(let j=0;j<h;j++){
  let y=((j+y0)/R-p.y)/f;
  for(let i=0;i<w;i++){
   let x=(i+x0)/R-p.x,d=Math.sqrt(x*x+y*y),u=d<radius?amp[d|0]/(d+.1):0;
   let xx=clamp(Math.round(i+x*u),0,w-1),yy=clamp(Math.round(j+y*u*f),0,h-1);
   dst[j*w+i]=src[yy*w+xx]
  }
 }
 ctx.putImageData(target,x0,y0)
}
function rippling(t){
 if(!water()||entering||drag||paused)return;
 let h=farEdge(),c=plane.canvas;
 ctx.save();ctx.globalAlpha=.58;ctx.resetTransform();
 for(let y=Math.ceil(h*R);y<c.height;y+=3){
  let j=y/R,d=((j-h)/(H-h)),phase=j*.183+S(j*.061);
  let x=(S(phase+1.56*t)*3+C(j*.066-1.28*t)*4+S(j*4.31+.75*t)*1.92)*(d+.29);
  ctx.drawImage(c,0,y,c.width,3,Math.round(x*R),y,c.width,3)
 }
 ctx.restore()
}


const icons={
 sizes:'M1 18l2-7 4-4 4 1 3 6-1 4ZM16 18l1-4 3-1 3 3v2Z',
 positions:'M1 10l2-5 4-1 3 3v3ZM13 20l2-5 4-1 4 4v2Z',
 sound:'M3 10v4 M7.5 6v12 M12 2v20 M16.5 7v10 M21 10v4',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4.3 2.72Q12 12.3 12 14m0 3v.4',
 save:'M5 4q0-1 1-1h12q1 0 1 1v17l-7-4.5L5 21Z',
 full:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
 arrow:'M1 12H27L20 6',
 undo:'M8 5 3 10l5 5M3 10h11q7 0 7 6v3',
 redo:'M16 5l5 5-5 5M21 10H10q-7 0-7 6v3',
 clear:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10l.5 7m3-7-.5 7',
 hand:'M8 13V4.5a1.62 1.62 0 1 1 3.24 0V11 8a1.6 1.6 0 0 1 3.2 0v3-1.8a1.5 1.5 0 0 1 3 0v2.5-1a1.5 1.5 0 0 1 3 0V14q0 7-7 7H12q-3 0-5-2.5l-4-5c-1.2-2.1.5-3.4 2.3-2.4L8 13',
 pause:'M8 5v14M16 5v14',play:'M6 4v16l13-8Z'
};
function icon(k) {
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
 svg.setAttribute('aria-hidden','true');
 svg.setAttribute('viewBox','0 0 '+(k==='arrow'?30:24)+' 24');
 path.setAttribute('d',icons[k]);svg.append(path);return svg
}
function glyph(k){const b=el('b');b.append(icon(k));return b}
function initIcons(){document.querySelectorAll('[data-icon]').forEach(b=>b.replaceChildren(icon(b.dataset.icon)))}
const groups={rock:['石組','triad'],sand:['砂紋','flow'],moss:['苔蘚','mound'],plant:['草木','pine'],prop:['庭物','lamp'],place:['借景','hills'],time:['時令','sun']};
function thumb(c,key){
 c.width=240;c.height=128;let g=c.getContext('2d');g.scale(2,2);seed=134;
 if(!defs[key])return vignette(g,key);
 {
  let old=cam;camera(.38);let a=makeSprite(key,168,0,1.3,false);cam=old;
  let k=Math.min(50/(defs[key][3]*.86+defs[key][2]*.56),89/(2*defs[key][1]+12),tree(key)?.159:.7),yy=32+(defs[key][3]*.84-defs[key][2]*.26)*k*.5;
  wash(g,61,yy+2,Math.max(17,k*defs[key][1]*1.28),5,0,['#3a342883','#362f2000']);placeArt(g,a,60,yy,k)
 }
}
function toolButton(key,label,value=key){
 let b=document.createElement('button');b.className='tool';b.dataset.value=value;
 let c=document.createElement('canvas');thumb(c,key);b.append(c,document.createTextNode(label));return b
}
Object.assign(icons,{
 back:'M20 12H4l7-7M4 12l7 7',close:'M5 5l14 14M19 5 5 19',minus:'M5 12h14',plus:'M5 12h14M12 5v14',
 rotate:'M5 10A8 8 0 1 1 7 18M5 4v6h6',copy:'M8 8h13v13H8zM4 16H3V3h13v1',
 ok:'M4 12l5 5L20 6',leave:'M3 8h5V3m8 0v5h5M3 16h5v5m8 0v-5h5',
 aim:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 2v5m0 10v5M2 12h5m10 0h5',down:'M12 2v13M6 10l6 6 6-6M4 16v5h16v-5'
});
const shelf=$('shelf'),hint=$('hint'),actions=$('actions'),stage=$('stage'),ins=$('inspector'),book=$('book'),tea=$('tea');
const sands={flow:'繞石',wave:'流水',lines:'平行',ring:'漣漪',plain:'素砂'},brushes={five:'五齒',fine:'細耙',wide:'寬耙',circle:'畫圓',erase:'撫平'};
const seasons=['春','夏','秋','冬'],lights=['曉','晝','暮','夜'],weather={calm:'晴',wind:'風',rain:'雨',snow:'雪'};
let hist=[],redo=[],noticeTimer,books=[],memoryOK=true,insIndex=0;
function vignette(g,key){
 seed=71;g.lineJoin=g.lineCap='round';
 if(key in sands||key in brushes){
  if(key==='plain'||key==='erase'){
   wash(g,60,33,48,19,0,['#bab3a4a3','#ddd8cb00']);
   for(let i=0;i<590;i++)oval(g,60+noise()*34,32+noise()*14,rnd(.15,.82),.51,gray(rnd(75,160),.66))
  }else if(key==='ring'||key==='circle'){
   for(let j=1;j<=6;j++){
    let p=[];for(let x=0;x<=100;x++)p.push([60+C(x*T/100)*j*7+noise()*.49,34+S(x*T/100)*j*3.78+noise()*.37]);line(g,p,gray(53,.83),1.52)
   }
  }else{
   let n=key==='five'?5:key==='fine'?3:10;
   for(let j=0;j<n;j++){
    let p=[];for(let x=12;x<110;x+=2){
     let y=33+(j-(n-1)*.5)*37/n;
     if(key==='flow')y+=S(x*.067+j*.137)*5+4*C(x*.087+j*.12)-x*.077+4;
     else if(key!=='lines')y+=S(x*.094)*6;
     p.push([x+noise()*1.4,y+noise()*.39])
    }line(g,p,gray(42,rnd(.6,.91)),rnd(1.11,1.91))
   }
  }
 }else if(key==='sun'||key==='moon'||key==='water'){
  let moon=key==='moon',water=key==='water';
  if(moon){oval(g,60,29,22,22,'#65747a');oval(g,66,26,18,18,'#f6f4eb')}
  else if(!water)disc(g,58,27,18,false);
  for(let i=0;i<(water?17:18);i++){
   let x=60+noise()*27,y=water?34+noise()*14:i<5?32+noise()*3:45+noise()*6;
   line(g,[[x-r()*22,y],[x,y+noise()],[x+r()*27,y-.45]],i<5?'#f4ecde':water?'#456469ac':'#534a3bbb',rnd(.74,2));
  }
  if(water){for(let j=0;j<4;j++){let p=[];for(let i=0;i<90;i++)p.push([60+C(i*T/90)*(13+j*11)+noise()*.55,35+S(i*T/90)*(5+j*5)+noise()*.45]);line(g,p,'#244b51',1.26,true)}oval(g,60,19,2.6,4.5,'#405d6c')}
 }else if(key==='tea'){
  poly(g,[[25,29],[95,29],[86,48],[72,54],[71,58],[49,58],[46,53],[34,48]],'#403a32');oval(g,60,29,35,8,'#999380');oval(g,60,30,31,5,'#686e39');
  for(let i=0;i<210;i++){let d=r(),x=60+noise()*(24-d*9),y=34+18*d;oval(g,x,y,rnd(.4,1.7),rnd(.4,.82),coin(.6)?'#f4e4cd55':'#170e0a9b')}
  for(let i=0;i<13;i++)line(g,[[60+noise()*9,20],[67+noise()*6,13],[59+noise()*5,4]],'#8e7e6928',1)
 }else if(key==='grove'||key==='garden'){
  if(key==='garden'){let old=cam;camera(.84);let a=makeSprite('pine',128,0,1,false);cam=old;placeArt(g,a,57,56,.143);let s=makeSprite('pair',70,0,1,false);placeArt(g,s,75,55,.13)}
  else{for(let i=0;i<5;i++){let x=36+i*13;line(g,[[x,56],[x-7,11]],'#647154',3);for(let k=0;k<8;k++)leaf(g,x+noise()*10,32+noise()*16,rnd(9,21),1.78,noise()*3,'#475139')}}
 }else{
  g.save();g.beginPath();g.rect(3,0,114,56);g.clip();
  if(key==='sea')disc(g,74,25,13);
  ridge(g,120,56,key==='sea'?13:43,3,.52,'#434944',false,[[.48,1,.188],[.16,.53,.16],[.74,.52,.14]]);
  ridge(g,120,55,34,4,.82,'#343b39',false,[[.62,.92,.16],[.33,.46,.165],[.82,.34,.11]]);
  if(key==='temple')pagoda(g,84,50,.23,'#232727');
  if(key==='city')for(let i=0;i<8;i++)g.fillRect(15+i*11,noise()*12+31,10,31);
  g.restore();
 }
}
function el(tag,txt,cls){let e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e}
function btn(title,fn,k='',text=true){
 let b=el('button');b.setAttribute('aria-label',title);b.title=title;
 if(k)b.append(glyph(k));
 if(text)b.append(el('span',title));
 b.onclick=()=>{if(!entering)fn()};return b
}
function toast(txt){
 let e=$('toast');e.textContent=txt;e.classList.add('visible');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>e.classList.remove('visible'),2350)
}
function clone(a){return JSON.parse(JSON.stringify(a))}
function snapshot(){return clone(G)}
function record(b=snapshot()){
 saveSoon();
 hist.push(b);if(hist.length>60)hist.shift();redo=[];updateActions()
}
function resetFocus(){
 pending='';selected=null;ins.hidden=true;tea.hidden=true;canvas.style.cursor=inside?'grab':'crosshair'
}
function clearGarden(){
 record();
 applyState(initial({},G.size));
 toast('已清庭，可按「復原」取回。')
}
function changeSize(id){
 if(!sizeOf(id)||G.size===id)return;
 record();
 applyState({...G,size:id});
}
// Match the original pieces by their initial ids. Copies and added stones stay put.
function studyPair(){
 const example=trial?.current;
 if(!example?.pair)return null;
 const stones=example.pair.map(type=>{
  const id=example.items.findIndex(item=>item[0]===type)+1;
  return G.items.find(o=>o.i===id&&o.type===type)
 });
 return stones.every(Boolean)?stones:null
}
function varyPair(sizing){
 const stones=studyPair();
 if(!stones||inside||tool||drag||activeDrop||entering)return;
 const options=sizing?pairSizes:pairPositions;
 // Derive the next example from the current stones, including after undo or a drag.
 const current=options.findIndex(option=>stones.every((o,i)=>sizing
  ?o.s===option[i]:o.u===option[i][0]&&o.v===option[i][1]));
 const next=options[(current+1)%options.length];
 record();
 stones.forEach((o,i)=>{
  if(sizing)o.s=next[i];
  else [o.u,o.v]=next[i]
 });
 resetFocus();rebuild();instructions()
}
function gardenLinks(){
 const row=el('div',null,'gardenLinks');
 const change=btn('換尺度',()=>chooseGarden({changing:true}));
 if(bed.size)change.title=bed.size.name+' · '+dimensions(bed.size)+' · 換尺度';
 if(trial){
  row.append(btn('換個示範',()=>exampleGallery()),btn('重看原樣',()=>{
   record();applyState(makeExample(trial.current))
  }))
 }else row.append(btn('認識枯山水',()=>orientation()),btn('看示範',()=>exampleGallery()));
 row.append(change);
 hint.prepend(row)
}
function applyState(h){
 fade=null;
 G=clone(h);if(!inside)G.mode='garden';uid=Math.max(uid,...G.items.map(x=>x.i));tool='';brush='five';resetFocus();shoal=[];scratches=[];if(!resize())rebuild();menu();setWind()
}
function undo(next=false){
 if(entering||inside||drag)return;
 let a=next?redo:hist;if(!a.length)return;
 (next?hist:redo).push(snapshot());applyState(a.pop());saveSoon()
}
function message(s){hint.replaceChildren(glyph('hand'),el('span',s))}
// Chrome may suppress the click immediately after a quick rake stroke.
// A single stationary tap on a history button should still undo exactly once.
function historyTap(button){
 let start;
 button.addEventListener('touchstart',e=>{
  start=e.touches.length===1?e.touches[0]:null
 },{passive:true});
 button.addEventListener('touchend',e=>{
  const end=e.changedTouches[0];
  if(!start||e.touches.length||!e.cancelable||start.identifier!==end.identifier)return;
  if(dist(end.clientX-start.clientX,end.clientY-start.clientY)>8)return;
  if(!button.contains(document.elementFromPoint(end.clientX,end.clientY)))return;
  e.preventDefault();
  button.click()
 },{passive:false})
}
function updateActions(){
 actions.replaceChildren();
 if(inside){
  actions.append(btn('回正',()=>{panX=panY=0;camera(1);groundScene();makeShadow();render()},'aim'));
 }else{
  let prev=btn('復原',()=>undo(),'undo'),next=btn('重做',()=>undo(true),'redo');
  prev.disabled=!hist.length;next.disabled=!redo.length;
  if(G.size){historyTap(prev);historyTap(next)}
  actions.append(prev,next,el('i'),btn('清庭',clearGarden,'clear'))
 }
 actions.append(el('i'),btn(paused?'播放動態':'暫停動態',()=>{paused=!paused;last=performance.now();updateActions();toast(paused?'風景已停駐':'風又來了')},paused?'play':'pause',false))
}
function instructions(){
 const pairPlay=$('pairPlay');
 pairPlay.hidden=inside||!!tool||!studyPair();
 if(pending)message('在庭裡點一下，放下「'+defs[pending][0]+'」。');
 else if(selected&&!pairPlay.hidden&&stone(getObj().type))message(defs[getObj().type][0]+' · − 縮小　＋ 放大');
 else if(selected)message(defs[getObj().type][0]+' · 拖曳移位，重疊時輕點切換。');
 else if(tool==='sand')message(brush==='erase'?'在砂上劃過，撫平局部砂紋。':brush==='circle'?'從圓心拖出一圈砂紋。':'直接體驗看看。');
 else if(inside)message('拖曳環顧，輕點'+(water()?'水面':'白砂')+'，靜候片刻。');
 else if(tool==='place')message('選一道風景，從緣側坐看。');
 else if(tool==='time')message('試著換個時辰，或讓庭裡落一場雨。');
 else if(tool)message('拖入庭中，或選好再點一下。');
 else if(!pairPlay.hidden)hint.replaceChildren();
 else if(bed?.size)message(bed.size.name+' · '+(G.items.length?'拖動景物，或在砂上畫一筆。':'選一件景物，或在砂上畫一筆。'));
 else message(G.items.length?'拖動景物，或在砂上畫一筆。':'選一件景物，或在砂上畫一筆。');
 if(!inside&&!tool&&!pending&&!selected)gardenLinks()
}
function back(){tool='';brush='five';resetFocus();menu()}
function group(key){resetFocus();tool=key;menu()}
function choice(art,lbl,fn,on=false){let b=toolButton(art,lbl);b.onclick=()=>{if(!entering)fn()};if(on)b.setAttribute('aria-pressed','true');return b}
function setScene(key,value){
 if(value===G[key])return;
 if(!inside)record();else if(key!=="mode")saveSoon();rememberFrame();G[key]=value;resetFocus();rebuild(false);startFade();setWind();menu()
}
function optionRow(name,keys,labels,on,fn){
 let row=el('div',null,'opts');row.append(el('span',name));
 keys.forEach((key,j)=>{let b=btn(labels[j],()=>fn(key));b.setAttribute('aria-pressed',key===on);row.append(b)});return row
}
function menu(){
 updateActions();instructions();shelf.replaceChildren();shelf.className=tool||'main';shelf.setAttribute('aria-label',inside?'觀庭工具':'造庭工具');
 shelf.classList.toggle('many',catalogs[tool]?.length>5);
 let e=$('enter');
 if(inside)e.replaceChildren(glyph('back'),'造庭');else e.replaceChildren('入庭',glyph('arrow'));
 e.setAttribute('aria-label',inside?'回到造庭':'入庭');
 let row=el('div',null,'row');
 if(tool){let b=btn('返回',back,'back');b.className='back';shelf.append(b)}
 shelf.append(row);
 if(!tool){
  if(inside){
   for(let [k,l] of Object.entries(modes))row.append(choice(k,l,()=>setScene('mode',k),G.mode===k));
   row.append(el('i'));
   for(let k of ['place','time'])row.append(choice(k==='place'?'temple':groups[k][1],groups[k][0],()=>group(k)));
   row.append(choice('tea','阿仍',sit))
  }else for(let [k,[n,a]] of Object.entries(groups))row.append(choice(a,n,()=>group(k)));
 }else if(tool==='time'){
  row.append(optionRow('四季',[0,1,2,3],seasons,G.season,n=>setScene('season',n)),
   optionRow('光影',[0,1,2,3],lights,isNight()?3:G.light,n=>{if(G.mode==='moon'&&n!==3){G.mode='water';G.light=-1}setScene('light',n)}),
   optionRow('天候',Object.keys(weather),Object.values(weather),G.weather,n=>setScene('weather',n)))
 }else if(tool==='place'){
  for(let [k,n] of Object.entries(places))row.append(choice(k,n,()=>{
   if(inside)setScene('place',k);
   else{if(k!==G.place){record();G.place=k}toggleView()}
  },G.place===k))
 }else if(tool==='sand'){
  let opts=el('div',null,'sandopts');row.append(opts);
  opts.append(optionRow('底紋',Object.keys(sands),Object.values(sands),G.sand,k=>{record();G.sand=k;rebuild();menu()}),
   optionRow('手耙',Object.keys(brushes),Object.values(brushes),brush,k=>{brush=k;menu()}));
  let more=el('div',null,'sandopts');row.append(more);
  more.append(optionRow('間距',[.72,1,1.46],['密','中','疏'],G.space,k=>{record();G.space=k;rebuild();menu()}),
   optionRow('方向',bed.turn?[90,32,0]:[0,32,90],['橫','斜','縱'],G.direction,k=>{record();G.direction=k;rebuild();menu()}));
  row.append(btn('清除手跡',()=>{if(G.strokes.length){record();G.strokes=[];rebuild()}},'clear'))
 }else for(let key of catalogs[tool]){
  let b=choice(key,defs[key][0],()=>{
   if(b.suppressClick){b.suppressClick=false;return}
   let off=pending===key;resetFocus();pending=off?'':key;pickStyle();if(pending)canvas.focus({preventScroll:true})
  },pending===key);b.classList.add('sample');
  b.onpointerdown=e=>startDrop(e,key,b);row.append(b)
 }
}
function pickStyle(){shelf.querySelectorAll('.sample').forEach(b=>b.setAttribute('aria-pressed',b.dataset.value===pending));instructions()}
function sit(){
 if(!tea.hidden){tea.hidden=true;return}
 const replies=[
  G.weather==='rain'?'你聽，落在松針上的，和落在砂上的，聲音一樣嗎？'.replace('松針',G.items.some(o=>o.type==='pine')?'松針':'屋簷'):G.weather==='snow'?'方才那一道線，雪也在慢慢地畫。':G.mode==='moon'?'我這杯茶裡，也有一個月亮。':G.mode==='water'?'風過去了，水裡的石頭還在晃。':G.mode==='mountain'?'近處這塊石，遠處那座山。你坐在哪一邊？':G.items.length?'你看，沒擺東西的地方，光也坐下來了。':'空著也好。風進來了。',
 '茶還溫著。這一會兒，我們就坐在這裡。',
 '你再聽聽，最遠的那個聲音。'
 ];
 let end=()=>tea.hidden=true;
 tea.replaceChildren(el('small','阿仍'),el('p',replies[insIndex++%replies.length]),btn('一起坐一會兒',()=>{end();if(!document.body.classList.contains('quiet'))quiet()}),btn('謝謝阿仍',end));
 tea.hidden=false
}


function point(e){
 let b=canvas.getBoundingClientRect();return [(e.clientX-b.left)*W/b.width,(e.clientY-b.top)*H/b.height]
}
function hit(x,y,after=null,prefer=null){
 let objs=G.items.slice().sort((a,b)=>depth(b)-depth(a));
 let first=null,passed=after===null;
 for(let o of objs){
  let [u,v,f]=at(o),k=objectUnit(o.type)*o.s*f,art=sprite(o),a=(x-u)/k+art.x,b=(y-v)/k+art.y;
  if(a<0||b<0||a>=art.w||b>=art.h)continue;
  let s=art.c.width/art.w;
  if(art.c.getContext('2d').getImageData(a*s,b*s,1,1).data[3]<=32)continue;
  if(o.i===prefer||(prefer===null&&passed))return o;
  first??=o;
  if(o.i===after)passed=true
 }
 return first??objs.find(o=>{let [u,v]=at(o);return dist(u-x,v-y)<Math.max(18,20*W/canvas.clientWidth)})
}
function showInspector(){
 let o=getObj();ins.hidden=!o;instructions();if(!o||inside)return;
 let [x,y]=at(o),def=defs[o.type],stageWidth=canvas.clientWidth,stageHeight=canvas.clientHeight;
 function adjust(f){record();f();rebuild();showInspector()}
 let minus=btn('縮小',()=>adjust(()=>o.s=clamp(o.s-.11,.36,1.92)),'minus',false),plus=btn('放大',()=>adjust(()=>o.s=clamp(o.s+.11,.36,1.92)),'plus',false);
 minus.disabled=o.s<=.36;plus.disabled=o.s>=1.92;
 ins.replaceChildren(el('span',def[0]),minus,plus,btn('旋轉十五度',()=>adjust(()=>o.a=(o.a+15)%360),'rotate',false),
 btn('複製',()=>add(o.type,o.u+(o.u>.76?-.135:.135),o.v+.045,o),'copy',false),
 btn('移除',removeObject,'clear',false),btn('完成調整',()=>{resetFocus();instructions()},'ok',false));
 let w=ins.offsetWidth,h=ins.offsetHeight;
 ins.style.left=clamp(x/W*stageWidth-w/2,4,stageWidth-w-4)+'px';
 let ya=(y+def[2]*objectUnit(o.type)*o.s*.76+22)*stageHeight/H;
 const limit=stageHeight-h-7;
 let top=ya<limit?ya:(y-def[3]*o.s*objectUnit(o.type)*.86-25)*stageHeight/H-h;
 if(top+h>stageHeight-60&&ins.offsetLeft+w>stageWidth-60)top=y/H*stageHeight-h-20;
 // Leave the other stone within reach when the inspector spans a phone screen.
 const pair=studyPair();
 if(pair?.includes(o)){
  const other=pair.find(p=>p!==o),[px,py]=at(other);
  const cx=px/W*stageWidth,cy=py/H*stageHeight;
  if(cx>ins.offsetLeft-16&&cx<ins.offsetLeft+w+16&&cy>top-16&&cy<top+h+16){
   const above=(y-def[3]*o.s*objectUnit(o.type)-25)*stageHeight/H-h;
   const below=(py+defs[other.type][2]*other.s*objectUnit(other.type)+25)*stageHeight/H;
   if(above>=5&&above+h<cy-16)top=above;
   else if(below<=limit&&below>=ya)top=below
  }
 }
 ins.style.top=clamp(top,5,Math.max(5,limit))+'px'
}
function removeObject(){if(!getObj()||inside)return;record();G.items=G.items.filter(o=>o.i!==selected);resetFocus();instructions();rebuild()}
function add(type,u,v,old=null){
 if(G.items.length>=32){toast('這一庭最多容納三十二組景物。');return}
 record();let o=piece(type,clamp(u,.035,.965),clamp(v,.045,.95),old?.s??1,old?.a??(bed.turn?270:0));if(old)o.seed=old.seed;
 G.items.push(o);resetFocus();selected=o.i;pickStyle();rebuild();showInspector();sift(u*2-1)
}
let activeDrop=null;
// Prevent a second finger from replacing the shelf or the selected object mid-drag.
document.addEventListener('click',e=>{
 if(drag||activeDrop){e.preventDefault();e.stopPropagation()}
},true);
function startDrop(e,key,b){
 if(entering||inside||drag||activeDrop||!e.isPrimary||e.button!==0)return;
 activeDrop=b;b.suppressClick=false;
 let x=e.clientX,y=e.clientY,ghost=null;b.setPointerCapture(e.pointerId);
 b.onpointermove=ev=>{
  if(ev.pointerId!==e.pointerId)return;
  if(!ghost&&dist(ev.clientX-x,ev.clientY-y)>6){
   ghost=el('canvas',null,'ghost');ghost.width=240;ghost.height=128;ghost.getContext('2d').drawImage(b.firstChild,0,0);document.body.append(ghost)
  }
  if(ghost){ghost.style.left=ev.clientX+'px';ghost.style.top=ev.clientY+'px'}
 };
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=ev=>{
  if(ev.pointerId!==e.pointerId)return;
  activeDrop=null;b.onpointermove=b.onpointerup=b.onpointercancel=b.onlostpointercapture=null;
  if(ghost){ghost.remove();b.suppressClick=true;let [a,c]=point(ev);if(ev.type==='pointerup'&&onSand(a,c))add(key,...hand(a,c))}
 }
}
function start(e){
 if(entering||drag||activeDrop||!e.isPrimary||e.button!==0)return;
 fade=null;canvas.focus({preventScroll:true});let [x,y]=point(e);
 if(!tea.hidden){tea.hidden=true;return}
 canvas.setPointerCapture(e.pointerId);
 // Keep dragging the selected layer, even when a taller object is in front.
 let o=inside||pending?null:hit(x,y,null,selected);
 if(!inside&&!o&&bed.size&&!onSand(x,y)){canvas.releasePointerCapture(e.pointerId);return}
 drag={id:e.pointerId,x,y,lx:x,ly:y,px:panX,py:panY,moved:false,o,before:snapshot(),previous:selected};
 ins.hidden=true;
 if(inside){canvas.style.cursor='grabbing';return}
 if(pending)return;
 if(o){selected=o.i;drag.u=o.u;drag.v=o.v;canvas.style.cursor='grabbing';return}
 selected=null;drag.path={kind:brush,space:G.space,pts:[hand(x,y)]};
 if(!drag.previous){touch(x,y,clock,.44);sift(x/W*2-1)}
}
let queued=0;
function move(e){
 if(entering||!e.isPrimary)return;
 let [x,y]=point(e);
 if(!drag){if(e.pointerType!=='touch')canvas.style.cursor=inside?'grab':pending?'copy':hit(x,y)?'grab':'crosshair';return}
 let d=drag;if(d.id!==e.pointerId)return;
 let dx=x-d.x,dy=y-d.y;
 if(!d.moved&&dist(dx,dy)<4*W/canvas.clientWidth)return;
 d.moved=true;
 if(inside){
  panX=clamp(d.px+dx/W,-.22,.22);panY=clamp(d.py+dy/H,-.11,.115);
  camera(view);
 }else if(d.o){
  const [du,dv]=handDelta(dx,dy);
  d.o.u=clamp(d.u+du,.03,.97);d.o.v=clamp(d.v+dv,.05,.95)
 }else if(d.path){
  if(dist(x-d.lx,y-d.ly)<4)return;
  let p=d.path.pts;p.push(hand(x,y));if(p.length>750)d.path.pts=p.filter((_,j)=>j%2===0);
  if(dist(x-d.lx,y-d.ly)>12||p.length%4===0){
   touch(x,y,clock,.52);if(p.length%8<2)sift(x/W*2-1)
  }
 }
 d.lx=x;d.ly=y;
 if(!queued)queued=requestAnimationFrame(()=>{queued=0;if(d!==drag)return;
  if(inside){makeShadow();groundScene(true)}
  else if(d.o){makeShadow(true)}
  else if(d.path){groundScene();plane.save();plane.translate(W*.5,H*.5);drawRake(plane,d.path);plane.restore()}
  render()
 })
}
function finish(e){
 if(!drag||drag.id!==e.pointerId)return;
 let d=drag;drag=null;let [x,y]=point(e);canvas.style.cursor=inside?'grab':'crosshair';
 if(e.type!=='pointerup'){
  if(d.o)G=d.before;
  selected=d.previous;panX=d.px;panY=d.py;rebuild();showInspector();return
 }
 if(inside){
  if(d.moved){camera(view);makeShadow();groundScene()}
  else if(y>=farEdge()&&y<=H*(G.mode==='garden'?.93:1)) {
   touch(x,y,clock);release(x,y,clock,true);play('sine',498,.062,.86,x/W*2-1,0,1.3)
  }else bowl(220,x/W*2-1,.063);
  render();return
 }
 if(pending){add(pending,...hand(x,y));return}
 if(d.o){
  if(d.moved){record(d.before);rebuild();sift(x/W*2-1)}
  else if(d.previous===d.o.i)selected=hit(d.x,d.y,d.previous)?.i??d.o.i;
  showInspector();return
 }
 if(d.path&&(d.moved||!d.previous&&tool==='sand'&&brush==='circle')){
  record(d.before);G.strokes.push(d.path);if(G.strokes.length>120){G.strokes.shift();toast("這座庭保留最近的一百二十筆。")}rebuild()
 }
 if(!d.previous||d.moved){
  touch(x,y,clock);if(brush!=='erase'){release(x,y,clock,d.moved);play('sine',329.63,.031,1.2,x/W*2-1,.6)}
  if(paused)render()
 }
 instructions()
}
canvas.addEventListener('pointerdown',start);canvas.addEventListener('pointermove',move);
canvas.addEventListener('pointerup',finish);canvas.addEventListener('pointercancel',finish);
canvas.addEventListener('lostpointercapture',finish);
canvas.oncontextmenu=e=>e.preventDefault();
function quiet(){
 document.body.classList.toggle('quiet');let q=document.body.classList.contains('quiet');
 $('full').replaceChildren(glyph(q?'leave':'full'));
 $('full').setAttribute('aria-label',q?'退出全畫面':'全畫面');$('full').title=q?'退出全畫面':'全畫面';
 resetFocus();pickStyle();resize()
}
function toggleView(){
 if(entering||drag)return;fade=null;entering=true;let target=inside?0:1;
 resetFocus();tool='';brush='five';panX=panY=0;shoal=[];scratches=[];
 let old=layer(canvas.width,canvas.height);old.drawImage(canvas,0,0);
 inside=!!target;G.mode='garden';camera(view);if(inside){rakeBase(true);distant()}
 menu();$('enter').disabled=true;
 stage.classList.add('moving');canvas.style.cursor=inside?'grab':'crosshair';
 bowl(target?246.94:196,0,.11);
 let start=0;
 function step(t){
  if(!start)start=t;
  let u=motion.matches||paused?1:clamp((t-start)/1870);
  view=target?ease(u):1-ease(u);
  if(u<1){
   camera(view);makeShadow(true);groundScene(true);render(clock,true);
   if(u<.22){ctx.save();ctx.globalAlpha=1-ease(u/.22);ctx.drawImage(old.canvas,0,0,W,H);ctx.restore()}
   ctx.fillStyle='rgba(250,247,232,'+(.22*S(pi*u))+')';ctx.fillRect(0,0,W,H);
   requestAnimationFrame(step)
  }else{
   if(!paused&&!motion.matches)rememberFrame();
   if(!resize())rebuild();
   startFade(370);entering=false;$('enter').disabled=false;stage.classList.remove('moving');setWind();
   canvas.focus({preventScroll:true})
  }
 }
 requestAnimationFrame(step)
}
function sitKey(e){
 if(book.open||films.open||entering||drag||activeDrop||e.target.tagName==='INPUT')return;
 let k=e.key.toLowerCase(),o=getObj();
 if(k==='escape'){
  if(document.body.classList.contains('quiet'))quiet();
  else if(!tea.hidden)tea.hidden=true;
  else if(selected||pending){resetFocus();pickStyle()}
  else if(tool)back();else if(inside)toggleView();else if(trial)endTrial();return
 }
 if((e.ctrlKey||e.metaKey)&&['z','y'].includes(k)){e.preventDefault();undo(k==='y'||e.shiftKey);return}
 if(e.target!==canvas)return;
 if(k===' '||k==='enter'){
  e.preventDefault();
  if(pending)add(pending,.5,.52);
  else if(!inside&&k==='enter'&&G.items.length){
   let i=G.items.findIndex(x=>x.i===selected);selected=G.items[(i+1)%G.items.length].i;showInspector()
  }else{touch(W*.5,H*.62,clock);release(W*.5,H*.62,clock)}
 }
 if(['delete','backspace'].includes(k)){e.preventDefault();removeObject()}
 if(k.startsWith('arrow')){
  e.preventDefault();let dx=(k==='arrowright')-(k==='arrowleft'),dy=(k==='arrowdown')-(k==='arrowup');
  if(inside){panX=clamp(panX-dx*.043,-.22,.22);panY=clamp(panY-dy*.035,-.11,.115);camera(view);makeShadow();groundScene();render()}
  else if(o){record();o.u=clamp(o.u+(bed.turn?dy:dx)*.013,.03,.97);o.v=clamp(o.v+(bed.turn?-dx:dy)*.019,.04,.96);rebuild();showInspector()}
 }
}


let host;
let draftWarning = false;
function saveSoon() {
  if (trial) return;
  // record() runs immediately before an edit. Save its result, never its undo snapshot.
  queueMicrotask(async () => {
    if (trial) return;
    try {
      const data = snapshot();
      data.mode = 'garden';
      await host.saveDraft(data);
      draftWarning = false;
    } catch {
      if (!draftWarning) toast('草稿未存下，請先下載畫面。');
      draftWarning = true;
    }
  });
}
async function writeBooks(next) {
  try {
    await host.saveAlbum(next);
    books = next;
    memoryOK = host.persistent;
    return true;
  } catch {
    memoryOK = false;
    const note = el('p','留存失敗，請確認瀏覽器有足夠的空間。','sub');
    note.setAttribute('role','alert');
    book.prepend(note);
    return false;
  }
}
function usable(g) {
  return g && (g.size===undefined || !!sizeOf(g.size)) && Array.isArray(g.items) && g.items.length<=32 && g.items.every(o=>
    o && Object.hasOwn(defs,o.type) && [o.u,o.v,o.s,o.a,o.i,o.seed].every(Number.isFinite)
    && o.s>=.35 && o.s<=2 && o.u>=0 && o.u<=1 && o.v>=0 && o.v<=1)
    && Array.isArray(g.strokes) && g.strokes.length<=120 && g.strokes.every(p=>p && p.space>0
      && Array.isArray(p.pts) && p.pts.length>0 && p.pts.every(q=>Array.isArray(q)&&q.length===2&&q.every(Number.isFinite)))
    && [.72,1,1.46].includes(g.space) && [0,32,90].includes(g.direction)
    && Object.hasOwn(sands,g.sand) && Object.hasOwn(modes,g.mode)
    && Object.hasOwn(places,g.place) && Object.hasOwn(weather,g.weather)
    && [0,1,2,3].includes(g.season) && [0,1,2,3].includes(g.light);
}
const chapters = [
 ['沒有水的山水', 0,
  '枯山水（Karesansui）是日本庭園中極具特色的藝術形式。它不依靠池塘與流水，而是運用石頭、白砂、青苔與草木，在有限的空間裡，呈現山川大海的意境。',
  '眼前沒有一滴水，卻可以看見山、海與流動的風景。這正是枯山水迷人的地方。'],
 ['白砂為海，奇石為山', 2,
  '園丁用耙子在砂面劃出直線、波紋與同心圓，讓人聯想到海浪、河流，以及水面泛起的漣漪。',
  '錯落有致的石頭，可以是海上的島嶼，也可以是遠方的山峰。石旁的一抹青苔，則彷彿是一片小小的森林。',
  '同樣是兩顆小石頭，底下多了一道彎彎的砂紋。咦，誰在笑？'],
 ['方寸之間，自有天地', 3,
  '枯山水並沒有固定的大小。',
  '京都龍安寺的石庭，寬約二十五公尺、深約十公尺，以十五顆石頭與大片白砂構成開闊的景色。',
  '大德寺龍源院的東滴壺，則在非常小的空間裡，以五顆石頭呈現豐富的山水意象。',
  '庭院的大小並不決定意境的大小。方寸之間，也能想像廣闊的天地。'],
 ['留白之美', 1,
  '造庭不一定要把每一個角落填滿。',
  '石頭與石頭之間的距離、砂紋的疏密，以及刻意留下的空間，都是庭園的一部分。',
  '從上方俯看，或坐在庭前慢慢欣賞，同一座庭也可能呈現不同的風景。',
  '現在，來擺一座自己的庭吧。']
];
function focusHeading(){
 const title=$('heading');
 title.tabIndex=-1;
 title.focus({preventScroll:true});
 book.scrollTop=0;
}
// Each study has its own undo stack and camera. Only 藏一庭 persists a trial.
let trial=null;
function holdGarden(){
 return {garden:snapshot(),hist,redo,inside,panX,panY}
}
function resumeGarden(state){
 ({hist,redo,inside,panX,panY}=state);
 view=inside?1:0;
 $('toast').classList.remove('visible');
 applyState(state.garden);
 canvas.focus({preventScroll:true})
}
function startTrial(example,page=0,first=false){
 if(entering||drag||activeDrop)return;
 book.close();
 if(!trial)trial={original:holdGarden(),studies:new Map(),page,first};
 else trial.studies.set(trial.current,holdGarden());
 trial.current=example;
 updateEntry();
 resumeGarden(trial.studies.get(example)??{
  garden:makeExample(example),hist:[],redo:[],inside:false,panX:0,panY:0
 })
}
function endTrial(){
 if(entering||drag||activeDrop)return;
 const {original,page,first}=trial;
 trial=null;
 updateEntry();
 resumeGarden(original);
 if(first)orientation(page,true)
}
function updateEntry(){
 const home=$('toRest'),label=home.querySelector('span');
 const back=trial?.first?'回導覽':'回原庭';
 label.textContent=trial?back:home.dataset.label;
 home.title=trial?back:home.dataset.title;
 home.setAttribute('aria-label',home.title);
 home.onclick=trial?endTrial:host.leave;
 const title=trial?trial.current.title:'擺一座庭';
 const open=btn(title,()=>trial?exampleGallery():chooseGarden());
 open.setAttribute('aria-haspopup','dialog');
 document.querySelector('h1').replaceChildren(open)
}
// Keep the gallery and current study underneath the player. Only an explicit
// 「親手試擺」 enters a study. Removing the frame also releases the movie.
const films=$('films');
function watchFilms(page,first,how=false){
 if(films.open)return;
 const frame=el('iframe'),back=btn('返回示範',()=>films.close(),'back');
 frame.title='從一片白砂開始';
 frame.allow='fullscreen; autoplay';
 frame.src='films/index.html';
 frame.onload=()=>{
  if(!films.open||!frame.isConnected)return;
  const start=frame.contentWindow?.startFilms;
  if(!start){back.after(el('p','影片暫時無法開啟。'));return}
  start({
   root:host.filmRoot,examples,how,current:trial?.current,
   leave:()=>films.close(),
   tryGarden:example=>{films.close();startTrial(example,page,first)}
  });
  back.remove();
  frame.focus()
 };
 films.onclose=()=>{if(!films.open)films.replaceChildren()};
 films.replaceChildren(back,frame);
 films.showModal()
}
function exampleGallery(page=0,first=false){
 modal('造庭示範','reading examples');
 if(!trial)entryButtons('examples',page,first);
 if(first)book.firstChild.lastChild.replaceWith(btn('返回',()=>orientation(page,true)));
 const list=el('div',null,'studies');
 for(const example of examples){
  const b=el('button'),img=el('img'),text=el('span'),title=el('span',example.title,'studyTitle');
  img.src=example.image;img.alt='';img.width=640;img.height=525;
  title.prepend(el('small',example.theme));
  text.append(title,el('span',example.copy,'studyCopy'));
  b.append(img,text);
  if(example===trial?.current)b.setAttribute('aria-current','true');
  b.onclick=()=>startTrial(example,page,first);
  list.append(b)
 }
 const intro=el('div',null,'studyIntro');
 intro.append(el('h3','兩顆石頭，三種擺法'));
 if(host.filmRoot)intro.append(btn('靜看',()=>watchFilms(page,first),'play'),btn('看操作',()=>watchFilms(page,first,true)));
 book.append(intro,list,
  el('p','點一座庭試擺，原庭會保留。想留下這一庭，可在「留存」選「藏一庭」。','sub'));
 focusHeading()
}
function entryButtons(active,page,first){
 const head=book.firstChild,nav=el('div',null,'entryButtons');
 nav.setAttribute('role','group');nav.setAttribute('aria-label','閱讀或體驗');
 for(const [key,label] of [['read','認識枯山水'],['examples','看示範'],['create','擺一座庭']]){
  const b=btn(label,()=>{
   if(active===key)return;
   if(key==='read')orientation(page,first);
   else if(key==='examples')exampleGallery(page,first);
   else chooseGarden({first,page})
  });
  if(active===key)b.setAttribute('aria-current','page');
  nav.append(b)
 }
 head.firstChild.className='entryTitle';
 head.firstChild.after(nav)
}

function orientation(page=0,first=false){
 const [title,index,...paragraphs]=chapters[page], scene=presets[index];
 modal('認識枯山水','reading');
 entryButtons('read',page,first);
 const head=book.firstChild;
 if(first)head.lastChild.replaceWith(btn('略過',()=>chooseGarden({page,first})));
 const spread=el('div',null,'spread'), figure=el('figure'), img=el('img');
 img.src=scene.image;
 img.alt=['松與石燈籠隔著白砂相望','楓樹的影子落在砂面上','雨中石組四周的環紋','野點傘與石塔之間的飛石'][index];
 figure.append(img,el('figcaption','擺一座庭　·　'+scene.title));
 const copy=el('div'), h=el('h3',title);
 h.id='chapter';$('heading').setAttribute('aria-describedby',h.id);
 h.prepend(el('small','0'+(page+1)+' / 04'));
 copy.append(h,...paragraphs.map(txt=>el('p',txt)));
 spread.append(figure,copy);
 const controls=el('div',null,'turn');
 if(page)controls.append(btn('上一頁',()=>orientation(page-1,first),'back'));
 else controls.append(first?btn('回到息',host.leave,'back'):btn('操作說明',explain,'back'));
 const last=page===chapters.length-1;
 const next=btn(last?'擺一座庭':'下一頁',()=>{
  if(!last)orientation(page+1,first);
  else chooseGarden({first,page});
 });
 next.append(glyph('arrow'));controls.append(next);
 book.append(spread,controls);
 focusHeading();
}

// Selection is provisional. Changing the footprint keeps all normalized coordinates.
function chooseGarden({changing=false,first=false,page=0,fromArchive=false,size=sizeOf(G.size)??sizeOf('tea')}={}){
 modal(changing?'換尺度':'選擇庭院','choosing');
 if(changing)book.append(el('p','保留原有景物與手跡，只換庭院大小。可在造庭時按「復原」換回。'));
 else{
  entryButtons('create',page,first);
  book.append(el('h3','選擇庭院'))
 }
 let scene=first?presets[0]:null;
 const list=el('div',null,'sizes'), scenes=el('div',null,'presets');
 function select(group,button){
  for(const b of group.children)b.setAttribute('aria-pressed',b===button)
 }
 list.setAttribute('role','group');list.setAttribute('aria-label','庭院尺度');
 for(const s of sizes){
  const b=el('button');
  b.append(el('span',s.name),el('span',dimensions(s),'dimension'),
   el('span',s.width*s.depth+' m²','area'),el('span',s.mood,'mood'));
  b.setAttribute('aria-pressed',s===size);
  b.onclick=()=>{size=s;select(list,b)};
  list.append(b)
 }
 book.append(list,el('p','尺寸為短邊 × 長邊。五種尺度由參參設計，並非日本庭園的傳統分類。','sub'));
 if(!changing){
  scenes.setAttribute('role','group');scenes.setAttribute('aria-label','起始庭景');
  for(const p of [null,...presets]){
   const b=btn(p?.title??'白砂',()=>{scene=p;select(scenes,b)});
   if(p){const img=el('img');img.alt='';img.src=p.image;b.prepend(img)}
   else b.prepend(el('span',null,'emptySand'));
   b.setAttribute('aria-pressed',scene===p);
   scenes.append(b)
  }
  book.append(el('h3','從哪裡開始'),scenes);
  if(!first){
   book.append(btn('保留配置，只換尺度',()=>chooseGarden({changing:true,size})));
   book.append(el('p','開始造庭會替換草稿。想保留原庭，可先到「留存」藏一庭。','sub'))
  }
 }
 const controls=el('div',null,'turn');
 controls.append(btn('返回',()=>{
  if(first)orientation(page,true);
  else if(fromArchive)archive();
  else book.close()
 },'back'),btn(changing?'套用尺度':'開始造庭',()=>{
  book.close();
  if(changing){changeSize(size.id);return}
  if(!first)record();
  inside=false;view=panX=panY=0;
  applyState(initial(scene??{},size.id));
  if(first)saveSoon();
  canvas.focus({preventScroll:true})
 }));
 book.append(controls);focusHeading()
}
function modal(title,style=''){
 book.className=style;book.scrollTop=0;
 let head=el('div',null,'heading'),h=el('h2',title);h.id='heading';head.append(h,btn('關閉',()=>book.close(),'close',false));
 book.replaceChildren(head);if(!book.open)book.showModal()
}
function explain(){
 modal('擺一座庭');
 book.append(trial?btn('換個示範',()=>exampleGallery(),'arrow'):btn('認識枯山水',()=>orientation(),'arrow'));
 for(let [title,txt] of [
  ['移石','從下方拖一件景物入庭，或先選再點想放的位置。輕點景物可調整大小、轉向、複製和移除。景物重疊時，反覆輕點可輪流選取，再拖曳移位。'],
  ['耙砂','在白砂上劃一筆，放開後等一會兒。從「砂紋」換底紋、選手耙，也能撫平一小塊。'],
  ['入庭','選一道借景，或按「入庭」坐下。拖曳環顧，輕點水面。山、水、月都是這座庭。想找阿仍時，點茶碗。'],
  ['鍵盤','聚焦庭面後按 Enter 輪選景物，方向鍵移位或環顧，Delete 移除，空白鍵輕觸庭面。Ctrl / ⌘ ＋ Z 復原，Esc 返回。'],
  ['留存','可換一座庭、收藏自己的配置，或下載眼前的一幅畫。聲音由裝置合成，阿仍在這裡只用預寫的短句。這是一件互動作品，不是正式的禪修。']
 ]){book.append(el('h3',title),el('p',txt))}
}
function download(){
 let a=el('a');a.download='參參・'+(inside?modes[G.mode]:'擺一座庭')+'.png';a.href=canvas.toDataURL('image/png');a.click()
}
function archive(){
 modal('留存');
 let row=el('div',null,'saveRow'),name=el('input');name.placeholder='給這座庭取名';name.maxLength=24;name.setAttribute('aria-label','庭名');
 let base=trial?.current.title??(seasons[G.season]+'日・'+places[G.place]);
 row.append(name,btn('藏一庭',async()=>{
  const scale=Math.min(244/canvas.width,244/canvas.height);
  const mini=layer(canvas.width*scale,canvas.height*scale);
  mini.drawImage(canvas,0,0,mini.canvas.width,mini.canvas.height);
  const next=books.slice();next.unshift({title:name.value.trim()||base,pic:mini.canvas.toDataURL('image/jpeg',.8),garden:snapshot(),inside,panX,panY});
  if(await writeBooks(next)){archive();if(memoryOK)book.querySelector('h2').textContent='已留存'}
 },'save'));book.append(row,btn('下載此刻的畫面 PNG',download,'down'));
 const note=trial?'試擺不會改動原庭。按「藏一庭」另存到庭帖，離開示範後可再打開。':'草稿自動保存在這台裝置。按「藏一庭」另存一份。可在山房匯出或清除資料。';
 book.append(el('p',memoryOK?note:'瀏覽器無法儲存，目前只留到關閉分頁。可另存畫面。','sub'));
 if(trial)return;
 let starts=el('div',null,'presets');
 presets.forEach(preset=>{
  let img=el('img');img.alt='';img.src=preset.image;let b=btn(preset.title,()=>{record();book.close();inside=false;view=0;panX=panY=0;applyState(initial(preset,G.size))});b.prepend(img);starts.append(b)
 });
 const current=sizeOf(G.size);
 const more=el('div',null,'newGarden');
 more.append(btn('另起一庭',()=>chooseGarden({fromArchive:true}),'arrow'),el('span',current?current.name+'　'+dimensions(current):'選擇庭院尺度','sub'));
 book.append(more,el('h3',current?'更換庭景・保留尺度':'換一座庭'),starts);
 if(host.hasClassic)book.append(btn('查看原版庭園與舊存檔',host.classic,'back'));
 if(books.length)book.append(el('h3','庭帖'));
 for(let [i,entry] of books.entries()){
  let row=el('div',null,'saved'),img=el('img');img.src=entry.pic;img.alt='';
  let b=btn(entry.title,()=>{
   book.close();record();inside=entry.inside;view=inside?1:0;panX=entry.panX||0;panY=entry.panY||0;applyState(entry.garden)
  });b.prepend(img);
  let remove=btn('刪除這一庭',()=>{
   remove.replaceWith(btn('確定刪除',async()=>{if(await writeBooks(books.filter((_,j)=>j!==i)))archive()}),btn('取消',archive))
  },'clear',false);row.append(b,remove);book.append(row)
 }
}
book.onclick=e=>{if(e.target===book&&!(e.clientX>=book.getBoundingClientRect().left&&e.clientX<=book.getBoundingClientRect().right&&e.clientY>=book.getBoundingClientRect().top&&e.clientY<=book.getBoundingClientRect().bottom))book.close()};
$('help').onclick=explain;$('keep').onclick=()=>{if(!entering)archive()};$('sound').onclick=toggleSound;
$('enter').onclick=toggleView;$('full').onclick=()=>{if(!entering)quiet()};
document.addEventListener('keydown',sitKey);
// A different tool shelf changes the stage without a window resize. Finish a
// gesture in its original coordinate system before recalculating the camera.
let resizeTimer;
function fitStage(){
 clearTimeout(resizeTimer);
 resizeTimer=setTimeout(()=>{
  if(entering)return; // toggleView fits the stage at the end of the transition.
  if(drag||activeDrop){fitStage();return}
  resize()
 },80)
}
window.startGarden = function startGarden(options) {
  host = options;
  const home=$('toRest');
  home.dataset.label=home.querySelector('span').textContent;
  home.dataset.title=home.title;
  memoryOK = host.persistent;
  books = options.album.filter(b => b && typeof b.title==='string' && typeof b.pic==='string'
    && b.pic.startsWith('data:image/jpeg;base64,') && usable(b.garden));
  if (usable(host.draft)) {
    G = clone(host.draft);
    uid = Math.max(uid,...G.items.map(o=>o.i));
  }
  updateEntry();
  $('pairPlay').append(btn('換大小',()=>varyPair(true),'sizes'),btn('換位置',()=>varyPair(false),'positions'),
    el('span','拖動移位，點石調大小。'));
  initIcons();
  resize();
  menu();
  const first=host.draft==null&&!host.hasClassic&&!options.album.length;
  if(host.watchFilms){exampleGallery(0,first);watchFilms(0,first)}
  else if(first)orientation(0,true);
  window.addEventListener('resize',fitStage);
  if(window.ResizeObserver)new ResizeObserver(fitStage).observe(stage);
  if (!memoryOK) toast('瀏覽器未開放儲存，草稿只留在此分頁。');
  else if (host.draft && !usable(host.draft)) toast('草稿無法讀取，先開啟松風。');
  requestAnimationFrame(tick);
};
if (window === window.parent) {
  location.replace(location.pathname.split('/src/')[0] + '/#/my-garden');
}
window.addEventListener('pagehide', () => {
  if (ac?.state==='running') ac.suspend().catch(()=>{});
});

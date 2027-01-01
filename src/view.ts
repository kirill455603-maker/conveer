import {Application,Sprite,Texture} from 'pixi.js-legacy'
import {canvas,line,oval,pine,rock,building,goods,rect} from './art'
import {recipes,ship} from './config'
import {status,type Game} from './sim'
export const XY=(p:number,n:number)=>[(Math.floor(p/10)-p%10)*60,(Math.floor(p/10)+p%10-n+1)*37]
function terrain(n:number,blocks:number[],skin:number){
 const w=n*60,h=n*37
 const c=canvas(2*w+260,h*2+340,n>6?1.5:2);c.translate(w+130,h+170)
 let seed=777
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 function diamond(x:number,y:number,a:number,d:number,f:string,r:number){
 c.beginPath();c.moveTo(x-a/2,y-d/2)
 for(const [u,v,U,V] of [[0,-d,a,0],[a,0,0,d],[0,d,-a,0],[-a,0,0,-d]])c.arcTo(x+u,y+v,x+U,y+V,r)
 c.closePath();c.fillStyle=f;c.fill()
 }
 for(const [dy,extra,col] of [[57,75,'#03aacc64'],[48,67,'#99fff5'],[46,60,'#4e6378'],[39,60,'#8e624e'],[28,60,'#be8151'],[19,60,'#e1a555'],[13,60,'#3b9854'],[8,60,'#71c734'],[0,60,skin?'#ffcd77':'#a7e74e']] as const)
 diamond(0,dy,w+extra,h+extra*.617,col,26)
 for(let i=0;i<200;i++){
 const x=(rand()-.5)*(w+42),y=h+17-Math.abs(x)*.617
 oval(c,x,y+rand()*12,rand()*4+1,2,'#80321848')
 }
 for(let i=0;i<500;i++){
 const x=rand()*2*w-w,y=(h+rand()*28-Math.abs(x)*.617)*(rand()>.5?1:-1)
 oval(c,x,y,rand()*4+1,2,rand()>.5?'#fffda592':'#589c344d')
 }
 for(const side of [-1,1])for(let i=0;i<=n;i++){
 const x=side*(i*60+8),y=-h+Math.abs(x)*.617-14
 if(i===2||i===n-1)rock(c,x,y,.87)
 else {pine(c,x,y,rand()*.65+.64,i%2);pine(c,x+side*22,y+12,.53,2)}
 }
 diamond(0,2,w+5,h+4,'#649f53',10)
 for(let x=0;x<n;x++)for(let y=0;y<n;y++){
 const [u,v]=XY(x*10+y,n)
 diamond(u,v+3,60,37,'#78ae67',6)
 diamond(u,v-1,59,36,'#efffac',5)
 diamond(u,v+1,59,35,skin?'#ffe9b7':(x+y)%2?'#c3ee88':'#b8e77f',5)
 if(rand()>.42)for(let j=0;j<3;j++)oval(c,u+17+rand()*12,v+rand()*9,3,1.55,'#549f4038')
 if(blocks.includes(x*10+y))rock(c,u,v,1.56)
 }
 for(const side of [-1,1])for(let i=0;i<=n;i++){
 const x=side*(i*60+14),y=h-Math.abs(x)*.617+18
 if(i===1||i===n-1){pine(c,x,y,.63,1);pine(c,x+side*22,y-8,.44,2)}
 else if(i===3)rock(c,x,y,.72)
 else for(let j=0;j<4;j++){const u=x+rand()*26-13,v=y-(u-x)*.617*side+rand()*12-6;oval(c,u,v,6,4,'#5cae34');oval(c,u,v-3,5,4,j%2?'#ff9053':'#ffffee');oval(c,u,v-4,2,2,'#ffd12b')}
 }
 return c.canvas
}
function belt(path:number[],n:number){
 const pts=path.map(p=>XY(p,n)),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1])
 const x=Math.min(...xs)-26,y=Math.min(...ys)-26,w=Math.max(...xs)-x+26,h=Math.max(...ys)-y+26
 const c=canvas(w,h,1.5);c.translate(-x,-y)
 for(const [dy,col,width] of [[6,'#283854',46],[1,'#667698',44],[-1,'#d7e3ed',40],[-2,'#2a3950',33]] as const)line(c,pts.flatMap(([a,b])=>[a,b+dy]),col,width)
 for(let i=1;i<pts.length;i++){
 const [a,b]=pts[i-1],[u,v]=pts[i];c.save();c.translate(a,b-2);c.rotate(Math.atan2(v-b,u-a))
 for(let j=0;j<5;j++)rect(c,j*14,-14,12,28,2,'#516481')
 c.restore()
 }
 return {x:x+w/2,y:y+h/2,w,h,img:c.canvas}
}
export function interp(path:number[],d:number,n:number){
 const i=Math.min(Math.floor(d),path.length-2),[x,y]=XY(path[i],n),[u,v]=XY(path[i+1],n)
 return [x+(u-x)*(d-i),y+(v-y)*(d-i),Math.atan2(v-y,u-x)]
}
export class View{
 app=new Application({resizeTo:window,autoStart:false,antialias:true,backgroundAlpha:0,resolution:Math.min(devicePixelRatio,2),autoDensity:true})
 el=this.app.view as HTMLCanvasElement
 pool:Sprite[]=[]
 count=0
 cache=new Map<string,Texture>()
 zoom=1;dx=0;dy=0;s=1;x=0;y=0;time=0;skin=0
 preview:number[]=[];focus=-1
 constructor(){document.querySelector('main')!.append(this.el)}
 tex(key:string,draw:()=>HTMLCanvasElement){
 if(!this.cache.has(key))this.cache.set(key,Texture.from(draw()))
 return this.cache.get(key)!
 }
 put(t:Texture,x:number,y:number,w:number,h:number,angle=0,alpha=1){
 let sp=this.pool[this.count++]
 if(!sp){sp=new Sprite(t);sp.anchor.set(.5);this.pool.push(sp);this.app.stage.addChild(sp)}
 sp.texture=t;sp.position.set(x,y);sp.width=w;sp.height=h;sp.rotation=angle;sp.alpha=alpha;sp.visible=true
 }
 reset(){this.zoom=1;this.dx=this.dy=0;this.focus=-1;this.preview=[];this.time=0;this.clear()}
 clear(){for(const [k,v] of this.cache)if(k.startsWith('@')){v.destroy(true);this.cache.delete(k)}this.paths.clear()}
 paths=new Map<string,ReturnType<typeof belt>>()
 screen(p:number,n:number){const [x,y]=XY(p,n);return [this.x+x*this.s,this.y+y*this.s]}
 hit(g:Game,x:number,y:number,precise=false){
 const n=g.l.n,a=(x-this.x)/this.s,b=(y-this.y)/this.s
 if(!precise)for(const m of [...g.nodes].sort((a,b)=>XY(b.pos,n)[1]-XY(a.pos,n)[1])){
 const [u,v]=XY(m.pos,n)
 if(Math.hypot((a-u)/53,(b-v+32)/66)<1)return m.pos
 }
 const X=Math.round((a/60+b/37+n-1)/2),Y=Math.round((-a/60+b/37+n-1)/2)
 return X>=0&&X<n&&Y>=0&&Y<n?X*10+Y:-1
 }
 render(g:Game,delta:number,tutorial:boolean){
 this.count=0;this.time+=delta
 const t=this.time,n=g.l.n,W=innerWidth,H=innerHeight,w=120*n+260,h=74*n+340
 this.s=Math.min(W/(120*n+68),(H-Math.min(240,H*.26))/(74*n+155))*this.zoom
 this.dx=Math.min(W*.75,Math.max(-W*.75,this.dx));this.dy=Math.min(H*.55,Math.max(-H*.55,this.dy))
 this.x=W/2+this.dx;this.y=H*.507+this.dy
 this.app.stage.position.set(this.x,this.y);this.app.stage.scale.set(this.s)
 this.put(this.tex('@ground',()=>terrain(n,g.l.blocks,this.skin)),0,0,w,h)
 const arrow=this.tex('arrow',()=>{const c=canvas(32,32);line(c,[11,6,21,16,11,26],'#f4fcff',6);return c.canvas})
 const dot=this.tex('dot',()=>{const c=canvas(24,24);oval(c,12,12,12,12,'white');return c.canvas})
 const glow=this.tex('glow',()=>{const c=canvas(120,74);line(c,[4,37,60,3,116,37,60,71,4,37],'#ffffe0',6);return c.canvas})
 for(const {path,speed} of g.belts){
 const key='@'+path.join()
 if(!this.paths.has(key))this.paths.set(key,belt(path,n))
 const b=this.paths.get(key)!
 this.put(this.tex(key,()=>b.img),b.x,b.y,b.w,b.h)
 for(let i=(g.elapsed*speed*g.speed*1.7)%1;i<path.length-1;i++){
 const [x,y,a]=interp(path,i,n);this.put(arrow,x,y-2,20,20,a,.78)
 }
 }
 const nodes=g.nodes.map(m=>({m,xy:XY(m.pos,n)})).sort((a,b)=>a.xy[1]-b.xy[1])
 for(const {m,xy:[x,y]} of nodes){
 const k=recipes[m.id].kind
 const scale=(n===5?1.07:.83)*Math.min(1,.4+t*3)
 if(this.focus===m.pos)this.put(glow,x,y,154,96)
 this.put(this.tex('b'+m.id+'r'+m.rank,()=>building(m.id,m.rank)),x,y-46*scale,164*scale,184*scale)
 if([1,2,6].includes(k)&&!m.off)for(let i=0;i<4;i++){const f=(t*.5+i*.25)%1;this.put(dot,x+24*scale+22*f,y-98*scale-49*f,14+23*f,13+17*f,0,(1-f)*.8)}
 if(k===4)this.put(this.tex('press',()=>{const c=canvas(58,18);rect(c,2,2,54,14,4,'#ffb229','#26395a',3);return c.canvas}),x,y+(-74+Math.sin(m.timer*4)*10)*scale,52*scale,15*scale)
 if(k===9||k===5)this.put(this.tex('arm',()=>{const c=canvas(46,12);rect(c,2,2,42,8,4,'orange','#26395a',3);return c.canvas}),x-28*scale,y-81*scale,40*scale,11*scale,Math.sin(m.timer*4))
 if([1,3,5,7,8,9].includes(k))this.put(this.tex('gear',()=>{const c=canvas(48,48);c.translate(24,24);for(let i=0;i<8;i++){c.rotate(Math.PI/4);rect(c,-4,-23,8,13,2,'#283755')}oval(c,0,0,18,18,'#283755');oval(c,0,0,12,12,'#c7eaf6');oval(c,0,0,6,6,'#384969');return c.canvas}),x+21*scale,y-30*scale,33*scale,33*scale,m.off?0:t*2)
 if(m.made&&m.timer>0&&m.timer<.52)for(let i=0;i<5;i++)this.put(dot,x+Math.sin(i*7.7)*m.timer*84,y-50-m.timer*(90+i*18),6,6,0,1-m.timer*1.9)
 }
 for(const e of g.belts)for(const it of e.items){
 const [x,y]=interp(e.path,it.d,n)
 this.put(this.tex('p'+it.id,()=>goods(it.id)),x,y-19,50,50)
 }
 for(const {m,xy:[x,y]} of nodes){
 const state=status(g,m),lack=recipes[m.id].needs.find(i=>!m.input.includes(i))
 if(state&&g.started){
 this.put(this.tex('s'+state,()=>{const c=canvas(134,36);rect(c,1,1,132,34,14,state==='Затор'?'#d23632':'#26466b');c.fillStyle='white';c.font='900 20px Nunito,sans-serif';c.textAlign='center';c.fillText(state,67,25);return c.canvas}),x,y-118,112,31)
 }else if(!tutorial&&m.id!==ship&&m.id<32){
 const item=lack??m.id
 this.put(this.tex('badge'+item+(lack!=null),()=>{const c=canvas(72,52);rect(c,2,2,68,48,20,'#fff9e2','#26395a',4);c.drawImage(goods(item),22,4,43,43);line(c,lack!=null?[16,18,10,26,16,34]:[10,18,17,26,10,34],lack!=null?'#e57a19':'#139865',5);return c.canvas}),x,y-110,68,49)
 }
 }
 const path=this.preview.length?this.preview:tutorial?[2,42]:[]
 if(path.length>1){
 const len=tutorial&&!this.preview.length?4:path.length-1
 for(let i=.72;i<len-.46;i+=.28){
 const [x,y]=interp(path,i/len*(path.length-1),n)
 this.put(dot,x,y-5,12,12)
 }
 const [x,y,a]=interp(path,1-.56/len,n)
 this.put(arrow,x,y-4,44,44,a)
 }
 for(let i=this.count;i<this.pool.length;i++)this.pool[i].visible=false
 this.app.render()
 }
}

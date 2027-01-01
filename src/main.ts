import './style.css'
import {Pause,Undo2,Hammer,Trash2,Hand,Move,RotateCcw,House,Coins,Pointer,Lightbulb,Settings} from 'lucide'
import {balance as b,levels,products,recipes,machines,ship} from './config'
import {at,connect,done,failed,start,tick,used,type Game} from './sim'
import {View} from './view'
import {controls} from './input'
import {btn,big,icon,img,meter,panel,stars,toast,ui} from './ui'
import {fx,audioState} from './audio'
const v=new View()
let idx=0,g=start(levels[0]),tool='belt',modal='',speed=1,selected=0
const undo:Game[]=[]
function begin(i:number){
 idx=i;g=start(levels[i]);tool='belt';modal='';speed=1;undo.length=0;v.reset();draw()
}
const intro=()=>idx===0&&!g.started
function hud(){
 const o=Object.entries(g.l.orders),goal=o.map(([key,count])=>{
 const id=+key,value=g.sent[id]||0
 return img(id)+'<div><div class="row"><span>'+products[id]+'</span><b>'+value+' / '+count+'</b></div>'+meter(value/count)+'</div>'
 }).join('')
 const info=[g.l.limit?Math.ceil(g.l.limit-g.elapsed)+' с':'',g.l.budget?'Ленты '+used(g)+' / '+g.l.budget:'',g.l.rate?'Темп '+g.recent.length+' / '+g.l.rate+' за 10 с':''].filter(Boolean).join(' · ')
 return '<div class="top"><div class="row">'+btn('pause',icon(Pause),'square','Пауза')+'<div class="level">Уровень '+(idx+1)+stars(0)+'</div>'+btn('speed','×'+speed,'square','Скорость')+'</div><div class="goal">'+goal+'</div>'+(info?'<div class="info">'+info+'</div>':'')+'</div>'
}
function draw(){
 const tools=[['belt','Лента','<img src="/belt.svg" alt="">'],['move','Перенос',icon(Move)],['remove','Удалить',icon(Trash2)],['undo','Отмена',icon(Undo2)]]
 const hint=intro()?'Соедини шахту и склад':tool==='move'?'Перетащи станок на свободное место':tool==='remove'?'Коснись ленты для удаления':!g.started?'Соедини станки по цепочке':''
 ui.innerHTML=hud()+'<div class="bottom"><div class="dock">'+tools.map(([a,l,i])=>btn(a,i+l,a===tool?'selected':a==='remove'?'danger':'')).join('')+'</div></div>'+(hint?'<div class="hint">'+icon(Pointer)+hint+'</div>':'')+(intro()?'<img id="hand" src="/hand.svg" alt="">':'')+modal
}
function show(m=''){modal=m;draw()}
function pause(){
 show(panel(g.l.title,big('close','Продолжить')+btn('restart',icon(RotateCcw)+' Сначала','wide')+btn('hint',icon(Lightbulb)+' Подсказка','wide gold')+btn('home',icon(House)+' Меню','wide')))
}
function machine(p:number){
 selected=p;const m=at(g,p)!,r=recipes[m.id]
 show(panel(machines[r.kind],m.id===ship?'Отправляет готовый товар заказчику':(r.needs.length?r.needs.map(img).join(' + ')+' → ':'')+(m.id<32?img(m.id)+products[m.id]:'')+'<p>Вход '+m.input.length+' · Выход '+m.out.length+'</p>'+btn('off',m.off?'Включить':'Остановить','wide')+btn('unlink','Убрать ленты','wide danger')))
}
function snapshot(){undo.push(structuredClone(g));if(undo.length>24)undo.shift()}
function unlink(p:number){g.belts=g.belts.filter(e=>!e.path.includes(p))}
controls(v,()=>({g,tool,paused:!!modal}),(a,z,drag)=>{
 fx()
 const n=at(g,a)
 if(tool==='remove'){
 const e=g.belts.find(e=>e.path.includes(a))
 if(!e)return toast('Выбери участок ленты')
 snapshot();g.belts.splice(g.belts.indexOf(e),1)
 }else if(drag&&tool==='move'&&n){
 if(z<0||at(g,z)||g.l.blocks.includes(z)||g.belts.some(e=>e.path.includes(z)))return toast('Нужна свободная клетка')
 snapshot();unlink(a);n.pos=z;fx('place')
 }else if(n&&drag&&a!==z){
 snapshot()
 if(!connect(g,a,z)){undo.pop();return toast('Проверь вход, путь и лимит лент')}
 fx('link')
 }else if(n)return machine(a)
 else return
 v.clear();draw()
})
ui.onclick=e=>{
 const act=(e.target as HTMLElement).closest('button')?.dataset.act;if(!act)return
 fx()
 switch(act){
 case 'close':show();break
 case 'pause':pause();break
 case 'speed':speed=speed%3+1;draw();break
 case 'restart':begin(idx);break
 case 'next':begin((idx+1)%levels.length);break
 case 'undo':if(!undo.length)return toast('Нет действий для отмены');g=undo.pop()!;v.clear();draw();break
 case 'off':{const m=at(g,selected)!;snapshot();m.off=!m.off;show();break}
 case 'unlink':snapshot();unlink(selected);v.clear();show();break
 case 'hint':show();toast(g.nodes.map(n=>machines[recipes[n.id].kind]).join(' → '));break
 case 'home':show(panel('Фабрика хаоса',big('close','Играть')));break
 default:tool=act;draw()
 }
}
let last=performance.now(),acc=0,stamp=''
function loop(now:number){
 requestAnimationFrame(loop)
 const dt=Math.min(.16,(now-last)/1000);last=now
 if(document.hidden||modal)return
 acc+=dt*speed
 const old=g.total
 while(acc>=b.step){
 acc-=b.step;tick(g)
 if(done(g)||failed(g)){
 const win=done(g);fx(win?'win':'alarm')
 show(panel(win?'Заказ выполнен!':'Время вышло',win?stars(3)+'<p>'+icon(Coins)+' +100</p>'+big('next','Следующий уровень'):'<p>Сократи путь от шахты до склада</p>'+big('restart','Ещё раз'),''))
 return
 }
 }
 if(g.total>old)fx('goods')
 const key=[g.total,Math.floor(g.elapsed),g.recent.length].join()
 if(stamp!==key){stamp=key;ui.querySelector('.top')!.outerHTML=hud()}
 v.render(g,dt*speed,intro())
 const hand=document.getElementById('hand')
 if(hand){
 const [x,y]=v.screen(2,5),f=Math.min(1,(v.time%2.1)/1.57)
 hand.style.left=x+(52+142*f)*v.s-10+'px';hand.style.top=y+(32+88*f)*v.s-9+'px'
 hand.style.opacity=String(Math.min(1,(2.1-v.time%2.1)*4))
 }
}
document.onvisibilitychange=()=>audioState(!document.hidden)
draw();requestAnimationFrame(loop)

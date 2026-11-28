(()=>{'use strict';
const canvas=document.querySelector('#game'),ctx=canvas.getContext('2d'),$=id=>document.getElementById(id);
ctx.imageSmoothingEnabled=false;
const W=canvas.width,H=canvas.height;
const stageNames=['CASA INFESTADA','PRÉDIO / TERRAÇO','PRAÇA — RESGATE','IGREJA ABANDONADA','GALPÃO DE SUPRIMENTOS','CORRIDA ATÉ A COSTA','PRAIA — ÚLTIMA FUGA'];
const weapons=[
{name:'PISTOLA',damage:34,rate:330,ammo:24,range:270,color:'#c6b9a0'},
{name:'FUZIL',damage:24,rate:145,ammo:90,range:510,color:'#6c7c6d'},
{name:'SNIPER',damage:105,rate:780,ammo:8,range:900,color:'#8a9ba5'},
{name:'FACA',damage:45,rate:360,ammo:0,range:52,color:'#d6dce0'},
{name:'MACHADO',damage:78,rate:570,ammo:0,range:58,color:'#a5aeb3'}];
const palette=['#17201d','#34463a','#687b58','#c6b69a','#3d2926','#a94d3b','#e2c5a0','#111815'];
// 16x16 original pixel sprites: hero, civilian and three infected types.
const sprites={
hero:['0000000000000000','0000000660000000','0000006666000000','0000066666600000','0000044444400000','0000333333330000','0000333333330000','0000333333330000','0000033333300000','0000777777770000','0000777777770000','0000770077000000','0000770077000000','0000770077000000','0000880088000000','0000000000000000'],
woman:['0000000000000000','0000000660000000','0000006666000000','0000066666600000','0000044444400000','0000055555500000','0000555555550000','0000555555550000','0000055555000000','0000777777770000','0000777777770000','0000770077000000','0000770077000000','0000770077000000','0000880088000000','0000000000000000'],
zombie1:['0000000000000000','0000000bbb000000','000000bbbbb00000','00000bbbbbbb0000','00000bbaabb b0000'.replace(/ /g,''),'0000033333330000','0000333333333000','0000333333333000','0000033333300000','0000777777770000','0000777777770000','0000770077000000','0000770077000000','0000770077000000','0000880088000000','0000000000000000'],
zombie2:['0000000000000000','0000000ccc000000','000000ccccc00000','00000ccccccc0000','00000cc9cc9cc000','0000055555550000','0000555555555000','0000555555555000','0000055555500000','0000a7777777a000','0000a7777777a000','0000a7007700a000','0000a7007700a000','0000a7007700a000','0000aa00aa000000','0000000000000000'],
zombie3:['0000000000000000','000000bbbbbb0000','00000bbbbbbbb000','00000bb9bb9bb000','00000bbbbbbbb000','0000033333330000','0000333333333000','0000333333333000','0000333333333000','0000999999999000','0000999999999000','0000990099000000','0000990099000000','0000990099000000','0000880088000000','0000000000000000']
};
const colors={'0':null,'1':'#101613','2':'#2b3a30','3':'#596d4d','4':'#d7b18a','5':'#9f4939','6':'#3b2824','7':'#8b9c78','8':'#b7c1c5','9':'#d2b85d','a':'#8baf55','b':'#8caa78','c':'#a4b7a0'};
let running=false,stage=0,hp=100,weapon=0,ammo=[24,90,8,0,0],rescued=false,player,zombies=[],items=[],ally=null,exit,keys={},bullets=[],lastShot=0,aim=false,dir={x:1,y:0},time=0,objective='',kills=0,stageKills=0;
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function makeZombie(i){let edge=Math.floor(rand(0,4)),x=edge===0?24:edge===1?W-24:rand(24,W-24),y=edge===2?24:edge===3?H-24:rand(24,H-24);return{x,y,r:13,hp:stage>=4?90:60,speed:rand(27,44)+stage*4,attack:0,type:i%3,flash:0};}
function spawnItems(){items=[];for(let i=0;i<8;i++)items.push({x:rand(70,W-70),y:rand(70,H-70),type:i%4===0?'med':i%4===1?'ammo':i%4===2?'weapon':'food',gone:false});}
function beginStage(){player={x:stage===0?70:90,y:H/2,r:12,speed:190};zombies=[];bullets=[];stageKills=0;let n=6+stage*4;for(let i=0;i<n;i++)zombies.push(makeZombie(i));spawnItems();exit={x:W-64,y:H/2,r:27};if(stage>=2&&!rescued){ally={x:W*.52,y:H*.52,hp:100};objective='Localize a sobrevivente e aperte E para resgatá-la.';}else{ally=rescued?{x:player.x-26,y:player.y+18,hp:100,following:true}:null;objective=stage===6?'Proteja a sobrevivente e chegue à lancha.':'Elimine a horda e alcance a saída.';}hud();}
function hud(){ $('phase-label').textContent='FASE '+(stage+1)+' / 7';$('health').textContent='♥ '+Math.ceil(hp);$('ammo').textContent=weapon<3?'MUNIÇÃO '+ammo[weapon]:'MUNIÇÃO ∞';$('weapon').textContent=weapons[weapon].name;$('objective').textContent=objective;}
function showOverlay(title,desc,button){running=false;$('overlay').style.display='flex';$('overlay').innerHTML='<h1>'+title+'</h1><p>'+desc+'</p><button id="start">'+button+'</button>';$('start').onclick=start;}
function start(){stage=0;hp=100;weapon=0;ammo=[24,90,8,0,0];rescued=false;kills=0;running=true;$('overlay').style.display='none';beginStage();last=performance.now();requestAnimationFrame(loop);}
function advance(){if(stage===6){showOverlay('FUGA CONCLUÍDA!','Você escapou da cidade com a sobrevivente. Zumbis eliminados: '+kills+'.','JOGAR NOVAMENTE');return;}stage++;beginStage();}
function fire(){let now=performance.now(),w=weapons[weapon];if(now-lastShot<w.rate)return;if(weapon<3&&ammo[weapon]<=0){objective='Sem munição! Procure caixas amarelas.';hud();return;}lastShot=now;if(weapon<3)ammo[weapon]--;let candidates=zombies.filter(z=>z.hp>0&&dist(z,player)<=w.range).sort((a,b)=>dist(a,player)-dist(b,player));let target=candidates[0];if(target){target.hp-=w.damage;target.flash=.12;bullets.push({x:player.x,y:player.y,x2:target.x,y2:target.y,t:.09});if(target.hp<=0){kills++;stageKills++;objective='Zumbi eliminado!';}}else{let x2=player.x+dir.x*w.range,y2=player.y+dir.y*w.range;bullets.push({x:player.x,y:player.y,x2,y2,t:.07});}hud();}
function interact(){for(let it of items){if(!it.gone&&dist(it,player)<34){it.gone=true;if(it.type==='med'){hp=Math.min(100,hp+30);objective='Kit médico: +30 de vida.';}else if(it.type==='ammo'){ammo[0]+=12;ammo[1]+=36;ammo[2]+=3;objective='Munição recolhida.';}else if(it.type==='weapon'){weapon=weapon===2?1:2;ammo[weapon]+=weapon===2?2:15;objective='Arma e munição encontradas: '+weapons[weapon].name;}else{hp=Math.min(100,hp+12);objective='Suprimentos: +12 de vida.';}hud();return;}}
if(ally&&!rescued&&dist(ally,player)<54){rescued=true;ally.following=true;objective='Sobrevivente resgatada! Ela seguirá você. Proteja-a.';hud();return;}
if(dist(exit,player)<58){if(stage>=2&&!rescued){objective='Resgate a sobrevivente antes de sair!';hud();return;}if(zombies.filter(z=>z.hp>0).length>0){objective='A saída está cercada! Elimine os zumbis próximos.';hud();return;}advance();return;}
objective='Chegue perto de um item, da sobrevivente ou da saída e aperte E.';hud();}
let last=0;function loop(now){if(!running)return;let dt=Math.min(.035,(now-last)/1000);last=now;time+=dt;update(dt,now);draw();requestAnimationFrame(loop);}
function update(dt,now){let dx=(keys.right||keys.d?1:0)-(keys.left||keys.a?1:0),dy=(keys.down||keys.s?1:0)-(keys.up||keys.w?1:0),l=Math.hypot(dx,dy)||1;if(dx||dy){dir={x:dx/l,y:dy/l};player.x=clamp(player.x+dx/l*player.speed*dt,18,W-18);player.y=clamp(player.y+dy/l*player.speed*dt,30,H-24);}if(keys.space)fire();
for(let z of zombies){if(z.hp<=0)continue;if(z.flash>0)z.flash-=dt;let target=player;if(ally&&rescued&&ally.hp>0&&dist(z,ally)<dist(z,player)*1.25)target=ally;let d=dist(z,target)||1;if(d>z.r+target.r+4){z.x+=(target.x-z.x)/d*z.speed*dt;z.y+=(target.y-z.y)/d*z.speed*dt;}else if(now-z.attack>900){z.attack=now;if(target===player){hp-=stage>=5?12:8;objective='Zumbi atacando! Afaste-se e atire.';}else{ally.hp-=9;if(ally.hp<=0){objective='A sobrevivente foi ferida fatalmente!';showOverlay('SOBREVIVENTE PERDIDA','Você não conseguiu protegê-la. Reinicie e tente outra rota.','RECOMEÇAR');return;}}}}
if(ally&&rescued){let d=dist(ally,player);if(d>36){ally.x+=(player.x-ally.x)/d*105*dt;ally.y+=(player.y-ally.y)/d*105*dt;}}
bullets=bullets.filter(b=>(b.t-=dt)>0);if(hp<=0){hp=0;showOverlay('VOCÊ FOI DERROTADO','A horda tomou a área. Zumbis eliminados: '+kills+'.','RECOMEÇAR');return;}hud();}
function pixelSprite(name,x,y,scale=3,flip=false){let rows=sprites[name];ctx.save();ctx.translate(x,y+(Math.floor(time*8)%2===0?1:-1));if(flip)ctx.scale(-1,1);for(let r=0;r<rows.length;r++){for(let c=0;c<rows[r].length;c++){let ch=rows[r][c],col=colors[ch];if(col){ctx.fillStyle=col;ctx.fillRect((c-8)*scale,(r-8)*scale,scale,scale);}}}ctx.restore();}
function drawBackground(){let bg=['#242b24','#303943','#394537','#2a2b30','#39312a','#27383b','#c3a978'][stage];ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);ctx.globalAlpha=.23;ctx.fillStyle='#111';for(let x=0;x<W;x+=32)for(let y=0;y<H;y+=32){if((x/32+y/32)%3===0)ctx.fillRect(x+2,y+2,27,27);}ctx.globalAlpha=1;
if(stage===0){ctx.fillStyle='#161c1b';for(let i=0;i<7;i++){ctx.fillRect(130+i*100,65+(i%2)*320,54,48);ctx.fillStyle='#59645a';ctx.fillRect(136+i*100,70+(i%2)*320,42,8);ctx.fillStyle='#161c1b';}}
if(stage===1){ctx.fillStyle='#59616a';ctx.fillRect(170,55,620,430);ctx.fillStyle='#2b343b';ctx.fillRect(210,95,540,350);for(let i=0;i<8;i++){ctx.fillStyle='#76828a';ctx.fillRect(230+i*65,110,24,30);}}
if(stage===2){ctx.fillStyle='#526c47';for(let i=0;i<7;i++){ctx.fillRect(100+i*120,65+(i%2)*360,42,36);ctx.fillStyle='#344932';ctx.fillRect(112+i*120,50+(i%2)*360,18,18);}}
if(stage===3){ctx.fillStyle='#171c22';ctx.fillRect(180,48,600,445);ctx.fillStyle='#706653';ctx.fillRect(440,70,80,390);ctx.fillStyle='#9b8b6b';ctx.fillRect(420,235,120,70);}
if(stage===4){ctx.fillStyle='#51463b';for(let i=0;i<8;i++){ctx.fillRect(130+i*90,65,56,74);ctx.fillStyle='#8b6e4d';ctx.fillRect(136+i*90,72,44,62);ctx.fillStyle='#51463b';}}
if(stage===5){ctx.fillStyle='#495254';for(let i=0;i<9;i++)ctx.fillRect(i*120+15,80+(i%3)*115,78,58);}
if(stage===6){ctx.fillStyle='#d7c18b';ctx.fillRect(0,350,W,190);ctx.fillStyle='#527f91';ctx.fillRect(0,420,W,120);ctx.fillStyle='#e8d8ad';for(let i=0;i<30;i++)ctx.fillRect(i*34,355+Math.sin(i)*9,25,4);}}
function draw(){drawBackground();ctx.font='12px monospace';
ctx.fillStyle=stage===6?'#e6d49e':'#8c9c7b';ctx.fillRect(exit.x-25,exit.y-18,50,36);ctx.fillStyle='#17212a';ctx.fillRect(exit.x-18,exit.y-9,36,18);ctx.fillStyle='#fff';ctx.fillText(stage===6?'LANCHA':'SAÍDA',exit.x-25,exit.y-29);
for(let it of items){if(it.gone)continue;ctx.fillStyle=it.type==='med'?'#67c987':it.type==='ammo'?'#e8c65e':it.type==='weapon'?'#8ca6c4':'#d4a16e';ctx.fillRect(it.x-8,it.y-8,16,16);ctx.fillStyle='#172027';ctx.fillRect(it.x-3,it.y-3,6,6);}
for(let z of zombies){if(z.hp<=0)continue;pixelSprite('zombie'+(z.type+1),z.x,z.y,z.type===2?3:2.5,z.type===1);if(z.flash>0){ctx.fillStyle='#fff8';ctx.fillRect(z.x-15,z.y-20,30,35);}ctx.fillStyle='#b94335';ctx.fillRect(z.x-14,z.y-23,28,3);}
if(ally){pixelSprite('woman',ally.x,ally.y,2.5);ctx.fillStyle='#fff';ctx.fillText(rescued?'ALIADA':'RESGATE',ally.x-25,ally.y-27);}
pixelSprite('hero',player.x,player.y,2.7,dir.x<0);
ctx.save();ctx.translate(player.x,player.y);ctx.rotate(Math.atan2(dir.y,dir.x));ctx.fillStyle=weapons[weapon].color;ctx.fillRect(8,-3,weapon===2?29:weapon===1?23:15,6);ctx.restore();
if(aim&&weapon===2){ctx.strokeStyle='#f5e7a1';ctx.lineWidth=1;ctx.beginPath();ctx.arc(player.x+dir.x*65,player.y+dir.y*65,23,0,Math.PI*2);ctx.moveTo(player.x+dir.x*43,player.y+dir.y*65);ctx.lineTo(player.x+dir.x*87,player.y+dir.y*65);ctx.moveTo(player.x+dir.x*65,player.y+dir.y*43);ctx.lineTo(player.x+dir.x*65,player.y+dir.y*87);ctx.stroke();ctx.fillStyle='#ffffff18';ctx.beginPath();ctx.arc(player.x,player.y,85,0,Math.PI*2);ctx.fill();}
for(let b of bullets){ctx.strokeStyle='#ffe18a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x2,b.y2);ctx.stroke();}
ctx.fillStyle='#f2e8d1';ctx.fillText(stageNames[stage],18,22);ctx.fillText('INFECTADOS: '+zombies.filter(z=>z.hp>0).length+'  |  ELIMINADOS: '+kills,18,42);
if(ally&&rescued){ctx.fillStyle='#111a';ctx.fillRect(W-165,12,150,18);ctx.fillStyle='#b94a3e';ctx.fillRect(W-162,15,144*(ally.hp/100),12);ctx.fillStyle='#fff';ctx.fillText('VIDA DA ALIADA',W-160,43);}}
document.addEventListener('keydown',e=>{let k=e.key.toLowerCase();keys[k]=true;if(k===' '){keys.space=true;e.preventDefault();}if(k==='q'){weapon=(weapon+1)%weapons.length;hud();}if(k==='e')interact();if(k==='shift')aim=true;if(k>='1'&&k<='5'){weapon=Number(k)-1;hud();}});
document.addEventListener('keyup',e=>{let k=e.key.toLowerCase();keys[k]=false;if(k===' ')keys.space=false;if(k==='shift')aim=false;});
document.querySelectorAll('[data-key]').forEach(b=>{let k=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();keys[k]=true;});['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>keys[k]=false));});
$('start').onclick=start;$('fire').onpointerdown=e=>{e.preventDefault();fire();};$('aim').onpointerdown=()=>aim=true;$('aim').onpointerup=()=>aim=false;$('switch').onclick=()=>{weapon=(weapon+1)%weapons.length;hud();};$('use').onclick=interact;draw();
})();
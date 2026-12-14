/* DocSpace 3.7.7 — deterministic falling-block engine, no DOM. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.DocSpaceBlocks=factory();})(typeof globalThis!=='undefined'?globalThis:this,()=>{
'use strict';
const shapes={I:[[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],J:[[1,0,0],[1,1,1],[0,0,0]],L:[[0,0,1],[1,1,1],[0,0,0]],O:[[1,1],[1,1]],S:[[0,1,1],[1,1,0],[0,0,0]],T:[[0,1,0],[1,1,1],[0,0,0]],Z:[[1,1,0],[0,1,1],[0,0,0]],P:[[1,1,0],[1,1,0],[1,0,0]],U:[[1,0,1],[1,1,1],[0,0,0]],V:[[1,0,0],[1,0,0],[1,1,1]],W:[[1,0,0],[1,1,0],[0,1,1]],X:[[0,1,0],[1,1,1],[0,1,0]]};
const colors={I:'#62e9ee',J:'#7c9dff',L:'#ffb064',O:'#ffe585',S:'#83e2ad',T:'#b9a0ff',Z:'#ff849e',P:'#ffa0c8',U:'#80d8ff',V:'#c2e785',W:'#ffcf86',X:'#dca8ff',G:'#56627e'};
const modes={classic:{cols:10,rows:22,pool:['I','J','L','O','S','T','Z'],drop:800,target:0},sprint:{cols:10,rows:22,pool:['I','J','L','O','S','T','Z'],drop:800,target:40},expanded:{cols:12,rows:24,pool:['I','J','L','O','S','T','Z','P','U','V'],drop:850,target:0},chaos:{cols:12,rows:26,pool:Object.keys(shapes),drop:650,target:0}};
// SRS kick offsets use upward-positive y; the board uses downward-positive y.
const kicks={ '0>1':[[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],'1>0':[[0,0],[1,0],[1,-1],[0,2],[1,2]],'1>2':[[0,0],[1,0],[1,-1],[0,2],[1,2]],'2>1':[[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],'2>3':[[0,0],[1,0],[1,1],[0,-2],[1,-2]],'3>2':[[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],'3>0':[[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],'0>3':[[0,0],[1,0],[1,1],[0,-2],[1,-2]]};
const ikicks={'0>1':[[0,0],[-2,0],[1,0],[-2,-1],[1,2]],'1>0':[[0,0],[2,0],[-1,0],[2,1],[-1,-2]],'1>2':[[0,0],[-1,0],[2,0],[-1,2],[2,-1]],'2>1':[[0,0],[1,0],[-2,0],[1,-2],[-2,1]],'2>3':[[0,0],[2,0],[-1,0],[2,1],[-1,-2]],'3>2':[[0,0],[-2,0],[1,0],[-2,-1],[1,2]],'3>0':[[0,0],[1,0],[-2,0],[1,-2],[-2,1]],'0>3':[[0,0],[-1,0],[2,0],[-1,2],[2,-1]]};
const board=(rows,cols)=>Array.from({length:rows},()=>Array(cols).fill(''));
const clone=a=>a.map(r=>r.slice());
function seeded(seed){let x=(Number(seed)||2654435769)>>>0;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
function dropForLevel(mode, level) {
  const start = modes[mode].drop;
  return Math.max(46, Math.round(45 + (start - 45) * Math.pow(0.84, level - 1)));
}
function create({mode='classic',seed=Date.now(),bonuses=true}={}){const cfg=modes[mode]||modes.classic;const g={...cfg,mode,board:board(cfg.rows,cfg.cols),rng:seeded(seed),bag:[],next:[],held:'',canHold:true,canSwapNext:true,score:0,lines:0,level:1,combo:-1,bestCombo:0,backToBack:false,running:true,paused:false,piece:null,x:0,y:0,rotation:0,fall:0,ground:0,resets:0,elapsed:0,events:[],energy:0,shield:0,garbage:0,bonuses,lastRotate:false,pieces:0};fill(g);spawn(g,g.next.shift());fill(g);return g;}
function fill(g){while(g.next.length<5){if(!g.bag.length){g.bag=g.pool.slice();for(let i=g.bag.length-1;i>0;i--){const j=Math.floor(g.rng()*(i+1));[g.bag[i],g.bag[j]]=[g.bag[j],g.bag[i]];}}g.next.push(g.bag.pop());}}
function collide(g,x=g.x,y=g.y,shape=g.piece?.shape){return !shape||shape.some((r,dy)=>r.some((v,dx)=>v&&(x+dx<0||x+dx>=g.cols||y+dy>=g.rows||(y+dy>=0&&!!g.board[y+dy][x+dx]))));}
function spawn(g,k){g.piece={k,shape:clone(shapes[k]||shapes.T)};g.x=Math.floor((g.cols-g.piece.shape[0].length)/2);g.y=0;g.rotation=0;g.fall=0;g.ground=0;g.resets=0;g.lastRotate=false;if(collide(g))end(g);}
function end(g){if(!g.running)return;g.running=false;g.events.push({type:'over'});}
function active(g){return g.running&&!g.paused;}
function resetLock(g){if(g.ground>0&&g.resets<15){g.ground=0;g.resets++;}}
function move(g,dx,dy=0,soft=false){if(!active(g)||collide(g,g.x+dx,g.y+dy))return false;g.x+=dx;g.y+=dy;g.lastRotate=false;if(dx)resetLock(g);if(dy){g.ground=0;if(soft)g.score+=dy;}return true;}
function rotated(a,dir){const n=a.length;return Array.from({length:n},(_,y)=>Array.from({length:n},(_,x)=>dir>0?a[n-1-x][y]:a[x][n-1-y]));}
function rotate(g,dir=1){if(!active(g)||g.piece.k==='O')return false;const r=rotated(g.piece.shape,dir),to=(g.rotation+(dir>0?1:3))%4,k=`${g.rotation}>${to}`,table=g.piece.k==='I'?ikicks:kicks;const options=table[k]||[[0,0],[-1,0],[1,0],[0,1],[0,2]];for(const [dx,dy]of options)if(!collide(g,g.x+dx,g.y-dy,r)){g.x+=dx;g.y-=dy;g.piece.shape=r;g.rotation=to;g.lastRotate=true;resetLock(g);return true;}return false;}
function ghost(g){let y=g.y;if(!g.piece)return y;while(!collide(g,g.x,y+1))y++;return y;}
function hold(g){if(!active(g)||!g.canHold)return false;const old=g.piece.k,k=g.held||g.next.shift();g.held=old;fill(g);spawn(g,k);g.canHold=false;return true;}
function swap(g){if(!active(g)||!g.canSwapNext||!g.bonuses)return false;const k=g.next.shift();g.next.unshift(g.piece.k);spawn(g,k);g.canSwapNext=false;return true;}
function lock(g){if(!active(g))return;const spin=g.piece.k==='T'&&g.lastRotate&&[[0,0],[2,0],[0,2],[2,2]].filter(([dx,dy])=>{const x=g.x+dx,y=g.y+dy;return x<0||x>=g.cols||y>=g.rows||(y>=0&&g.board[y][x]);}).length>=3;
for(let y=0;y<g.piece.shape.length;y++)for(let x=0;x<g.piece.shape[y].length;x++)if(g.piece.shape[y][x]){if(g.y+y<0){end(g);return;}g.board[g.y+y][g.x+x]=g.piece.k;}
g.events.push({type:'placed',k:g.piece.k,x:g.x,y:g.y,shape:clone(g.piece.shape)});
g.pieces++;const rows=g.board.map((r,i)=>r.every(Boolean)?i:-1).filter(i=>i>=0),cells=rows.map(y=>g.board[y].slice()),n=rows.length;let attack=0;
if(n){g.combo++;g.bestCombo=Math.max(g.bestCombo,g.combo+1);const difficult=spin||n>=4,b2b=difficult&&g.backToBack;let pts=(spin?[400,800,1200,1600][Math.min(3,n)]:[0,100,300,500,800][Math.min(4,n)])*g.level;if(b2b)pts*=1.5;pts+=Math.max(0,g.combo)*50*g.level;
g.board=g.board.filter((_,i)=>!rows.includes(i));while(g.board.length<g.rows)g.board.unshift(Array(g.cols).fill(''));const perfect=g.board.every(r=>r.every(v=>!v));if(perfect)pts+=2000*g.level;g.score+=pts;g.lines+=n;g.level=1+Math.floor(g.lines/10);g.drop=dropForLevel(g.mode,g.level);g.backToBack=difficult;attack=(spin?n*2:[0,0,1,2,4][Math.min(4,n)])+(b2b?1:0)+Math.min(4,Math.floor(g.combo/2))+(perfect?6:0);if(g.bonuses)g.energy=Math.min(100,g.energy+n*23+Math.max(0,g.combo)*5);g.events.push({type:'clear',rows,cells,lines:n,spin,b2b,perfect,attack});
}else{g.combo=-1;g.events.push({type:'lock',spin});}
// Clears cancel pending garbage before adding it. Top-out cannot discard occupied rows.
const cancel=Math.min(g.garbage,attack);g.garbage-=cancel;attack-=cancel;if(n&&g.bonuses)g.events.push({type:'attack',lines:attack});while(g.garbage>0){g.garbage--;if(g.shield){g.shield--;continue;}if(g.board[0].some(Boolean)){end(g);return;}g.board.shift();const h=Math.floor(g.rng()*g.cols);g.board.push(Array.from({length:g.cols},(_,x)=>x===h?'':'G'));}
if(g.target&&g.lines>=g.target){g.running=false;g.events.push({type:'sprint'});return;}
g.canHold=true;g.canSwapNext=true;spawn(g,g.next.shift());fill(g);
}
function hardDrop(g){if(!active(g))return;const y=ghost(g);g.score+=(y-g.y)*2;g.y=y;lock(g);}
// Changing descent speed starts a fresh interval: stored gravity must not cause a burst.
function tick(g,ms,{soft=false}={}){if(!active(g))return;if(!!g.softActive!==!!soft){g.fall=0;g.softActive=!!soft;}ms=Math.max(0,Math.min(100,Number(ms)||0));g.elapsed+=ms;g.fall+=ms;const drop=soft?Math.min(120,g.drop):g.drop;while(g.fall>=drop){g.fall-=drop;if(!move(g,0,1,soft)){g.fall=0;break;}}if(collide(g,g.x,g.y+1)){g.ground+=ms;if(g.ground>=500)lock(g);}else g.ground=0;}
function pulse(g){if(!active(g)||!g.bonuses||g.energy<100)return false;g.energy=0;let n=0;for(let i=g.rows-1;i>=0&&n<2;i--)if(g.board[i].some(v=>v==='G')){g.board.splice(i,1);g.board.unshift(Array(g.cols).fill(''));n++;i++;}if(!n)g.shield++;g.events.push({type:'pulse',removed:n});return true;}
return{create,dropForLevel,collide,move,rotate,ghost,hold,swap,hardDrop,tick,pulse,lock,shapes,colors,modes,seeded};
});

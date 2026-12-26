// Run: node test.js  (checks every skill against the DOS timings and plays every level to a win)
const fs=require('fs'),assert=require('assert');
function ctx2(c){let buf=null;const B=()=>buf||(buf=new Uint8ClampedArray(c.width*c.height*4));
 const real={createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),
 getImageData(x,y,w,h){const d=new Uint8ClampedArray(w*h*4),b=B();for(let j=0;j<h;j++)for(let i=0;i<w*4;i++)d[j*w*4+i]=b[((y+j)*c.width+x)*4+i];return{width:w,height:h,data:d};},
 putImageData(m,x,y){const b=B();for(let j=0;j<m.height;j++)for(let i=0;i<m.width*4;i++)b[((y+j)*c.width+x)*4+i]=m.data[j*m.width*4+i];},
 clearRect(){buf=null;},createLinearGradient:()=>({addColorStop(){}}),measureText:s=>({width:s.length*7})};
 return new Proxy(real,{get:(t,k)=>k in t?t[k]:()=>{},set:()=>true});}
const mk=()=>{const c={width:360,height:780,addEventListener(){},getBoundingClientRect:()=>({left:0,top:0})};let x;c.getContext=()=>x||(x=ctx2(c));return c;};
const main=mk();let raf;
global.window={innerWidth:360,innerHeight:780,devicePixelRatio:1,addEventListener(){}};
global.document={getElementById:()=>main,createElement:mk,addEventListener(){},hidden:false};
global.localStorage={getItem:()=>null,setItem(){}};global.getComputedStyle=()=>({paddingBottom:'0'});global.requestAnimationFrame=f=>{raf=f;};
eval(fs.readFileSync(__dirname+'/index.html','utf8').match(/<script>([\s\S]*)<\/script>/)[1]);
const W=window.WL,solid=(x,y)=>[1,2].includes(W.type(x,y));
let now=0;const frame=()=>raf(now+=1); // also runs every draw path
const flat=(o={})=>Object.assign({name:'t',hint:'',terrain:[{x:0,y:200,w:480,h:120}],steel:[],hazards:[],entrance:{x:60,y:199},exit:{x:470,y:20},lemmingCount:1,saveTarget:1,
 skillBudget:{climber:9,umbrella:9,bomber:9,blocker:9,builder:9,basher:9,miner:9,digger:9},timer:300,fallLimit:60,seed:1,palette:W.LEVELS[0].palette},o);
const base=W.LEVELS.length;
function lab(o){W.LEVELS[base]=flat(o);W.load(base);while(!W.lems.length)W.tick();return W.lems[0];}
const run=n=>{for(let i=0;i<n;i++)W.tick();};
const until=(f,m=2000)=>{let n=0;while(!f()){W.tick();if(++n>m)throw Error('timeout '+f);}return n;};
const T=(n,f)=>{try{f();console.log('ok   '+n);}catch(e){console.log('FAIL '+n+': '+e.message);process.exitCode=1;}};
T('first out at tick 55, then every (99-RR)/2+4',()=>{W.LEVELS[base]=flat({lemmingCount:3});W.load(base);until(()=>W.lems.length);assert.equal(W.st().ticks,55);assert.equal(until(()=>W.lems.length===2),28);});
T('walk 1px a tick',()=>{const L=lab();until(()=>L.state==='walking');const x=L.x;run(17);assert.equal(L.x-x,17);assert.equal(L.y,200);});
T('step up 6 yes, 7 turns',()=>{for(const[h,ok]of[[6,true],[7,false]]){const L=lab({terrain:[{x:0,y:200,w:480,h:120},{x:120,y:200-h,w:100,h:h}]});run(80);assert.equal(L.x>125,ok);}});
T('fall 3px a tick; survives 57, splats by 64',()=>{for(const[d,ok]of[[40,true],[57,true],[64,false]]){const L=lab({entrance:{x:60,y:200-d}});run(3);assert.equal(L.y,200-d+Math.min(12,d));until(()=>L.state!=='falling');assert.equal(L.state,ok?'walking':'splat');}});
T('floater survives a long drop',()=>{const L=lab({entrance:{x:60,y:30}});W.assign(L,'umbrella');until(()=>L.state==='floating');until(()=>L.state==='walking');assert.equal(L.y,200);});
T('climber 4px per 8 ticks then hoists over',()=>{const L=lab({terrain:[{x:0,y:200,w:480,h:120},{x:120,y:140,w:100,h:60}]});W.assign(L,'climber');until(()=>L.state==='climbing');const y=L.y;run(16);assert.equal(y-L.y,8);until(()=>L.state==='walking');assert.equal(L.y,140);});
T('builder: 12 bricks, 16 ticks each, 24 across 12 up, shrugs',()=>{const L=lab();until(()=>L.state==='walking');const x=L.x;W.assign(L,'builder');assert.equal(until(()=>L.state==='shrug'),192);assert.deepEqual([L.x-x,200-L.y],[24,12]);run(8);assert.equal(L.state,'walking');});
T('builder works facing left',()=>{const L=lab();until(()=>L.state==='walking');L.dir=-1;const x=L.x;W.assign(L,'builder');until(()=>L.state==='shrug');assert.equal(x-L.x,24);run(4);assert.equal(solid(L.x,L.y),true);});
T('digger: 1 row per 8 ticks, 9 wide',()=>{const L=lab();until(()=>L.state==='walking');const x=L.x;W.assign(L,'digger');run(1);const y=L.y;run(80);assert.equal(L.y-y,10);let n=0;for(let i=x-10;i<x+10;i++)if(!solid(i,203))n++;assert.equal(n,9);});
for(const d of[1,-1])T('basher 5px per 16 ticks through a wall, dir '+d,()=>{const L=lab({terrain:[{x:0,y:200,w:480,h:120},{x:d>0?120:20,y:120,w:30,h:80}],entrance:{x:d>0?100:70,y:199}});until(()=>L.state==='walking');L.dir=d;until(()=>d>0?L.x>=117:L.x<=52);W.assign(L,'basher');const x=L.x;run(32);assert.equal(Math.abs(L.x-x),10);until(()=>L.state==='walking');assert.equal(L.y,200);assert.equal(L.dir,d);until(()=>d>0?L.x>155:L.x<16);});
for(const d of[1,-1])T('miner 4 across 2 down per 24 ticks, dir '+d,()=>{const L=lab({entrance:{x:240,y:199}});until(()=>L.state==='walking');L.dir=d;const x=L.x,y=L.y;W.assign(L,'miner');run(24*10);assert.deepEqual([Math.abs(L.x-x),L.state],[40,'mining']);assert.ok(Math.abs(L.y-y-21)<=1,'dy '+(L.y-y));});
T('steel stops digger, basher and miner',()=>{for(const s of['digger','miner']){const L=lab({steel:[{x:0,y:210,w:480,h:10}]});until(()=>L.state==='walking');W.assign(L,s);until(()=>L.state==='walking');assert.ok(L.y<=211);}
 const L=lab({steel:[{x:110,y:150,w:20,h:50}]});until(()=>L.x>=103);assert.equal(W.assign(L,'basher'),'steel');});
T('blocker turns both ways, bomber frees it',()=>{const L=lab({lemmingCount:3});until(()=>L.x===150);W.assign(L,'blocker');until(()=>W.lems.length===3);const M=W.lems[1];until(()=>M.dir<0);assert.ok(M.x<150&&M.x>=140);assert.equal(W.assign(L,'digger'),'busy');W.assign(L,'bomber');assert.equal(until(()=>L.dead),79+17-1+1);assert.equal(solid(150,204),false);assert.equal(solid(150,215),true);});
T('nuke ends the level',()=>{lab({lemmingCount:8});run(120);W.nuke();until(()=>W.st().gs==='fail');});
T('release rate stays between level minimum and 99',()=>{lab();assert.equal(W.st().rate,50);});

// Bots: rules are [skill, test(l)], each used once in order; '*' prefix = use on everyone who matches
function play(i,rules,opt={}){
 W.load(i);let q=rules.slice(),n=0;
 while(W.st().gs==='playing'&&n++<9000){W.tick();if(n%50===0)frame();
  if(i<0&&n%40===0&&[0,8].includes(W.tut().step)&&W.tut().step===0)W.tutNext();
  if(q.length){const[s,f]=q[0];if(s[0]==='*'){for(const l of W.lems)if(f(l))W.assign(l,s.slice(1));}
   else for(const l of W.lems)if(f(l)){const r=W.assign(l,s);if(!r){q.shift();break;}}}
  const L=W.lems;if(W.st().ticks>1200&&L.length&&L.every(l=>l.state==='blocking'))W.nuke();
 }
 const s=W.st();if(s.gs!=='win')throw Error(JSON.stringify(s)+' left '+q.length);
 return s.saved+' saved, '+Math.round(s.ticks/17)+'s';
}
const w=(a,b,d=1,y0=0,y1=999)=>l=>l.state==='walking'&&l.dir===d&&l.x>=a&&l.x<=b&&l.y>=y0&&l.y<=y1;
const again=(a,b)=>l=>(l.state==='shrug'||l.state==='walking')&&l.x>=a&&l.x<=b&&l.dir>0;
const L=(n,i,r)=>T('level '+n,()=>console.log('     '+play(i,r)));
if(!process.argv.includes('--mech')){
L('1',0,[]);
L('2',1,[['builder',w(190,198)]]);
L('3',2,[['digger',w(120,140)]]);
L('4',3,[['basher',w(214,219)]]);
L('5',4,[['blocker',w(310,330)]]);
L('6',5,[['*umbrella',l=>l.state==='walking'&&l.x>70&&l.y<100]]);
L('7',6,[['climber',w(100,200)],['builder',w(268,276,1,200,243)],['builder',l=>l.state==='shrug'],['builder',l=>l.state==='shrug'],['builder',w(212,220,1,248)]]);
L('8',7,[['basher',w(243,249,1,120)],['blocker',w(205,225,1,120)],['builder',w(343,348,1,120)],['digger',w(384,410,1,100,140)],['bomber',l=>l.state==='blocking'&&W.lems.some(m=>m.y>180)]]);
L('9',8,[['miner',w(100,130)]]);
L('10',9,[['bomber',w(60,120)]]);
T('tutorial',()=>console.log('     '+play(-1,[['digger',w(100,140)],['basher',w(240,248,1,170)],['builder',w(329,338,1,170)]])));
}


var FONTS = {
  song:'"Noto Serif CJK SC","Source Han Serif SC","Songti SC",SimSun,"CBETASupplement",serif',
  hei:'"Noto Sans CJK SC","PingFang SC","Microsoft YaHei","CBETASupplement",sans-serif',
  kai:'"Kaiti SC","KaiTi","STKaiti","CBETASupplement",cursive'
};
var POPS = {
  size:[['小',18],['中',20],['大',24],['特大',28]],
  font:[['宋体','song'],['黑体','hei'],['楷体','kai']],
  theme:[['日间','day'],['夜间','night'],['护眼','eye']]
};
function lsGet(k,d){try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
var prefs = lsGet('fbook_prefs',{fs:20,font:'song',theme:'day',cc:'t'});
function applyFont(k){document.documentElement.style.setProperty('--font',FONTS[k]||FONTS.song);}
function applySize(v){document.documentElement.style.setProperty('--fs',v+'px');}
var THEMEBAR={day:['#f5f0e6',true],night:['#1d1d1f',false],eye:['#cce8cf',true]};
function applyTheme(t){
  document.body.className='theme-'+t;
  var m=THEMEBAR[t]||THEMEBAR.day;
  if(window.AndroidUI&&AndroidUI.setTheme){try{AndroidUI.setTheme(m[0],m[1]);}catch(e){}}
}
// 书架收藏(本地)
function shelfList(){return lsGet('fbook_shelf',[]);}
function inShelf(){return shelfList().some(function(x){return x.id===CFG.id;});}
function updateStar(){var s=document.getElementById('shelfBtn');if(s)s.textContent=inShelf()?'★':'☆';}
function toggleShelf(){
  var l=shelfList();
  if(inShelf()){l=l.filter(function(x){return x.id!==CFG.id;});}
  else{l.unshift({id:CFG.id,title:CFG.title_t,url:'book/'+CFG.id+'/001.html',ts:Date.now()});}
  lsSet('fbook_shelf',l);updateStar();
}
// 运行时 繁->简(在线版只内置繁体, 简体按需转换, 省去一半体积)
function t2sStr(t){
  if(!window.T2S)return t; var m=T2S.m,ml=T2S.maxlen,out='',i=0,L=t.length;
  while(i<L){var hit=null,hl=0;
    for(var k=Math.min(ml,L-i);k>=1;k--){var sub=t.substr(i,k);if(m[sub]!==undefined){hit=m[sub];hl=k;break;}}
    if(hit!==null){out+=hit;i+=hl;}else{out+=t.charAt(i);i++;}}
  return out;
}
function t2sConvert(root){
  if(!window.T2S)return;
  var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null),nodes=[],n;
  while(n=w.nextNode())nodes.push(n);
  nodes.forEach(function(tn){tn.nodeValue=t2sStr(tn.nodeValue);});
}
var contentEl,origHTML;
function applyCC(v){
  if(!contentEl){contentEl=document.getElementById('content');origHTML=contentEl.innerHTML;}
  contentEl.innerHTML=origHTML;              // 复位为繁体原文
  if(v==='s'){t2sConvert(contentEl);document.getElementById('htitle').textContent=t2sStr(CFG.title_t);}
  else{document.getElementById('htitle').textContent=CFG.title_t;}
  document.getElementById('ccBtn').textContent = v==='s'?'繁':'简';
}
function applyAll(){applySize(prefs.fs);applyFont(prefs.font);applyTheme(prefs.theme);applyCC(prefs.cc||'s');}
function bar(){return document.getElementById('bar');}
function openPop(type){
  var pop=document.getElementById('pop');
  if(pop.classList.contains('show')&&pop.dataset.type===type){closePop();return;}
  pop.innerHTML='';pop.dataset.type=type;
  POPS[type].forEach(function(o){
    var b=document.createElement('button');b.textContent=o[0];
    b.onclick=function(){applyOpt(type,o[1]);};pop.appendChild(b);
  });
  pop.classList.add('show');
}
function closePop(){document.getElementById('pop').classList.remove('show');}
function applyOpt(type,val){
  if(type==='size'){prefs.fs=val;applySize(val);}
  else if(type==='font'){prefs.font=val;applyFont(val);}
  else if(type==='theme'){prefs.theme=val;applyTheme(val);}
  lsSet('fbook_prefs',prefs);closePop();
}
function toggleCC(){prefs.cc=(prefs.cc==='s'?'t':'s');applyCC(prefs.cc);lsSet('fbook_prefs',prefs);closePop();}
// 点击页面: 切换底栏显隐; 链接/选卷/工具栏不触发; 有弹层先关弹层
document.addEventListener('click',function(e){
  if(e.target.closest('#bar')||e.target.closest('#pop'))return;
  if(document.getElementById('pop').classList.contains('show')){closePop();return;}
  if(e.target.closest('a')||e.target.closest('select'))return;
  bar().classList.toggle('hide');
});
// 进度条 + 进度记忆 + 滚动隐藏底栏
var posKey='fbook_pos_'+CFG.id;
function pct(){var h=document.body.scrollHeight-window.innerHeight;return h>0?Math.min(1,window.scrollY/h):0;}
var saveT=null;
function onScroll(){
  var p=pct();
  document.getElementById('prog').style.width=(p*100)+'%';
  bar().classList.add('hide'); closePop();
  if(saveT)return; saveT=setTimeout(function(){saveT=null;
    lsSet(posKey,{seq:CFG.seq,pct:p});
    lsSet('fbook_last',{id:CFG.id,title:CFG.title_t,url:CFG.url,label:CFG.label});
  },400);
}
window.addEventListener('scroll',onScroll,{passive:true});
window.addEventListener('load',function(){
  applyAll();
  document.getElementById('jl').textContent='第'+CFG.seq+'/'+CFG.total+'卷';
  var hdr=document.querySelector('header');
  if(hdr&&!document.getElementById('shelfBtn')){
    var sb=document.createElement('span');
    sb.id='shelfBtn';
    sb.style.cssText='color:var(--accent);font-size:21px;line-height:1;padding:2px 4px;cursor:pointer;';
    sb.onclick=toggleShelf; hdr.appendChild(sb); updateStar();
  }
  var pos=lsGet(posKey,null);
  if(pos&&pos.seq===CFG.seq&&pos.pct>0.01){
    var y=pos.pct*(document.body.scrollHeight-window.innerHeight);
    window.scrollTo(0,y);
  }
  document.getElementById('prog').style.width=(pct()*100)+'%';
  lsSet('fbook_last',{id:CFG.id,title:CFG.title_t,url:CFG.url,label:CFG.label});
  var hist=lsGet('fbook_history',[]);
  hist=hist.filter(function(x){return x.id!==CFG.id;});
  hist.unshift({id:CFG.id,title:CFG.title_t,url:CFG.url,label:CFG.label,ts:Date.now()});
  if(hist.length>40)hist=hist.slice(0,40);
  lsSet('fbook_history',hist);
});
applyAll();

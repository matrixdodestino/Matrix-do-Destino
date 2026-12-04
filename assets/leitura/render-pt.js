/* Matriz do Destino — desenho do PDF da leitura (sem textos) */
(function(){
const reduce22=n=>{while(n>22)n=String(n).split('').reduce((a,d)=>a+ +d,0);return n};
const digitSum=n=>String(n).split('').reduce((a,d)=>a+ +d,0);
function fromCardinals(D,M,A){
  const SUM=reduce22(D+M+A), C=reduce22(D+M+A+SUM);
  const arm=t=>{const inner=reduce22(C+t);return{tip:t,inner,outer:reduce22(inner+t)}};
  const N=arm(M),E=arm(A),S=arm(SUM),W=arm(D);
  const NW=arm(reduce22(D+M)),NE=arm(reduce22(M+A)),SE=arm(reduce22(A+SUM)),SW=arm(reduce22(SUM+D));
  const mid=reduce22(E.inner+S.inner);
  return{D,M,A,SUM,center:C,NW,NE,SE,SW,N,E,S,W,mid,
    money:reduce22(E.inner+mid),love:reduce22(mid+S.inner)};
}
const compute=(d,m,y)=>fromCardinals(reduce22(d),reduce22(m),reduce22(digitSum(y)));
const DIRS=['W','NW','N','NE','E','SE','S','SW'];
function rimValues(r){
  const v={W:r.D,NW:r.NW.tip,N:r.M,NE:r.NE.tip,E:r.A,SE:r.SE.tip,S:r.SUM,SW:r.SW.tip};
  const marks=[];
  for(let i=0;i<8;i++){
    const a=v[DIRS[i]],b=v[DIRS[(i+1)%8]],base=i*10,s=new Array(9);
    s[0]=a;s[8]=b;s[4]=reduce22(a+b);
    s[2]=reduce22(s[0]+s[4]);s[6]=reduce22(s[4]+s[8]);
    s[1]=reduce22(s[0]+s[2]);s[3]=reduce22(s[2]+s[4]);
    s[5]=reduce22(s[4]+s[6]);s[7]=reduce22(s[6]+s[8]);
    for(let k=0;k<8;k++)marks.push({start:base+k*1.25,val:s[k],k,decade:i});
  }
  return marks;
}
const markLabel=m=>{const b=m.decade*10;
  return [String(b),(b+1)+'–'+(b+2),(b+2)+'–'+(b+3),(b+3)+'–'+(b+4),
          String(b+5),(b+6)+'–'+(b+7),(b+7)+'–'+(b+8),(b+8)+'–'+(b+9)][m.k]};

const ARC={1:'O Mago',2:'A Sacerdotisa',3:'A Imperatriz',4:'O Imperador',5:'O Hierofante',
 6:'Os Amantes',7:'O Carro',8:'A Justiça',9:'O Eremita',10:'A Roda da Fortuna',11:'A Força',
 12:'O Enforcado',13:'A Morte',14:'A Temperança',15:'O Diabo',16:'A Torre',17:'A Estrela',
 18:'A Lua',19:'O Sol',20:'O Julgamento',21:'O Mundo',22:'O Louco'};
function registerFonts(doc){
 for(var n in FONTDATA){
  doc.addFileToVFS(n+".ttf",FONTDATA[n]);
  doc.addFont(n+".ttf",n,"normal");
 }
}
const { jsPDF } = window.jspdf;

const PW=210, PH=297;                 /* A4 em mm */
const ML=24, MR=24, MT=28, MB=26;     /* margens do texto */
const CW=PW-ML-MR;

const C={paper:[251,246,239], line:[201,179,224], lav:[241,235,250], ink:[42,27,61], soft:[84,66,107],
  faint:[139,122,155], violet:[91,46,140], rose:[221,95,149], rosePale:[246,206,223],
  dark:[59,42,82], green:[78,140,106], greenPale:[196,224,208], cream:[251,247,236]};

const F={title:'Playfair-BlackItalic', titleIt:'Playfair-Italic', utilM:'Jost-Medium', disp:'Italiana', body:'EBGaramond', bodyIt:'EBGaramond-Italic',
  bodySb:'EBGaramond-SemiBold', util:'Jost'};

/* ---------- estado de página ---------- */
let doc, y, page, clientName;

function newPage(bg){
  if(page>0) doc.addPage();
  page++;
  const c = bg||C.paper;
  doc.setFillColor(c[0],c[1],c[2]);
  doc.rect(0,0,PW,PH,'F');
  const bgk = page%2 ? 'bgA' : 'bgB';
  doc.addImage(IMGDATA[bgk],'JPEG',0,0,PW,PH,bgk,'FAST');
  y = MT;
}
function room(h){ return y+h <= PH-MB; }
function need(h,bg){ if(!room(h)) newPage(bg); }

/* ---------- tipografia ---------- */
const mm = pt => pt*0.352778;

function setStyle(s){
  switch(s){
    case 'arc':  doc.setFont(F.bodySb,'normal'); doc.setTextColor(...C.violet); break;
    case 'bold': doc.setFont(F.bodySb,'normal'); doc.setTextColor(...C.violet); break;
    case 'soft': doc.setFont(F.body,'normal');   doc.setTextColor(...C.soft);   break;
    default:     doc.setFont(F.body,'normal');   doc.setTextColor(...C.ink);
  }
}

/* quebra de linha respeitando trocas de estilo dentro do parágrafo */
function drawRich(runs, opt){
  opt=opt||{};
  const size=opt.size||13.4, lh=mm(size)*(opt.lh||1.66), x0=opt.x||ML, w=opt.w||CW;
  doc.setFontSize(size);
  const words=[];
  runs.forEach(r=>{
    const st=r.s||'body';
    String(r.t).split(/(\s+)/).forEach(tk=>{ if(tk!=='') words.push({t:tk,s:st}); });
  });
  let line=[], lw=0;
  const flush=(last)=>{
    if(!line.length) return;
    need(lh, opt.bg);
    let x=x0;
    line.forEach(t=>{ setStyle(t.s); doc.setFontSize(size); doc.text(t.t,x,y); x+=doc.getTextWidth(t.t); });
    y+=lh; line=[]; lw=0;
  };
  words.forEach(tk=>{
    setStyle(tk.s); doc.setFontSize(size);
    const tw=doc.getTextWidth(tk.t);
    if(/^\s+$/.test(tk.t)){ if(line.length){ line.push(tk); lw+=tw; } return; }
    if(lw+tw>w && line.length){
      while(line.length && /^\s+$/.test(line[line.length-1].t)) line.pop();
      flush();
    }
    line.push(tk); lw+=tw;
  });
  flush(true);
  y+=opt.after!==undefined?opt.after:mm(size)*0.72;
}
const para=(txt,opt)=>drawRich([{t:txt}],opt);
/* textos longos trazem \n entre parágrafos */
const paras=(txt,opt)=>String(txt).split('\n').forEach(p=>para(p,opt));
function richParas(runs,txt,opt){ const ps=String(txt).split('\n'); drawRich(runs.concat([{t:ps[0]}]),opt); ps.slice(1).forEach(p=>para(p,opt)); }

function leadIn(txt,bg){
  need(9,bg);
  doc.setFont(F.utilM,'normal'); doc.setFontSize(7.8); doc.setTextColor(...C.violet);
  doc.setCharSpace(1.05); doc.text(txt.toUpperCase(),ML,y); doc.setCharSpace(0);
  y+=4.6;
}
function h2(txt,bg){
  /* Playfair preta itálica; a primeira palavra em tinta, o resto em violeta */
  const size=29, lh=mm(size)*1.12;
  doc.setFont(F.title,'normal'); doc.setFontSize(size);
  const lines=doc.splitTextToSize(txt,CW);
  need(lh*lines.length+7,bg);
  y+=mm(size)*0.80;
  let first=true;
  lines.forEach(l=>{
    let x=ML;
    l.split(/(\s+)/).forEach(w=>{
      if(w==='') return;
      const isFirst = first && !/^\s+$/.test(w) && txt.trim().split(/\s+/).length>1;
      doc.setTextColor(...(isFirst?C.ink:C.violet));
      doc.text(w,x,y); x+=doc.getTextWidth(w);
      if(!/^\s+$/.test(w)) first=false;
    });
    y+=lh;
  });
  y+=4.6;
}
function h3(txt,bg){
  need(13,bg); y+=4.6;
  doc.setFont(F.title,'normal'); doc.setFontSize(13.6); doc.setTextColor(...C.violet);
  doc.text(txt,ML,y); y+=6.6;
}
function pull(txt,bg,label){
  const size=15.5, lh=mm(size)*1.4;
  doc.setFont(F.titleIt,'normal'); doc.setFontSize(size); doc.setTextColor(...C.violet);
  const lines=doc.splitTextToSize(txt,CW-24);
  need(lh*lines.length+(label?16:11),bg);
  y+=4;
  lines.forEach(l=>{ doc.text(l,PW/2,y,{align:'center'}); y+=lh; });
  if(label){
    doc.setFont(F.utilM,'normal'); doc.setFontSize(6.6); doc.setTextColor(...C.faint);
    doc.setCharSpace(0.9); doc.text(label.toUpperCase(),PW/2,y+0.5,{align:'center',charSpace:0.9}); doc.setCharSpace(0);
    y+=5;
  }
  y+=6;
}
/* balão: caixa em degradê lilás com etiqueta e texto */
function balao(label,txt,bg){
  const size=10.6, lh=mm(size)*1.62, padX=6.5, padT=8.6, padB=5;
  doc.setFont(F.body,'normal'); doc.setFontSize(size);
  const lines=doc.splitTextToSize(txt,CW-2*padX);
  const hBox=padT+lines.length*lh+padB;
  need(hBox+6,bg);
  const top=y;
  const steps=40;
  doc.saveGraphicsState();
  doc.roundedRect(ML,top,CW,hBox,3.6,3.6,null); doc.clip(); doc.discardPath();
  for(let i=0;i<steps;i++){
    const t=i/(steps-1), c1=[236,224,248], c2=[249,226,236];
    doc.setFillColor(...c1.map((v,k)=>Math.round(v+(c2[k]-v)*t)));
    doc.rect(ML+(CW/steps)*i, top, CW/steps+0.3, hBox,'F');
  }
  doc.restoreGraphicsState();
  doc.setFillColor(205,176,238); doc.setDrawColor(...C.violet); doc.setLineWidth(0.25);
  doc.circle(ML+padX+1.3,top+5.1,1.3,'FD');
  doc.setFont(F.utilM,'normal'); doc.setFontSize(6.6); doc.setTextColor(...C.violet);
  doc.setCharSpace(0.9); doc.text(label.toUpperCase(),ML+padX+4.4,top+6.1); doc.setCharSpace(0);
  doc.setFont(F.body,'normal'); doc.setFontSize(size); doc.setTextColor(...C.ink);
  let yy=top+padT+mm(size)*0.85;
  lines.forEach(l=>{ doc.text(l,ML+padX,yy); yy+=lh; });
  y=top+hBox+6;
}
/* luz e sombra em duas colunas */
function luzSombra(lab1,t1,lab2,t2,bg){
  const gap=9, w=(CW-gap)/2, size=9.8, lh=mm(size)*1.55;
  doc.setFont(F.body,'normal'); doc.setFontSize(size);
  const L1=doc.splitTextToSize(t1,w), L2=doc.splitTextToSize(t2,w);
  const hh=8.5+Math.max(L1.length,L2.length)*lh;
  need(hh+5,bg);
  [[lab1,L1,ML],[lab2,L2,ML+w+gap]].forEach(([lab,L,x])=>{
    doc.setFillColor(205,176,238); doc.setDrawColor(...C.violet); doc.setLineWidth(0.25);
    doc.circle(x+1.3,y,1.3,'FD');
    doc.setDrawColor(...C.line); doc.setLineWidth(0.3); doc.line(x+3,y,x+w,y);
    doc.setFont(F.utilM,'normal'); doc.setFontSize(6.4); doc.setTextColor(...C.violet);
    doc.setCharSpace(0.9); doc.text(lab.toUpperCase(),x,y+5); doc.setCharSpace(0);
    doc.setFont(F.body,'normal'); doc.setFontSize(size); doc.setTextColor(...C.soft);
    let yy=y+10; L.forEach(l=>{ doc.text(l,x,yy); yy+=lh; });
  });
  y+=hh+5;
}

/* rodapé em todas as páginas exceto a capa */
function footers(){
  const n=doc.getNumberOfPages();
  for(let i=2;i<=n;i++){
    doc.setPage(i);
    doc.setFont(F.util,'normal'); doc.setFontSize(7.8); doc.setTextColor(...C.faint);
    doc.setCharSpace(0.5);
    doc.text(clientName.toUpperCase(),ML,PH-13);
    doc.setCharSpace(0);
    doc.text(String(i-1),PW-MR,PH-13,{align:'right'});
    doc.setDrawColor(...C.line); doc.setLineWidth(0.3);
    doc.line(ML,PH-17.5,PW-MR,PH-17.5);
  }
}

/* ---------- capa: o fio ascendente ---------- */
/* ---------- ornamentos de capa ---------- */
function diamond(x,y,s,col){
  doc.setFillColor(...col);
  doc.lines([[s,-s],[s,s],[-s,s],[-s,-s]], x-s, y, [1,1], 'F', true);
}

function flourish(cx,y,w,col){
  doc.setDrawColor(...col); doc.setLineWidth(0.3);
  doc.line(cx-w/2, y, cx-5.5, y);
  doc.line(cx+5.5, y, cx+w/2, y);
  diamond(cx, y, 2.0, col);
  diamond(cx-3.2, y, 0.9, col);
  diamond(cx+3.2, y, 0.9, col);
}

/* octagrama decorativo: dois quadrados sobrepostos + aro */
function octaglyph(cx,cy,R){
  doc.addImage(IMGDATA.glow,'PNG',cx-R*2.6,cy-R*2.6,R*5.2,R*5.2,'glow','FAST');
  const pt=(a,rad)=>[cx+rad*Math.cos(a*Math.PI/180), cy+rad*Math.sin(a*Math.PI/180)];
  doc.setDrawColor(...C.rosePale); doc.setLineWidth(0.6);
  doc.circle(cx,cy,R+5,'S');
  doc.setDrawColor(...C.violet); doc.setLineWidth(0.35);
  [0,45].forEach(off=>{
    for(let i=0;i<4;i++){
      const a=pt(off+i*90,R), b=pt(off+(i+1)*90,R);
      doc.line(a[0],a[1],b[0],b[1]);
    }
  });
  doc.setDrawColor(...C.rosePale); doc.setLineWidth(0.25);
  for(let i=0;i<8;i++){ const p=pt(i*45,R); doc.line(cx,cy,p[0],p[1]); }
  for(let i=0;i<8;i++){ const p=pt(i*45,R); diamond(p[0],p[1],1.3,C.violet); }
  doc.setFillColor(...C.paper); doc.circle(cx,cy,4.2,'F');
  doc.setDrawColor(...C.violet); doc.setLineWidth(0.35); doc.circle(cx,cy,4.2,'S');
  doc.setFillColor(...C.rose); doc.circle(cx,cy,1.7,'F');
}

/* moldura dupla com losangos nos cantos */
function coverFrame(){
  const a=13, b=16;
  doc.setDrawColor(...C.violet); doc.setLineWidth(0.6);
  doc.rect(a,a,PW-2*a,PH-2*a,'S');
  doc.setDrawColor(...C.rosePale); doc.setLineWidth(0.4);
  doc.rect(b,b,PW-2*b,PH-2*b,'S');
  [[a,a],[PW-a,a],[a,PH-a],[PW-a,PH-a]].forEach(p=>diamond(p[0],p[1],2.1,C.violet));
}

/* cabeçalho comum das capas: moldura, chapéu, nome, florão, subtítulo, data */
function coverHead(kicker,name,subtitle,dateLabel){
  coverFrame();
  doc.setFont(F.utilM,'normal'); doc.setFontSize(7.2); doc.setTextColor(...C.violet);
  doc.setCharSpace(1.15);
  doc.text(kicker,PW/2,40,{align:'center'});
  const kw=doc.getTextWidth(kicker)+1.15*(kicker.length-1);
  doc.setCharSpace(0);
  doc.setDrawColor(...C.rosePale); doc.setLineWidth(0.4);
  doc.line(PW/2-kw/2-20,38.7,PW/2-kw/2-8,38.7);
  doc.line(PW/2+kw/2+8,38.7,PW/2+kw/2+20,38.7);
  diamond(PW/2-kw/2-24,38.7,1,C.rose);
  diamond(PW/2+kw/2+24,38.7,1,C.rose);

  let ny=62;
  doc.setFont(F.title,'normal'); doc.setTextColor(...C.ink);
  const nm=(name||'Sua leitura');
  const fs = nm.length>22 ? 28 : nm.length>15 ? 34 : 42;
  doc.setFontSize(fs);
  doc.splitTextToSize(nm,CW-24).forEach(l=>{ doc.text(l,PW/2,ny,{align:'center'}); ny+=fs*0.38; });

  flourish(PW/2,ny+2,52,C.rose); ny+=10;
  doc.setFont(F.titleIt,'normal'); doc.setFontSize(13.5); doc.setTextColor(...C.violet);
  doc.text(subtitle,PW/2,ny,{align:'center'}); ny+=8;
  doc.setFont(F.util,'normal'); doc.setFontSize(7.6); doc.setTextColor(...C.faint);
  doc.setCharSpace(0.75); doc.text(dateLabel.toUpperCase(),PW/2,ny,{align:'center'});
  doc.setCharSpace(0);
  return ny;
}

function coverSign(){
  flourish(PW/2,259,40,C.rosePale);
  doc.setFont(F.util,'normal'); doc.setFontSize(7.2); doc.setTextColor(...C.faint);
  doc.setCharSpace(0.85);
  doc.text('LEITURA POR @MATRIXDODESTINO',PW/2,268,{align:'center'});
  doc.setCharSpace(0);
}

/* capa dos produtos de linha: três arcanos no eixo central, lidos de baixo para cima */
function coverTrio(kicker,name,subtitle,dateLabel,trio,roles){
  newPage();
  coverHead(kicker,name,subtitle,dateLabel);

  const cx=PW/2, ys=[232,182,132];      /* base, meio, topo */
  const fills=[C.dark,C.violet,C.rose];

  /* fios de ligação entre os blocos, com losango no meio */
  doc.setDrawColor(...C.rosePale); doc.setLineWidth(0.9);
  [[ys[0]-21,ys[1]+21],[ys[1]-21,ys[2]+21]].forEach(([a,b])=>{
    doc.line(cx,a,cx,b);
    diamond(cx,(a+b)/2,1.6,C.rose);
  });

  trio.forEach((v,i)=>{
    const yy=ys[i], rr=10.4;
    doc.setFont(F.util,'normal'); doc.setFontSize(7.2); doc.setTextColor(...C.faint);
    doc.setCharSpace(0.6);
    doc.text(roles[i].toUpperCase(),cx,yy-16,{align:'center'});
    doc.setCharSpace(0);
    doc.setFillColor(...C.paper); doc.circle(cx,yy,rr+2.6,'F');
    doc.setDrawColor(...C.rosePale); doc.setLineWidth(0.4); doc.circle(cx,yy,rr+2.6,'S');
    doc.setFillColor(...fills[i]); doc.circle(cx,yy,rr,'F');
    doc.setFont(F.util,'normal'); doc.setFontSize(16); doc.setTextColor(...C.cream);
    doc.text(String(v),cx,yy+mm(16)*0.36,{align:'center'});
    doc.setFont(F.titleIt,'normal'); doc.setFontSize(12.5); doc.setTextColor(...C.ink);
    doc.text(ARC[v],cx,yy+17.5,{align:'center'});
  });

  coverSign();
}

/* ---------- capa da Matriz Completa ---------- */
function coverCompleta(name,dateLabel){
  newPage();
  coverHead('MATRIZ DO DESTINO',name,'Leitura completa da sua matriz',dateLabel);

  /* octagrama */
  octaglyph(PW/2,142,27);

  /* sumário em duas colunas, bloco centralizado */
  const itens=['Vida passada','Vida atual','Energia anual','Vida amorosa','Carreira',
               'Karma material','Karma materno e paterno','Zona de retrato',
               'Desejos da alma','Previsões','Programas da matriz'];
  const colW=66, gap=14, bloco=colW*2+gap;
  const x0=(PW-bloco)/2;
  let sy=200;
  doc.setDrawColor(...C.rosePale); doc.setLineWidth(0.3);
  doc.line(x0+6,sy-11,x0+bloco-6,sy-11);
  itens.forEach((t,i)=>{
    const col=i<6?0:1, row=i%6;
    const x=x0+col*(colW+gap), yy=sy+row*8.6;
    doc.setFont(F.util,'normal'); doc.setFontSize(7.6); doc.setTextColor(...C.rose);
    doc.text(String(i+1).padStart(2,'0'),x,yy);
    doc.setFont(F.titleIt,'normal'); doc.setFontSize(11.4); doc.setTextColor(...C.ink);
    doc.text(t,x+9,yy);
  });
  doc.setDrawColor(...C.rosePale); doc.setLineWidth(0.3);
  doc.line(x0+6,sy+6*8.6-1.5,x0+bloco-6,sy+6*8.6-1.5);

  coverSign();
}


/* ---------- o octagrama ---------- */
function chart(r,meetSet){
  newPage();
  doc.setFont(F.utilM,'normal'); doc.setFontSize(7.4); doc.setTextColor(...C.violet);
  doc.setCharSpace(1.0); doc.text('SEU OCTAGRAMA',ML,y); doc.setCharSpace(0);
  y+=4; h2('O mapa da sua alma');

  const cx=PW/2, cy=152, R=56;
  doc.addImage(IMGDATA.glow,'PNG',cx-R*1.9,cy-R*1.9,R*3.8,R*3.8,'glow','FAST');
  const DIRS8=['W','NW','N','NE','E','SE','S','SW'];
  const ANG={E:0,SE:45,S:90,SW:135,W:180,NW:225,N:270,NE:315};
  const P={}; DIRS8.forEach(d=>{const a=ANG[d]*Math.PI/180;P[d]=[cx+R*Math.cos(a),cy+R*Math.sin(a)]});
  const lp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  const at=(d,f)=>lp([cx,cy],P[d],f);

  /* ---------- aro dos 80 anos ---------- */
  const rimR=R+9.5, marks=rimValues(r);
  const pol=(rad,ang)=>[cx+rad*Math.cos(ang),cy+rad*Math.sin(ang)];

  marks.forEach(m=>{
    const a=(m.start/80*360-180)*Math.PI/180;
    const p=pol(rimR,a);
    const hit=meetSet.has(m.start);
    const dec=(m.k===0);           /* marca de década */
    const half=(m.k===4);          /* marca de meia década */

    if(hit){ doc.setDrawColor(...C.rose); doc.setLineWidth(0.35); doc.circle(p[0],p[1],2.1,'S'); }
    doc.setFillColor(...(hit?C.rose:(dec||half)?[120,100,142]:[178,162,194]));
    doc.circle(p[0],p[1],hit?0.95:(dec||half)?0.75:0.5,'F');

    /* arcano de cada marca, logo fora do ponto */
    const q=pol(rimR+3.6,a);
    doc.setFont(F.util,'normal'); doc.setFontSize(4.6);
    doc.setTextColor(...(hit?C.rose:[150,134,166]));
    doc.text(String(m.val),q[0],q[1]+0.6,{align:'center'});

    /* idade: década e meia década */
    if(dec||half){
      const age=m.decade*10+(half?5:0);
      const t=pol(rimR+8.6,a);
      doc.setFont(F.util,'normal'); doc.setFontSize(dec?6.2:5.4);
      doc.setTextColor(...(dec?C.soft:C.faint));
      doc.text(dec?(String(age)+' anos'):String(age),t[0],t[1]+0.8,{align:'center'});
    }
  });

  /* ---------- estrutura ---------- */
  doc.setDrawColor(178,160,196); doc.setLineWidth(0.28);
  const poly=ds=>{ for(let i=0;i<ds.length;i++){ const a=P[ds[i]],b=P[ds[(i+1)%ds.length]];
    doc.line(a[0],a[1],b[0],b[1]); } };
  poly(DIRS8); poly(['N','E','S','W']); poly(['NW','NE','SE','SW']);
  DIRS8.forEach(d=>doc.line(cx,cy,P[d][0],P[d][1]));

  /* ---------- diagonal Leste–Sul: carreira em cima, amor embaixo ---------- */
  const eIn=at('E',.655), sIn=at('S',.655);
  const midP=lp(eIn,sIn,.5), moneyP=lp(eIn,sIn,.25), loveP=lp(eIn,sIn,.75);
  doc.setLineWidth(1.8);
  doc.setDrawColor(...C.greenPale); doc.line(eIn[0],eIn[1],midP[0],midP[1]);
  doc.setDrawColor(...C.rosePale);  doc.line(midP[0],midP[1],sIn[0],sIn[1]);

  /* ---------- nós ---------- */
  const tip={W:r.D,NW:r.NW.tip,N:r.M,NE:r.NE.tip,E:r.A,SE:r.SE.tip,S:r.SUM,SW:r.SW.tip};
  const N=[];
  DIRS8.forEach(d=>{
    N.push([P[d],tip[d],6.2,C.dark]);
    N.push([at(d,.80),r[d].outer,4.7,C.dark]);
    N.push([at(d,.655),r[d].inner,4.0,d==='S'?C.rose:d==='E'?C.green:C.dark]);
  });
  N.push([at('N',.36),reduce22(r.N.inner+r.center),4.0,C.green]);
  N.push([at('W',.36),reduce22(r.W.inner+r.center),4.0,C.green]);
  N.push([moneyP,r.money,4.7,C.green]);
  N.push([midP,r.mid,4.7,C.violet]);
  N.push([loveP,r.love,4.7,C.rose]);
  N.push([[cx,cy],r.center,8.4,C.violet]);
  N.forEach(([p,v,rad,col])=>{
    doc.setFillColor(...col); doc.setDrawColor(...C.paper); doc.setLineWidth(0.5);
    doc.circle(p[0],p[1],rad,'FD');
    const fs=rad*2.4;
    doc.setFont(F.util,'normal'); doc.setFontSize(fs); doc.setTextColor(...C.cream);
    doc.text(String(v),p[0],p[1]+mm(fs)*0.36,{align:'center'});
  });

  /* rótulos das duas linhas, perpendiculares à diagonal */
  doc.setFont(F.util,'normal'); doc.setFontSize(5.6); doc.setCharSpace(.4);
  doc.setTextColor(...C.green);
  doc.text('CARREIRA',lp(eIn,midP,.5)[0]+7.2,lp(eIn,midP,.5)[1]-5.2,{align:'center'});
  doc.setTextColor(...C.rose);
  doc.text('AMOR',lp(midP,sIn,.5)[0]-8.4,lp(midP,sIn,.5)[1]+5.6,{align:'center'});
  doc.setCharSpace(0);

  y=cy+R+30;
  doc.setFont(F.util,'normal'); doc.setFontSize(7); doc.setTextColor(...C.faint);
  doc.setCharSpace(.45);
  doc.text('O ANEL EXTERNO É A SUA VIDA · O NÚMERO MENOR É O ARCANO DE CADA IDADE',PW/2,y,{align:'center'});
  y+=4.4;
  doc.text('A DIAGONAL SOBE DO AMOR, NA BASE, ATÉ A CARREIRA, NO ALTO',PW/2,y,{align:'center'});
  doc.setCharSpace(0);
}

/* ---------- a leitura ---------- */
const MESES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto',
  'setembro','outubro','novembro','dezembro'];
const A=v=>({t:ARC[v]+' ('+v+')',s:'arc'});

/* ===== intérprete: desenha a lista de nós devolvida pelo servidor ===== */
function pastilhas(labels,bg){
  let px=ML, ph=9.8;
  need(ph+4,bg);
  doc.setFont(F.util,'normal'); doc.setFontSize(10.8);
  labels.forEach(lab=>{
    const w=doc.getTextWidth(lab)+11;
    if(px+w>ML+CW){ px=ML; y+=ph+3.2; need(ph+3,bg); }
    doc.setDrawColor(178,160,196); doc.setLineWidth(0.3);
    doc.setFillColor(255,255,255);
    doc.roundedRect(px,y-6.8,w,ph,4.9,4.9,'FD');
    doc.setTextColor(...C.violet); doc.setFontSize(10.8);
    doc.text(lab,px+w/2,y-0.3,{align:'center'});
    px+=w+3.2;
  });
  y+=ph+5;
}
function assinatura(gap){
  y+=gap||10;
  doc.setFont(F.util,'normal'); doc.setFontSize(7.4); doc.setTextColor(...C.faint);
  doc.setCharSpace(.55); doc.text('LEITURA POR @MATRIXDODESTINO',ML,y); doc.setCharSpace(0);
}
window.desenharLeitura=function(nos,nome){
  doc=new jsPDF({unit:'mm',format:'a4',compress:true});
  registerFonts(doc);
  page=0; clientName=nome||'Leitura';
  let bg=null;
  const o=()=>bg?{bg}:undefined;
  for(const n of nos){
    switch(n.t){
      case 'page': newPage(n.bg); bg=n.bg||null; break;
      case 'p': para(n.s,o()); break;
      case 'h2': h2(n.s,bg); break;
      case 'h3': h3(n.s,bg); break;
      case 'lead': leadIn(n.s,bg); break;
      case 'pull': pull(n.s,bg,n.label); break;
      case 'balao': balao(n.label,n.s,bg); break;
      case 'ls': luzSombra(n.l1,n.t1,n.l2,n.t2,bg); break;
      case 'rich': drawRich(n.runs,o()); break;
      case 'need': need(n.h,bg); break;
      case 'pills': pastilhas(n.labels,n.bg||bg); break;
      case 'sign': assinatura(n.gap); break;
      case 'footers': footers(); break;
      case 'chart': chart(n.r,new Set(n.meets)); bg=null; break;
      case 'coverTrio': coverTrio(n.kicker,n.name,n.subtitle,n.dateLabel,n.trio,n.roles); break;
    }
  }
  return doc;
};

})();

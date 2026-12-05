// Run in an isolated studio test tab with the built-in catalogue and default fit offsets.
async function checkFitPairs(){
 const groups=cats.map((_,slot)=>base.filter(it=>it.cat<3&&wardrobeSlot(it)===slot));
 const [tops,bottoms,shoes,outers]=groups;
 const stage=$('figure'),saved=s.picks,cv=newCanvas(160,272);
 cv.id='figure';stage.replaceWith(cv);
 const g=cv.getContext('2d',{willReadFrequently:true}),scale=g.setTransform.bind(g);
 const ratio=cv.width/500;
 g.setTransform=(a,b,c,d,e,f)=>scale(a*ratio,b*ratio,c*ratio,d*ratio,e*ratio,f*ratio);
 const atX=x=>Math.round((250+.816*x)*ratio),atY=y=>Math.round((12+.816*y)*ratio);
 const report={cases:0,total:tops.length*bottoms.length*(outers.length+1),failures:0,examples:[]};
 window.fitPairAudit=report;
 try{
  for(let pass=0;pass<3;pass++){
   for(const it of [...tops,...outers]){s.picks=[tops[0].id,1,2,-1];s.picks[wardrobeSlot(it)]=it.id;draw()}
   for(const it of bottoms){s.picks=[13,it.id,2,-1];draw()}
   await Promise.all([...images.values()].map(im=>im.decode()));
  }
  // Native-resolution regression: the old studio neck produced a visible skin spur
  // outside the left collar of the denim trucker. Check the reported outfit directly.
  cv.replaceWith(stage);
  s.picks=[13,201,212,208];draw();
  const spur=stage.getContext('2d').getImageData(Math.round(250-41*shoulderScale(visibleTop())*.816),Math.round(12+160*.816),1,1).data;
  if(spur[3]>30 && spur[0]>spur[1]+12 && spur[1]>spur[2]+4){report.failures++;report.examples.push(['trucker collar spill',spur[3]])}
  // An overlapping arm photo made a visible step midway down each bare arm.
  for(const tee of tops.filter(it=>runLayer(it)&&it.shape===2)){
   s.picks=[tee.id,200,212,-1];draw();
   for(const side of [-1,1]){
    const x=Math.round(250+.816*(side<0?-151:90)),y=Math.round(12+.816*320);
    const patch=stage.getContext('2d').getImageData(x,y,50,34).data;
    let lastEdge;
    for(let row=0;row<34;row++){
     let edge;
     for(let col=0;col<50;col++){const px=side<0?col:49-col;if(patch[(row*50+px)*4+3]>140){edge=px;break}}
     if(edge===undefined||(lastEdge!==undefined&&Math.abs(edge-lastEdge)>2)){
      report.failures++;report.examples.push(['bare arm edge',tee.id,side,row]);break
     }
     lastEdge=edge;
    }
   }
  }
  // A floating strip of hood lining used to cross the throat above the zipper.
  for(const shell of outers.filter(it=>runLayer(it)&&it.shape===8)){
   s.picks=[tops.find(it=>runLayer(it)&&it.shape===5).id,200,212,shell.id];draw();
   const neck=stage.getContext('2d').getImageData(245,137,10,7).data;
   for(let i=0;i<neck.length;i+=4){
    if(neck[i+3]<245||neck[i]<neck[i+1]+8||neck[i+1]<neck[i+2]+3){
     report.failures++;report.examples.push(['hood lining across throat',shell.id]);break;
    }
   }
  }
  stage.replaceWith(cv);
  // Switching any upper layer must keep the same portrait, including its silhouette.
  let referenceFace,referenceChin;
  for(const it of [...tops,...outers]){
   s.picks=[13,1,2,-1];s.picks[wardrobeSlot(it)]=it.id;draw();
   const x=atX(-72),y=atY(0);
   const face=g.getImageData(x,y,atX(72)-x,atY(132)-y).data;
   const chin=g.getImageData(atX(-7),atY(135),atX(7)-atX(-7),atY(148)-atY(135)).data;
   if(referenceChin && chin.some((v,i)=>v!==referenceChin[i])){report.failures++;report.examples.push(['garment on chin',it.id])}
   referenceChin=chin;
   if(!referenceFace){referenceFace=face;if(!face.some((v,i)=>i%4===3&&v>200))throw Error('Missing studio face')}
   else if(face.some((v,i)=>v!==referenceFace[i])){report.failures++;report.examples.push(['model identity',it.id])}
  }
  // Change only the inner shirt, then compare the actual fitted pixels at the neckline and lapels.
  report.outerChecks=0;
  for(const outer of outers){
   const opening=openingFor(outer);
   const snap=inner=>{s.picks=[inner,200,212,outer.id];draw();return g.getImageData(0,0,cv.width,cv.height).data};
   const plain=snap(13),striped=snap(211);
   let inside=0,outside=0;
   for(let y=atY(120);y<atY(410);y++)for(let x=atX(-110);x<=atX(110);x++){
    const i=(y*cv.width+x)*4;
    if(Math.max(...[0,1,2].map(k=>Math.abs(plain[i+k]-striped[i+k])))<20)continue;
    const mx=((x+.5)/ratio-250)/(.816*shoulderScale(outer)),my=((y+.5)/ratio-12)/.816;
    // Allow one antialiased pixel around the mask border.
    if(opening&&[-2,0,2].some(dx=>[-2,0,2].some(dy=>g.isPointInPath(opening,(mx+dx)*2*ratio,(my+dy)*2*ratio))))inside++;
    else outside++;
   }
   if(outside||opening&&!inside){report.failures++;report.examples.push(['inner switch',outer.id,inside,outside])}
   report.outerChecks++;
  }
  for(const outer of [null,...outers])for(const top of tops){
   for(const bottom of bottoms){
    s.picks=[top.id,bottom.id,shoes[0].id,outer?.id??-1];draw();
    const d=g.getImageData(0,0,cv.width,cv.height).data;
    const gaps=[];
    function band(name,x1,x2,y1,y2){
     let blank=0;for(let y=atY(y1);y<=atY(y2);y++){
      let count=0;for(let x=atX(x1);x<=atX(x2);x++)if(d[(y*cv.width+x)*4+3]>155)count++;
      if(count)blank=0;else if(++blank===2){gaps.push(name);return}
     }
    }
    band('neck',-23,23,80,177);
    for(const sign of [-1,1]){
     for(const [name,x1,x2,y1,y2] of [['sleeve/wrist',93*shoulderScale(outer||top),149*shoulderScale(outer||top),212,550],['waist',7,67,419,551],['leg',24,99,551,927],['ankle',22,102,927,983]])
      band(name+sign,sign<0?-x2:x1,sign<0?-x1:x2,y1,y2);
    }
    const visible=outer||top;
    if(visible.id===211||(!outer&&runLayer(top)&&top.shape===5)){
     // An opaque back collar passed alpha-only checks. Check exposed neck for actual skin colour.
     const from=visible.id===211?155:149,to=visible.id===211?182:158;
     for(let y=atY(from);y<=atY(to);y++){
      const i=(y*cv.width+atX(0))*4;
      if(!(d[i]>d[i+1]+8&&d[i+1]>d[i+2]+6&&d[i]>105)){gaps.push('back collar');break}
     }
    }
    if(gaps.length){report.failures++;if(report.examples.length<12)report.examples.push([s.picks.slice(),gaps])}
    report.cases++;
   }
   await new Promise(resolve=>setTimeout(resolve,0));
  }
  return report;
 }finally{s.picks=saved;cv.replaceWith(stage);draw()}
}

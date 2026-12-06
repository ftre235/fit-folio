async function checkPhotoUploads(){
 // Exercise the upload UI offline. Stub only the remote classification response.
 s=structuredClone(fresh);migrateOuterSlot();
 const assert=(ok,message)=>{if(!ok)throw Error(message)};
 const cases=[
  ['반팔 티셔츠',0],['카디건',3],['러닝 쇼츠',1],['로퍼',2]
 ];
 for(const [name,slot] of cases){
  const source=newCanvas(96,116),g=source.getContext('2d');
  g.fillStyle='#153faa';g.fillRect(12,10,72,94);
  g.fillStyle='#fff';for(let y=14;y<98;y+=14)g.fillRect(12,y,72,5);
  const blob=await new Promise(resolve=>source.toBlob(resolve));
  const transfer=new DataTransfer();transfer.items.add(new File([blob],'garment.png',{type:'image/png'}));
  const expected=profiles.find(row=>row[1]===name);
  classifierPromise=Promise.resolve(async(src,labels)=>[{label:labels.includes(expected[0])?expected[0]:fabricPatterns[1][0],score:.9}]);
  $('add').click();const f=$('form'),a=f.elements;a.pic.files=transfer.files;
  await a.pic.onchange();await Promise.resolve();
  assert(a.subtype.value===name&&+a.cat.value===slot,'wrong category '+name);
  await f.onsubmit({preventDefault(){}});
  const it=item(s.picks[slot]);
  assert(it?.styleName===name&&it.pattern==='가로 줄무늬','save failed '+name+': '+$('analysisStatus')?.textContent);
  const im=load(it.cutout);await im.decode();
  assert(frontProduct(it,im)===im,'thumbnail lost original');
  const cv=newCanvas(500,850),ctx=cv.getContext('2d');ctx.scale(2,2);
  paintLayer(ctx,it.cat,it);
  const pixels=ctx.getImageData(0,0,500,850).data;
  let blue=0,white=0;
  for(let i=0;i<pixels.length;i+=4){if(pixels[i+3]<200)continue;
   if(pixels[i+2]>pixels[i]*2)blue++;
   if(Math.min(...pixels.slice(i,i+3))>180)white++;
  }
  assert(blue>100&&white>100,'lost blue/white garment pattern '+name);
 }
 const tee=s.custom[0],id=tee.id;registerPhoto(tee);
 const form=$('form');form.elements.subtype.value='긴팔 티셔츠';form.elements.subtype.onchange();
 await form.onsubmit({preventDefault(){}});
 assert(s.custom.length===4&&item(id).styleName==='긴팔 티셔츠','edit created a duplicate or lost type');
 s.custom=[];await restorePhotos();
 assert(s.custom.length===4&&item(id).cutout&&item(id).pattern==='가로 줄무늬','wardrobe restore failed');
 return profiles.length+' types, four upload slots, original pixels, edit and IndexedDB restore';
}

import type {Mission, Chapter} from './missions';

// Draw a separate keepsake locally. Never send the chosen file or its metadata.
export async function makePostcard(file: File | undefined, card: Mission, entry: Chapter) {
  const img = new Image();
  const url = file ? URL.createObjectURL(file) : '/assets/papel/'+entry.drawing+'.webp';
  try {
    img.src=url;
    await img.decode();
    if (!img.naturalWidth || !img.naturalHeight) throw new Error('Empty image');
    await Promise.all(['54px DM','100px Parisienne','italic 75px Stationery'].map(spec=>document.fonts.load(spec).catch(()=>[])));
    const canvas=document.createElement('canvas');
    const width=1500, maxPhotoWidth=width-112;
    const ratio=img.naturalHeight/img.naturalWidth;
    const height=Math.round(Math.max(820,Math.min(1770,maxPhotoWidth*ratio)));
    const photoWidth=Math.min(maxPhotoWidth, height/ratio);
    const photoHeight=photoWidth*ratio;
    canvas.width=width;
    canvas.height=height+454;
    const ctx=canvas.getContext('2d',{alpha:false});
    if(!ctx)throw new Error('Canvas unavailable');
    ctx.fillStyle='#fffefb';
    ctx.fillRect(0,0,width,canvas.height);
    ctx.fillStyle=file?'#eff2ec':'#f3f5ef';
    ctx.fillRect(56,56,maxPhotoWidth,height);
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(img,(width-photoWidth)/2,56+(height-photoHeight)/2,photoWidth,photoHeight);
    const ink='#34402a', sage='#607253';
    // The sample uses the same blank date cards as the invitation.
    if(!file&&entry.drawing==='novios'){
      ctx.fillStyle=ink;
      ctx.textAlign='center';
      ctx.font='italic 218px Stationery,serif';
      for(const [x,a,n] of [[.344,-.076,'18'],[.613,.087,'09']] as const){
        ctx.save();ctx.translate(56+photoWidth*x,56+photoHeight*.676);ctx.rotate(a);
        ctx.fillText(n,0,0,222);ctx.restore();
      }
    }
    if(!file&&entry.drawing==='despedida'){
      ctx.fillStyle=ink;
      ctx.textAlign='center';
      ctx.font='italic 73px Stationery,serif';
      ctx.fillText('Con cariño,',56+photoWidth*.489,56+photoHeight*.486);
      ctx.font='83px Parisienne,cursive';
      ctx.fillText('Andrea & Alberto',56+photoWidth*.489,56+photoHeight*.562,610);
    }
    ctx.translate(0,height+56);
    ctx.fillStyle=ink;
    ctx.textAlign='left';
    ctx.font='italic 82px Stationery,serif';
    ctx.fillText(card.caption,70,133,1096);
    ctx.font='74px Parisienne,cursive';
    ctx.fillText('Andrea & Alberto',72,254,765);
    ctx.strokeStyle='#a5af9c';
    ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(70,301);ctx.lineTo(1430,301);ctx.stroke();
    ctx.fillStyle=sage;
    ctx.font='35px DM,sans-serif';
    ctx.fillText('CÁCERES   ·   '+entry.date,72,360);
    ctx.textAlign='right';
    ctx.fillText('EL CARRETE SECRETO   /   '+entry.label.toLocaleUpperCase('es'),1428,360);
    ctx.translate(1300,149);
    ctx.rotate(.16);
    ctx.lineWidth=4;
    ctx.strokeStyle=sage;
    for(const radius of [129,115]){
      ctx.beginPath();ctx.arc(0,0,radius,0,2*Math.PI);ctx.stroke();
    }
    ctx.textAlign='center';
    ctx.font='29px DM,sans-serif';
    ctx.fillText('DOY FE',0,-66);
    ctx.font='23px DM,sans-serif';
    ctx.fillText('EL COPILOTO',0,80,155);
    for(const [x,y,a] of [[-54,-3,-.55],[-20,-30,-.18],[20,-30,.18],[54,-3,.55]]){
      ctx.beginPath();ctx.ellipse(x,y,13,19,a,0,Math.PI*2);ctx.fill();
    }
    ctx.beginPath();ctx.moveTo(0,-6);
    ctx.bezierCurveTo(23,-6,68,61,17,45);ctx.quadraticCurveTo(0,39,-17,45);
    ctx.bezierCurveTo(-68,61,-23,-6,0,-6);ctx.fill();
    const blob = await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Export unavailable')),'image/jpeg',.94));
    return blob;
  } finally {
    if (file) URL.revokeObjectURL(url);
    img.removeAttribute('src');
  }
}

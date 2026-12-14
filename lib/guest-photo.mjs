import sharp from 'sharp';

async function renderable(content){
 const brand=Buffer.from(content,0,Math.min(16,content.byteLength)).toString('ascii',4,12);
 if(!/^ftyp(?:heic|heix|heim|heis|heif|mif1|msf1)$/.test(brand))return sharp(content,{limitInputPixels:81000000,failOn:'error'}).rotate();
 // The default Sharp binary on Vercel has no HEVC codec. Decode in the server
 // process and feed only raw pixels to the encoder. HEIF handles orientation.
 const {default:heif}=await import('libheif-js/wasm-bundle.js');
 const images=new heif.HeifDecoder().decode(new Uint8Array(content));
 try{
  const first=images[0];
  const width=first.get_width(),height=first.get_height();
  if(!width||!height||width*height>51000000)throw Error('Imagen demasiado grande.');
  const raw={data:new Uint8ClampedArray(width*height*4),width,height};
  const image=await new Promise((resolve,reject)=>first.display(raw,data=>data?resolve(data):reject(Error('HEIF no compatible'))));
  return sharp(Buffer.from(image.data.buffer),{raw:{width,height,channels:4}});
 }finally{for(const image of images)image.free?.();}
}

// Never redirect a guest to a signed original on a decoding failure.
export async function guestPhoto(source, thumbnail, download, fallback) {
 const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
 const signal=AbortSignal.timeout(18000);
 for(const url of [source,fallback].filter(Boolean)){
  try{
   const response=await fetch(url,{cache:'no-store',signal,redirect:'error'});
   if(!response.ok||Number(response.headers.get('content-length'))>52428800)continue;
   const content=await response.arrayBuffer();
   if(content.byteLength>52428800)continue;
   const size=thumbnail?480:2048;
   const pipeline=(await renderable(content)).resize({width:size,height:size,fit:'inside',withoutEnlargement:true})
    .flatten({background:'#ffffff'}).timeout({seconds:6});
   let jpeg=await pipeline.clone().jpeg({quality:thumbnail?82:91}).toBuffer();
   if(jpeg.length>4000000)jpeg=await pipeline.jpeg({quality:78}).toBuffer();
   if(jpeg.length>4000000)continue;
   return new Response(new Uint8Array(jpeg),{headers:{...headers,'Content-Type':'image/jpeg',
    'Content-Disposition':(download?'attachment':'inline')+'; filename="recuerdo.jpg"'}});
  }catch{if(signal.aborted)break;}
 }
 return Response.json({error:'No se pudo preparar la copia de esta foto.'},{status:422,headers});
}

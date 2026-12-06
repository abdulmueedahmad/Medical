// Generate installable app icons from the existing official website logo.
import sharp from 'sharp';
import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const dir=new URL('../public/',import.meta.url);
const source=fileURLToPath(new URL('assets/logo.jpg',dir));
const white='#ffffff';
async function make(size,maskable=false){
 const inner=maskable?Math.floor(size*0.84):size;
 const base=await sharp(source).rotate().resize(inner,inner,{fit:'contain',background:white}).flatten({background:white}).png().toBuffer();
 if(inner===size)return base;
 const margin=Math.floor((size-inner)/2);
 return sharp(base).extend({top:margin,left:margin,bottom:size-inner-margin,right:size-inner-margin,background:white}).png().toBuffer();
}
for(const [size,maskable] of [[180,false],[192,false],[512,false],[512,true]]){
 const name='clinic-brand-icon-'+(maskable?'maskable-':'')+size+'.png';
 const buffer=await make(size,maskable);
 const info=await sharp(buffer).metadata();
 if(info.width!==size||info.height!==size||info.format!=='png')throw Error('Invalid clinic icon');
 await writeFile(new URL(name,dir),buffer);
 await writeFile(new URL(name.replace('clinic-brand-icon-','clinic-brand-icon-v2-'),dir),buffer);
}
// Standard ICO container with a 48x48 PNG, for legacy favicon requests.
const png=await make(48);
const header=Buffer.alloc(22);
header.writeUInt16LE(1,2);header.writeUInt16LE(1,4);
header[6]=48;header[7]=48;header.writeUInt16LE(1,10);header.writeUInt16LE(32,12);
header.writeUInt32LE(png.length,14);header.writeUInt32LE(22,18);
await writeFile(new URL('favicon.ico',dir),Buffer.concat([header,png]));

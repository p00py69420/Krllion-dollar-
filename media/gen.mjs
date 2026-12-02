import { createRequire } from 'module';
const require = createRequire('/opt/npm-tools/node_modules/');
const sharp = require('sharp');
import fs from 'fs';
// Illustrated sample "photos": layered steppe / city / sea scenes, drawn as SVG then encoded as JPEG.
const scenes = [
 {sky:['#f7c59f','#fbe7d3'],sun:[0.72,0.34,0.07,'#fff4e0'],hills:['#c99b80','#a7765f','#6f4b3e'],ger:[0.3,0.74]},
 {sky:['#8fb8de','#e3eef7'],sun:[0.2,0.25,0.06,'#ffffff'],hills:['#9fb59a','#6f8f6a','#46614a'],ger:[0.66,0.76]},
 {sky:['#1d1b4a','#4a3f7a'],moon:[0.78,0.22,0.05],stars:1,hills:['#2e2a5a','#221f45','#15132e'],lights:1},
 {sky:['#f3b6b9','#fde8e4'],sun:[0.5,0.5,0.12,'#fff1ec'],sea:'#e6a8ad',hills:null},
 {sky:['#cfe3ea','#f4f7f2'],snow:1,hills:['#e9eef0','#c9d6dc','#9fb1bb'],ger:[0.48,0.78]},
 {sky:['#ffd9a8','#ffefd9'],sun:[0.25,0.6,0.09,'#ffe3b8'],hills:['#d8a86c','#b97f4b','#7b5232']},
 {sky:['#2b3e6b','#e98f6f'],sun:[0.55,0.72,0.1,'#ffd0a0'],sea:'#3b4f7e',hills:null},
 {sky:['#b9d7c2','#eef5ea'],flowers:1,hills:['#93b48b','#6d9367','#4f7350']},
 {sky:['#0f1133','#2b2560'],moon:[0.3,0.2,0.04],stars:1,hills:['#1f1c48','#17153a','#0d0c26'],ger:[0.62,0.8],glow:1},
 {sky:['#e7d4f0','#fbf1f6'],sun:[0.8,0.3,0.05,'#ffffff'],hills:['#c9b3d6','#a68cb8','#7c6491']},
 {sky:['#a6d1e6','#fdf6e9'],sea:'#7fb3cc',sun:[0.15,0.3,0.05,'#fffaf0'],hills:null,boat:1},
 {sky:['#f9cfa0','#f6e0c8'],hills:['#e0b48a','#c18f67','#93664a'],sun:[0.62,0.42,0.08,'#fff0d8'],ger:[0.22,0.79]},
];
function rnd(seed){let s=seed;return()=>((s=Math.imul(s^s>>>15,2246822507)^Math.imul(s^s>>>13,3266489909),(s>>>=0)/4294967296))}
function hill(w,h,base,amp,seed,col){const r=rnd(seed+7);let d=`M0 ${h} L0 ${base*h}`;const n=6;for(let i=1;i<=n;i++){const x=w*i/n,cx=w*(i-.5)/n;d+=` Q${cx} ${(base-amp*(r()+.2))*h} ${x} ${(base-amp*.3*r())*h}`}return `<path d="${d} L${w} ${h} Z" fill="${col}"/>`}
function svg(s,i,W=1200,H=900){
 let o=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s.sky[0]}"/><stop offset="1" stop-color="${s.sky[1]}"/></linearGradient><radialGradient id="v" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></radialGradient><radialGradient id="sg"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#g)"/>`;
 const r=rnd(i*31+5);
 if(s.stars)for(let k=0;k<140;k++)o+=`<circle cx="${r()*W}" cy="${r()*H*.6}" r="${r()*1.8+.4}" fill="#fff" opacity="${.3+r()*.7}"/>`;
 if(s.sun){const[x,y,rr,c]=s.sun;o+=`<circle cx="${x*W}" cy="${y*H}" r="${rr*W*2.2}" fill="url(#sg)" opacity=".5"/><circle cx="${x*W}" cy="${y*H}" r="${rr*W}" fill="${c}"/>`}
 if(s.moon){const[x,y,rr]=s.moon;o+=`<circle cx="${x*W}" cy="${y*H}" r="${rr*W*3}" fill="url(#sg)" opacity=".25"/><circle cx="${x*W}" cy="${y*H}" r="${rr*W}" fill="#f3efe0"/><circle cx="${x*W+rr*W*.45}" cy="${y*H-rr*W*.2}" r="${rr*W*.9}" fill="${s.sky[0]}"/>`}
 if(s.sea){o+=`<rect y="${H*.62}" width="${W}" height="${H*.38}" fill="${s.sea}"/>`;for(let k=0;k<22;k++){const y=H*.64+r()*H*.34;o+=`<rect x="${r()*W}" y="${y}" width="${60+r()*200}" height="3" rx="1.5" fill="#fff" opacity="${.15+r()*.3}"/>`}
  if(s.boat)o+=`<path d="M${W*.6} ${H*.6} l90 0 l-15 22 l-60 0z" fill="#2c4a5e"/><path d="M${W*.64} ${H*.6} l0 -90 l50 80z" fill="#fff"/>`}
 if(s.hills){const b=[.62,.72,.84];s.hills.forEach((c,k)=>o+=hill(W,H,b[k],.12-.02*k,i*10+k,c))}
 if(s.snow)for(let k=0;k<90;k++)o+=`<circle cx="${r()*W}" cy="${r()*H}" r="${r()*3+1}" fill="#fff" opacity=".8"/>`;
 if(s.flowers)for(let k=0;k<60;k++){const x=r()*W,y=H*.78+r()*H*.2;o+=`<circle cx="${x}" cy="${y}" r="${5+r()*6}" fill="${['#f4d35e','#f7a1b5','#ffffff','#e86a92'][k%4]}"/>`}
 if(s.ger){const[x,y]=s.ger,gx=x*W,gy=y*H;o+=`<ellipse cx="${gx}" cy="${gy+8}" rx="110" ry="14" fill="#000" opacity=".15"/><rect x="${gx-90}" y="${gy-60}" width="180" height="66" rx="8" fill="#f6f2ea"/><path d="M${gx-100} ${gy-56} Q${gx} ${gy-128} ${gx+100} ${gy-56}Z" fill="#efe8dc"/><rect x="${gx-90}" y="${gy-34}" width="180" height="8" fill="#b94a48"/><rect x="${gx-18}" y="${gy-40}" width="36" height="46" rx="3" fill="#c0503c"/><rect x="${gx-14}" y="${gy-108}" width="28" height="10" rx="3" fill="#ddd2c0"/>${s.glow?`<rect x="${gx-14}" y="${gy-36}" width="28" height="40" fill="#ffcf6e"/><circle cx="${gx}" cy="${gy-14}" r="90" fill="#ffcf6e" opacity=".12"/>`:''}`}
 if(s.lights)for(let k=0;k<70;k++){const x=r()*W,y=H*.78+r()*H*.2;o+=`<circle cx="${x}" cy="${y}" r="${1.5+r()*2.5}" fill="${['#ffd27a','#fff2c4','#f7a26b'][k%3]}"/>`}
 return o+`<rect width="${W}" height="${H}" fill="url(#v)"/></svg>`;
}
fs.mkdirSync('photos',{recursive:true});fs.mkdirSync('thumbs',{recursive:true});
for(const [i,s] of scenes.entries()){
 const b=Buffer.from(svg(s,i));
 await sharp(b).jpeg({quality:80,mozjpeg:true}).toFile(`photos/p${String(i+1).padStart(2,'0')}.jpg`);
 await sharp(b).resize(420).jpeg({quality:70,mozjpeg:true}).toFile(`thumbs/t${String(i+1).padStart(2,'0')}.jpg`);
}
// Sample "voice note": soft music-box arpeggio, 8-bit 11025 Hz WAV.
const sr=11025,dur=5.5,n=Math.floor(sr*dur),data=Buffer.alloc(n);
const notes=[[0,523.25],[.45,659.25],[.9,783.99],[1.35,1046.5],[2.2,880],[2.65,783.99],[3.1,659.25],[3.55,523.25]];
for(let k=0;k<n;k++){const t=k/sr;let v=0;for(const[s,f]of notes){if(t>=s){const tt=t-s;v+=Math.sin(2*Math.PI*f*tt)*Math.exp(-tt*2.6)*.22+Math.sin(4*Math.PI*f*tt)*Math.exp(-tt*5)*.05}}data[k]=Math.max(0,Math.min(255,Math.round(128+v*127)))}
const h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+n,4);h.write('WAVE',8);h.write('fmt ',12);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(sr,24);h.writeUInt32LE(sr,28);h.writeUInt16LE(1,32);h.writeUInt16LE(8,34);h.write('data',36);h.writeUInt32LE(n,40);
fs.writeFileSync('sample-voice.wav',Buffer.concat([h,data]));

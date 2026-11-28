import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import jsQR from 'jsqr';
test('Le QR de retrait Cintre est décodable par le scanner',()=>{const source=readFileSync('public/app.js','utf8'),body=source.slice(source.indexOf('function qr(s){'));const qr=new Function('T',body+';return qr;')((fr)=>fr);for(const code of ['CT-0123456789','CT-ABCDEF1234']){const svg=qr(code),pixels=new Uint8ClampedArray(29*8*29*8*4).fill(255),w=29*8;for(const [,x,y] of svg.matchAll(/M(\d+) (\d+)h1v1h-1z/g)){for(let dy=0;dy<8;dy++)for(let dx=0;dx<8;dx++){const n=((Number(y)*8+dy)*w+Number(x)*8+dx)*4;pixels[n]=pixels[n+1]=pixels[n+2]=0}}assert.equal(jsQR(pixels,w,w)?.data,code)}});

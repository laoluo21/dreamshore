// The handwriting on the back of the photographs: only the characters that can ever be written there.
//   node tools/nap-town/pack-hand.mjs <dir with node_modules/{subset-font,@fontsource/long-cang}>[:<dir>…]
// Writes public/assets/nap-town/hand.woff2. Long Cang, SIL Open Font License 1.1 (see docs/credits.md).
import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),deps=(process.argv[2]||'').split(':'),find=p=>deps.map(d=>path.join(d,'node_modules',p)).find(f=>fs.existsSync(f));
const main=find('subset-font'),font=find('@fontsource/long-cang/files/long-cang-chinese-simplified-400-normal.woff2');
if(!main||!font)throw new Error('subset-font and @fontsource/long-cang are needed: npm i them in a scratch folder and pass it');
const subset=createRequire(path.join(main,'package.json'))(main),wanted=new Set('0123456789 .,:·—…、。，！？「」“”');
// every Chinese character in a string literal of the modules that write captions, comments left out
for(const f of ['nap-people.ts','nap-captions.ts'])for(const line of fs.readFileSync(path.join(root,'src',f),'utf8').split('\n'))for(const [s] of line.replace(/\/\/.*$|^\s*\*.*$|\/\*.*?\*\//g,'').matchAll(/'[^'\n]*'|`[^`\n]*`/g))for(const c of s)if(c>='\u3400'&&c<='\u9fff')wanted.add(c);
const text=[...wanted].sort().join(''),out=await subset(fs.readFileSync(font),text,{targetFormat:'woff2'}),file=path.join(root,'public/assets/nap-town/hand.woff2');
fs.writeFileSync(file,out);console.log(`${wanted.size} characters, ${(out.length/1024).toFixed(0)} KB → ${path.relative(root,file)}`);

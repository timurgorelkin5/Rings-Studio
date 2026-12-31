// Reproduce a fully offline browser release without modifying native builds.
// Usage: node build-web.mjs [output.html]
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
const dest=process.argv[2]||path.join(root,'release',`Rings-Studio-${pkg.version}-Web.html`);
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'rings-web-'));
function run(args){const r=spawnSync(process.execPath,args,{cwd:root,env:{...process.env,VITE_MOBILE:'0'},stdio:'inherit'});if(r.status!==0)throw Error('Web build failed: '+r.status)}
try{
 run(['node_modules/typescript/bin/tsc','--noEmit']);
 run(['node_modules/vite/bin/vite.js','build','--outDir',dir,'--emptyOutDir']);
 let html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
 // Vite emits one CSS and one module for this app. Refuse external content
 // and dynamic assets rather than deliver a misleading offline file.
 function contents(url){const f=path.resolve(dir,url.replace(/^\//,'')); if(!f.startsWith(dir+path.sep))throw Error('Unexpected asset URL '+url);return fs.readFileSync(f,'utf8')}
 let js=0,css=0;
 html=html.replace(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*><\/script>/gi,(_,url)=>{js++;return '<script type="module">'+contents(url).replace(/<\/script/gi,'<\\/script')+'</script>'});
 html=html.replace(/<link\b(?=[^>]*\brel=["']stylesheet["'])(?=[^>]*\bhref=["']([^"']+)["'])[^>]*>/gi,(_,url)=>{css++;return '<style>'+contents(url).replace(/<\/style/gi,'<\\/style')+'</style>'});
 if(js!==1||css!==1)throw Error(`Unexpected Vite artifacts ${js} JS ${css} CSS`);
 html=html.replace(/<title>[^<]*<\/title>/i,`<title>Rings Studio ${pkg.version} — Web</title>`);
 if(!/<html\b[^>]*\blang=/i.test(html))html=html.replace('<html>','<html lang="ru">');
 if(!/name=["']viewport["']/i.test(html))html=html.replace('</head>','<meta name="viewport" content="width=device-width,initial-scale=1"></head>');
 if(/<script\b[^>]*\bsrc=|<link\b[^>]*\bhref=|<img\b[^>]*\bsrc=["'](?!data:)/i.test(html))throw Error('Offline page still has external asset tags');
 const output=path.resolve(dest);fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,html,'utf8');
 console.log('WEB_READY '+output+' '+fs.statSync(output).size);
} finally {
 // The only recursive removal is the unique scratch directory created above.
 if(path.dirname(fs.realpathSync(dir))!==fs.realpathSync(os.tmpdir())||!path.basename(dir).startsWith('rings-web-'))throw Error('Unexpected temporary build directory '+dir);
 fs.rmSync(dir,{recursive:true,force:true});
}

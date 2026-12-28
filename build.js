import {cpSync,copyFileSync,renameSync,writeFileSync,readFileSync} from 'node:fs';
cpSync('public','dist',{recursive:true});
renameSync('dist/index.html','dist/workspace.html');
renameSync('dist/welcome.html','dist/index.html');
writeFileSync('dist/workspace.html',readFileSync('dist/workspace.html','utf8').replace('<html lang="en"', '<html data-hosted lang="en"'));
for(const [name,path] of Object.entries({
  'markdown.js':'markdown-it/dist/browser/markdown-it.umd.min.js',
  'icons.js':'lucide/dist/umd/lucide.min.js',
  'three.js':'three/build/three.module.js',
  'three.core.js':'three/build/three.core.js',
  'font.woff2':'@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2'
})) copyFileSync('node_modules/'+path,'dist/'+name);

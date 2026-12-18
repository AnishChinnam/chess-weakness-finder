import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

test('offline install includes every page and its local styles and scripts',()=>{
  const assets=vm.runInNewContext(fs.readFileSync('static/sw.js','utf8')+';ASSETS',{
    URL,self:{registration:{scope:'https://example.org/chess/'},addEventListener(){}}
  });
  const paths=new Set(assets.map(asset=>asset.split('?')[0].replace(/^\.\//,'')));
  for(const file of paths)assert.ok(fs.existsSync('static/'+file),file);
  for(const file of fs.readdirSync('static').filter(f=>f.endsWith('.html'))){
    assert.ok(paths.has(file),file);
    const html=fs.readFileSync('static/'+file,'utf8');
    for(const [,url] of html.matchAll(/(?:href|src)="([^":?]+\.(?:css|js))(?:\?[^"]*)?"/g)){
      assert.ok(paths.has(url),file+' needs '+url);
    }
  }
});

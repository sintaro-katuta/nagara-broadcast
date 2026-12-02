import test from 'node:test';
import assert from 'node:assert/strict';
import {readdir} from 'node:fs/promises';
import {checkLettersMigration} from '../scripts/letters-migration-preflight.mjs';

test('letter migration preflight requires only 0019 to be pending and verifies the result',async()=>{
 const files=(await readdir(new URL('../cloudflare/migrations/',import.meta.url))).filter(x=>x.endsWith('.sql')).sort();
 const mock=({applied=files.slice(0,-1),tables=[],columns=[]}={})=>async(_url,options)=>{
  const sql=JSON.parse(options.body).sql;
  const rows=sql.startsWith('SELECT name FROM d1_migrations')?applied.map(name=>({name})):sql.startsWith('SELECT name FROM sqlite_master')?tables.map(name=>({name})):columns.map(name=>({name}));
  return Response.json({success:true,result:[{results:rows}]});
 };
 const base={accountId:'a'.repeat(32),token:'test'};
 assert.equal(await checkLettersMigration({...base,fetcher:mock()}),true);
 assert.equal(await checkLettersMigration({...base,fetcher:mock({applied:files,tables:['letters','letter_production_slots'],columns:['id','program','name','body','created_at']}),verify:true}),true);
 await assert.rejects(checkLettersMigration({...base,fetcher:mock({applied:files})}));
 await assert.rejects(checkLettersMigration({...base,fetcher:mock({tables:['letters']})}));
 await assert.rejects(checkLettersMigration({...base,fetcher:mock({applied:[...files.slice(0,-1),'unexpected.sql']})}));
});

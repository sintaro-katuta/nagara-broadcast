import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lettersApi,cleanupLetters} from '../cloudflare/letters-api.mjs';
import worker from '../cloudflare/worker.mjs';
const sqlite=await import('node:sqlite').catch(()=>null);

test('worker keeps the public entry disabled unless explicitly enabled',async()=>{
 const request=()=>new Request('https://radio.example/api/letters/status');
 assert.equal((await worker.fetch(request(),{},{})).status,404);
 assert.deepEqual(await (await worker.fetch(request(),{LETTERS_ENABLED:'true'},{})).json(),{available:true});
});

test('anonymous receipt, restricted review, deletion and stable production selection',{skip:!sqlite&&'node:sqlite unavailable'},async()=>{
 const sql=new sqlite.DatabaseSync(':memory:');sql.exec('PRAGMA foreign_keys=ON');sql.exec(readFileSync(new URL('../cloudflare/migrations/0019_letters.sql',import.meta.url),'utf8'));
 sql.exec('CREATE TABLE account_sessions(token_hash TEXT,account_id TEXT,expires_at INTEGER); CREATE TABLE account_admins(account_id TEXT);');
 sql.exec("INSERT INTO account_sessions VALUES('hash','admin',9999999999); INSERT INTO account_admins VALUES('admin');");
 const db={prepare(q){return {bind(...args){return {async run(){return {meta:{changes:sql.prepare(q).run(...args).changes}}},async first(){return sql.prepare(q).get(...args)||null},async all(){return {results:sql.prepare(q).all(...args)}}}}}}};
 const env={DB:db},now=Date.parse('2026-12-02T00:00:00Z');let identity=null;
 const auth={verifyIdentity:async()=>identity,authorized:async request=>request.headers.get('Authorization')==='Bearer secret'};
 const send=(path,method='GET',body,headers={})=>lettersApi(new Request('https://radio.example'+path,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...headers},...(body?{body:JSON.stringify(body)}:{})}),env,auth,now);
 const value={program:'monday',name:'ねこ',body:'こんにちは',consent:true,privacyConfirmed:true};
 assert.equal((await send('/api/letters','POST',value)).status,403);
 assert.equal((await send('/api/letters','POST',{...value,accountId:'x'},{Origin:'https://radio.example'})).status,400);
 assert.equal((await send('/api/letters','POST',value,{Origin:'https://radio.example',Cookie:'session=ignored'})).status,201);
 assert.deepEqual(sql.prepare('PRAGMA table_info(letters)').all().map(row=>row.name),['id','program','name','body','created_at']);
 assert.equal((await send('/api/admin/letters')).status,401);
 identity={accountId:'admin',admin:false,sessionHash:'hash',sessionTag:'tag'};assert.equal((await send('/api/admin/letters','GET',null,{'X-Account-Session':'tag'})).status,403);
 identity.admin=true;assert.equal((await send('/api/admin/letters','GET',null,{'X-Account-Session':'wrong'})).status,409);
 const listed=await (await send('/api/admin/letters','GET',null,{'X-Account-Session':'tag'})).json();assert.equal(listed.letters.length,1);
 const claim=()=>send('/api/internal/letters','POST',{date:'2026-12-07',program:'monday'},{Authorization:'Bearer secret'});
 assert.equal((await (await claim()).json()).letter.body,'こんにちは');
 assert.equal((await (await claim()).json()).letter.body,'こんにちは');
 assert.equal((await send('/api/admin/letters?id='+listed.letters[0].id,'DELETE',null,{Origin:'https://radio.example','X-Account-Session':'tag'})).status,200);
 await send('/api/letters','POST',value,{Origin:'https://radio.example'});
 assert.equal((await (await claim()).json()).letter,null);
 await cleanupLetters(db,now+90*86400*1000);assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM letters').get().n,0);
});

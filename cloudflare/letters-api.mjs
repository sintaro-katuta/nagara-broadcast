import {validateLetter} from '../lib/letters.mjs';

const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const maxAge=90*86400;
async function readJson(request){
 const reader=request.body?.getReader();if(!reader)throw new Error();
 let size=0,chunks=[];
 for(;;){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>8192){await reader.cancel();throw new RangeError();}chunks.push(value);}
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
}
export async function cleanupLetters(db,now=Date.now()){
 await db.prepare('DELETE FROM letters WHERE created_at<=?').bind(Math.floor(now/1000)-maxAge).run();
 await db.prepare('DELETE FROM letter_production_slots WHERE created_at<=?').bind(Math.floor(now/1000)-maxAge).run();
}
export async function lettersApi(request,env,{verifyIdentity,authorized},now=Date.now()){
 const url=new URL(request.url),pathname=url.pathname;
 if(!['/api/letters','/api/letters/status','/api/admin/letters','/api/internal/letters'].includes(pathname))return null;
 if(pathname==='/api/letters/status')return request.method==='GET'?json({available:true}):json({error:'許可されていない操作です。'},405);
 const time=Math.floor(now/1000);
 if(pathname==='/api/letters'){
  if(request.method!=='POST')return json({error:'許可されていない操作です。'},405);
  if(request.headers.get('Origin')!==url.origin)return json({error:'リクエストを確認できません。'},403);
  if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type')||''))return json({error:'入力形式が正しくありません。'},415);
  let raw;try{raw=await readJson(request);}catch(error){return json({error:error instanceof RangeError?'入力が長すぎます。':'入力内容を確認してください。'},error instanceof RangeError?413:400);}
  let value;try{value=validateLetter(raw);}catch(error){return json({error:error.message},400);}
  const result=await env.DB.prepare('INSERT INTO letters(id,program,name,body,created_at) SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM letters WHERE created_at>?)<500').bind(crypto.randomUUID(),value.program,value.name,value.body,time,time-3600).run();
  if(!(result.meta?.changes??result.changes))return json({error:'現在お便りを受け付けにくくなっています。時間をおいてお試しください。'},429);
  return json({ok:true},201);
 }
 if(pathname==='/api/admin/letters'){
  const identity=await verifyIdentity(request);if(!identity?.accountId)return json({error:'ログインが必要です。'},401);
  if(identity.admin!==true)return json({error:'権限がありません。'},403);
  if(request.headers.get('X-Account-Session')!==identity.sessionTag)return json({error:'アカウントが変更されました。'},409);
  if(request.method==='GET'){
   const page=Number(url.searchParams.get('page')||'0');if(!Number.isSafeInteger(page)||page<0||page>10000)return json({error:'ページを確認できません。'},400);
   const {results}=await env.DB.prepare('SELECT l.id,l.program,l.name,l.body,l.created_at,s.production_date FROM letters l LEFT JOIN letter_production_slots s ON s.letter_id=l.id WHERE l.created_at>? ORDER BY l.created_at DESC,l.id DESC LIMIT 101 OFFSET ?').bind(time-maxAge,page*100).all();
   return json({letters:results.slice(0,100),hasMore:results.length>100});
  }
  if(request.method==='DELETE'){
   if(request.headers.get('Origin')!==url.origin)return json({error:'リクエストを確認できません。'},403);
   const id=url.searchParams.get('id');if(!id||!/^[0-9a-f-]{36}$/.test(id))return json({error:'お便りを確認できません。'},400);
   const result=await env.DB.prepare('DELETE FROM letters WHERE id=? AND EXISTS (SELECT 1 FROM account_sessions s JOIN account_admins a ON a.account_id=s.account_id WHERE s.token_hash=? AND s.account_id=? AND s.expires_at>unixepoch())').bind(id,identity.sessionHash,identity.accountId).run();
   return result.meta?.changes||result.changes?json({ok:true}):json({error:'削除できませんでした。更新して確認してください。'},409);
  }
  return json({error:'許可されていない操作です。'},405);
 }
 if(request.method!=='POST')return json({error:'許可されていない操作です。'},405);
 if(!await authorized(request,env))return json({error:'認証が必要です。'},401);
 let data;try{data=await readJson(request);}catch{return json({error:'入力内容を確認してください。'},400);}
 if(!data||!/^\d{4}-\d{2}-\d{2}$/.test(data.date||'')||!['sunday','monday','tuesday','wednesday','thursday','friday','saturday'].includes(data.program))return json({error:'入力内容を確認してください。'},400);
 await env.DB.prepare('INSERT INTO letter_production_slots(production_date,letter_id,created_at) VALUES (?,(SELECT l.id FROM letters l WHERE l.program=? AND l.created_at>? AND NOT EXISTS (SELECT 1 FROM letter_production_slots s WHERE s.letter_id=l.id) ORDER BY l.created_at,l.id LIMIT 1),?) ON CONFLICT(production_date) DO NOTHING').bind(data.date,data.program,time-maxAge,time).run();
 const row=await env.DB.prepare('SELECT l.program,l.name,l.body FROM letter_production_slots s JOIN letters l ON l.id=s.letter_id WHERE s.production_date=? AND l.created_at>?').bind(data.date,time-maxAge).first();
 if(row&&row.program!==data.program)return json({error:'番組が一致しません。'},409);
 return json({letter:row||null});
}

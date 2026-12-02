import {pathToFileURL} from 'node:url';
import {readdir} from 'node:fs/promises';
import {checkMigrationFiles} from './preflight-d1-migration.mjs';

export async function checkLettersMigration({accountId,token,fetcher=fetch,verify=false}){
 if(!/^[a-f0-9]{32}$/i.test(accountId||'')||!token)throw new Error('D1 read configuration missing');
 await checkMigrationFiles();
 const endpoint=`https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/27cb398e-0c26-4740-804d-f6bd49f75764/query`;
 async function query(sql){const response=await fetcher(endpoint,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({sql}),redirect:'error',signal:AbortSignal.timeout(10000)});if(!response.ok)throw new Error('D1 preflight failed');const body=await response.json();if(!body.success||!Array.isArray(body.result?.[0]?.results))throw new Error('Invalid D1 response');return body.result[0].results;}
 const files=(await readdir(new URL('../cloudflare/migrations/',import.meta.url))).filter(x=>/^\d{4}_[\w-]+\.sql$/.test(x)).sort();
 const expected=verify?files:files.filter(x=>x!=='0019_letters.sql');
 const applied=(await query('SELECT name FROM d1_migrations ORDER BY name')).map(x=>x.name).sort();
 if(applied.length!==expected.length||applied.some((name,i)=>name!==expected[i]))throw new Error('Unexpected D1 migration history');
 const objects=await query("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('letters','letter_production_slots') ORDER BY name");
 const names=objects.map(x=>x.name).sort();if(verify?(names.join(',')!=='letter_production_slots,letters'):names.length!==0)throw new Error('Unexpected letters schema');
 if(verify){const columns=await query("PRAGMA table_info('letters')");if(columns.map(x=>x.name).join(',')!=='id,program,name,body,created_at')throw new Error('Unexpected letters columns');}
 return true;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{await checkLettersMigration({accountId:process.env.CLOUDFLARE_ACCOUNT_ID,token:process.env.CLOUDFLARE_D1_READ_TOKEN,verify:process.argv.includes('--verify')});console.log('Letter migration preflight passed');}catch(e){console.error(e.message);process.exitCode=1;}}

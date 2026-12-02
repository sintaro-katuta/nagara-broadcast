import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('letter form keeps a failed submission and sends no cookies',async(t)=>{
 const names=['letter-dialog','letter-form','letter-review','letter-success','letter-program','letter-name','letter-body','letter-consent','letter-privacy-confirmed','letter-close','letter-done','letter-count','letter-review-program','letter-review-name','letter-review-body','letter-review-title','letter-error','letter-edit','letter-send'];
 const elements=Object.fromEntries(names.map(id=>[id,{hidden:false,disabled:false,value:'',textContent:'',checked:false,focus(){},addEventListener(){},querySelector(){return {focus(){}}}}]));
 const dialog=elements['letter-dialog'];dialog.showModal=()=>{dialog.open=true};dialog.close=()=>{dialog.open=false};
 elements['letter-program'].add=()=>{};elements['letter-program'].selectedOptions=[{textContent:'何でもマンデー'}];
 elements['letter-name'].value='ねこ';elements['letter-body'].value='こんにちは';elements['letter-program'].value='monday';elements['letter-consent'].checked=true;elements['letter-privacy-confirmed'].checked=true;
 t.mock.method(globalThis,'fetch',async(url,options)=>{if(url==='/api/letters/status')return Response.json({available:true});assert.equal(options.credentials,'omit');assert.equal(options.referrerPolicy,'no-referrer');assert.equal(JSON.parse(options.body).privacyConfirmed,true);return Response.json({error:'送信に失敗しました。'},{status:500});});
 const oldOption=globalThis.Option,oldDocument=globalThis.document;
 globalThis.Option=function(){};globalThis.document={getElementById:id=>elements[id],activeElement:{focus(){}}};
 t.after(()=>{globalThis.Option=oldOption;globalThis.document=oldDocument;});
 const source=(await readFile(new URL('../public/letter-ui.js',import.meta.url),'utf8')).replace("import {programs} from '/programs.js';","const programs=[{name:'番組',image:'monday'}];");
 const {makeLetterUI}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 const ui=makeLetterUI();assert.equal(await ui.open(),true);
 elements['letter-form'].onsubmit({preventDefault(){}});await elements['letter-send'].onclick();
 assert.equal(elements['letter-error'].textContent,'送信に失敗しました。');assert.equal(elements['letter-body'].value,'こんにちは');assert.equal(elements['letter-review'].hidden,false);
});

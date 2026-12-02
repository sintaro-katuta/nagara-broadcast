import test from 'node:test';
import assert from 'node:assert/strict';
import {validateLetter} from '../lib/letters.mjs';

const valid={program:'monday',name:'  こもれび  ',body:'  こんにちは  ',consent:true,privacyConfirmed:true};
test('valid letters are normalized',()=>assert.deepEqual(validateLetter(valid),{program:'monday',name:'こもれび',body:'こんにちは',consent:true,privacyConfirmed:true}));
test('rejects missing, invalid and overlong fields',()=>{
 for(const change of [{program:'unknown'},{name:'  '},{name:'a'.repeat(41)},{body:'\n '},{body:'a'.repeat(1201)},{consent:false},{consent:'true'},{privacyConfirmed:false},{privacyConfirmed:undefined}])assert.throws(()=>validateLetter({...valid,...change}));
 assert.throws(()=>validateLetter(null));
 assert.throws(()=>validateLetter({...valid,accountId:'123'}));
});

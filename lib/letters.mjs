import {programs} from '../public/programs.js';

// The browser's maxlength uses UTF-16 code units; enforce the same limits here.
export function validateLetter(value){
 if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('入力内容を確認してください。');
 if(Object.keys(value).some(key=>!['program','name','body','consent','privacyConfirmed'].includes(key)))throw new Error('入力内容を確認してください。');
 const {program,name,body,consent,privacyConfirmed}=value;
 if(typeof program!=='string'||!programs.some(item=>item.image===program))throw new Error('番組を選んでください。');
 if(typeof name!=='string'||!name.trim()||name.length>40)throw new Error('ラジオネームは40文字以内で入力してください。');
 if(typeof body!=='string'||!body.trim()||body.length>1200)throw new Error('お便りは1200文字以内で入力してください。');
 if(consent!==true)throw new Error('番組内での紹介への同意が必要です。');
 if(privacyConfirmed!==true)throw new Error('個人情報が含まれていないことを確認してください。');
 return {program,name:name.trim(),body:body.trim(),consent:true,privacyConfirmed:true};
}

import {programs} from '/programs.js';

export function makeLetterUI(){
 const $=id=>document.getElementById(id),dialog=$('letter-dialog'),form=$('letter-form'),review=$('letter-review'),success=$('letter-success');
 for(const program of [...programs.slice(1),programs[0]])$('letter-program').add(new Option(program.name,program.image));
 let opener=null;
 async function open(){
  try{const response=await fetch('/api/letters/status',{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'});if(!response.ok||(await response.json()).available!==true)throw new Error();}
  catch{return false;}
  opener=document.activeElement;if(!dialog.open)dialog.showModal();$('letter-close').focus();return true;
 }
 function close(){if(!$('letter-send').disabled)dialog.close();}
 $('letter-close').onclick=close;$('letter-done').onclick=close;
 dialog.addEventListener('cancel',event=>{if($('letter-send').disabled)event.preventDefault();});
 dialog.addEventListener('close',()=>{if(success.hidden===false){form.reset();$('letter-count').textContent='0';success.hidden=true;form.hidden=false;}opener?.focus();});
 $('letter-body').oninput=()=>$('letter-count').textContent=String($('letter-body').value.length);
 form.onsubmit=event=>{event.preventDefault();if(!$('letter-name').value.trim()||!$('letter-body').value.trim()){ $('letter-name').value=$('letter-name').value.trim();$('letter-body').value=$('letter-body').value.trim();form.reportValidity();return;}
  $('letter-review-program').textContent=$('letter-program').selectedOptions[0].textContent;$('letter-review-name').textContent=$('letter-name').value.trim();$('letter-review-body').textContent=$('letter-body').value.trim();form.hidden=true;review.hidden=false;$('letter-error').textContent='';$('letter-review-title').focus();};
 $('letter-edit').onclick=()=>{review.hidden=true;form.hidden=false;$('letter-body').focus();};
 $('letter-send').onclick=async()=>{
  const button=$('letter-send');button.disabled=true;$('letter-edit').disabled=true;$('letter-error').textContent='';button.textContent='送信中…';
  try{const response=await fetch('/api/letters',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},body:JSON.stringify({program:$('letter-program').value,name:$('letter-name').value,body:$('letter-body').value,consent:$('letter-consent').checked,privacyConfirmed:$('letter-privacy-confirmed').checked})});
   if(!response.ok){const data=await response.json().catch(()=>({}));throw new Error(data.error||'送信できませんでした。時間をおいてお試しください。');}
   review.hidden=true;success.hidden=false;success.querySelector('h3').focus();
  }catch(error){$('letter-error').textContent=error.message||'送信できませんでした。時間をおいてお試しください。';}
  finally{button.disabled=false;$('letter-edit').disabled=false;button.textContent='送信する';}
 };
 return {open};
}

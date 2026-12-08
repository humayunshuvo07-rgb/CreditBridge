/* CreditBridge: signature previews, status milestones, accessible feedback. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const validTypes = new Set(['image/jpeg','image/png','application/pdf']);
  const maxBytes = 10 * 1024 * 1024;
  function feedback(input, message) {
    let el = $(input.id + 'FileStatus');
    if (!el) { el = document.createElement('p'); el.id = input.id + 'FileStatus'; el.className='cb-file-feedback';el.setAttribute('aria-live','polite'); input.insertAdjacentElement('afterend',el); }
    el.textContent = message;
    input.setAttribute('aria-describedby', [input.getAttribute('aria-describedby'),el.id].filter(Boolean).join(' '));
    input.setAttribute('aria-invalid', message.startsWith('Invalid') ? 'true' : 'false');
  }
  const readers = new WeakMap();
  for (const id of ['studentSignatureFile','lecturerSignature','boardSignature']) {
    const input = $(id);
    if (!input) continue;
    const block=document.createElement('div');block.className='cb-signature-preview';block.hidden=true;
    block.setAttribute('role','region');block.setAttribute('aria-label','Selected signature preview');
    input.insertAdjacentElement('afterend',block);
    const update = () => {
      block.replaceChildren();block.hidden=true;
      const file=input.files?.[0];if(!file){feedback(input,'No signature selected.');return;}
      const type=file.type || (file.name.toLowerCase().endsWith('.pdf')?'application/pdf':file.name.toLowerCase().endsWith('.png')?'image/png':file.name.toLowerCase().match(/\.jpe?g$/)?'image/jpeg':'');
      if (!validTypes.has(type) || file.size===0 || file.size>maxBytes) {
        input.setCustomValidity('Invalid signature. Choose a nonempty JPG, PNG or PDF up to 10 MB.');
        feedback(input,'Invalid signature. Choose JPG, PNG or PDF up to 10 MB.');return;
      }
      input.setCustomValidity('');feedback(input,'Selected: '+file.name);
      block.hidden=false;
      if(type==='application/pdf') {
        const name=document.createElement('p');name.textContent='PDF signature: '+file.name;block.append(name);
        return;
      }
      const img=document.createElement('img');img.alt='Selected signature image preview';img.className='cb-signature-image';
      block.append(img);
      const reader=new FileReader();readers.set(input,reader);
      reader.onload=()=>{if(readers.get(input)===reader && input.files?.[0]===file) img.src=String(reader.result);};
      reader.onerror=()=>{feedback(input,'Could not display the image. Please select it again.');};
      reader.readAsDataURL(file);
    };
    input.addEventListener('change',update);
    // Update preview when an existing Clear button is clicked.
    const clearId=id==='studentSignatureFile'?'clearSignatureFile':null;
    if(clearId && $(clearId)) $(clearId).addEventListener('click',()=>setTimeout(update,0));
  }
  // Unified, accessible native validity feedback without interfering with page-specific handlers.
  for(const form of document.querySelectorAll('form')) {
    form.addEventListener('invalid',e=>{
      const field=e.target;
      if(!(field instanceof HTMLElement))return;
      field.setAttribute('aria-invalid','true');
      let status=form.querySelector('.cb-form-error');
      if(!status){status=document.createElement('p');status.className='cb-form-error';status.setAttribute('role','alert');form.prepend(status);}
      const name=field.labels?.[0]?.textContent?.trim() || field.getAttribute('aria-label') || field.name || 'Field';
      status.textContent=name+': '+(field.validationMessage||'Please check this value.');
    },true);
    form.addEventListener('input',e=>{
      if(e.target instanceof HTMLElement) e.target.removeAttribute('aria-invalid');
    });
  }
  // Present saved application milestones on the detail page, alongside the existing event history.
  if(location.pathname.split('/').pop()==='application.html') {
    const host=$('decisionHistory');
    if(host && typeof getDB==='function') {
      const params=new URLSearchParams(location.search);const id=params.get('id');
      const app=getDB().applications?.find(a=>String(a.id)===id);
      if(app){
        const modules=Array.isArray(app.modules)&&app.modules.length?app.modules:[app];
        const decisions=modules.flatMap(m=>m.lecturerReviews||[]);
        const rejected=decisions.some(d=>d.decision==='not-recognized')||/reject/i.test(app.status||'');
        const approved=modules.length>0 && modules.every(m=>(m.assignedLecturers||[]).length>0 && (m.assignedLecturers||[]).every(n=>(m.lecturerReviews||[]).some(r=>r.reviewer===n && r.decision==='recognized')));
        const final=app.status==='Approved';
        const stages=[['Submitted',true],['Lecturer review',approved],['Examination Board',Boolean(app.examBoardConfirmation)],['Completed',final]];
        const section=document.createElement('section');section.className='cb-status-track';section.setAttribute('aria-label','Application approval stages');
        section.innerHTML='<h3>Approval progress</h3><ol>'+stages.map(([label,done])=>`<li class="${done?'cb-done':''}"><span aria-hidden="true">${done?'✓':'○'}</span> ${esc(label)} <span class="sr-only">${done?'completed':'pending'}</span></li>`).join('')+'</ol>'+(rejected?'<p role="status">A lecturer rejected at least one module. Review the decision history.</p>':'');
        host.insertAdjacentElement('beforebegin',section);
      }
    }
  }
})();

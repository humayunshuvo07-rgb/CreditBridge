/* CreditBridge: duplicate-safe form UX, unsaved changes and completeness tracking. */
(() => {
  'use strict';
  const page = location.pathname.split('/').pop().toLowerCase();
  const pages = ['apply.html','program.html','module.html','performance.html','documents.html','target-module.html','review.html','signature.html'];
  // The supporting documents are four pages, but they form one application step.
  const documentPages = new Set(['documents.html','document-catalogue.html','document-course.html','document-other.html']);
  const step = documentPages.has(page) ? 4 : pages.indexOf(page);
  const account = typeof user === 'function' ? user() : null;
  if (!account || account.role !== 'student') return;
  const key = 'creditbridge_application_draft_' + account.id;
  function read() { try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch { return {}; } }
  const filled = value => typeof value === 'string' ? value.trim().length>0 : Boolean(value);
  const entries = d => Array.isArray(d.moduleEntries) ? d.moduleEntries : [];
  function complete(d) {
    const hasCurrent = filled(d.moduleEnglish)||filled(d.moduleGerman);
    const hasModules=entries(d).length>0;
    const documentNames=d.documentFileNames||{};
    const docsComplete = m => ['gradeSheetFiles', 'courseDescriptionFiles'].every(id =>
      Array.isArray(m.documentFileNames?.[id]) && m.documentFileNames[id].length > 0);
    const docs = docsComplete(d);
    return [filled(d.university),filled(d.program),hasCurrent||hasModules,
      (Number(d.ects)>0 && Number(d.sws)>=0)||hasModules,
      docs||entries(d).some(docsComplete),
      hasModules,
      hasModules,filled(d.studentSignatureFileName)];
  }
  function notify(message,kind='success') {
    let toast=document.getElementById('cbSafetyToast');
    if (!toast) { toast=document.createElement('div');toast.id='cbSafetyToast';toast.className='cb-safety-toast';toast.setAttribute('role','status');toast.setAttribute('aria-live','polite');document.body.append(toast); }
    toast.dataset.kind=kind;toast.textContent=message;toast.classList.add('visible');
    clearTimeout(notify.timer);notify.timer=setTimeout(()=>toast.classList.remove('visible'),3400);
  }
  if (step >= 0) {
    // Keep the original blue progress bar and green/grey step chips even when
    // the external safety-ux.css was not uploaded or is cached on the device.
    // The styles are scoped to this component and do not affect other pages.
    if (!document.getElementById('cbCompletenessComponentStyles')) {
      const fallbackStyles = document.createElement('style');
      fallbackStyles.id = 'cbCompletenessComponentStyles';
      fallbackStyles.textContent = `
        .cb-completeness { box-sizing:border-box; width:100%; margin:1.15rem 0 1.4rem;
          padding:1.15rem 1.25rem; border:1px solid #d5e0eb; border-radius:12px;
          background:#f7fafc; color:#1e2b37; }
        .cb-completeness-head { display:flex; align-items:center; justify-content:space-between;
          flex-wrap:wrap; gap:.45rem 1rem; margin-bottom:.95rem; font-size:.94rem; }
        .cb-completeness-head strong { font-weight:700; }
        .cb-completeness progress { appearance:none; -webkit-appearance:none; display:block;
          box-sizing:border-box; width:100%; height:7px; padding:0; border:0;
          border-radius:99px; overflow:hidden; background:#e2e5e9; margin:0 0 1.1rem;
          accent-color:#2874bf; }
        .cb-completeness progress::-webkit-progress-bar { background:#e2e5e9; border-radius:99px; }
        .cb-completeness progress::-webkit-progress-value { background:#2874bf; border-radius:99px; }
        .cb-completeness progress::-moz-progress-bar { background:#2874bf; border-radius:99px; }
        .cb-completeness-labels { display:flex; flex-wrap:wrap; align-items:center;
          gap:.45rem .48rem; }
        .cb-check-chip { display:inline-flex; align-items:center; white-space:nowrap;
          line-height:1.4; padding:.37rem .72rem; border-radius:999px;
          background:#e9edf3; color:#4b5a6c; font-size:.84rem; font-weight:500; }
        .cb-check-chip.done { background:#def3e6; color:#196b49; }
        @media (max-width:480px) { .cb-completeness { padding:1rem; }
          .cb-check-chip { white-space:normal; font-size:.78rem; } }
      `;
      document.head.appendChild(fallbackStyles);
    }
    const anchor=document.querySelector('.wizard-step-title') || document.querySelector('main h1');
    if(anchor){
      const panel=document.createElement('section');panel.id='cbCompleteness';panel.className='cb-completeness';
      panel.setAttribute('aria-label','Application completeness');
      panel.innerHTML='<div class="cb-completeness-head"><strong>Application completeness</strong><span id="cbCompletenessCount"></span></div><progress id="cbCompletenessProgress" max="8" value="0"></progress><div id="cbCompletenessLabels" class="cb-completeness-labels"></div>';
      anchor.insertAdjacentElement('afterend',panel);
      const labels=['University','Programme','Previous course','Credits','Documents','THD module','Review','Signature'];
      const update=()=>{
        const d=read(),flags=complete(d);
        // The current step can be visually complete before its draft is autosaved.
        if(step===0)flags[0] ||= filled(document.getElementById('universityName')?.value);
        if(step===1)flags[1] ||= Boolean(document.querySelector('input[name="program"]:checked'));
        if(step===2)flags[2] ||= filled(document.getElementById('moduleEnglish')?.value)||filled(document.getElementById('moduleGerman')?.value);
        if(step===3)flags[3] ||= Number(document.getElementById('moduleEcts')?.value)>0;
        if(step===4) flags[4] ||= ['gradeSheetFiles', 'courseDescriptionFiles'].every(id =>
          (read().documentFileNames?.[id] || []).length > 0);
        if(step===7)flags[7] ||= Boolean(document.getElementById('studentSignatureFile')?.files?.length);
        const count=flags.filter(Boolean).length;
        document.getElementById('cbCompletenessProgress').value=count;
        document.getElementById('cbCompletenessCount').textContent=count+' of 8 steps ready';
        document.getElementById('cbCompletenessLabels').replaceChildren(...labels.map((label,i)=>{
          const chip=document.createElement('span');chip.className='cb-check-chip'+(flags[i]?' done':'');chip.textContent=(flags[i]?'✓ ':'○ ')+label;return chip;
        }));
      };
      update();document.addEventListener('input',update);document.addEventListener('change',update);
      document.addEventListener('click',()=>setTimeout(update,100));
    }
    // Unsaved warning only when the browser has not yet autosaved an edited field.
    // Navigation through Next, Back, Save Draft and Submit is intentional.
    let dirty=false,timer=null,leavingIntentionally=false;
    const mark=e=>{
      if(!e.target.matches('input:not([type=file]),textarea,select'))return;
      dirty=true;clearTimeout(timer);
      timer=setTimeout(()=>{dirty=false;notify('Draft saved automatically.');},650);
    };
    document.addEventListener('input',mark);document.addEventListener('change',mark);
    document.addEventListener('submit',()=>{leavingIntentionally=true;dirty=false;},true);
    document.querySelectorAll('a[href],button').forEach(el=>{
      if(el.closest('.university-navigation') || el.textContent?.toLowerCase().includes('draft')){
        el.addEventListener('click',()=>{leavingIntentionally=true;dirty=false;},true);
      }
    });
    window.addEventListener('beforeunload',e=>{
      if(dirty && !leavingIntentionally){e.preventDefault();e.returnValue='';}
    });
    if(step===7){
      const button=document.querySelector('#signatureForm button[type=submit]');
      if(button) button.addEventListener('click',()=>{ if(document.getElementById('signatureForm').checkValidity()) notify('Checking application details…'); });
    }
  }
  if(page==='student-dashboard.html'){
    // Draft actions have their own workflow handler; show a confirmation for delete.
    document.addEventListener('click',e=>{if(e.target.textContent?.trim()==='Continue draft')notify('Opening your saved application…');});
  }
})();

/* CreditBridge: page-independent frontend quality features (local demo). */
(() => {
  'use strict';
  const page = location.pathname.split('/').pop().toLowerCase();
  const current = typeof user === 'function' ? user() : null;
  if (!current || typeof getDB !== 'function' || typeof setDB !== 'function') return;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const datestr = value => { const d = new Date(value); return isNaN(d) ? String(value || 'Not recorded') : d.toLocaleString(); };
  const myApplications = () => getDB().applications.filter(a => a.studentId === current.id);
  const title = (text) => { const h=document.createElement('h2');h.textContent=text;return h; };
  const button = (label, cls='btn secondary') => {const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=label;return b;};
  const stamp=(a,label,comment)=>{a.history ||= [];a.history.push({at:new Date().toISOString(),label,actor:current.name||[current.firstName,current.lastName].filter(Boolean).join(' ')||current.email,comment});};
  const info=(host,text)=>{let p=host.querySelector('.cb-complete-feedback');if(!p){p=document.createElement('p');p.className='cb-complete-feedback';p.setAttribute('role','status');host.prepend(p);}p.textContent=text;};
  const isStaff = ['lecturer','admin'].includes(current.role);
  const studentPages=['student-dashboard.html','application.html'];
  if (page==='lecturer-dashboard.html'||page==='exam-board-dashboard.html'){
    const table=document.getElementById('applicationsBody')?.closest('.table-wrap');
    if(table){const panel=document.createElement('section');panel.className='cb-complete-card';panel.innerHTML='<h2>Search application queue</h2><label for="cbStaffSearch">Name, ID, module or status</label><input type="search" id="cbStaffSearch" placeholder="Filter visible applications"><p class="muted small">Search filters the current dashboard results.</p>';
      table.before(panel);const input=panel.querySelector('input');const body=document.getElementById('applicationsBody');
      const filter=()=>{const query=input.value.trim().toLowerCase();[...body.querySelectorAll('tr')].forEach(r=>r.hidden=!r.textContent.toLowerCase().includes(query));};
      input.addEventListener('input',filter);
      new MutationObserver(filter).observe(body,{childList:true});
      if(page==='lecturer-dashboard.html'){
        const reviewer=typeof chosenReviewer==='function'?chosenReviewer():'';
        const pending=getDB().applications.flatMap(a=>(a.modules||[]).filter(m=>(m.assignedLecturers||[]).includes(reviewer)&&!(m.lecturerReviews||[]).some(r=>r.reviewer===reviewer)&&a.status==='Pending review'));
        const stat=document.createElement('p');stat.className='cb-workload';stat.textContent=`Assigned modules awaiting your decision: ${pending.length}`;panel.append(stat);
      }
    }
  }
  // Check numeric entries and dates before advancing to the next application step.
  if (['performance.html', 'module.html'].includes(page)) {
    const inputIds = page === 'performance.html' ? ['moduleEcts','moduleSws'] : ['completedYear'];
    for (const id of inputIds) {
      const field = document.getElementById(id);
      if (!field) continue;
      field.addEventListener('change', () => {
        const raw = field.value.trim();
        if (!raw) { field.setCustomValidity(''); return; }
        const value = Number(raw);
        const invalid = id === 'completedYear'
          ? (!Number.isInteger(value) || value < 1950 || value > new Date().getFullYear() + 1)
          : (!Number.isFinite(value) || value < 0 || (id === 'moduleEcts' && value === 0) || value > 100);
        field.setCustomValidity(invalid ? (id === 'completedYear' ? 'Enter a valid examination year.' : 'Enter a valid non-negative credit value.') : '');
      });
    }
  }
  // Consistent status labels for students and staff (presentation only).
  document.querySelectorAll('.tag').forEach(tag=>{if(tag.textContent.trim()==='Pending review')tag.setAttribute('title','Awaiting decisions from assigned lecturers');});
})();

/* Search only the signed-in student's submitted applications. */
(() => {
    'use strict';
    const input = document.getElementById('cbStudentApplicationSearch');
    const clearButton = document.getElementById('cbStudentApplicationSearchClear');
    const countLabel = document.getElementById('cbStudentApplicationSearchCount');
    const noMatches = document.getElementById('cbStudentApplicationSearchEmpty');
    const body = document.getElementById('applicationsBody');
    if (!input || !clearButton || !countLabel || !noMatches || !body) return;

    const normalize = value => String(value ?? '')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .toLocaleLowerCase().trim();
    const isGerman = () => document.documentElement.lang === 'de' ||
        localStorage.getItem('creditbridge_language') === 'de';

    function getApplicationForRow(row) {
        const firstCell = row.querySelector('td');
        const match = firstCell?.textContent?.match(/#?\s*(\d+)/);
        if (!match || typeof getDB !== 'function' || typeof user !== 'function') return null;
        const current = user();
        const db = getDB();
        if (!current || !db || !Array.isArray(db.applications)) return null;
        return db.applications.find(application =>
            String(application.id) === match[1] && application.studentId === current.id
        ) || null;
    }

    function searchText(row) {
        const application = getApplicationForRow(row);
        if (!application) return row.textContent;
        const modules = Array.isArray(application.modules) ? application.modules : [];
        const courseNames = modules.flatMap(module => [
            module.originalCourse, module.originalCourseDe, module.originalCourseEn,
            module.moduleNameDe, module.moduleNameEn, module.targetCourse,
            module.targetModule, module.targetCode, module.moduleCode,
            module.moduleType
        ]);
        return [row.textContent, application.id, `#${application.id}`,
            application.originalCourse, application.originalCourseDe, application.originalCourseEn,
            application.targetCourse, application.status, application.program, ...courseNames
        ].join(' ');
    }

    function filterApplications() {
        const words = normalize(input.value).split(/\s+/).filter(Boolean);
        const rows = [...body.querySelectorAll('tr')].filter(row =>
            row.querySelector('td') && !row.querySelector('td[colspan]')
        );
        let matches = 0;
        rows.forEach(row => {
            const searchable = normalize(searchText(row));
            const show = words.every(word => searchable.includes(word));
            row.hidden = !show;
            if (show) matches += 1;
        });
        const de = isGerman();
        const count = rows.length;
        countLabel.textContent = words.length
            ? (de ? `${matches} von ${count} Anträgen gefunden` : `${matches} of ${count} applications found`)
            : (de ? `${count} Anträge insgesamt` : `${count} applications total`);
        noMatches.hidden = !words.length || matches > 0 || count === 0;
        noMatches.textContent = de ? 'Keine passenden Anträge gefunden.' : 'No matching applications found.';
        clearButton.hidden = !input.value;
    }

    input.addEventListener('input', filterApplications);
    clearButton.addEventListener('click', () => {
        input.value = '';
        filterApplications();
        input.focus();
    });
    // workflow.js rebuilds table rows after application actions. Preserve the active filter.
    new MutationObserver(filterApplications).observe(body, { childList: true });
    // Keep result counts in the selected EN/DE language.
    document.addEventListener('click', event => {
        if (event.target.closest('.cb-language-switch button')) queueMicrotask(filterApplications);
    });
    filterApplications();
})();

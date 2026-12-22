'use strict';

/* Shared interface features for CreditBridge HTML pages. */
(() => {
    const step = Number(document.body.dataset.wizardStep || 0);
    const steps = [
        ['apply.html', 'University'],
        ['program.html', 'Program'],
        ['module.html', 'Previous module'],
        ['performance.html', 'ECTS / SWS'],
        ['documents.html', 'Documents'],
        ['target-module.html', 'THD module'],
        ['review.html', 'Review'],
        ['signature.html', 'Signature']
    ];

    /* Accessible navigation: skip link and current-section indication. */
    const main = document.querySelector('main');
    if (main) {
        if (!main.id) main.id = 'main-content';
        const skip = document.createElement('a');
        skip.className = 'skip-link';
        skip.href = '#main-content';
        skip.textContent = 'Skip to main content';
        document.body.prepend(skip);
    }
    const pageName = window.location.pathname.split('/').pop();
    const newRequestPages = steps.map(([file]) => file);
    document.querySelectorAll('.links a[href]').forEach(link => {
        const href = link.getAttribute('href');
        const isCurrent = href === pageName || (href === 'apply.html' && newRequestPages.includes(pageName));
        if (isCurrent) link.setAttribute('aria-current', 'page');
    });

    /* On small screens, identify each table value without side-scrolling. */
    const applicationsBody = document.getElementById('applicationsBody');
    if (applicationsBody) {
        const labelRows = () => {
            const heading = [...document.querySelectorAll('thead th')].map(th => th.textContent.trim());
            applicationsBody.querySelectorAll('tr').forEach(row => {
                row.querySelectorAll('td').forEach((cell, index) => {
                    if (!cell.hasAttribute('colspan') && heading[index]) {
                        cell.setAttribute('data-label', heading[index]);
                    }
                });
            });
        };
        labelRows();
        new MutationObserver(labelRows).observe(applicationsBody, {childList: true});
    }

    /* Give students a consistent view of the eight-step application flow. */
    if (step >= 1 && step <= steps.length) {
        const progress = document.createElement('nav');
        progress.className = 'wizard-progress';
        progress.setAttribute('aria-label', 'Application progress');
        const header = document.createElement('div');
        header.className = 'progress-header';
        const headline = document.createElement('strong');
        headline.textContent = `Step ${step} of ${steps.length}: ${steps[step - 1][1]}`;
        const counter = document.createElement('span');
        counter.textContent = `${Math.round(step / steps.length * 100)}%`;
        header.append(headline, counter);
        const track = document.createElement('div');
        track.className = 'progress-meter';
        track.setAttribute('role', 'progressbar');
        track.setAttribute('aria-label', 'Application completed');
        track.setAttribute('aria-valuemin', '0');
        track.setAttribute('aria-valuemax', '100');
        track.setAttribute('aria-valuenow', String(Math.round(step / steps.length * 100)));
        const fill = document.createElement('span');
        fill.style.width = `${step / steps.length * 100}%`;
        track.append(fill);
        const list = document.createElement('ol');
        list.className = 'progress-steps';
        steps.forEach(([file, label], position) => {
            const item = document.createElement('li');
            item.textContent = `${position + 1}. ${label}`;
            if (position < step - 1) item.classList.add('complete');
            if (position === step - 1) {
                item.classList.add('active');
                item.setAttribute('aria-current', 'step');
            }
            list.append(item);
        });
        progress.append(header, track, list);
        const main = document.querySelector('main');
        if (main) main.prepend(progress);
    }

    /* Describe validation errors next to the field that needs attention. */
    function showFieldError(input, message) {
        if (!input) return;
        // Radio buttons are validated together, so show one message per group.
        const fieldset = input.type === 'radio' ? input.closest('fieldset') : null;
        if (fieldset && !input.id) {
            const id = `${input.form?.id || 'form'}-${input.name}-error`;
            let error = document.getElementById(id);
            if (!error) {
                error = document.createElement('p');
                error.className = 'input-error';
                error.id = id;
                error.setAttribute('role', 'alert');
                fieldset.insertAdjacentElement('afterend', error);
            }
            error.textContent = message;
            fieldset.querySelectorAll('input[type="radio"]').forEach(radio => {
                radio.setAttribute('aria-invalid', 'true');
                radio.setAttribute('aria-describedby', id);
            });
            return;
        }
        if (!input.id) return;
        const id = `${input.id}-error`;
        let error = document.getElementById(id);
        if (!error) {
            error = document.createElement('p');
            error.id = id;
            error.className = 'input-error';
            error.setAttribute('role', 'alert');
            const group = input.closest('.field');
            if (group && group.contains(input) && group.lastElementChild !== input) {
                // Place the message after its input, before any other grouped fields.
                input.insertAdjacentElement('afterend', error);
            } else {
                input.insertAdjacentElement('afterend', error);
            }
        }
        error.textContent = message;
        input.setAttribute('aria-invalid', 'true');
        const description = (input.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
        if (!description.includes(id)) description.push(id);
        input.setAttribute('aria-describedby', description.join(' '));
    }
    function clearFieldError(input) {
        if (!input) return;
        const fieldset = input.type === 'radio' ? input.closest('fieldset') : null;
        if (fieldset && !input.id) {
            const id = `${input.form?.id || 'form'}-${input.name}-error`;
            document.getElementById(id)?.remove();
            fieldset.querySelectorAll('input[type="radio"]').forEach(radio => {
                radio.removeAttribute('aria-invalid');
                if (radio.getAttribute('aria-describedby') === id) radio.removeAttribute('aria-describedby');
            });
            return;
        }
        if (!input.id) return;
        document.getElementById(`${input.id}-error`)?.remove();
        input.removeAttribute('aria-invalid');
        const description = (input.getAttribute('aria-describedby') || '').split(/\s+/)
            .filter(id => id && id !== `${input.id}-error`);
        if (description.length) input.setAttribute('aria-describedby', description.join(' '));
        else input.removeAttribute('aria-describedby');
    }
    function validityMessage(input) {
        const validity = input.validity;
        if (validity.valueMissing) return 'This field is required.';
        if (validity.typeMismatch) return 'Please enter a valid value.';
        if (validity.rangeUnderflow || validity.rangeOverflow) return `Enter a value within the allowed range.`;
        if (validity.patternMismatch) return 'Please use the requested format.';
        return input.validationMessage || 'Please check this field.';
    }
    document.querySelectorAll('form').forEach(form => {
        // The native invalid event does not bubble, so use the capture phase.
        form.addEventListener('invalid', event => {
            const input = event.target;
            if (input instanceof HTMLInputElement || input instanceof HTMLSelectElement || input instanceof HTMLTextAreaElement)
                showFieldError(input, validityMessage(input));
        }, true);
        form.querySelectorAll('input, select, textarea').forEach(input => {
            const action = input.type === 'checkbox' || input.type === 'radio' || input.type === 'file' || input.tagName === 'SELECT' ? 'change' : 'input';
            input.addEventListener(action, () => {
                if (input.validity.valid) clearFieldError(input);
                else if (input.getAttribute('aria-invalid') === 'true') showFieldError(input, validityMessage(input));
            });
        });
    });

    /* Search only the modules offered by the selected IE/ESE catalogue. */
    const search = document.getElementById('targetModuleSearch');
    const select = document.getElementById('targetModuleName');
    const source = document.getElementById('catalogueData');
    if (search && select && source) {
        let catalogue;
        try { catalogue = JSON.parse(source.textContent); } catch (_) { catalogue = {}; }
        let student;
        try { student = user(); } catch (_) { student = null; }
        let draft = {};
        try { draft = JSON.parse(localStorage.getItem(`creditbridge_application_draft_${student?.id}`) || '{}'); }
        catch (_) { draft = {}; }
        const modules = catalogue[draft.program] || [];
        const count = document.getElementById('targetModuleSearchCount');
        const details = document.getElementById('targetModuleInfo');
        const tags = document.createElement('div');
        tags.className = 'module-meta';
        tags.setAttribute('aria-live', 'polite');
        details?.insertAdjacentElement('afterend', tags);

        const drawDetails = () => {
            tags.replaceChildren();
            const module = modules.find(item => item.id === select.value);
            if (!module) return;
            [module.code, module.ects && `${module.ects} ECTS`,
                module.sws && `${module.sws} SWS`, module.semester && `Semester ${module.semester}`]
                .filter(Boolean).forEach(label => {
                    const item = document.createElement('span');
                    item.textContent = label;
                    tags.append(item);
                });
        };
        const update = () => {
            const value = search.value.trim().toLocaleLowerCase();
            const previouslySelected = select.value;
            const matching = modules.filter(item =>
                `${item.code} ${item.name} ${item.type}`.toLocaleLowerCase().includes(value));
            select.replaceChildren(new Option('Choose a THD module', ''));
            matching.forEach(item => select.add(new Option(
                [item.code + ': ' + item.name, item.ects && `(${item.ects} ECTS`,
                    item.semester && `semester ${item.semester})`].filter(Boolean).join(' '), item.id)));
            select.value = matching.some(item => item.id === previouslySelected) ? previouslySelected : '';
            if (count) count.textContent = `${matching.length} of ${modules.length} modules found`;
            select.dispatchEvent(new Event('change', {bubbles: true}));
            drawDetails();
        };
        search.addEventListener('input', update);
        select.addEventListener('change', drawDetails);
        update();
    }
})();

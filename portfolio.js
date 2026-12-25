(() => {
    'use strict';

    const grid = document.getElementById('project-grid');
    const status = document.getElementById('portfolio-status');
    const tooltip = document.getElementById('tag-tooltip');
    const adminDialog = document.getElementById('admin-dialog');
    const adminMessage = document.getElementById('admin-message');
    const loginForm = document.getElementById('admin-login');
    const adminPanel = document.getElementById('admin-panel');
    const editor = document.getElementById('project-editor');
    const tagEditor = document.getElementById('editor-tags');
    const imageList = document.getElementById('editor-images');
    const imageFiles = document.getElementById('image-files');
    const gallery = document.getElementById('gallery-dialog');
    const galleryImage = document.getElementById('gallery-image');
    const seedIds = [1, 2, 3, 4].map(number => `00000000-0000-4000-8000-00000000000${number}`);
    const originalCards = [...grid.querySelectorAll('article')].map(card => card.cloneNode(true));
    const colors = { neutral: 'Sivá', violet: 'Fialová', cyan: 'Tyrkysová', green: 'Zelená', yellow: 'Žltá' };
    const knownTags = {
        'Web design': ['neutral', 'Moderný a prehľadný vzhľad stránky na mieru, ktorý funguje na mobile aj počítači.'],
        Stripe: ['violet', 'Platobná brána na prijímanie platieb kartou a podporovanými digitálnymi peňaženkami.'],
        PHP: ['neutral', 'Jazyk na serveri, ktorý môže zabezpečovať formuláre, e-shopy a prihlasovanie.'],
        'E-commerce': ['cyan', 'Riešenie na predaj produktov alebo služieb cez internet.'],
        Supabase: ['green', 'Cloudová databáza pre ukladanie dát a aktualizácie v reálnom čase.'],
        'Real-time DB': ['cyan', 'Zmeny v dátach sa zobrazujú používateľom priebežne bez obnovovania stránky.'],
        'GitHub Pages': ['neutral', 'Hosting na zverejnenie statickej webovej stránky.'],
        JavaScript: ['yellow', 'Technológia, ktorá stránke pridáva interaktivitu a dynamické funkcie.'],
        'UI/UX': ['neutral', 'Premyslený vzhľad a ovládanie, aby sa návštevníci na stránke ľahko vyznali.'],
        Logika: ['violet', 'Pravidlá, podľa ktorých aplikácia reaguje a spracováva údaje.'],
        Electron: ['cyan', 'Technológia na tvorbu desktopových aplikácií pomocou webových nástrojov.'],
        'Node.js': ['green', 'Prostredie na spúšťanie JavaScriptu mimo prehliadača, napríklad v desktopovej aplikácii.'],
        'Windows Utility': ['neutral', 'Praktický nástroj určený pre počítače so systémom Windows.']
    };

    const code = document.getElementById('code-background');
    code.textContent = document.querySelector('#o-mne').outerHTML.slice(0, 4200);

    let activeTooltip = null;
    let projects = [];
    let client = null;
    let editingId = null;
    let editorImages = [];
    let pendingFiles = [];
    let galleryImages = [];
    let galleryIndex = 0;
    let galleryTitle = '';

    function safeUrl(value) {
        try {
            const url = new URL(value);
            return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
        } catch {
            return null;
        }
    }

    function setAdminMessage(message = '') {
        adminMessage.textContent = message;
        adminMessage.hidden = !message;
    }

    function hideTooltip() {
        tooltip.hidden = true;
        if (activeTooltip) activeTooltip.removeAttribute('aria-describedby');
        activeTooltip = null;
    }

    function showTooltip(button, text) {
        hideTooltip();
        activeTooltip = button;
        button.setAttribute('aria-describedby', tooltip.id);
        tooltip.textContent = text;
        tooltip.hidden = false;
        const anchor = button.getBoundingClientRect();
        const box = tooltip.getBoundingClientRect();
        const left = Math.max(12, Math.min(anchor.left + anchor.width / 2 - box.width / 2, window.innerWidth - box.width - 12));
        const top = anchor.top - box.height - 10 >= 8 ? anchor.top - box.height - 10 : anchor.bottom + 10;
        tooltip.style.left = `${left}px`;
        tooltip.style.top = `${Math.min(top, window.innerHeight - box.height - 8)}px`;
    }

    function createTag(tag) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'portfolio-tag';
        button.dataset.color = Object.hasOwn(colors, tag.color) ? tag.color : 'neutral';
        button.textContent = tag.name;
        const description = tag.tooltip || 'Technológia použitá v tomto projekte.';
        button.addEventListener('mouseenter', () => showTooltip(button, description));
        button.addEventListener('mouseleave', () => {
            if (document.activeElement !== button) hideTooltip();
        });
        button.addEventListener('focus', () => showTooltip(button, description));
        button.addEventListener('blur', hideTooltip);
        button.addEventListener('click', () => showTooltip(button, description));
        return button;
    }

    function improveStaticCards() {
        grid.querySelectorAll('article').forEach((card, index) => {
            const tagContainer = card.querySelector('.flex.flex-wrap.gap-2');
            [...tagContainer.children].forEach(span => {
                const name = span.textContent.trim();
                const [color, description] = knownTags[name] || ['neutral', 'Technológia použitá v tomto projekte.'];
                span.replaceWith(createTag({ name, color, tooltip: description }));
            });
            if (index === 0) {
                const actions = document.createElement('div');
                actions.className = 'project-actions';
                actions.append(createProjectLink('https://redmit.eu'));
                tagContainer.after(actions);
            }
        });
    }

    function createProjectLink(url) {
        const link = document.createElement('a');
        link.className = 'project-link';
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'Navštíviť stránku ↗';
        return link;
    }

    function updateGallery() {
        document.getElementById('gallery-error').hidden = true;
        galleryImage.src = galleryImages[galleryIndex];
        galleryImage.alt = `${galleryTitle} — fotka ${galleryIndex + 1}`;
        document.getElementById('gallery-count').textContent = `${galleryTitle} · ${galleryIndex + 1} / ${galleryImages.length}`;
        document.getElementById('gallery-previous').disabled = galleryImages.length < 2;
        document.getElementById('gallery-next').disabled = galleryImages.length < 2;
    }

    galleryImage.addEventListener('error', () => { document.getElementById('gallery-error').hidden = false; });
    function openGallery(project, images) {
        galleryImages = images;
        galleryTitle = project.title;
        galleryIndex = 0;
        updateGallery();
        gallery.showModal();
    }

    document.getElementById('gallery-previous').addEventListener('click', () => {
        galleryIndex = (galleryIndex - 1 + galleryImages.length) % galleryImages.length;
        updateGallery();
    });
    document.getElementById('gallery-next').addEventListener('click', () => {
        galleryIndex = (galleryIndex + 1) % galleryImages.length;
        updateGallery();
    });
    document.querySelector('[data-close-gallery]').addEventListener('click', () => gallery.close());
    gallery.addEventListener('keydown', event => {
        if (event.key === 'ArrowLeft') document.getElementById('gallery-previous').click();
        if (event.key === 'ArrowRight') document.getElementById('gallery-next').click();
    });
    function repositionTooltip() {
        if (activeTooltip && !tooltip.hidden) showTooltip(activeTooltip, tooltip.textContent);
    }
    window.addEventListener('scroll', repositionTooltip, { passive: true });
    window.addEventListener('resize', repositionTooltip);
    document.addEventListener('pointerdown', event => {
        if (activeTooltip && event.target !== activeTooltip) hideTooltip();
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') hideTooltip();
    });

    function renderProjects() {
        hideTooltip();
        grid.replaceChildren();
        if (!projects.length) {
            const empty = document.createElement('p');
            empty.className = 'text-muted';
            empty.textContent = 'Zatiaľ tu nie sú žiadne projekty.';
            grid.append(empty);
            return;
        }
        projects.forEach(project => {
            const seedIndex = seedIds.indexOf(project.id);
            const card = seedIndex >= 0 ? originalCards[seedIndex].cloneNode(true) : document.createElement('article');
            if (seedIndex < 0) {
                card.className = 'spotlight-card glass-panel rounded-3xl flex flex-col group';
                const cover = document.createElement('div');
                cover.className = 'h-60 sm:h-64 relative overflow-hidden';
                const content = document.createElement('div');
                content.className = 'p-6 sm:p-8 flex flex-col flex-1 justify-between';
                const introduction = document.createElement('div');
                const heading = document.createElement('h3');
                heading.className = 'font-display font-bold text-xl sm:text-2xl text-white mb-2.5';
                const description = document.createElement('p');
                description.className = 'text-muted text-sm sm:text-base leading-relaxed mb-6';
                const tags = document.createElement('div');
                tags.className = 'flex flex-wrap gap-2';
                introduction.append(heading, description);
                content.append(introduction, tags);
                card.append(cover, content);
            }
            card.classList.remove('reveal', 'delay-100', 'delay-200', 'delay-300');
            card.querySelector('h3').textContent = project.title;
            card.querySelector('p').textContent = project.description;
            const tags = card.querySelector('.flex.flex-wrap.gap-2');
            tags.replaceChildren(...(Array.isArray(project.tags) ? project.tags : []).map(createTag));
            const images = (Array.isArray(project.images) ? project.images : []).map(safeUrl).filter(Boolean);
            const cover = card.firstElementChild;
            if (images.length) {
                cover.replaceChildren();
                cover.style.padding = '0';
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'project-cover';
                button.setAttribute('aria-label', `Pozrieť fotky projektu ${project.title}`);
                const img = document.createElement('img');
                img.src = images[0];
                img.alt = '';
                img.loading = 'lazy';
                const count = document.createElement('span');
                count.className = 'project-photo-count';
                count.textContent = `${images.length} ${images.length === 1 ? 'fotka' : images.length < 5 ? 'fotky' : 'fotiek'}`;
                const imageError = document.createElement('span');
                imageError.className = 'project-image-error';
                imageError.hidden = true;
                imageError.textContent = 'Náhľad sa nepodarilo načítať.';
                img.addEventListener('error', () => { imageError.hidden = false; });
                button.append(img, imageError, count);
                button.addEventListener('click', () => openGallery(project, images));
                cover.append(button);
            } else if (seedIndex < 0) {
                cover.classList.add('project-empty-cover');
                cover.textContent = project.title;
            }
            const actions = document.createElement('div');
            actions.className = 'project-actions';
            if (images.length) {
                const galleryButton = document.createElement('button');
                galleryButton.type = 'button';
                galleryButton.className = 'project-gallery-link';
                galleryButton.textContent = 'Pozrieť fotky';
                galleryButton.addEventListener('click', () => openGallery(project, images));
                actions.append(galleryButton);
            }
            const url = safeUrl(project.live_url);
            if (url) actions.append(createProjectLink(url));
            if (actions.children.length) tags.after(actions);
            grid.append(card);
        });
    }

    async function loadProjects() {
        const { data, error } = await client.from('portfolio_projects').select('*').order('sort_order').order('created_at');
        if (error) throw error;
        projects = data;
        renderProjects();
        status.hidden = true;
        renderAdminList();
    }

    function renderAdminList() {
        const list = document.getElementById('admin-project-list');
        list.replaceChildren();
        projects.forEach(project => {
            const row = document.createElement('div');
            row.className = 'admin-project-row';
            const title = document.createElement('span');
            title.textContent = project.title;
            const buttons = document.createElement('div');
            const edit = document.createElement('button');
            edit.type = 'button';
            edit.className = 'admin-secondary';
            edit.textContent = 'Upraviť';
            edit.addEventListener('click', () => openEditor(project));
            const remove = document.createElement('button');
            remove.type = 'button';
            remove.className = 'admin-secondary';
            remove.textContent = 'Odstrániť';
            remove.addEventListener('click', async () => {
                if (!window.confirm(`Naozaj odstrániť projekt „${project.title}“?`)) return;
                remove.disabled = true;
                let deleted = false;
                try {
                    const { data, error } = await client.from('portfolio_projects').delete().eq('id', project.id).select('id');
                    if (error) throw error;
                    if (!data.length) throw new Error('Projekt sa nepodarilo odstrániť. Skontroluj oprávnenia.');
                    deleted = true;
                    editor.hidden = true;
                    await loadProjects();
                    setAdminMessage('Projekt bol odstránený.');
                } catch (error) {
                    setAdminMessage(deleted
                        ? `Projekt bol odstránený, ale obnovenie zoznamu zlyhalo: ${error.message}`
                        : `Odstránenie zlyhalo: ${error.message}`);
                } finally {
                    remove.disabled = false;
                }
            });
            buttons.append(edit, remove);
            row.append(title, buttons);
            list.append(row);
        });
    }

    function addTagRow(tag = { name: '', color: 'neutral', tooltip: '' }) {
        const row = document.createElement('div');
        row.className = 'admin-tag-row';
        const nameLabel = document.createElement('label');
        nameLabel.textContent = 'Názov tagu';
        const name = document.createElement('input');
        name.className = 'tag-name';
        name.maxLength = 60;
        name.required = true;
        name.value = tag.name || '';
        nameLabel.append(name);
        const colorLabel = document.createElement('label');
        colorLabel.textContent = 'Farba';
        const color = document.createElement('select');
        color.className = 'tag-color';
        Object.entries(colors).forEach(([value, text]) => color.add(new Option(text, value)));
        color.value = Object.hasOwn(colors, tag.color) ? tag.color : 'neutral';
        colorLabel.append(color);
        const textLabel = document.createElement('label');
        textLabel.textContent = 'Vysvetlenie pre zákazníka';
        const text = document.createElement('textarea');
        text.className = 'tag-description';
        text.rows = 2;
        text.maxLength = 400;
        text.required = true;
        text.value = tag.tooltip || '';
        textLabel.append(text);
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'admin-secondary';
        remove.textContent = 'Odstrániť tag';
        remove.addEventListener('click', () => row.remove());
        row.append(nameLabel, colorLabel, textLabel, remove);
        tagEditor.append(row);
    }

    function renderEditorImages() {
        imageList.replaceChildren();
        [...editorImages.map(url => ({ label: url, url })), ...pendingFiles.map(file => ({ label: file.name, file }))].forEach(item => {
            const row = document.createElement('div');
            row.className = 'admin-image-row';
            const label = document.createElement('span');
            label.textContent = item.label;
            const remove = document.createElement('button');
            remove.type = 'button';
            remove.className = 'admin-secondary';
            remove.textContent = 'Odstrániť';
            remove.addEventListener('click', () => {
                if (item.file) pendingFiles = pendingFiles.filter(file => file !== item.file);
                else editorImages = editorImages.filter(url => url !== item.url);
                renderEditorImages();
            });
            row.append(label, remove);
            imageList.append(row);
        });
    }

    function openEditor(project = null) {
        setAdminMessage();
        editor.reset();
        editingId = project?.id || null;
        editor.elements.title.value = project?.title || '';
        editor.elements.description.value = project?.description || '';
        editor.elements.live_url.value = project?.live_url || '';
        document.getElementById('editor-title').textContent = project ? 'Upraviť projekt' : 'Nový projekt';
        tagEditor.replaceChildren();
        (project?.tags || []).forEach(addTagRow);
        editorImages = [...(project?.images || [])];
        pendingFiles = [];
        renderEditorImages();
        editor.hidden = false;
        editor.elements.title.focus();
    }

    document.getElementById('new-project').addEventListener('click', () => openEditor());
    document.getElementById('add-tag').addEventListener('click', () => addTagRow());
    const knownTagSelect = document.getElementById('known-tag');
    Object.keys(knownTags).forEach(name => knownTagSelect.add(new Option(name, name)));
    document.getElementById('add-known-tag').addEventListener('click', () => {
        const name = knownTagSelect.value;
        if (!name) {
            setAdminMessage('Najprv vyber tag.');
            return;
        }
        const [color, description] = knownTags[name];
        addTagRow({ name, color, tooltip: description });
        knownTagSelect.value = '';
        setAdminMessage();
    });
    document.getElementById('cancel-editor').addEventListener('click', () => { editor.hidden = true; });
    document.getElementById('add-image-url').addEventListener('click', () => {
        const field = document.getElementById('image-url');
        const url = safeUrl(field.value);
        if (!url) {
            setAdminMessage('Zadaj platnú URL obrázka začínajúcu na http:// alebo https://.');
            return;
        }
        editorImages.push(url);
        field.value = '';
        setAdminMessage();
        renderEditorImages();
    });
    imageFiles.addEventListener('change', () => {
        const files = [...imageFiles.files];
        imageFiles.value = '';
        const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
        if (files.some(file => !allowed.includes(file.type) || file.size > 5 * 1024 * 1024)) {
            setAdminMessage('Povolené sú len JPG, PNG, WebP a GIF do 5 MB na súbor.');
            return;
        }
        pendingFiles.push(...files);
        setAdminMessage();
        renderEditorImages();
    });

    async function isAdmin() {
        const { data: userData, error: userError } = await client.auth.getUser();
        if (userError) throw userError;
        if (!userData.user) return false;
        const { data, error } = await client.from('portfolio_admins').select('user_id').eq('user_id', userData.user.id).maybeSingle();
        if (error) throw error;
        return Boolean(data);
    }

    async function openAdmin() {
        if (!adminDialog.open) adminDialog.showModal();
        setAdminMessage();
        editor.hidden = true;
        loginForm.hidden = false;
        adminPanel.hidden = true;
        if (!client) {
            setAdminMessage('Admin nie je nastavený. Postup pripojenia Supabase nájdeš v súbore NASTAVENIE.md.');
            return;
        }
        try {
            const { data, error } = await client.auth.getSession();
            if (error) throw error;
            if (data.session && await isAdmin()) {
                loginForm.hidden = true;
                adminPanel.hidden = false;
                await loadProjects();
            } else if (data.session) {
                const { error: signOutError } = await client.auth.signOut();
                if (signOutError) throw signOutError;
                setAdminMessage('Tento účet nemá oprávnenie správcu.');
            }
        } catch (error) {
            setAdminMessage(`Overenie správcu zlyhalo: ${error.message}`);
        }
    }

    document.getElementById('open-admin').addEventListener('click', openAdmin);
    document.getElementById('close-admin').addEventListener('click', () => adminDialog.close());
    loginForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (!client) {
            setAdminMessage('Najprv nastav Supabase podľa súboru NASTAVENIE.md.');
            return;
        }
        const submit = loginForm.querySelector('button[type="submit"]');
        submit.disabled = true;
        setAdminMessage();
        try {
            const { error } = await client.auth.signInWithPassword({
                email: loginForm.elements.email.value.trim(),
                password: loginForm.elements.password.value
            });
            if (error) throw error;
            loginForm.reset();
            if (!await isAdmin()) {
                const { error: signOutError } = await client.auth.signOut();
                if (signOutError) throw signOutError;
                throw new Error('Tento účet nemá oprávnenie správcu.');
            }
            await loadProjects();
            loginForm.hidden = true;
            adminPanel.hidden = false;
        } catch (error) {
            setAdminMessage(`Prihlásenie zlyhalo: ${error.message}`);
        } finally {
            submit.disabled = false;
        }
    });
    document.getElementById('admin-logout').addEventListener('click', async () => {
        const { error } = await client.auth.signOut();
        if (error) {
            setAdminMessage(`Odhlásenie zlyhalo: ${error.message}`);
            return;
        }
        editor.hidden = true;
        adminPanel.hidden = true;
        loginForm.hidden = false;
        setAdminMessage('Bol si odhlásený.');
    });

    editor.addEventListener('submit', async event => {
        event.preventDefault();
        const title = editor.elements.title.value.trim();
        const description = editor.elements.description.value.trim();
        const inputUrl = editor.elements.live_url.value.trim();
        if (!title || !description || (inputUrl && !safeUrl(inputUrl))) {
            setAdminMessage('Vyplň názov, popis a platnú URL stránky.');
            return;
        }
        const tags = [...tagEditor.querySelectorAll('.admin-tag-row')].map(row => ({
            name: row.querySelector('.tag-name').value.trim(),
            color: row.querySelector('.tag-color').value,
            tooltip: row.querySelector('.tag-description').value.trim()
        }));
        if (tags.some(tag => !tag.name || !tag.tooltip)) {
            setAdminMessage('Každý tag musí mať názov a vysvetlenie.');
            return;
        }
        const submit = editor.querySelector('button[type="submit"]');
        submit.disabled = true;
        setAdminMessage('Ukladám projekt…');
        const uploaded = [];
        let saved = false;
        try {
            for (const file of pendingFiles) {
                const path = `${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
                const { error } = await client.storage.from('portfolio-images').upload(path, file, { contentType: file.type });
                if (error) throw error;
                uploaded.push(path);
            }
            const uploadedUrls = uploaded.map(path => client.storage.from('portfolio-images').getPublicUrl(path).data.publicUrl);
            const values = {
                title, description, live_url: inputUrl || null, tags,
                images: [...editorImages, ...uploadedUrls]
            };
            const operation = editingId
                ? client.from('portfolio_projects').update(values).eq('id', editingId)
                : client.from('portfolio_projects').insert({ ...values, sort_order: projects.length ? Math.max(...projects.map(project => project.sort_order)) + 1 : 0 });
            const { data, error } = await operation.select('id');
            if (error) throw error;
            if (!data.length) throw new Error('Projekt sa nepodarilo uložiť. Skontroluj oprávnenia.');
            saved = true;
            editor.hidden = true;
            await loadProjects();
            setAdminMessage('Projekt bol uložený.');
        } catch (error) {
            let message = `Uloženie zlyhalo: ${error.message}`;
            if (!saved && uploaded.length) {
                const { error: cleanupError } = await client.storage.from('portfolio-images').remove(uploaded);
                if (cleanupError) message += ` Nepodarilo sa odstrániť nahrané súbory: ${cleanupError.message}`;
            }
            if (saved) message = `Projekt bol uložený, ale obnovenie zoznamu zlyhalo: ${error.message}`;
            setAdminMessage(message);
        } finally {
            submit.disabled = false;
        }
    });

    improveStaticCards();
    const config = window.PORTFOLIO_CONFIG || {};
    if (config.supabaseUrl || config.supabasePublishableKey) {
        const url = safeUrl(config.supabaseUrl);
        if (!url || !url.startsWith('https://') || !config.supabasePublishableKey || config.supabasePublishableKey.startsWith('sb_secret_') || !window.supabase) {
            status.textContent = 'Portfólio sa nepodarilo pripojiť. Skontroluj nastavenie Supabase.';
            status.hidden = false;
        } else {
            try {
                client = window.supabase.createClient(url, config.supabasePublishableKey);
                loadProjects().catch(error => {
                    console.error('Načítanie portfólia zlyhalo:', error);
                    status.textContent = 'Aktuálne projekty sa nepodarilo načítať. Zobrazujú sa pôvodné projekty.';
                    status.hidden = false;
                });
            } catch (error) {
                console.error('Nastavenie Supabase zlyhalo:', error);
                status.textContent = 'Portfólio sa nepodarilo pripojiť. Skontroluj nastavenie Supabase.';
                status.hidden = false;
            }
        }
    }
    if (location.hash === '#admin') openAdmin();
    window.addEventListener('hashchange', () => { if (location.hash === '#admin') openAdmin(); });
})();

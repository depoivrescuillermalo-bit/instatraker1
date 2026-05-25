// content.js - InstaTracker (UI Ultra Moderne Restaurée + Fix Fond)

function getUsername() {
    const match = window.location.pathname.match(/^\/([^\/]+)\/?/);
    return match ? match[1] : null;
}

let hiddenAdsCount = 0;
let showAds = false;

// ═══════════════════════════════════════════════════════════════════════
// CLÉ DE STOCKAGE PAR URL
// ═══════════════════════════════════════════════════════════════════════

function getPageKey() {
    return 'instatracker_bg_' + window.location.pathname;
}

function getAllBgSettings() {
    const all = {};
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('instatracker_bg_')) {
            try { all[key] = JSON.parse(localStorage.getItem(key)); } catch(e) {}
        }
    }
    return all;
}

function getBgSettings() {
    const key = getPageKey();
    try {
        const raw = localStorage.getItem(key);
        if (raw) return JSON.parse(raw);
    } catch(e) {}
    return { enabled: false, mode: 'image', imageUrl: '', patternId: 'stars', color: '#1a1a2e', opacity: 0.5 };
}

function saveBgSettings(s) {
    localStorage.setItem(getPageKey(), JSON.stringify(s));
}

function deleteBgSettings() {
    localStorage.removeItem(getPageKey());
}

// ═══════════════════════════════════════════════════════════════════════
// FOND PERSONNALISÉ (CORRECTION DE LA TRANSPARENCE)
// ═══════════════════════════════════════════════════════════════════════

function applyBackground() {
    const settings = getBgSettings();
    const path = window.location.pathname;

    // Nettoyer l'ancien fond
    const oldBg = document.getElementById('instatracker-custom-bg');
    const oldStyle = document.getElementById('instatracker-page-style');
    if (oldBg) oldBg.remove();
    if (oldStyle) oldStyle.remove();

    if (!settings.enabled) return;

    let bgValue = '', extraCSS = '';

    if (settings.mode === 'image' && settings.imageUrl) {
        bgValue = `url("${settings.imageUrl}")`;
        extraCSS = `background-size: cover; background-position: center; background-repeat: no-repeat;`;
    } else if (settings.mode === 'pattern') {
        const patterns = {
            stars: { bg: `radial-gradient(circle, rgba(255,255,255,0.3) 2px, transparent 2px)`, size: '30px 30px', color: '#0a0a0a' },
            waves: { bg: `repeating-linear-gradient(45deg, #667eea, #667eea 10px, #764ba2 10px, #764ba2 20px)`, size: 'auto', color: '#0a0a1a' },
            dots: { bg: `radial-gradient(circle, rgba(255,255,255,0.35) 2px, transparent 2px)`, size: '30px 30px', color: '#0a0a0a' },
            grid: { bg: `linear-gradient(rgba(255,255,255,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.15) 1px, transparent 1px)`, size: '50px 50px', color: '#050505' },
            gradient: { bg: `linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)`, size: 'cover', color: '#000' },
            neon: { bg: `repeating-linear-gradient(45deg, rgba(255,0,255,0.15) 0px, rgba(255,0,255,0.15) 3px, transparent 3px, transparent 15px), repeating-linear-gradient(-45deg, rgba(0,255,255,0.15) 0px, rgba(0,255,255,0.15) 3px, transparent 3px, transparent 15px)`, size: 'auto', color: '#020205' }
        };
        const p = patterns[settings.patternId] || patterns.stars;
        bgValue = p.bg;
        extraCSS = `background-size: ${p.size}; background-color: ${p.color}; background-repeat: repeat;`;
    } else if (settings.mode === 'color') {
        bgValue = settings.color || '#000000';
        extraCSS = `background-size: cover;`;
    }

    // 1. Créer une vraie div pour le fond (plus fiable que ::before)
    const bgDiv = document.createElement('div');
    bgDiv.id = 'instatracker-custom-bg';
    bgDiv.style.cssText = `
        position: fixed;
        top: 0; left: 0;
        width: 100vw; height: 100vh;
        z-index: -9999;
        pointer-events: none;
        opacity: ${settings.opacity};
        background: ${bgValue};
        ${extraCSS}
    `;
    document.documentElement.appendChild(bgDiv);

    // 2. Forcer la transparence des calques d'Instagram
    const style = document.createElement('style');
    style.id = 'instatracker-page-style';
    style.textContent = `
        /* On rend transparent les gros conteneurs qui bloquent la vue */
        body, html, #react-root, 
        #react-root > div, 
        #react-root > div > div {
            background-color: transparent !important;
            background-image: none !important;
        }

        /* Glassmorphism Léger sur les cartes pour garder le texte lisible */
        article, div[role="dialog"] {
            background: rgba(18,18,18,0.75) !important;
            backdrop-filter: blur(8px) !important;
            -webkit-backdrop-filter: blur(8px) !important;
            border-radius: 12px !important;
            border: 1px solid rgba(255,255,255,0.08) !important;
        }

        /* Navbar/header semi-transparent */
        nav, header {
            background: rgba(0,0,0,0.6) !important;
            backdrop-filter: blur(10px) !important;
            -webkit-backdrop-filter: blur(10px) !important;
            border-bottom: 1px solid rgba(255,255,255,0.05) !important;
        }
    `;
    document.head.appendChild(style);
}

// ═══════════════════════════════════════════════════════════════════════
// UI DU PANEL - RESTAURATION DE LA VERSION "ULTRA MODERNE" V1
// ═══════════════════════════════════════════════════════════════════════

function makeEl(tag, opts = {}) {
    const el = document.createElement(tag);
    if (opts.text) el.innerText = opts.text;
    if (opts.html) el.innerHTML = opts.html;
    if (opts.id) el.id = opts.id;
    if (opts.className) el.className = opts.className;
    if (opts.style) el.style.cssText = opts.style;
    if (opts.type) el.type = opts.type;
    if (opts.value !== undefined) el.value = opts.value;
    if (opts.placeholder) el.placeholder = opts.placeholder;
    if (opts.accept) el.accept = opts.accept;
    if (opts.min !== undefined) el.min = opts.min;
    if (opts.max !== undefined) el.max = opts.max;
    return el;
}

function injectBackgroundButton() {
    let btn = document.getElementById('instatracker-bg-btn');
    if (btn) return;

    btn = document.createElement('button');
    btn.id = 'instatracker-bg-btn';
    btn.innerHTML = '🎨 Fond';
    btn.style.cssText = "position:fixed;bottom:20px;right:20px;background:linear-gradient(135deg,#667eea,#764ba2);color:white;border:2px solid rgba(255,255,255,0.3);padding:12px 18px;border-radius:30px;cursor:pointer;font-weight:bold;z-index:9999;box-shadow:0 4px 15px rgba(102,126,234,0.4),0 0 20px rgba(102,126,234,0.2);transition:all 0.3s ease;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14px;letter-spacing:0.5px;";

    btn.onmouseover = () => {
        btn.style.boxShadow = '0 6px 25px rgba(102,126,234,0.6),0 0 30px rgba(102,126,234,0.3)';
        btn.style.transform = 'scale(1.05)';
        btn.style.borderColor = 'rgba(255,255,255,0.6)';
    };
    btn.onmouseout = () => {
        btn.style.boxShadow = '0 4px 15px rgba(102,126,234,0.4),0 0 20px rgba(102,126,234,0.2)';
        btn.style.transform = 'scale(1)';
        btn.style.borderColor = 'rgba(255,255,255,0.3)';
    };
    btn.onclick = toggleBgPanel;
    document.body.appendChild(btn);
    updateBgButtonState();
}

function updateBgButtonState() {
    const btn = document.getElementById('instatracker-bg-btn');
    if (!btn) return;
    const settings = getBgSettings();
    if (settings.enabled) {
        btn.innerHTML = '✨ Fond Actif';
        btn.style.background = 'linear-gradient(135deg,#4ade80,#22c55e)';
        btn.style.boxShadow = '0 4px 15px rgba(74,222,128,0.4),0 0 20px rgba(74,222,128,0.2)';
    } else {
        btn.innerHTML = '🎨 Fond';
        btn.style.background = 'linear-gradient(135deg,#667eea,#764ba2)';
        btn.style.boxShadow = '0 4px 15px rgba(102,126,234,0.4),0 0 20px rgba(102,126,234,0.2)';
    }
}

function toggleBgPanel() {
    let existing = document.getElementById('instatracker-bg-panel');
    if (existing) { existing.remove(); return; }

    const settings = getBgSettings();
    const path = window.location.pathname;

    const panel = makeEl('div', { 
        id: 'instatracker-bg-panel', 
        style: 'position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:10001;display:flex;align-items:center;justify-content:center;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;backdrop-filter:blur(5px);' 
    });

    const card = makeEl('div', { 
        style: 'background:linear-gradient(135deg,rgba(30,30,40,0.95),rgba(20,20,30,0.98));width:480px;max-height:92vh;border-radius:20px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,0.8),0 0 0 1px rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.08);' 
    });

    const header = makeEl('div', { style: 'display:flex;justify-content:space-between;align-items:center;padding:20px 24px;border-bottom:1px solid rgba(255,255,255,0.08);background:linear-gradient(90deg,rgba(102,126,234,0.1),transparent);' });
    const titleWrap = makeEl('div', { style: 'display:flex;flex-direction:column;' });
    titleWrap.appendChild(makeEl('h2', { text: '🎨 Fond de page', style: 'margin:0;font-size:20px;font-weight:700;color:#f5f5f5;letter-spacing:0.3px;' }));
    titleWrap.appendChild(makeEl('div', { text: path, style: 'color:#667eea;font-size:11px;margin-top:4px;opacity:0.8;' }));
    
    const closeBtn = makeEl('button', { text: '✕', style: 'background:rgba(255,255,255,0.1);border:none;color:#f5f5f5;font-size:18px;cursor:pointer;width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;transition:0.2s;' });
    closeBtn.onmouseover = () => { closeBtn.style.background = 'rgba(237,73,86,0.3)'; closeBtn.style.transform = 'rotate(90deg)'; };
    closeBtn.onmouseout = () => { closeBtn.style.background = 'rgba(255,255,255,0.1)'; closeBtn.style.transform = 'rotate(0deg)'; };
    closeBtn.addEventListener('click', () => panel.remove());

    header.appendChild(titleWrap);
    header.appendChild(closeBtn);
    card.appendChild(header);

    const content = makeEl('div', { style: 'padding:24px;overflow-y:auto;' });

    // Toggle ON/OFF
    const rowToggle = makeEl('div', { style: 'display:flex;align-items:center;justify-content:space-between;margin-bottom:24px;padding:12px 16px;background:rgba(255,255,255,0.03);border-radius:12px;border:1px solid rgba(255,255,255,0.05);' });
    const toggleLabel = makeEl('span', { text: 'Activer le fond', style: 'color:#f5f5f5;font-weight:600;font-size:15px;' });
    const toggleWrap = makeEl('div', { style: 'position:relative;width:52px;height:28px;' });
    const toggleBtn = makeEl('button', { style: `position:absolute;inset:0;border-radius:14px;border:none;cursor:pointer;transition:0.3s;background:${settings.enabled ? 'linear-gradient(90deg,#4ade80,#22c55e)' : '#363636'};box-shadow:${settings.enabled ? '0 0 15px rgba(74,222,128,0.4)' : 'inset 0 2px 4px rgba(0,0,0,0.3)'};` });
    const toggleDot = makeEl('div', { style: `position:absolute;top:3px;width:22px;height:22px;border-radius:50%;background:white;transition:0.3s;box-shadow:0 2px 4px rgba(0,0,0,0.2);left:${settings.enabled ? '27px' : '3px'};` });
    toggleWrap.appendChild(toggleBtn);
    toggleWrap.appendChild(toggleDot);
    rowToggle.appendChild(toggleLabel);
    rowToggle.appendChild(toggleWrap);
    content.appendChild(rowToggle);

    // Modes
    content.appendChild(makeEl('label', { text: 'Type de fond', style: 'display:block;color:#a8a8a8;font-size:11px;text-transform:uppercase;margin-bottom:12px;font-weight:700;letter-spacing:1px;' }));
    const modeRow = makeEl('div', { style: 'display:flex;gap:10px;margin-bottom:24px;' });
    const modes = [ { id: 'image', label: '🖼️ Image' }, { id: 'pattern', label: '✨ Motif' }, { id: 'color', label: '🎨 Couleur' } ];
    let modeButtons = {};
    modes.forEach(m => {
        const isActive = settings.mode === m.id;
        const b = makeEl('button', { text: m.label, style: `flex:1;padding:12px 8px;border-radius:12px;border:2px solid ${isActive?'#667eea':'rgba(255,255,255,0.08)'};background:${isActive?'rgba(102,126,234,0.15)':'rgba(255,255,255,0.03)'};color:${isActive?'#667eea':'#a8a8a8'};cursor:pointer;font-weight:600;font-size:13px;transition:0.2s;` });
        modeButtons[m.id] = b;
        b.addEventListener('click', () => {
            settings.mode = m.id;
            Object.values(modeButtons).forEach(btn => { btn.style.borderColor = 'rgba(255,255,255,0.08)'; btn.style.background = 'rgba(255,255,255,0.03)'; btn.style.color = '#a8a8a8'; });
            b.style.borderColor = '#667eea'; b.style.background = 'rgba(102,126,234,0.15)'; b.style.color = '#667eea';
            imageSection.style.display = m.id === 'image' ? 'block' : 'none';
            patternSection.style.display = m.id === 'pattern' ? 'block' : 'none';
            colorSection.style.display = m.id === 'color' ? 'block' : 'none';
        });
        modeRow.appendChild(b);
    });
    content.appendChild(modeRow);

    // Section Image (AVEC FILE PICKER ET PREVIEW)
    const imageSection = makeEl('div', { style: `display:${settings.mode==='image'?'block':'none'};margin-bottom:20px;` });
    imageSection.appendChild(makeEl('label', { text: 'Image (URL ou fichier)', style: 'display:block;color:#a8a8a8;font-size:11px;text-transform:uppercase;margin-bottom:10px;font-weight:700;letter-spacing:1px;' }));
    const imgUrl = makeEl('input', { type: 'text', placeholder: 'https://exemple.com/image.jpg', value: (settings.imageUrl && !settings.imageUrl.startsWith('data:')) ? settings.imageUrl : '', style: 'width:100%;padding:12px;border-radius:10px;border:1px solid rgba(255,255,255,0.1);background:rgba(0,0,0,0.3);color:#f5f5f5;margin-bottom:12px;box-sizing:border-box;font-size:14px;outline:none;transition:0.2s;' });
    
    const imgFileWrap = makeEl('div', { style: 'position:relative;margin-bottom:12px;' });
    const imgFile = makeEl('input', { type: 'file', accept: 'image/*', style: 'opacity:0;position:absolute;inset:0;width:100%;cursor:pointer;' });
    const imgFileLabel = makeEl('div', { text: '📁 Choisir un fichier', style: 'padding:12px;border-radius:10px;border:2px dashed rgba(255,255,255,0.15);background:rgba(0,0,0,0.2);color:#a8a8a8;text-align:center;font-size:14px;cursor:pointer;transition:0.2s;' });
    imgFileWrap.appendChild(imgFile);
    imgFileWrap.appendChild(imgFileLabel);

    const imgPreview = makeEl('div', { style: `width:100%;height:160px;border-radius:12px;background:rgba(0,0,0,0.3);background-size:cover;background-position:center;border:1px solid rgba(255,255,255,0.1);${settings.imageUrl?'background-image:url("'+settings.imageUrl+'")':''}` });

    imgUrl.addEventListener('input', (e) => { settings.imageUrl = e.target.value; imgPreview.style.backgroundImage = e.target.value ? `url('${e.target.value}')` : 'none'; });
    imgFile.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            settings.imageUrl = ev.target.result;
            imgUrl.value = '(image importée)';
            imgPreview.style.backgroundImage = `url('${ev.target.result}')`;
            imgFileLabel.innerText = `✅ ${file.name}`;
        };
        reader.readAsDataURL(file);
    });

    imageSection.appendChild(imgUrl);
    imageSection.appendChild(imgFileWrap);
    imageSection.appendChild(imgPreview);
    content.appendChild(imageSection);

    // Section Pattern (AVEC LA GRILLE VISUELLE)
    const patternSection = makeEl('div', { style: `display:${settings.mode==='pattern'?'block':'none'};margin-bottom:20px;` });
    patternSection.appendChild(makeEl('label', { text: 'Choisir un motif', style: 'display:block;color:#a8a8a8;font-size:11px;text-transform:uppercase;margin-bottom:12px;font-weight:700;letter-spacing:1px;' }));
    const patGrid = makeEl('div', { style: 'display:grid;grid-template-columns:repeat(3,1fr);gap:12px;' });
    const patternsPreview = {
        stars: 'radial-gradient(circle, rgba(255,255,255,0.5) 1.5px, transparent 1.5px), #050505',
        waves: 'repeating-linear-gradient(45deg, #667eea, #667eea 6px, #764ba2 6px, #764ba2 12px)',
        dots: 'radial-gradient(circle, rgba(255,255,255,0.5) 1.5px, transparent 1.5px), #050505',
        grid: 'linear-gradient(rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.2) 1px, transparent 1px), #020202',
        gradient: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        neon: 'repeating-linear-gradient(45deg, rgba(255,0,255,0.2) 0px, rgba(255,0,255,0.2) 3px, transparent 3px, transparent 12px), repeating-linear-gradient(-45deg, rgba(0,255,255,0.2) 0px, rgba(0,255,255,0.2) 3px, transparent 3px, transparent 12px), #020205'
    };
    let patternEls = {};
    ['stars','waves','dots','grid','gradient','neon'].forEach(id => {
        const isSel = settings.patternId === id;
        const box = makeEl('div', { style: `height:100px;border-radius:12px;border:3px solid ${isSel?'#667eea':'rgba(255,255,255,0.08)'};cursor:pointer;background:${patternsPreview[id]};background-size:${id==='stars'||id==='dots'?'24px 24px':id==='grid'?'24px 24px':'auto'};position:relative;overflow:hidden;transition:0.2s;box-shadow:${isSel?'0 0 20px rgba(102,126,234,0.3)':'none'};` });
        if (isSel) box.appendChild(makeEl('div', { html: '✓', style: 'position:absolute;top:6px;right:6px;background:#667eea;color:white;border-radius:50%;width:24px;height:24px;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:bold;box-shadow:0 2px 8px rgba(102,126,234,0.5);' }));
        box.appendChild(makeEl('div', { text: id, style: 'position:absolute;bottom:6px;left:6px;background:rgba(0,0,0,0.7);padding:4px 10px;border-radius:6px;font-size:11px;color:white;font-weight:600;text-transform:capitalize;backdrop-filter:blur(4px);' }));
        box.addEventListener('click', () => {
            settings.patternId = id;
            Object.values(patternEls).forEach(el => { el.style.borderColor = 'rgba(255,255,255,0.08)'; el.style.boxShadow = 'none'; const c = el.querySelector('div:first-child'); if (c && c.innerText === '✓') c.remove(); });
            box.style.borderColor = '#667eea'; box.style.boxShadow = '0 0 20px rgba(102,126,234,0.3)';
            box.appendChild(makeEl('div', { html: '✓', style: 'position:absolute;top:6px;right:6px;background:#667eea;color:white;border-radius:50%;width:24px;height:24px;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:bold;box-shadow:0 2px 8px rgba(102,126,234,0.5);' }));
        });
        patternEls[id] = box;
        patGrid.appendChild(box);
    });
    patternSection.appendChild(patGrid);
    content.appendChild(patternSection);

    // Section Couleur (AVEC COLOR PICKER RESTAURÉ)
    const colorSection = makeEl('div', { style: `display:${settings.mode==='color'?'block':'none'};margin-bottom:20px;` });
    colorSection.appendChild(makeEl('label', { text: 'Couleur', style: 'display:block;color:#a8a8a8;font-size:11px;text-transform:uppercase;margin-bottom:10px;font-weight:700;letter-spacing:1px;' }));
    const colRow = makeEl('div', { style: 'display:flex;gap:12px;align-items:center;' });
    const colPicker = makeEl('input', { type: 'color', value: settings.color || '#1a1a2e', style: 'width:60px;height:48px;border:none;border-radius:12px;cursor:pointer;background:none;padding:0;box-shadow:0 0 15px rgba(102,126,234,0.3);' });
    const colText = makeEl('input', { type: 'text', value: settings.color || '#1a1a2e', style: 'flex:1;padding:12px;border-radius:10px;border:1px solid rgba(255,255,255,0.1);background:rgba(0,0,0,0.3);color:#f5f5f5;font-size:14px;outline:none;font-family:monospace;' });
    const colPreview = makeEl('div', { style: `width:100%;height:80px;border-radius:12px;margin-top:12px;background:${settings.color || '#1a1a2e'};border:1px solid rgba(255,255,255,0.1);box-shadow:0 0 20px ${settings.color || '#1a1a2e'}40;transition:0.3s;` });

    colPicker.addEventListener('input', (e) => { settings.color = e.target.value; colText.value = e.target.value; colPreview.style.background = e.target.value; colPreview.style.boxShadow = `0 0 20px ${e.target.value}40`; });
    colText.addEventListener('input', (e) => { settings.color = e.target.value; colPicker.value = e.target.value; colPreview.style.background = e.target.value; colPreview.style.boxShadow = `0 0 20px ${e.target.value}40`; });
    colRow.appendChild(colPicker);
    colRow.appendChild(colText);
    colorSection.appendChild(colRow);
    colorSection.appendChild(colPreview);
    content.appendChild(colorSection);

    // Opacité
    content.appendChild(makeEl('div', { style: 'border-top:1px solid rgba(255,255,255,0.08);margin:20px 0;' }));
    const opWrap = makeEl('div', { style: 'margin-bottom:20px;' });
    const opHeader = makeEl('div', { style: 'display:flex;justify-content:space-between;margin-bottom:8px;align-items:center;' });
    opHeader.appendChild(makeEl('label', { text: 'Opacité du fond', style: 'color:#a8a8a8;font-size:11px;text-transform:uppercase;font-weight:700;letter-spacing:1px;' }));
    const opVal = makeEl('span', { text: Math.round((settings.opacity||0.5)*100)+'%', style: 'color:#667eea;font-size:14px;font-weight:700;background:rgba(102,126,234,0.15);padding:4px 10px;border-radius:6px;' });
    opHeader.appendChild(opVal);
    opWrap.appendChild(opHeader);
    const opSlider = makeEl('input', { type: 'range', min: 5, max: 100, value: Math.round((settings.opacity||0.5)*100), style: 'width:100%;cursor:pointer;' });
    opSlider.addEventListener('input', (e) => { settings.opacity = parseInt(e.target.value) / 100; opVal.innerText = e.target.value + '%'; });
    opWrap.appendChild(opSlider);
    content.appendChild(opWrap);

    // Boutons d'Action (Appliquer / Supprimer)
    const btnRow = makeEl('div', { style: 'display:flex;gap:12px;margin-top:8px;' });
    const saveBtn = makeEl('button', { text: '💾 Appliquer', style: 'flex:1;background:linear-gradient(135deg,#667eea,#764ba2);color:white;border:none;padding:14px;border-radius:12px;cursor:pointer;font-weight:700;font-size:15px;transition:0.3s;box-shadow:0 4px 15px rgba(102,126,234,0.4);' });
    const resetBtn = makeEl('button', { text: '🗑️ Supprimer', style: 'flex:1;background:rgba(237,73,86,0.15);color:#ed4956;border:1px solid rgba(237,73,86,0.3);padding:14px;border-radius:12px;cursor:pointer;font-weight:600;font-size:15px;transition:0.3s;' });

    saveBtn.addEventListener('click', (e) => {
        e.preventDefault();
        if (!settings.enabled) {
            settings.enabled = true;
            toggleBtn.style.background = 'linear-gradient(90deg,#4ade80,#22c55e)';
            toggleDot.style.left = '27px';
        }
        saveBgSettings(settings);
        applyBackground();
        panel.remove();
        updateBgButtonState();
    });

    resetBtn.addEventListener('click', (e) => {
        e.preventDefault();
        deleteBgSettings();
        applyBackground();
        panel.remove();
        updateBgButtonState();
    });

    btnRow.appendChild(saveBtn);
    btnRow.appendChild(resetBtn);
    content.appendChild(btnRow);

    // Liste des pages (Bonus de ta V1)
    const allSettings = getAllBgSettings();
    const pagesWithBg = Object.keys(allSettings).filter(k => allSettings[k].enabled);
    if (pagesWithBg.length > 0) {
        content.appendChild(makeEl('div', { style: 'border-top:1px solid rgba(255,255,255,0.08);margin:20px 0 16px 0;' }));
        content.appendChild(makeEl('div', { text: `📌 Pages avec fond (${pagesWithBg.length})`, style: 'color:#a8a8a8;font-size:11px;text-transform:uppercase;font-weight:700;letter-spacing:1px;margin-bottom:10px;' }));
        const listContainer = makeEl('div', { style: 'max-height:100px;overflow-y:auto;' });
        pagesWithBg.slice(0, 5).forEach(key => {
            const item = makeEl('div', { text: key.replace('instatracker_bg_', ''), style: 'padding:6px 10px;background:rgba(255,255,255,0.03);border-radius:6px;margin-bottom:4px;font-size:12px;color:#a8a8a8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;' });
            listContainer.appendChild(item);
        });
        content.appendChild(listContainer);
    }

    card.appendChild(content);
    panel.appendChild(card);
    document.body.appendChild(panel);

    toggleWrap.addEventListener('click', () => {
        settings.enabled = !settings.enabled;
        toggleBtn.style.background = settings.enabled ? 'linear-gradient(90deg,#4ade80,#22c55e)' : '#363636';
        toggleBtn.style.boxShadow = settings.enabled ? '0 0 15px rgba(74,222,128,0.4)' : 'inset 0 2px 4px rgba(0,0,0,0.3)';
        toggleDot.style.left = settings.enabled ? '27px' : '3px';
    });

    panel.addEventListener('click', (e) => { if (e.target === panel) panel.remove(); });
}

// ═══════════════════════════════════════════════════════════════════════
// NETTOYAGE FEED & TÉLÉCHARGEMENT (Stable)
// ═══════════════════════════════════════════════════════════════════════

const AD_KEYWORDS = ["sponsorisé", "sponsored", "suggéré pour vous", "suggested for you", "payé", "paid partnership", "publicité", "ad"];

function cleanFeed() {
    if (window.location.pathname.includes('/direct/')) return;
    let newlyHidden = 0;
    ['article', 'div[data-testid="feed-story"]'].forEach(selector => {
        document.querySelectorAll(selector).forEach(el => {
            if (showAds || el.dataset.instatrackerCleaned) return;
            let isAd = AD_KEYWORDS.some(k => (el.innerText || '').toLowerCase().includes(k));
            if (!isAd && (el.getAttribute('data-testid') || '').includes('suggested')) isAd = true;
            if (isAd) {
                el.style.display = 'none';
                el.classList.add('instatracker-hidden-ad');
                el.dataset.instatrackerCleaned = "ad";
                newlyHidden++;
            } else {
                el.dataset.instatrackerCleaned = "ok";
            }
        });
    });
    if (newlyHidden > 0) { hiddenAdsCount += newlyHidden; updateAdButton(); }
}

function updateAdButton() {
    let btn = document.getElementById('instatracker-ad-btn');
    if (!btn) {
        btn = document.createElement('button');
        btn.id = 'instatracker-ad-btn';
        btn.style.cssText = "position:fixed;bottom:20px;left:20px;background:#262626;color:white;border:1px solid #363636;padding:10px 15px;border-radius:20px;cursor:pointer;font-weight:bold;z-index:9999;";
        btn.onclick = () => {
            showAds = !showAds;
            document.querySelectorAll('.instatracker-hidden-ad').forEach(a => a.style.display = showAds ? '' : 'none');
            updateAdButton();
            if (!showAds) cleanFeed();
        };
        document.body.appendChild(btn);
    }
    btn.innerText = showAds ? `Cacher les ${hiddenAdsCount} pubs` : `👁️ Voir les ${hiddenAdsCount} masquées`;
    btn.style.display = hiddenAdsCount === 0 ? 'none' : 'block';
}

function getBestImageSrc(img) {
    let src = img.src || '';
    if (src.includes('instagram.com')) { src = src.replace(/&[^&]*=[^&]*/g, '').replace(/\?[^?]*$/, ''); if (!src.includes('?')) src += '?igsh=1'; }
    return src;
}

function injectDownloadButtons() {
    if (window.location.pathname.startsWith('/stories/')) {
        if (!document.getElementById('instatracker-dl-story')) {
            const dlBtn = document.createElement('button');
            dlBtn.id = 'instatracker-dl-story';
            dlBtn.innerHTML = '⬇️';
            dlBtn.style.cssText = "position:fixed;top:80px;right:20px;background:rgba(0,0,0,0.7);color:white;border:1px solid rgba(255,255,255,0.3);padding:8px 12px;border-radius:8px;cursor:pointer;font-weight:bold;z-index:99999;";
            document.body.appendChild(dlBtn);
            dlBtn.onclick = () => {
                let mediaUrl = null, isVideo = false;
                document.querySelectorAll('video').forEach(v => { if (!mediaUrl && v.src && !v.src.startsWith('blob:')) { mediaUrl = v.src; isVideo = true; }});
                if (!mediaUrl) {
                    let maxArea = 0;
                    document.querySelectorAll('img').forEach(img => {
                        const area = (img.clientWidth || 1) * (img.clientHeight || 1);
                        if (area > maxArea && area > 10000 && !img.src.includes('profile_pic')) { maxArea = area; mediaUrl = getBestImageSrc(img); }
                    });
                }
                if (mediaUrl) { chrome.runtime.sendMessage({ action: "download", url: mediaUrl, filename: `Story_${Date.now()}.${isVideo ? 'mp4' : 'jpg'}` }); dlBtn.innerHTML = '✅'; setTimeout(() => dlBtn.innerHTML = '⬇️', 2000); }
            };
        }
    } else {
        document.getElementById('instatracker-dl-story')?.remove();
    }

    document.querySelectorAll('article').forEach(article => {
        if (article.dataset.instatrackerDl) return;
        let saveSvg = null;
        article.querySelectorAll('svg').forEach(svg => {
            const label = svg.getAttribute('aria-label');
            if (label === 'Enregistrer' || label === 'Save' || label === 'Remove' || label === 'Supprimer') saveSvg = svg;
        });
        if (saveSvg) {
            const actionsContainer = saveSvg.closest('div').parentElement.parentElement;
            if (actionsContainer) {
                const dlBtn = document.createElement('button');
                dlBtn.innerHTML = '⬇️ DL';
                dlBtn.style.cssText = "background:#262626;color:white;border:1px solid #363636;border-radius:6px;font-weight:600;cursor:pointer;margin-right:15px;padding:4px 10px;";
                dlBtn.onclick = () => {
                    let mediaUrl = null, isVideo = false;
                    article.querySelectorAll('video').forEach(v => { if (!mediaUrl && v.src && !v.src.startsWith('blob:')) { mediaUrl = v.src; isVideo = true; }});
                    if (!mediaUrl) {
                        let maxArea = 0;
                        article.querySelectorAll('img').forEach(img => {
                            const area = (img.clientWidth || 1) * (img.clientHeight || 1);
                            if (area > maxArea && !img.src.includes('profile_pic') && img.alt !== 'Instagram') { maxArea = area; mediaUrl = getBestImageSrc(img); }
                        });
                    }
                    if (mediaUrl) { chrome.runtime.sendMessage({ action: "download", url: mediaUrl, filename: `Post_${Date.now()}.${isVideo ? 'mp4' : 'jpg'}` }); dlBtn.innerHTML = '✅'; setTimeout(() => dlBtn.innerHTML = '⬇️ DL', 2000); }
                };
                actionsContainer.insertBefore(dlBtn, actionsContainer.lastElementChild);
                article.dataset.instatrackerDl = "true";
            }
        }
    });
}

function manageStoryClose() {
    if (!window.location.pathname.startsWith('/stories/')) {
        document.getElementById('instatracker-story-close')?.remove();
        return;
    }
    const rightArrow = document.querySelector('button[aria-label="Suivant"], button[aria-label="Next"]');
    let customClose = document.getElementById('instatracker-story-close');

    if (!rightArrow) {
        if (!customClose) {
            customClose = document.createElement('button');
            customClose.id = 'instatracker-story-close';
            customClose.innerHTML = '✖';
            customClose.style.cssText = "position:fixed;top:50%;right:16px;transform:translateY(-50%);width:32px;height:32px;background:rgba(255,255,255,0.9);color:#000;border:none;border-radius:50%;cursor:pointer;font-size:16px;font-weight:bold;z-index:99999;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 5px rgba(0,0,0,0.3);";
            customClose.onclick = () => {
                const nativeClose = document.querySelector('svg[aria-label="Fermer"], svg[aria-label="Close"]')?.closest('button') || document.querySelector('svg[aria-label="Fermer"]')?.closest('a');
                if (nativeClose) nativeClose.click();
                else window.location.href = '/';
            };
            document.body.appendChild(customClose);
        }
        customClose.style.display = 'flex';
    } else {
        if (customClose) customClose.style.display = 'none';
    }
}

// ═══════════════════════════════════════════════════════════════════════
// MODE FANTÔME (Stable)
// ═══════════════════════════════════════════════════════════════════════

function injectGhostIndicator() {
    let ghost = document.getElementById('instatracker-ghost');
    const isGhostActive = localStorage.getItem('instatracker_ghost') !== 'false';
    if (!ghost) {
        ghost = document.createElement('div');
        ghost.id = 'instatracker-ghost';
        ghost.style.cssText = "position:fixed;top:15px;left:50%;transform:translateX(-50%);padding:6px 16px;border-radius:20px;font-weight:bold;font-size:13px;z-index:9999;cursor:pointer;background:rgba(38,38,38,0.9);";
        const updateGhostUI = (active) => {
            ghost.innerHTML = active ? '👻 Mode Fantôme Actif' : '👁️ Mode Fantôme Inactif';
            ghost.style.color = active ? '#4ade80' : '#a8a8a8';
            ghost.style.border = active ? '1px solid #4ade80' : '1px solid #363636';
        };
        ghost.onclick = () => {
            const next = !(localStorage.getItem('instatracker_ghost') !== 'false');
            localStorage.setItem('instatracker_ghost', next.toString());
            updateGhostUI(next);
            if (chrome.runtime?.id) chrome.runtime.sendMessage({ action: "toggle_ghost", enabled: next });
        };
        updateGhostUI(isGhostActive);
        document.body.appendChild(ghost);
        if (chrome.runtime?.id) chrome.runtime.sendMessage({ action: "toggle_ghost", enabled: isGhostActive });
    }
}

// ═══════════════════════════════════════════════════════════════════════
// CALCUL DES NON-FOLLOWERS (INTERFACE COMPLÈTE)
// ═══════════════════════════════════════════════════════════════════════

async function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }
function getRandomDelay(min, max) { return Math.floor(Math.random() * (max - min + 1) + min); }

async function scrapeList(type) {
    let targetLink = Array.from(document.querySelectorAll('header a')).find(a => {
        const text = a.innerText.toLowerCase();
        return type === 'followers' ? (text.includes('follower') || text.includes('abonné')) : (text.includes('suivi') || text.includes('following') || text.includes('abonnement'));
    });
    if (!targetLink) { alert("⚠️ Impossible de trouver le bouton " + type + " sur la page."); return []; }
    targetLink.click();
    await sleep(3500);
    const dialog = document.querySelector('div[role="dialog"]');
    if (!dialog) return [];
    
    let usersInfo = {}, previousHeight = 0, noChangeCount = 0, totalAttempts = 0;
    while (totalAttempts < 500) {
        totalAttempts++;
        dialog.querySelectorAll('a[href^="/"]').forEach(a => {
            const href = a.getAttribute('href');
            if (href && href.length > 2 && href.split('/').length === 3) {
                const name = href.replaceAll('/', '');
                if (!usersInfo[name]) {
                    const img = a.querySelector('img') || document.querySelector(`a[href="${href}"] img`);
                    usersInfo[name] = { username: name, img: img ? img.src : 'https://i.imgur.com/7bMbqXv.png' };
                }
            }
        });
        let scrolledAny = false, currentMaxHeight = 0;
        dialog.querySelectorAll('div').forEach(div => {
            if (div.scrollHeight > div.clientHeight) { div.scrollTop = div.scrollHeight; scrolledAny = true; if (div.scrollHeight > currentMaxHeight) currentMaxHeight = div.scrollHeight; }
        });
        await sleep(getRandomDelay(800, 1500));
        if (scrolledAny && currentMaxHeight === previousHeight) { noChangeCount++; if (noChangeCount > 6) break; }
        else if (scrolledAny) { previousHeight = currentMaxHeight; noChangeCount = 0; }
        else { noChangeCount++; if (noChangeCount > 8) break; }
    }
    const closeBtn = dialog.querySelector('svg[aria-label="Fermer"]')?.closest('button') || dialog.querySelector('.x1i10hfl') || dialog.querySelector('button');
    if (closeBtn) closeBtn.click();
    await sleep(1000);
    return Object.values(usersInfo);
}

async function calculateNonFollowers() {
    const btn = document.getElementById('btn-unfollow');
    const username = getUsername();
    if (!username) return;
    try {
        btn.innerText = "⏳ Analyse Abonnements..."; btn.disabled = true;
        const following = await scrapeList('following');
        btn.innerText = "⏳ Analyse Abonnés...";
        const followers = await scrapeList('followers');
        btn.innerText = "Sauvegarde...";
        const followersNames = new Set(followers.map(u => u.username));
        const nonFollowers = following.filter(u => !followersNames.has(u.username));
        localStorage.setItem('instaTracker_data_' + username, JSON.stringify({ date: new Date().toLocaleString(), nonFollowers: nonFollowers }));
        injectButtons();
        afficherModalInstagram(nonFollowers);
    } catch (e) {
        alert("Erreur lors de l'analyse.");
    } finally {
        btn.innerText = "Calculer Non-Followers"; btn.disabled = false;
    }
}

let isUnfollowingAll = false;
function afficherModalInstagram(nonFollowers) {
    const oldRes = document.getElementById('insta-tracker-result');
    if (oldRes) oldRes.remove();
    isUnfollowingAll = false;
    
    const resultDiv = document.createElement('div');
    resultDiv.id = 'insta-tracker-result';
    resultDiv.style.cssText = "position:fixed;top:0;left:0;width:100vw;height:100vh;background:rgba(0,0,0,0.65);z-index:10000;display:flex;align-items:center;justify-content:center;font-family:sans-serif;";
    
    const modalContent = `
        <div style="background:#262626;width:400px;max-height:80vh;border-radius:12px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.15);">
            <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid #363636;">
                <div style="width:24px;"></div>
                <h1 style="margin:0;font-size:16px;font-weight:600;color:#f5f5f5;">Non-Followers (${nonFollowers.length})</h1>
                <button id="close-modal-btn" style="background:none;border:none;color:#f5f5f5;font-size:20px;cursor:pointer;padding:0;">✕</button>
            </div>
            ${nonFollowers.length > 0 ? `
            <div style="padding:12px 16px;border-bottom:1px solid #363636;text-align:center;">
                <button id="unfollow-all-btn" style="background:#ed4956;color:white;border:none;padding:8px 16px;border-radius:8px;cursor:pointer;font-weight:600;width:100%;">
                    Tout Désabonner (Attention: Limites)
                </button>
                <div id="unfollow-progress" style="color:#a8a8a8;font-size:12px;margin-top:8px;display:none;"></div>
            </div>` : ''}
            <div id="users-list-container" style="overflow-y:auto;padding:8px 0;flex:1;">
                ${nonFollowers.length === 0 ? '<div style="text-align:center;padding:30px;color:#a8a8a8;">Félicitations, tout le monde vous suit ! 🎉</div>' : ''}
                ${nonFollowers.map(u => `
                    <div class="user-row" id="row-${u.username}" style="display:flex;align-items:center;justify-content:space-between;padding:8px 16px;">
                        <div class="user-row-clickable" data-username="${u.username}" style="display:flex;align-items:center;gap:12px;cursor:pointer;flex:1;overflow:hidden;">
                            <img src="${u.img}" style="width:44px;height:44px;border-radius:50%;object-fit:cover;background:#363636;flex-shrink:0;">
                            <div style="overflow:hidden;">
                                <div style="font-weight:600;color:#f5f5f5;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${u.username}</div>
                                <div style="color:#a8a8a8;font-size:12px;">Ne vous suit pas</div>
                            </div>
                        </div>
                        <button class="unfollow-btn" data-username="${u.username}" style="background:#363636;color:#f5f5f5;border:none;border-radius:8px;padding:6px 14px;font-weight:600;font-size:14px;cursor:pointer;margin-left:10px;flex-shrink:0;">
                            Désabonner
                        </button>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
    
    resultDiv.innerHTML = modalContent;
    document.body.appendChild(resultDiv);
    
    document.getElementById('close-modal-btn').onclick = () => { isUnfollowingAll = false; resultDiv.remove(); };
    resultDiv.onclick = (e) => { if(e.target === resultDiv) { isUnfollowingAll = false; resultDiv.remove(); } };
    
    resultDiv.querySelectorAll('.user-row-clickable').forEach(row => { row.onclick = () => window.open('/' + row.dataset.username + '/', '_blank'); });
    resultDiv.querySelectorAll('.unfollow-btn').forEach(btn => { btn.onclick = (e) => { e.stopPropagation(); unfollowUser(btn.dataset.username, btn); }; });
    
    const unfollowAllBtn = document.getElementById('unfollow-all-btn');
    if (unfollowAllBtn) {
        unfollowAllBtn.onclick = async () => {
            if (isUnfollowingAll) { isUnfollowingAll = false; unfollowAllBtn.innerText = "Tout Désabonner"; unfollowAllBtn.style.background = "#ed4956"; return; }
            if (!confirm("Voulez-vous vraiment vous désabonner de tout le monde ? Risque de blocage si vous avez beaucoup de non-followers.")) return;
            isUnfollowingAll = true; unfollowAllBtn.innerText = "🛑 Arrêter"; unfollowAllBtn.style.background = "#363636";
            const progress = document.getElementById('unfollow-progress'); progress.style.display = 'block';
            
            const btns = Array.from(resultDiv.querySelectorAll('.unfollow-btn')).filter(b => !b.disabled);
            for (let i = 0; i < btns.length; i++) {
                if (!isUnfollowingAll) break;
                progress.innerText = `Désabonnement de ${btns[i].dataset.username}... (${i+1}/${btns.length})`;
                btns[i].scrollIntoView({ behavior: 'smooth', block: 'center' });
                const success = await unfollowUser(btns[i].dataset.username, btns[i]);
                if (!success) { progress.innerText = `Erreur: Procédure arrêtée.`; isUnfollowingAll = false; break; }
                if (i < btns.length - 1 && isUnfollowingAll) {
                    const wait = getRandomDelay(4000, 12000);
                    progress.innerText = `Pause de ${(wait/1000).toFixed(1)}s... (${i+1}/${btns.length})`;
                    await sleep(wait);
                }
            }
            if (isUnfollowingAll) { progress.innerText = "Terminé !"; unfollowAllBtn.style.display = 'none'; }
        };
    }
}

async function unfollowUser(targetUsername, btnElement) {
    btnElement.innerText = "⏳..."; btnElement.disabled = true;
    try {
        let csrf = (document.cookie.match(/csrftoken=([^;]+)/) || [])[1] || '';
        let userId = null;
        try {
            const res = await fetch(`https://www.instagram.com/api/v1/users/web_profile_info/?username=${targetUsername}`, { headers: { 'X-IG-App-ID': '936619743392459' } });
            userId = (await res.json()).data.user.id;
        } catch (e) {
            const htmlRes = await (await fetch(`/${targetUsername}/`)).text();
            userId = (htmlRes.match(/"profilePage_([0-9]+)"/) || htmlRes.match(/"user_id":"([0-9]+)"/))[1];
        }
        if (!userId) throw new Error("ID introuvable");
        
        const resUnf = await fetch(`https://www.instagram.com/api/v1/friendships/destroy/${userId}/`, {
            method: 'POST', headers: { 'X-IG-App-ID': '936619743392459', 'X-CSRFToken': csrf, 'Content-Type': 'application/x-www-form-urlencoded' }
        });
        
        if (resUnf.ok) {
            btnElement.innerText = "Désabonné ✓"; btnElement.style.background = "transparent"; btnElement.style.border = "1px solid #a8a8a8"; btnElement.style.color = "#a8a8a8";
            const myU = getUsername();
            let saved = JSON.parse(localStorage.getItem('instaTracker_data_' + myU) || "{}");
            if (saved.nonFollowers) {
                saved.nonFollowers = saved.nonFollowers.filter(u => u.username !== targetUsername);
                localStorage.setItem('instaTracker_data_' + myU, JSON.stringify(saved));
                const btnView = document.getElementById('btn-view-saved');
                if (btnView) btnView.textContent = `👀 Voir les ${saved.nonFollowers.length} Non-Followers`;
            }
            document.getElementById(`row-${targetUsername}`).style.opacity = '0.5';
            return true;
        } else {
            if (resUnf.status === 429) throw new Error("Rate Limit");
            throw new Error("Erreur HTTP");
        }
    } catch(e) {
        btnElement.innerText = "Erreur ❌"; btnElement.style.background = "#ed4956"; btnElement.disabled = false;
        if (e.message.includes("Rate Limit")) alert("Blocage temporaire d'Instagram. Pause conseillée.");
        return false;
    }
}

// ═══════════════════════════════════════════════════════════════════════
// INITIALISATION DE L'OBSERVER
// ═══════════════════════════════════════════════════════════════════════

function injectButtons() {
    injectGhostIndicator();
    cleanFeed();
    injectDownloadButtons();
    injectBackgroundButton();
    applyBackground();
    manageStoryClose();

    let header = document.querySelector('section main header section') || document.querySelector('header section') || document.querySelector('header');
    const username = getUsername();
    if (header && !document.getElementById('my-custom-stats')) {
        const container = document.createElement('div');
        container.id = 'my-custom-stats';
        container.style.cssText = "display:flex;gap:15px;margin-top:10px;";
        
        const btnUnfollow = document.createElement('button');
        btnUnfollow.id = 'btn-unfollow';
        btnUnfollow.innerText = "Calculer Non-Followers";
        btnUnfollow.style.cssText = "background:#0095f6;color:white;border:none;padding:7px 16px;border-radius:8px;cursor:pointer;font-weight:600;";
        btnUnfollow.onclick = calculateNonFollowers;
        
        container.appendChild(btnUnfollow);
        header.appendChild(container);
    }

    if (document.getElementById('my-custom-stats') && username) {
        const savedData = localStorage.getItem('instaTracker_data_' + username);
        if (savedData) {
            const nonFollowers = JSON.parse(savedData).nonFollowers || [];
            let btnView = document.getElementById('btn-view-saved');
            if (!btnView) {
                btnView = document.createElement('button');
                btnView.id = 'btn-view-saved';
                btnView.style.cssText = "background:#363636;color:white;border:1px solid #555;padding:7px 16px;border-radius:8px;cursor:pointer;font-weight:600;";
                document.getElementById('my-custom-stats').appendChild(btnView);
            }
            btnView.textContent = `👀 Voir les ${nonFollowers.length} Non-Followers`;
            btnView.onclick = () => afficherModalInstagram(nonFollowers);
        }
    }
}

let lastUrl = location.href;
const observer = new MutationObserver(() => {
    observer.disconnect();
    injectButtons();
    if (location.href !== lastUrl) {
        lastUrl = location.href;
        applyBackground();
    }
    observer.observe(document.body, { childList: true, subtree: true });
});
observer.observe(document.body, { childList: true, subtree: true });
injectButtons();
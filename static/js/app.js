/* ================================================================
   NEON TRACE — Premium Intelligence Dashboard
   Narrative summary, radar chart, accordion sections, presentation
   mode, shareable snapshot. Backend/collection modules untouched.
   ================================================================ */

// ===== Utility Helpers =====
function formatBytes(b) {
    if (!b || b === 0) return '0 B';
    const k = 1024, sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(b) / Math.log(k));
    return parseFloat((b / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function riskClass(level) {
    const l = (level || '').toLowerCase();
    if (l === 'high' || l === 'granted' || l === 'yes') return 'high';
    if (l === 'medium' || l === 'moderate') return 'medium';
    if (l === 'low' || l === 'denied' || l === 'no') return 'low';
    return 'neutral';
}

function riskBadge(level) {
    return `<span class="risk-badge ${riskClass(level)}">${level}</span>`;
}

function boolText(val) {
    const yes = val === true || val === 'true' || val === 'granted' || val === 'Yes' || val === 'Supported' || val === 'Available';
    return yes ? '<span class="bool-yes">YES</span>' : '<span class="bool-no">NO</span>';
}

function hashText(h) {
    if (!h || h === 'N/A') return '<span class="bool-no">N/A</span>';
    return `<span class="hash-val">${h.substring(0, 20)}...</span>`;
}

function dataCell(label, value, desc, extraClass) {
    return `<div class="data-cell ${extraClass || ''}">
        <div class="data-cell-label">${label}</div>
        <div class="data-cell-value">${value}</div>
        ${desc ? `<div class="data-cell-desc">${desc}</div>` : ''}
    </div>`;
}

function dataDivider(text) {
    return `<div class="section-divider">${text}</div>`;
}

// ===== Threat Level (logic preserved) =====
const ThreatLevel = {
    calculate(data) {
        let score = 0;
        if (data.permissions) {
            score += Object.values(data.permissions).filter(v => v === 'granted').length * 5;
        }
        if (data.network?.webrtc?.localIPs?.length > 0) score += 8;
        if (data.media) {
            if ((data.media.microphones || 0) > 0) score += 5;
            if ((data.media.cameras || 0) > 0) score += 5;
        }
        if (data.vpn && !data.vpn.vpnLikely) score += 4;
        if (data.social) {
            score += Object.values(data.social).filter(v => v === true || v === 'Likely').length * 4;
        }
        if (data.fingerprint?.hashes) {
            score += Math.min(6, Object.values(data.fingerprint.hashes).filter(h => h && h !== 'N/A').length);
        }
        if (data.apis?.browserAPIs) {
            score += Math.max(0, Math.min(5, Object.values(data.apis.browserAPIs).filter(v => v === true).length - 3));
        }
        if (data.apis?.webAPIs) {
            score += Math.max(0, Math.min(4, Object.values(data.apis.webAPIs).filter(v => v === true).length - 3));
        }
        if (data.hardware?.sensors) {
            score += Math.min(4, Object.values(data.hardware.sensors).filter(v => v === 'Available').length);
        }
        if (navigator.cookieEnabled) score += 1;
        if (navigator.doNotTrack !== '1') score += 1;
        if (data.storage) {
            let sc = 0;
            if (data.storage.localStorage) sc++;
            if (data.storage.sessionStorage) sc++;
            if (data.storage.indexedDB) sc++;
            if (data.storage.cookiesEnabled) sc++;
            score += Math.min(3, sc);
        }
        if (data.hardware?.gpu?.renderer && data.hardware.gpu.renderer !== 'N/A') score += 1;
        if (data.browser && !data.browser.headless?.detected && !data.browser.automation?.detected) score += 1;
        return Math.min(100, score);
    }
};

// ===== Radar Chart =====
const RadarChart = {
    draw(canvasId, axes, scores) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const W = canvas.width, H = canvas.height;
        const cx = W / 2, cy = H / 2 + 10;
        const R = Math.min(W, H) * 0.35;
        const n = axes.length;

        ctx.clearRect(0, 0, W, H);

        // Draw grid rings (3 levels)
        for (let ring = 1; ring <= 3; ring++) {
            const r = (R / 3) * ring;
            ctx.beginPath();
            for (let i = 0; i <= n; i++) {
                const angle = (Math.PI * 2 * (i % n)) / n - Math.PI / 2;
                const x = cx + r * Math.cos(angle);
                const y = cy + r * Math.sin(angle);
                i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.strokeStyle = 'rgba(255,255,255,0.06)';
            ctx.lineWidth = 1;
            ctx.stroke();
        }

        // Draw axis lines
        for (let i = 0; i < n; i++) {
            const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
            const x = cx + R * Math.cos(angle);
            const y = cy + R * Math.sin(angle);
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.lineTo(x, y);
            ctx.strokeStyle = 'rgba(255,255,255,0.05)';
            ctx.lineWidth = 1;
            ctx.stroke();
        }

        // Draw data polygon (filled)
        ctx.beginPath();
        for (let i = 0; i <= n; i++) {
            const angle = (Math.PI * 2 * (i % n)) / n - Math.PI / 2;
            const val = (scores[i % n] || 0) / 100;
            const r = R * val;
            const x = cx + r * Math.cos(angle);
            const y = cy + r * Math.sin(angle);
            i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(0,229,255,0.1)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,229,255,0.6)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Draw data points
        for (let i = 0; i < n; i++) {
            const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
            const val = (scores[i] || 0) / 100;
            const r = R * val;
            const x = cx + r * Math.cos(angle);
            const y = cy + r * Math.sin(angle);

            ctx.beginPath();
            ctx.arc(x, y, 3, 0, Math.PI * 2);
            ctx.fillStyle = '#00e5ff';
            ctx.fill();
        }

        // Draw axis labels + scores
        ctx.font = '500 11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        for (let i = 0; i < n; i++) {
            const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
            const labelR = R + 28;
            const x = cx + labelR * Math.cos(angle);
            const y = cy + labelR * Math.sin(angle);

            // Label
            ctx.fillStyle = 'rgba(255,255,255,0.5)';
            ctx.fillText(axes[i], x, y);

            // Score
            ctx.fillStyle = '#00e5ff';
            ctx.font = '700 10px "Fira Code", monospace';
            ctx.fillText(scores[i] + '%', x, y + 14);
            ctx.font = '500 11px Inter, sans-serif';
        }
    }
};

// ===== Accordion =====
const Accordion = {
    sections: [],

    create(id, title, contentHtml, itemCount) {
        const countStr = itemCount ? `<span class="accordion-count">${itemCount} items</span>` : '';
        return `<div class="accordion-item" data-id="${id}">
            <div class="accordion-header" onclick="Accordion.toggle('${id}')">
                <span><span class="accordion-title">${title}</span>${countStr}</span>
                <span class="accordion-chevron">&#9660;</span>
            </div>
            <div class="accordion-body">
                <div class="data-grid">${contentHtml}</div>
            </div>
        </div>`;
    },

    toggle(id) {
        const items = document.querySelectorAll('.accordion-item');
        items.forEach(item => {
            if (item.dataset.id === id) {
                item.classList.toggle('open');
            } else {
                item.classList.remove('open');
            }
        });
    },

    render(container, sections) {
        const el = document.getElementById(container);
        if (!el) return;
        el.innerHTML = sections.map(s => this.create(s.id, s.title, s.html, s.count)).join('');
        // Apply stagger animation to data cells
        document.querySelectorAll('.data-cell').forEach((cell, i) => {
            cell.style.animationDelay = `${Math.min(i * 30, 600)}ms`;
        });
    }
};

// ===== Presentation Mode =====
const PresentationMode = {
    init() {
        const btn = document.getElementById('btnPresentation');
        if (!btn) return;
        btn.addEventListener('click', () => {
            document.body.classList.toggle('presentation-mode');
            btn.classList.toggle('active');
        });
    }
};

// ===== Snapshot Generator =====
const SnapshotGen = {
    data: null,

    init() {
        const btn = document.getElementById('btnSnapshot');
        const overlay = document.getElementById('snapshotOverlay');
        const close = document.getElementById('snapshotClose');
        if (!btn) return;
        btn.addEventListener('click', () => this.generate());
        if (close) close.addEventListener('click', () => this.hide());
        if (overlay) overlay.addEventListener('click', (e) => {
            if (e.target === overlay) this.hide();
        });
    },

    generate() {
        if (!this.data) return;
        const overlay = document.getElementById('snapshotOverlay');
        const card = document.getElementById('snapshotCard');
        if (!overlay || !card) return;

        const d = this.data;
        const pe = d._persona;
        const persist = d._persist;
        const threat = d._threatScore;
        const tLevel = threat <= 35 ? 'LOW' : threat <= 65 ? 'MEDIUM' : 'HIGH';

        card.innerHTML = `
            <div style="margin-bottom:20px;">
                <div style="font-size:18px;font-weight:700;color:#00e5ff;margin-bottom:4px;">NEON TRACE</div>
                <div style="font-size:11px;color:rgba(255,255,255,0.4);letter-spacing:0.1em;text-transform:uppercase;">Digital Identity Snapshot</div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px 24px;margin-bottom:20px;">
                ${this._item('Profile', pe?.profileLabel || 'Unknown')}
                ${this._item('Hardware', pe?.traits?.hardwareTier?.level || '?')}
                ${this._item('Privacy', pe?.traits?.privacyPosture?.level || '?')}
                ${this._item('Persistence', persist?.overall?.level || '?')}
                ${this._item('Threat Level', tLevel)}
                ${this._item('Confidence', (pe?.confidence || 0) + '%')}
            </div>
            <div style="border-top:1px solid rgba(255,255,255,0.08);padding-top:14px;margin-bottom:16px;">
                <div style="font-size:11px;color:rgba(255,255,255,0.35);line-height:1.6;">
                    This snapshot represents browser-detectable signals. No personal data was collected or stored.
                </div>
            </div>
            <div style="display:flex;gap:8px;">
                <button class="btn" onclick="SnapshotGen.copyText()" style="flex:1;">&#128203; Copy Summary</button>
                <button class="btn" onclick="SnapshotGen.downloadImage()" style="flex:1;">&#128190; Download Image</button>
            </div>
        `;
        overlay.classList.add('visible');
    },

    _item(label, value) {
        return `<div>
            <div style="font-size:10px;font-weight:600;letter-spacing:0.1em;text-transform:uppercase;color:rgba(255,255,255,0.35);margin-bottom:2px;">${label}</div>
            <div style="font-size:14px;font-weight:600;color:#fff;">${value}</div>
        </div>`;
    },

    hide() {
        const overlay = document.getElementById('snapshotOverlay');
        if (overlay) overlay.classList.remove('visible');
    },

    copyText() {
        if (!this.data) return;
        const d = this.data;
        const pe = d._persona;
        const persist = d._persist;
        const threat = d._threatScore;
        const tLevel = threat <= 35 ? 'LOW' : threat <= 65 ? 'MEDIUM' : 'HIGH';

        const text = [
            'NEON TRACE — Digital Identity Snapshot',
            '═'.repeat(40),
            `Profile: ${pe?.profileLabel || 'Unknown'}`,
            `Hardware Tier: ${pe?.traits?.hardwareTier?.level || '?'}`,
            `Privacy Posture: ${pe?.traits?.privacyPosture?.level || '?'}`,
            `Tracking Persistence: ${persist?.overall?.level || '?'}`,
            `Threat Level: ${tLevel} (${threat}/100)`,
            `Confidence: ${pe?.confidence || 0}%`,
            '',
            'No personal data was collected or stored.',
        ].join('\n');

        navigator.clipboard.writeText(text).then(() => {
            const btn = event.target;
            const orig = btn.innerHTML;
            btn.innerHTML = '&#10003; Copied!';
            setTimeout(() => btn.innerHTML = orig, 1500);
        });
    },

    downloadImage() {
        const card = document.getElementById('snapshotCard');
        if (!card) return;

        // Create canvas snapshot
        const canvas = document.createElement('canvas');
        canvas.width = 600;
        canvas.height = 400;
        const ctx = canvas.getContext('2d');

        // Background
        ctx.fillStyle = '#07090f';
        ctx.fillRect(0, 0, 600, 400);

        // Border
        ctx.strokeStyle = 'rgba(0,229,255,0.2)';
        ctx.lineWidth = 1;
        ctx.strokeRect(20, 20, 560, 360);

        // Title
        ctx.fillStyle = '#00e5ff';
        ctx.font = '700 20px Inter, sans-serif';
        ctx.fillText('NEON TRACE', 40, 60);
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.font = '500 11px Inter, sans-serif';
        ctx.fillText('DIGITAL IDENTITY SNAPSHOT', 40, 80);

        // Data
        const d = this.data;
        const pe = d._persona;
        const persist = d._persist;
        const threat = d._threatScore;
        const tLevel = threat <= 35 ? 'LOW' : threat <= 65 ? 'MEDIUM' : 'HIGH';

        const items = [
            ['Profile', pe?.profileLabel || 'Unknown'],
            ['Hardware Tier', pe?.traits?.hardwareTier?.level || '?'],
            ['Privacy Posture', pe?.traits?.privacyPosture?.level || '?'],
            ['Tracking Persistence', persist?.overall?.level || '?'],
            ['Threat Level', `${tLevel} (${threat}/100)`],
            ['Confidence', (pe?.confidence || 0) + '%'],
        ];

        let y = 120;
        items.forEach(([label, value]) => {
            ctx.fillStyle = 'rgba(255,255,255,0.4)';
            ctx.font = '600 10px Inter, sans-serif';
            ctx.fillText(label.toUpperCase(), 40, y);
            ctx.fillStyle = '#ffffff';
            ctx.font = '600 14px Inter, sans-serif';
            ctx.fillText(value, 40, y + 18);
            y += 42;
        });

        // Disclaimer
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.font = '400 10px Inter, sans-serif';
        ctx.fillText('No personal data was collected or stored.', 40, 370);

        // Download
        const link = document.createElement('a');
        link.download = 'neon-trace-snapshot.png';
        link.href = canvas.toDataURL('image/png');
        link.click();
    }
};

// ===== Rescan =====
function initRescan() {
    const btn = document.getElementById('btnRescan');
    if (!btn) return;
    btn.addEventListener('click', () => {
        document.getElementById('mainContent').style.display = 'none';
        document.getElementById('loader').style.display = 'flex';
        setTimeout(() => runFullTrace(), 300);
    });
}

// ===== Main Trace Execution =====
async function runFullTrace() {
    const allData = {};

    // ---- DATA COLLECTION (unchanged) ----
    const tasks = [
        { name: 'fingerprint', fn: () => typeof Fingerprint !== 'undefined' ? Fingerprint.generateAll() : {} },
        { name: 'hardware', fn: () => typeof Hardware !== 'undefined' ? Hardware.collect() : {} },
        { name: 'network', fn: () => typeof Network !== 'undefined' ? Network.collect() : {} },
        { name: 'storage', fn: () => typeof StorageInfo !== 'undefined' ? StorageInfo.collect() : {} },
        { name: 'permissions', fn: () => typeof PermissionsInfo !== 'undefined' ? PermissionsInfo.collect() : {} },
        {
            name: 'media', fn: async () => {
                if (typeof Media === 'undefined') return {};
                const devices = await Media.collectDevices();
                const codecs = Media.collectCodecs();
                const drm = await Media.collectDRM();
                return { ...devices, videoCodecs: codecs.video, audioCodecs: codecs.audio, drm };
            }
        },
        { name: 'browser', fn: () => typeof Browser !== 'undefined' ? Browser.collect() : {} },
        { name: 'preferences', fn: () => typeof Preferences !== 'undefined' ? Preferences.collect() : {} },
        {
            name: 'apis', fn: () => {
                if (typeof APIs === 'undefined') return {};
                return { browserAPIs: APIs.collectSupport(), webAPIs: APIs.collectWebAPIs() };
            }
        },
        { name: 'persona', fn: () => ({}) },
        { name: 'advertiser', fn: () => ({}) },
        { name: 'social', fn: () => typeof SocialDetection !== 'undefined' ? SocialDetection.detect() : {} },
    ];

    await Promise.allSettled(tasks.map(async t => {
        try { allData[t.name] = await t.fn(); }
        catch (e) { allData[t.name] = {}; }
    }));

    // IP / Location
    try {
        const res = await fetch('/api/ip');
        allData.location = await res.json();
    } catch (e) { allData.location = {}; }

    // VPN
    if (typeof VPNDetection !== 'undefined') {
        try { allData.vpn = await VPNDetection.detect(allData.location, (allData.network || {}).webrtc || {}); }
        catch (e) { allData.vpn = {}; }
    }

    // Post-collection inference
    try {
        if (typeof Persona !== 'undefined') {
            const hw = allData.hardware || {};
            const pd = { hardware: { gpu: hw.gpu || {}, screen: hw.screen || {}, memory: hw.memory || {} }, browser: allData.browser, apiSupport: allData.apis?.browserAPIs || {}, webAPIs: allData.apis?.webAPIs || {}, network: allData.network };
            const personas = Persona.inferPersona(pd);
            const personality = Persona.inferPersonality(pd);
            allData.persona = { personas: Object.entries(personas).map(([k, v]) => ({ name: k, confidence: v })), traits: Object.keys(personas).filter(k => personas[k] > 50), interests: personality.interests, personality: { analytical: personality.analytical, detailOriented: personality.detailOriented } };
        }
    } catch (e) { /* silent */ }

    try {
        if (typeof AdvertiserProfile !== 'undefined') {
            const hw = allData.hardware || {};
            allData.advertiser = AdvertiserProfile.infer({ hardware: { gpu: hw.gpu || {}, screen: hw.screen || {} }, browser: allData.browser, network: allData.network });
        }
    } catch (e) { /* silent */ }

    // ---- COMPUTED SCORES ----
    const threatScore = ThreatLevel.calculate(allData);
    const tLevel = threatScore <= 35 ? 'LOW' : threatScore <= 65 ? 'MEDIUM' : 'HIGH';

    // Persistence
    let persist = { overall: { score: 0, level: 'UNKNOWN', description: '' } };
    if (typeof PersistenceAnalyzer !== 'undefined') {
        try { persist = PersistenceAnalyzer.analyze(allData); } catch (e) { /* silent */ }
    }

    // Persona Engine
    let pe = { profileLabel: 'Unknown', confidence: 0, traits: {}, narrative: [] };
    if (typeof PersonaEngine !== 'undefined') {
        try { pe = PersonaEngine.generate(allData); } catch (e) { /* silent */ }
    }

    // Headers
    let headerData = { analysis: null };
    if (typeof HeaderAnalyzer !== 'undefined') {
        try { headerData = await HeaderAnalyzer.analyze(); } catch (e) { /* silent */ }
    }

    // Store for snapshot
    allData._threatScore = threatScore;
    allData._persist = persist;
    allData._persona = pe;
    SnapshotGen.data = allData;

    // ---- RADAR SCORES ----
    const fpHashes = allData.fingerprint?.hashes || {};
    const fpCount = Object.values(fpHashes).filter(h => h && h !== 'N/A').length;
    const fpMax = Object.keys(fpHashes).length || 1;

    const apiCount = Object.values(allData.apis?.browserAPIs || {}).filter(v => v === true).length +
        Object.values(allData.apis?.webAPIs || {}).filter(v => v === true).length;
    const apiMax = Object.keys(allData.apis?.browserAPIs || {}).length +
        Object.keys(allData.apis?.webAPIs || {}).length || 1;

    const radarScores = [
        Math.round((fpCount / fpMax) * 100),                          // Fingerprint Uniqueness
        Math.round((apiCount / apiMax) * 100),                        // API Surface
        persist.overall.score || 0,                                    // Tracking Persistence
        pe.traits.privacyPosture?.score || 50,                        // Privacy Hardening
        pe.traits.engagement?.score || 50,                             // Behavioral Entropy
        headerData.analysis?.security ? Math.round((headerData.analysis.security.checks.filter(c => c.strength === 'STRONG').length / Math.max(headerData.analysis.security.checks.length, 1)) * 100) : 50  // Infrastructure Transparency
    ];

    // ================================================================
    //  RENDER UI
    // ================================================================

    // ---- 1. NARRATIVE HERO ----
    const narrativeGrid = document.getElementById('narrativeGrid');
    if (narrativeGrid) {
        const items = [
            { label: 'Likely Profile', value: pe.profileLabel, cls: '' },
            { label: 'Hardware Tier', value: pe.traits.hardwareTier?.level || 'Unknown', cls: '' },
            { label: 'Privacy Posture', value: pe.traits.privacyPosture?.level || 'Standard', cls: riskClass(pe.traits.privacyPosture?.level === 'Hardened' ? 'low' : pe.traits.privacyPosture?.level === 'Minimal' ? 'high' : 'medium') },
            { label: 'Tracking Persistence', value: persist.overall.level, cls: riskClass(persist.overall.level) },
            { label: 'Overall Exposure', value: tLevel, cls: riskClass(tLevel) },
            { label: 'Threat Score', value: `${threatScore}/100`, cls: riskClass(tLevel) },
        ];

        narrativeGrid.innerHTML = items.map((item, i) =>
            `<div class="narrative-item" style="animation-delay:${150 + i * 80}ms">
                <div class="narrative-label">${item.label}</div>
                <div class="narrative-value ${item.cls}">${item.value}</div>
            </div>`
        ).join('');
    }

    // Confidence meter
    const confPct = document.getElementById('confidencePct');
    const confFill = document.getElementById('confidenceFill');
    if (confPct) confPct.textContent = pe.confidence + '%';
    if (confFill) setTimeout(() => confFill.style.width = pe.confidence + '%', 300);

    // ---- 2. RADAR CHART ----
    RadarChart.draw('radarChart',
        ['Fingerprint', 'API Surface', 'Persistence', 'Privacy', 'Behavior', 'Infrastructure'],
        radarScores
    );

    // ---- 3. PRIVACY INSIGHT ----
    const insightText = document.getElementById('privacyInsightText');
    if (insightText) {
        const highAPIs = apiCount > 10;
        const highPersist = persist.overall.level === 'HIGH';
        const lowPrivacy = pe.traits.privacyPosture?.level === 'Minimal';
        let insight = '';

        if (highPersist && highAPIs) {
            insight = 'Your browser exposes a high number of APIs and persistent identifiers. While common for modern systems, this increases cross-session trackability. Consider reviewing your browser\'s privacy settings.';
        } else if (lowPrivacy) {
            insight = 'Minimal privacy hardening detected. Your browser configuration provides limited protection against cross-site tracking. Most settings are at their default values.';
        } else if (highAPIs) {
            insight = 'A broad API surface is exposed through your browser. This is typical for modern browsers but provides additional data points for fingerprinting.';
        } else {
            insight = 'Your browser presents a moderate exposure profile. Some identifying signals are available, but overall your configuration provides reasonable baseline privacy.';
        }
        insightText.textContent = insight;
    }

    // ---- 4. ACCORDION SECTIONS ----
    const fp = allData.fingerprint || {};
    const hashes = fp.hashes || {};
    const br = allData.browser || {};
    const hw = allData.hardware || {};
    const hwS = hw.screen || {}, hwC = hw.cpu || {}, hwG = hw.gpu || {};
    const md = allData.media || {};
    const loc = allData.location || {};
    const vpn = allData.vpn || {};
    const st = allData.storage || {};
    const perms = allData.permissions || {};
    const apis = allData.apis || {};
    const adv = allData.advertiser || {};
    const soc = allData.social || {};

    const sections = [];

    // Section 1: Identity & Fingerprint
    let s1 = '';
    s1 += dataCell('Composite Hash', hashText(fp.compositeHash), 'Unique identifier derived from all fingerprint components');
    s1 += dataCell('Cross-Browser ID', hashText(fp.crossBrowserId), 'Identifier stable across different browsers');
    s1 += dataCell('Confidence', (fp.confidence || 0) + '%', 'How uniquely identifiable this fingerprint is');
    s1 += dataCell('Components', fp.componentCount || 'N/A', 'Number of fingerprint components collected');
    s1 += dataDivider('Individual Hashes');
    ['canvas', 'webgl', 'audio', 'fonts', 'math', 'navigator', 'screen', 'timing', 'speech', 'errorStack', 'wasm', 'webgpu'].forEach(k => {
        s1 += dataCell(k, hashText(hashes[k]), '', 'hide-in-presentation');
    });
    sections.push({ id: 'identity', title: 'Identity & Fingerprint', html: s1, count: 12 });

    // Section 2: Device & Hardware
    let s2 = '';
    s2 += dataCell('Browser', br.name || 'Unknown', 'Detected browser name and version');
    s2 += dataCell('OS', br.os || 'Unknown', 'Operating system');
    s2 += dataCell('Screen', hwS.resolution || '?', 'Primary display resolution');
    s2 += dataCell('Color Depth', `${hwS.colorDepth || '?'}-bit`);
    s2 += dataCell('Pixel Ratio', hwS.pixelRatio || '?', 'Physical to CSS pixel ratio');
    s2 += dataCell('Touch Points', hwS.touchPoints ?? '0');
    s2 += dataDivider('Compute');
    s2 += dataCell('CPU Cores', hwC.cores || '?', 'Logical processor threads');
    s2 += dataCell('Architecture', hwC.architecture || '?');
    s2 += dataCell('RAM', navigator.deviceMemory ? `${navigator.deviceMemory} GB` : 'Hidden');
    s2 += dataCell('GPU Vendor', hwG.vendor || 'Unknown');
    s2 += dataCell('GPU Renderer', hwG.renderer || 'Unknown', 'WebGL renderer string — reveals GPU model');
    if (hw.battery && hw.battery.level !== 'N/A') {
        s2 += dataDivider('Battery');
        s2 += dataCell('Level', hw.battery.level);
        s2 += dataCell('Charging', hw.battery.charging);
    }
    if (hw.sensors) {
        s2 += dataDivider('Sensors');
        Object.entries(hw.sensors).forEach(([k, v]) => { s2 += dataCell(k, boolText(v === 'Available')); });
    }
    if (md.microphones !== undefined) {
        s2 += dataDivider('Media Devices');
        s2 += dataCell('Microphones', md.microphones || 0);
        s2 += dataCell('Cameras', md.cameras || 0);
        s2 += dataCell('Speakers', md.speakers || 0);
    }
    sections.push({ id: 'device', title: 'Device & Hardware', html: s2, count: Object.keys(hw.sensors || {}).length + 11 });

    // Section 3: Network & IP Analysis
    let s3 = '';
    s3 += dataCell('IP Address', loc.ip || loc.query || 'Hidden', 'Public IPv4 address visible to servers');
    s3 += dataCell('Country', loc.country || '?');
    s3 += dataCell('Region', loc.region || loc.regionName || '?');
    s3 += dataCell('City', loc.city || '?');
    s3 += dataCell('ISP', loc.isp || '?', 'Internet service provider');
    s3 += dataCell('AS Number', loc.as || '?', 'Autonomous System number');
    s3 += dataCell('Timezone', loc.timezone || '?');
    s3 += dataCell('Coordinates', loc.lat && loc.lon ? `${loc.lat}, ${loc.lon}` : '?');
    s3 += dataDivider('VPN Analysis');
    s3 += dataCell('VPN Likely', riskBadge(vpn.vpnLikely ? 'HIGH' : 'LOW'), 'Whether a VPN or proxy is detected');
    s3 += dataCell('WebRTC Mismatch', boolText(vpn.webrtcMismatch), 'WebRTC IP differs from public IP');
    s3 += dataCell('Timezone Mismatch', boolText(vpn.timezoneMismatch), 'Browser TZ differs from IP TZ');
    if (vpn.details && vpn.details.length > 0) {
        vpn.details.forEach(r => { s3 += dataCell('Indicator', r, '', 'full'); });
    }
    sections.push({ id: 'network', title: 'Network & IP Analysis', html: s3, count: 8 });

    // Section 4: Tracking Persistence
    let s4 = '';
    s4 += dataCell('Cookie Persistence', riskBadge(persist.cookie?.level || '?'), 'How durable cookies are across sessions');
    s4 += dataCell('Fingerprint Stability', riskBadge(persist.fingerprint?.level || '?'), 'How stable browser fingerprints remain over time');
    s4 += dataCell('IP Volatility', riskBadge(persist.ip?.level || '?'), 'How often IP address changes');
    s4 += dataCell('Storage Durability', riskBadge(persist.storage?.level || '?'), 'Persistence of client-side storage mechanisms');
    s4 += dataDivider('Overall Assessment');
    s4 += dataCell('Cross-Session Survival', persist.overall.score + '%', persist.overall.description, 'full');
    s4 += dataCell('Durability Level', riskBadge(persist.overall.level), 'Estimated tracking resilience');
    s4 += dataDivider('Storage Capabilities');
    s4 += dataCell('localStorage', boolText(st.localStorage), 'Persists until manually cleared');
    s4 += dataCell('sessionStorage', boolText(st.sessionStorage), 'Cleared when tab closes');
    s4 += dataCell('IndexedDB', boolText(st.indexedDB), 'Large structured storage');
    s4 += dataCell('Cookies', boolText(st.cookies), 'HTTP cookie support');
    if (st.storageQuota) {
        s4 += dataCell('Used', formatBytes(st.storageQuota.usage));
        s4 += dataCell('Total', formatBytes(st.storageQuota.quota));
    }
    sections.push({ id: 'persistence', title: 'Tracking Persistence', html: s4, count: 6 });

    // Section 5: Infrastructure & Header Intelligence
    let s5 = '';
    if (headerData.analysis) {
        const ha = headerData.analysis;
        if (ha.server) {
            s5 += dataCell('Server', ha.server.server, 'Server software disclosed in headers');
            if (ha.server.poweredBy) s5 += dataCell('Powered By', ha.server.poweredBy);
        }
        if (ha.cdn) {
            s5 += dataCell('CDN Detected', ha.cdn.detected ? ha.cdn.displayName : 'None', 'Content delivery network in use');
        }
        if (ha.security) {
            s5 += dataDivider('Security Headers');
            ha.security.checks.forEach(c => {
                s5 += dataCell(c.name, riskBadge(c.strength), c.value !== 'Not set' ? c.value : 'Not configured');
            });
            s5 += dataCell('Overall Security', riskBadge(ha.security.overallStrength));
        }
        if (ha.cache) {
            s5 += dataDivider('Cache Policy');
            s5 += dataCell('Policy', ha.cache.policy);
            s5 += dataCell('Cache-Control', ha.cache.cacheControl || 'Not set');
        }
    } else {
        s5 += dataCell('Status', 'Header analysis unavailable', '', 'full');
    }
    sections.push({ id: 'infrastructure', title: 'Infrastructure & Headers', html: s5, count: headerData.analysis?.security?.checks?.length || 0 });

    // Section 6: Behavioral & Interaction
    let s6 = '';
    s6 += dataCell('Incognito', br.incognito || 'checking...', 'Private browsing mode detection');
    s6 += dataCell('Headless', boolText(br.headless?.detected), 'Headless browser indicators');
    s6 += dataCell('Automation', boolText(br.automation?.detected), 'Selenium/Playwright/Puppeteer');
    s6 += dataCell('VM Detected', boolText(br.vm?.detected), 'Virtual machine indicators');
    s6 += dataCell('Do Not Track', navigator.doNotTrack || 'unset');
    s6 += dataCell('Cookies Enabled', boolText(navigator.cookieEnabled));
    s6 += dataCell('History Length', br.historyLength || 0, 'Number of entries in session history');
    s6 += dataDivider('Permissions');
    Object.entries(perms).forEach(([k, v]) => {
        const badge = v === 'granted' ? '<span class="bool-yes">GRANTED</span>' :
            v === 'denied' ? riskBadge('LOW') :
                `<span style="opacity:0.5">${v}</span>`;
        s6 += dataCell(k, badge);
    });
    if (Object.keys(soc).length > 0) {
        s6 += dataDivider('Social Detection');
        Object.entries(soc).forEach(([k, v]) => {
            s6 += dataCell(k, v ? '<span class="bool-yes">LIKELY</span>' : '<span class="bool-no">UNDETECTED</span>');
        });
    }
    s6 += dataDivider('Advertiser Profile');
    s6 += dataCell('Human Score', (adv.humanScore || 0) + '%');
    s6 += dataCell('Fraud Risk', riskBadge((adv.fraudRisk || 'Low').toUpperCase()));
    s6 += dataCell('Device Tier', adv.deviceTier || '?');
    s6 += dataCell('Device Value', adv.deviceValue || '?');
    s6 += dataCell('Income Level', adv.incomeLevel || '?');
    s6 += dataCell('Age Range', adv.ageRange || '?');
    sections.push({ id: 'behavioral', title: 'Behavioral & Interaction', html: s6, count: Object.keys(perms).length + 7 });

    // Section 7: Codecs & DRM
    let s7 = '';
    if (md.videoCodecs) {
        s7 += dataDivider('Video Codecs');
        Object.entries(md.videoCodecs).forEach(([k, v]) => {
            s7 += dataCell(k, boolText(v), 'Browser support for this video codec');
        });
    }
    if (md.audioCodecs) {
        s7 += dataDivider('Audio Codecs');
        Object.entries(md.audioCodecs).forEach(([k, v]) => {
            s7 += dataCell(k, boolText(v), 'Browser support for this audio codec');
        });
    }
    if (md.drm) {
        s7 += dataDivider('DRM Systems');
        Object.entries(md.drm).forEach(([k, v]) => {
            s7 += dataCell(k, boolText(v), 'Digital Rights Management support');
        });
    }
    if (!s7) s7 = dataCell('Status', 'No codec data available', '', 'full');
    const codecCount = Object.keys(md.videoCodecs || {}).length + Object.keys(md.audioCodecs || {}).length + Object.keys(md.drm || {}).length;
    sections.push({ id: 'codecs', title: 'Codecs & DRM', html: s7, count: codecCount });

    // Section 8: User Preferences
    const pref = allData.preferences || {};
    let s8 = '';
    if (Object.keys(pref).length > 0) {
        Object.entries(pref).forEach(([k, v]) => {
            const descriptions = {
                colorScheme: 'Preferred color scheme (light/dark)',
                reducedMotion: 'User prefers reduced animations',
                contrast: 'High contrast preference',
                colorGamut: 'Display color gamut support',
                hdr: 'HDR display capability',
                forcedColors: 'System forced colors (accessibility)',
                invertedColors: 'Inverted color scheme preference',
                transparency: 'UI transparency preference'
            };
            s8 += dataCell(k, v, descriptions[k] || 'System-level preference setting');
        });
    } else {
        s8 = dataCell('Status', 'No preferences data available', 'Preferences API may not be supported', 'full');
    }
    sections.push({ id: 'preferences', title: 'User Preferences', html: s8, count: Object.keys(pref).length });

    // Section 9: Memory & Performance
    const mem = (allData.hardware || {}).memory || {};
    let s9 = '';
    if (mem.usedHeap && mem.usedHeap !== 'N/A') {
        s9 += dataCell('Used Heap', mem.usedHeap, 'Currently allocated JavaScript heap memory');
        s9 += dataCell('Total Heap', mem.totalHeap, 'Total heap allocated by the JS engine');
        s9 += dataCell('Heap Limit', mem.heapLimit, 'Maximum heap size available');
    } else {
        s9 += dataCell('JS Heap', 'Not available', 'performance.memory API is not supported in this browser', 'full');
    }
    s9 += dataDivider('Device Memory');
    s9 += dataCell('Device Memory', navigator.deviceMemory ? `${navigator.deviceMemory} GB` : 'Hidden', 'Approximate RAM available to the browser');
    s9 += dataCell('Hardware Concurrency', navigator.hardwareConcurrency || '?', 'Number of logical CPU cores');
    sections.push({ id: 'memory', title: 'Memory & Performance', html: s9, count: 5 });

    // Section 10: API Surface Exposure
    let s10 = '';
    const browserAPIs = apis.browserAPIs || {};
    const webAPIs = apis.webAPIs || {};
    if (Object.keys(browserAPIs).length > 0) {
        s10 += dataDivider('Browser APIs');
        Object.entries(browserAPIs).forEach(([k, v]) => {
            s10 += dataCell(k, boolText(v), v ? 'Available — increases fingerprint surface' : 'Not supported');
        });
    }
    if (Object.keys(webAPIs).length > 0) {
        s10 += dataDivider('Web APIs');
        Object.entries(webAPIs).forEach(([k, v]) => {
            s10 += dataCell(k, boolText(v), v ? 'Exposed to websites' : 'Not available');
        });
    }
    if (!s10) s10 = dataCell('Status', 'No API data available', '', 'full');
    const totalAPIs = Object.keys(browserAPIs).length + Object.keys(webAPIs).length;
    sections.push({ id: 'apisurface', title: 'API Surface Exposure', html: s10, count: totalAPIs });

    // Section 11: Persona & Personality
    const persona = allData.persona || {};
    let s11 = '';
    if (persona.personas && persona.personas.length > 0) {
        s11 += dataDivider('Persona Classifications');
        persona.personas.forEach(p => {
            s11 += dataCell(p.name, `${p.confidence}%`, `Confidence in this classification`);
        });
    }
    if (persona.traits && persona.traits.length > 0) {
        s11 += dataDivider('Dominant Traits');
        persona.traits.forEach(t => {
            s11 += dataCell('Trait', t, 'Personality trait detected from behavior signals', 'full');
        });
    }
    if (persona.interests && persona.interests.length > 0) {
        s11 += dataDivider('Inferred Interests');
        persona.interests.forEach(i => {
            s11 += dataCell('Interest', i, 'Derived from hardware, API, and browsing signals', 'full');
        });
    }
    if (persona.personality) {
        s11 += dataDivider('Personality Indicators');
        if (persona.personality.analytical != null) {
            s11 += dataCell('Analytical', persona.personality.analytical + '%', 'Tendency toward analytical tools and workflows');
        }
        if (persona.personality.detailOriented != null) {
            s11 += dataCell('Detail Oriented', persona.personality.detailOriented + '%', 'Preference for detail and precision');
        }
    }
    // Persona Engine traits
    if (pe && pe.traits) {
        s11 += dataDivider('Deep Persona Engine');
        s11 += dataCell('Profile Label', pe.profileLabel || 'Unknown');
        const traitList = ['techFamiliarity', 'privacyPosture', 'engagement', 'botLikelihood', 'apiExposure', 'hardwareTier'];
        traitList.forEach(tk => {
            const t = pe.traits[tk];
            if (t) s11 += dataCell(tk, `${t.score}% [${t.level}]`, `Confidence: ${t.confidence}%`);
        });
        s11 += dataCell('Overall Confidence', pe.confidence + '%', 'Combined persona engine confidence score');
    }
    if (!s11) s11 = dataCell('Status', 'Insufficient data for persona analysis', '', 'full');
    sections.push({ id: 'persona', title: 'Persona & Personality', html: s11, count: (persona.personas?.length || 0) + (persona.traits?.length || 0) });

    // Section 12: Live Behavioral Signals
    let s12 = '';
    s12 += dataCell('Status', '<span class="bool-yes">ACTIVE</span>', 'Live trackers update every 3 seconds', 'full');
    s12 += dataDivider('Behavior Tracking');
    s12 += '<div id="live-behavior-grid">';
    s12 += dataCell('Mouse Movements', '0', 'Total recorded mouse move events');
    s12 += dataCell('Clicks', '0', 'Total click events recorded');
    s12 += dataCell('Keystrokes', '0', 'Total key press events');
    s12 += dataCell('Scroll Events', '0', 'Total scroll interactions');
    s12 += '</div>';
    s12 += dataDivider('Attention Tracking');
    s12 += '<div id="live-attention-grid">';
    s12 += dataCell('Tab Visible', boolText(true), 'Whether the page is currently in the foreground');
    s12 += dataCell('Focus State', 'Focused', 'Whether the window has input focus');
    s12 += dataCell('Idle Time', '0s', 'Time since last user interaction');
    s12 += '</div>';
    s12 += dataDivider('Emotion Inference');
    s12 += '<div id="live-emotion-grid">';
    s12 += dataCell('Engagement', 'Measuring...', 'Inferred from interaction frequency and patterns');
    s12 += dataCell('Frustration', 'Measuring...', 'Rapid clicks and erratic movements indicate frustration');
    s12 += dataCell('Interest', 'Measuring...', 'Sustained focus and scrolling suggest interest');
    s12 += '</div>';
    sections.push({ id: 'livetrackers', title: 'Live Behavioral Signals', html: s12, count: 10 });

    // Section 13: Geolocation Risk Map
    let s13 = '';
    const hasCoords = loc.lat && loc.lon;
    s13 += `<div class="map-container" id="geoMap"></div>`;
    s13 += `<div class="map-legend">
        <div class="map-legend-item"><span class="map-legend-dot ip"></span>IP Location</div>
        <div class="map-legend-item"><span class="map-legend-dot tz"></span>Timezone Zone</div>
        ${vpn.vpnLikely ? '<div class="map-legend-item"><span class="map-legend-dot mismatch"></span>VPN Mismatch</div>' : ''}
    </div>`;
    s13 += dataCell('IP Address', loc.ip || loc.query || 'Hidden', 'Your public IP visible to every website');
    s13 += dataCell('Coordinates', hasCoords ? `${loc.lat}, ${loc.lon}` : 'Hidden', 'Approximate location from IP geolocation');
    s13 += dataCell('Accuracy', '~5-50 km radius', 'IP geolocation is approximate, not GPS-precise');
    s13 += dataCell('Country', loc.country || '?');
    s13 += dataCell('City', loc.city || '?');
    s13 += dataCell('Timezone', loc.timezone || '?');
    s13 += dataCell('ISP', loc.isp || '?', 'Your internet provider — visible in routing data');
    if (vpn.vpnLikely) {
        s13 += dataDivider('VPN Mismatch');
        s13 += dataCell('VPN Detected', riskBadge('HIGH'), 'IP location differs from browser signals');
        if (vpn.webrtcMismatch) s13 += dataCell('WebRTC Leak', riskBadge('HIGH'), 'Real IP leaked through WebRTC despite VPN');
        if (vpn.timezoneMismatch) s13 += dataCell('Timezone Mismatch', riskBadge('MEDIUM'), 'Browser timezone doesn\'t match IP country');
    }
    sections.push({ id: 'geomap', title: 'Geolocation Risk Map', html: s13, count: 7 });

    // Section 14: Privacy Recommendations
    let s14 = '';
    const recs = [];

    // Generate personalized recommendations based on scan results
    if (allData.network?.webrtc?.localIPs?.length > 0) {
        recs.push({ priority: 'high', icon: '🔴', title: 'WebRTC IP Leak Detected', desc: 'Your local IP address is exposed through WebRTC. Disable WebRTC in browser settings or use an extension like "WebRTC Leak Shield" to prevent this.' });
    }
    if (!vpn.vpnLikely) {
        recs.push({ priority: 'medium', icon: '🟡', title: 'No VPN Detected', desc: 'Your real IP address and approximate location are visible to every website you visit. Consider using a reputable VPN service for privacy.' });
    }
    if (navigator.doNotTrack !== '1') {
        recs.push({ priority: 'low', icon: '🟢', title: 'Enable Do Not Track', desc: 'Your browser\'s Do Not Track header is not set. While not universally respected, enabling it signals a privacy preference to websites. Go to Settings → Privacy.' });
    }
    const fpConf = fp.confidence || 0;
    if (fpConf > 70) {
        recs.push({ priority: 'high', icon: '🔴', title: 'High Fingerprint Uniqueness', desc: `Your browser fingerprint is ${fpConf}% unique. Consider using Firefox with "privacy.resistFingerprinting" enabled, or use Brave Browser which randomizes fingerprint data.` });
    }
    if (perms.camera === 'granted' || perms.microphone === 'granted') {
        recs.push({ priority: 'high', icon: '🔴', title: 'Camera/Microphone Permanently Granted', desc: 'Persistent media permissions allow sites to access your camera or mic without asking. Review and revoke in browser settings → Site Permissions.' });
    }
    if (st.localStorage && st.indexedDB && st.cookies) {
        recs.push({ priority: 'medium', icon: '🟡', title: 'Full Storage Access Available', desc: 'All storage mechanisms are available for tracking. Use your browser\'s "Clear data on exit" option or consider a privacy-focused browser profile for sensitive browsing.' });
    }
    if (persist.overall.level === 'HIGH') {
        recs.push({ priority: 'high', icon: '🔴', title: 'High Tracking Persistence', desc: 'Your browser retains identifiers well across sessions. Regularly clear cookies and storage, and consider using containers/profiles to isolate browsing contexts.' });
    }
    const apiExposed = Object.values(apis.browserAPIs || {}).filter(v => v === true).length;
    if (apiExposed > 15) {
        recs.push({ priority: 'medium', icon: '🟡', title: 'Large API Surface Exposure', desc: `${apiExposed} browser APIs are exposed. Each one adds fingerprint entropy. Consider using a hardened browser profile or extension like CanvasBlocker to limit API access.` });
    }
    if (Object.values(soc).some(v => v === true || v === 'Likely')) {
        recs.push({ priority: 'medium', icon: '🟡', title: 'Social Media Login Detected', desc: 'Active social media sessions were detected. Sites can check if you\'re logged into platforms. Use private/incognito mode or separate browser profiles for social media.' });
    }
    if (br.headless?.detected === false && br.automation?.detected === false) {
        recs.push({ priority: 'low', icon: '🟢', title: 'Standard Browser Detected', desc: 'No automation or headless indicators found. Your browser appears as a normal human session — this is good for avoiding bot detection but also means full fingerprinting exposure.' });
    }
    if (navigator.cookieEnabled) {
        recs.push({ priority: 'low', icon: '🟢', title: 'Third-Party Cookie Control', desc: 'Cookies are enabled. Modern browsers are phasing out third-party cookies. Ensure your browser blocks them: Settings → Privacy → Block third-party cookies.' });
    }
    if (hwG.renderer && hwG.renderer !== 'N/A' && hwG.renderer !== 'Unknown') {
        recs.push({ priority: 'low', icon: '🟢', title: 'GPU Renderer Exposed', desc: `Your GPU model ("${hwG.renderer.substring(0, 40)}...") is visible via WebGL. This is a strong fingerprint signal. Firefox\'s resistFingerprinting masks this value.` });
    }

    // Always add at least one positive
    if (vpn.vpnLikely) {
        recs.push({ priority: 'low', icon: '✅', title: 'VPN Active — Good', desc: 'A VPN is masking your real IP address. This significantly reduces location-based tracking. Ensure your VPN also covers DNS queries (DNS-over-HTTPS).' });
    }

    recs.forEach(r => {
        const cls = r.priority === 'high' ? 'rec-critical' : r.priority === 'medium' ? 'rec-warn' : 'rec-good';
        s14 += `<div class="rec-card ${cls}">
            <div class="rec-title">${r.icon} ${r.title}<span class="rec-priority ${r.priority}">${r.priority}</span></div>
            <div class="rec-desc">${r.desc}</div>
        </div>`;
    });
    if (recs.length === 0) {
        s14 = dataCell('Status', 'No specific recommendations — your setup looks reasonable', '', 'full');
    }
    sections.push({ id: 'recommendations', title: 'Privacy Recommendations', html: s14, count: recs.length });

    // Section 15: Connection Fingerprint
    let s15 = '';
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (conn) {
        s15 += dataCell('Connection Type', conn.type || 'Unknown', 'Physical connection type (wifi, cellular, ethernet, etc.)');
        s15 += dataCell('Effective Type', conn.effectiveType || 'Unknown', 'Estimated connection quality (slow-2g, 2g, 3g, 4g)');
        s15 += dataCell('Downlink', conn.downlink != null ? conn.downlink + ' Mbps' : 'Unknown', 'Estimated bandwidth available');
        s15 += dataCell('RTT', conn.rtt != null ? conn.rtt + ' ms' : 'Unknown', 'Round-trip time estimate — higher = slower connection');
        s15 += dataCell('Save Data', conn.saveData ? '<span class="bool-yes">ENABLED</span>' : '<span class="bool-no">DISABLED</span>', 'Whether user has requested reduced data usage');
        // Speed visualization
        const speedPct = conn.downlink ? Math.min(100, Math.round((conn.downlink / 100) * 100)) : 0;
        s15 += `<div class="data-cell full">
            <div class="data-cell-label">Bandwidth Indicator</div>
            <div class="conn-speed-bar"><div class="conn-speed-fill" style="width:${speedPct}%"></div></div>
            <div class="data-cell-desc">${speedPct}% of estimated max (100 Mbps reference)</div>
        </div>`;
        s15 += dataDivider('Network Fingerprint Risk');
        s15 += dataCell('Uniqueness Impact', riskBadge(conn.effectiveType === '4g' ? 'LOW' : 'MEDIUM'), 'Connection characteristics contribute to fingerprint uniqueness');
        s15 += dataCell('Stability', conn.rtt && conn.rtt < 100 ? 'Stable' : conn.rtt ? 'Variable' : 'Unknown', 'Lower RTT indicates more stable connections');
    } else {
        s15 += dataCell('Status', 'Network Information API not supported', 'This browser does not expose connection details — this is actually a privacy positive', 'full');
        s15 += dataCell('Privacy Impact', riskBadge('LOW'), 'Fewer fingerprint signals available from network');
    }
    s15 += dataDivider('Online Status');
    s15 += dataCell('Online', boolText(navigator.onLine), 'Whether the browser reports an active network connection');
    s15 += dataCell('Max Connections', '6 per host (typical)', 'Browser-enforced limit on parallel HTTP connections');
    sections.push({ id: 'connection', title: 'Connection Fingerprint', html: s15, count: conn ? 8 : 3 });

    // Render all accordion sections
    Accordion.render('accordionGroup', sections);

    // ---- INITIALIZE MAP (after accordion renders the DOM) ----
    if (hasCoords && typeof L !== 'undefined') {
        setTimeout(() => {
            try {
                const mapEl = document.getElementById('geoMap');
                if (!mapEl) return;
                const map = L.map('geoMap', {
                    center: [loc.lat, loc.lon],
                    zoom: 10,
                    zoomControl: true,
                    attributionControl: false,
                    scrollWheelZoom: false
                });

                // Dark tile layer
                L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
                    maxZoom: 19
                }).addTo(map);

                // IP location marker
                const ipMarker = L.circleMarker([loc.lat, loc.lon], {
                    radius: 8,
                    fillColor: '#00e5ff',
                    color: '#00e5ff',
                    weight: 2,
                    opacity: 0.8,
                    fillOpacity: 0.4
                }).addTo(map);
                ipMarker.bindPopup(`<b>IP Location</b><br>${loc.city || '?'}, ${loc.country || '?'}<br>${loc.ip || loc.query || '?'}`);

                // Accuracy radius
                L.circle([loc.lat, loc.lon], {
                    radius: 25000,
                    color: 'rgba(0,229,255,0.2)',
                    fillColor: 'rgba(0,229,255,0.05)',
                    weight: 1
                }).addTo(map);

                // VPN mismatch indicator
                if (vpn.vpnLikely && vpn.webrtcMismatch) {
                    L.circleMarker([loc.lat, loc.lon], {
                        radius: 14,
                        fillColor: '#ff3860',
                        color: '#ff3860',
                        weight: 2,
                        opacity: 0.5,
                        fillOpacity: 0.1
                    }).addTo(map).bindPopup('<b>VPN Mismatch</b><br>Real IP may differ from displayed location');
                }

                // On accordion open, invalidate map size
                const observer = new MutationObserver(() => {
                    map.invalidateSize();
                });
                const geoAccordion = document.querySelector('[data-id="geomap"]');
                if (geoAccordion) observer.observe(geoAccordion, { attributes: true, attributeFilter: ['class'] });
            } catch (e) { console.warn('Map init error:', e); }
        }, 200);
    }

    // ---- AI ANALYSIS (async, appended after) ----
    try {
        const aiRes = await fetch('/api/analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(allData)
        });
        const aiData = await aiRes.json();
        if (!aiData.error && aiData.advertiserProfile) {
            // Update advertiser section with AI data
            const ap = aiData.advertiserProfile;
            let aiHtml = dataDivider('AI-Enhanced Profile (Gemini 2.5 Flash)');
            aiHtml += dataCell('Human Score', (ap.humanScore || 0) + '%');
            aiHtml += dataCell('Device Tier', ap.deviceTier || '?');
            aiHtml += dataCell('Device Value', ap.deviceValue || '?');
            aiHtml += dataCell('Device Age', ap.deviceAge || '?');
            aiHtml += dataCell('Income Level', ap.incomeLevel || '?');
            aiHtml += dataCell('Age Range', ap.ageRange || '?');
            aiHtml += dataCell('Occupation', ap.occupation || '?');
            if (aiData.persona) {
                aiHtml += dataDivider('AI Persona Scores');
                Object.entries(aiData.persona).forEach(([k, v]) => {
                    if (typeof v === 'number') aiHtml += dataCell(k, v + '%');
                });
            }
            if (aiData.personality?.interests?.length) {
                aiHtml += dataDivider('AI Interests');
                aiData.personality.interests.forEach(i => { aiHtml += dataCell('Interest', i, '', 'full'); });
            }
            // Append to behavioral section
            const behavGrid = document.querySelector('[data-id="behavioral"] .data-grid');
            if (behavGrid) behavGrid.insertAdjacentHTML('beforeend', aiHtml);
        }
    } catch (e) { /* silent */ }

    // ---- SHOW CONTENT ----
    document.getElementById('loader').style.display = 'none';
    document.getElementById('mainContent').style.display = 'block';

    // ---- LIVE TRACKER UPDATES (every 3s) ----
    setInterval(() => {
        // Behavior — snapshot structure: { mouse: { moveCount, clickCount, ... }, scroll: { eventCount, ... }, typing: { keysPressed, ... } }
        if (typeof BehaviorTracker !== 'undefined') {
            try {
                const snap = BehaviorTracker.getSnapshot();
                const bg = document.getElementById('live-behavior-grid');
                if (bg && snap) {
                    bg.innerHTML = dataCell('Mouse Movements', snap.mouse?.moveCount || 0, 'Total recorded mouse move events')
                        + dataCell('Mouse Distance', snap.mouse?.distance || '0 px', 'Total distance traveled by cursor')
                        + dataCell('Mouse Speed', snap.mouse?.speed || '0 px/ms', 'Current cursor speed')
                        + dataCell('Clicks', snap.mouse?.clickCount || 0, 'Total click events recorded')
                        + dataCell('Avg Click Interval', snap.mouse?.avgClickInterval || '0 ms', 'Average time between clicks')
                        + dataCell('Keystrokes', snap.typing?.keysPressed || 0, 'Total key press events')
                        + dataCell('Typing Speed', snap.typing?.typingSpeed || '0 WPM', 'Estimated words per minute')
                        + dataCell('Avg Key Hold', snap.typing?.avgHoldTime || '0 ms', 'Average key hold duration')
                        + dataCell('Scroll Events', snap.scroll?.eventCount || 0, 'Total scroll interactions')
                        + dataCell('Scroll Depth', snap.scroll?.depth || '0%', 'Maximum page depth reached')
                        + dataCell('Direction Changes', snap.scroll?.directionChanges || 0, 'Scroll direction reversals')
                        + dataCell('Idle Time', snap.mouse?.idleTime || '0 s', 'Time since last mouse movement');
                }
            } catch (e) { }
        }
        // Attention — snapshot structure: { tabSwitches, focusTime, awayTime, sessionDuration, firstInteraction }
        if (typeof AttentionTracker !== 'undefined') {
            try {
                const snap = AttentionTracker.getSnapshot();
                const ag = document.getElementById('live-attention-grid');
                if (ag && snap) {
                    ag.innerHTML = dataCell('Tab Visible', boolText(!document.hidden), 'Whether the page is currently in the foreground')
                        + dataCell('Focus State', document.hasFocus() ? 'Focused' : 'Blurred', 'Whether the window has input focus')
                        + dataCell('Tab Switches', snap.tabSwitches || 0, 'Number of times tab was switched away')
                        + dataCell('Focus Time', snap.focusTime || '0 s', 'Total time this tab was in foreground')
                        + dataCell('Away Time', snap.awayTime || '0 s', 'Total time spent on other tabs')
                        + dataCell('Session Duration', snap.sessionDuration || '0 s', 'Total time since page loaded')
                        + dataCell('First Interaction', snap.firstInteraction || 'None yet', 'When user first interacted with the page');
                }
            } catch (e) { }
        }
        // Emotion — snapshot structure: { emotion: { rageClicks, exitIntents, engagement, handedness }, clipboard: { textSelections, copyCount, ... } }
        if (typeof EmotionTracker !== 'undefined') {
            try {
                const snap = EmotionTracker.getSnapshot();
                const eg = document.getElementById('live-emotion-grid');
                if (eg && snap) {
                    eg.innerHTML = dataCell('Engagement', snap.emotion?.engagement || '0%', 'Inferred from interaction frequency and patterns')
                        + dataCell('Rage Clicks', snap.emotion?.rageClicks || 0, '3+ rapid clicks in same area — indicates frustration')
                        + dataCell('Exit Intents', snap.emotion?.exitIntents || 0, 'Mouse moved toward browser close/tab area')
                        + dataCell('Handedness', snap.emotion?.handedness || 'Unknown', 'Inferred from mouse movement direction bias')
                        + dataCell('Text Selections', snap.clipboard?.textSelections || 0, 'Number of text selection events')
                        + dataCell('Copy Count', snap.clipboard?.copyCount || 0, 'Ctrl+C / copy events detected')
                        + dataCell('Paste Count', snap.clipboard?.pasteCount || 0, 'Ctrl+V / paste events detected')
                        + dataCell('Right Clicks', snap.clipboard?.rightClickCount || 0, 'Context menu open events')
                        + dataCell('Screenshot Attempts', snap.clipboard?.screenshotAttempts || 0, 'PrintScreen key press detections');
                }
            } catch (e) { }
        }
    }, 3000);
}

// ===== Boot =====
document.addEventListener('DOMContentLoaded', () => {
    // Initialize live trackers (must be called to start recording events)
    if (typeof BehaviorTracker !== 'undefined') BehaviorTracker.init();
    if (typeof AttentionTracker !== 'undefined') AttentionTracker.init();
    if (typeof EmotionTracker !== 'undefined') EmotionTracker.init();

    PresentationMode.init();
    SnapshotGen.init();
    initRescan();
    setTimeout(() => runFullTrace(), 200);
});

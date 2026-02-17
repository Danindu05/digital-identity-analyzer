/**
 * utils.js — Shared utility functions
 * SHA-256 hashing, formatting, clipboard copy, UI helpers
 */

// ============ Hashing ============
async function sha256(str) {
    const buf = new TextEncoder().encode(str);
    const hash = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
}

// ============ UI Helpers ============
function createCard(id, icon, title, content) {
    return `
    <div class="card" id="card-${id}">
        <div class="card-header" onclick="toggleCard('${id}')">
            <div class="card-title">
                <span class="card-icon">${icon}</span>
                <h2>${title}</h2>
            </div>
            <span class="collapse-icon" id="collapse-${id}">▼</span>
        </div>
        <div class="card-body" id="body-${id}">
            ${content}
        </div>
    </div>`;
}

function toggleCard(id) {
    const body = document.getElementById(`body-${id}`);
    const icon = document.getElementById(`collapse-${id}`);
    body.classList.toggle('collapsed');
    icon.classList.toggle('rotated');
}

function dataRow(label, value, options = {}) {
    const { type, copyable, id } = options;
    let valClass = '';
    let displayVal = value ?? 'N/A';

    if (type === 'hash') {
        valClass = 'hash-value';
        const truncated = typeof displayVal === 'string' && displayVal.length > 16
            ? displayVal.substring(0, 16) + '...'
            : displayVal;
        return `<div class="data-row" ${id ? `id="${id}"` : ''}>
            <span class="data-label">${label}</span>
            <span class="data-value ${valClass}" title="${displayVal}">
                ${truncated}
                <button class="copy-btn" onclick="copyToClipboard('${displayVal}', this)" title="Copy hash">📋</button>
            </span>
        </div>`;
    }

    if (type === 'risk') {
        const riskLevel = String(displayVal).toLowerCase();
        const riskClass = riskLevel === 'low' ? 'risk-low' : riskLevel === 'high' ? 'risk-high' : 'risk-medium';
        return `<div class="data-row" ${id ? `id="${id}"` : ''}>
            <span class="data-label">${label}</span>
            <span class="data-value"><span class="risk-badge ${riskClass}">${displayVal}</span></span>
        </div>`;
    }

    if (type === 'boolean') {
        const boolClass = displayVal === true || displayVal === 'Yes' || displayVal === 'Supported' ? 'bool-yes' : 'bool-no';
        const boolText = displayVal === true ? 'Yes' : displayVal === false ? 'No' : displayVal;
        return `<div class="data-row" ${id ? `id="${id}"` : ''}>
            <span class="data-label">${label}</span>
            <span class="data-value"><span class="bool-badge ${boolClass}">${boolText}</span></span>
        </div>`;
    }

    if (type === 'progress') {
        const pct = typeof displayVal === 'number' ? displayVal : parseInt(displayVal) || 0;
        const color = pct > 70 ? '#4ade80' : pct > 40 ? '#facc15' : '#f87171';
        return `<div class="data-row" ${id ? `id="${id}"` : ''}>
            <span class="data-label">${label}</span>
            <span class="data-value progress-container">
                <div class="progress-bar">
                    <div class="progress-fill" style="width:${pct}%;background:${color}"></div>
                </div>
                <span class="progress-text">${pct}%</span>
            </span>
        </div>`;
    }

    return `<div class="data-row" ${id ? `id="${id}"` : ''}>
        <span class="data-label">${label}</span>
        <span class="data-value">${displayVal}</span>
    </div>`;
}

function sectionDivider(title) {
    return `<div class="section-divider"><span>${title}</span></div>`;
}

function copyToClipboard(text, btn) {
    navigator.clipboard.writeText(text).then(() => {
        const orig = btn.textContent;
        btn.textContent = '✅';
        setTimeout(() => btn.textContent = orig, 1500);
    });
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function loadingSpinner() {
    return '<div class="loading-spinner"><div class="spinner"></div><span>Analyzing...</span></div>';
}

function updateCardContent(id, html) {
    const body = document.getElementById(`body-${id}`);
    if (body) body.innerHTML = html;
}

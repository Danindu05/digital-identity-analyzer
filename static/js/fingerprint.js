/**
 * fingerprint.js — Custom browser fingerprint generation
 * Implements canvas, WebGL, audio, math, timing, fonts, speech, WASM, WebGPU fingerprints
 * All hashed with SHA-256 for stable identification
 */

const Fingerprint = {
    // Canvas fingerprint - renders text + shapes, extracts pixel data
    async canvas() {
        try {
            const c = document.createElement('canvas');
            c.width = 280; c.height = 60;
            const ctx = c.getContext('2d');
            ctx.textBaseline = 'top';
            ctx.font = '14px Arial';
            ctx.fillStyle = '#f60';
            ctx.fillRect(100, 1, 62, 20);
            ctx.fillStyle = '#069';
            ctx.fillText('Web Identity 🎨', 2, 15);
            ctx.fillStyle = 'rgba(102,204,0,0.7)';
            ctx.fillText('Analyzer ✨', 4, 45);
            ctx.beginPath();
            ctx.arc(50, 50, 20, 0, Math.PI * 2);
            ctx.fill();
            const data = c.toDataURL();
            return await sha256(data);
        } catch { return 'unsupported'; }
    },

    // WebGL fingerprint - renderer, vendor, extensions, parameters
    async webgl() {
        try {
            const c = document.createElement('canvas');
            const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
            if (!gl) return 'unsupported';
            const dbg = gl.getExtension('WEBGL_debug_renderer_info');
            const data = [
                gl.getParameter(gl.VERSION),
                gl.getParameter(gl.SHADING_LANGUAGE_VERSION),
                dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : 'N/A',
                dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'N/A',
                gl.getParameter(gl.MAX_TEXTURE_SIZE),
                gl.getParameter(gl.MAX_RENDERBUFFER_SIZE),
                gl.getParameter(gl.MAX_VIEWPORT_DIMS)?.toString(),
                gl.getSupportedExtensions()?.length
            ].join('|');
            return await sha256(data);
        } catch { return 'unsupported'; }
    },

    // Audio fingerprint - oscillator + compressor output
    async audio() {
        try {
            const ctx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 44100, 44100);
            const osc = ctx.createOscillator();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(10000, ctx.currentTime);
            const comp = ctx.createDynamicsCompressor();
            comp.threshold.setValueAtTime(-50, ctx.currentTime);
            comp.knee.setValueAtTime(40, ctx.currentTime);
            comp.ratio.setValueAtTime(12, ctx.currentTime);
            comp.attack.setValueAtTime(0, ctx.currentTime);
            comp.release.setValueAtTime(0.25, ctx.currentTime);
            osc.connect(comp);
            comp.connect(ctx.destination);
            osc.start(0);
            const buf = await ctx.startRendering();
            const data = buf.getChannelData(0).slice(4500, 5000).reduce((a, b) => a + Math.abs(b), 0);
            return await sha256(data.toString());
        } catch { return 'unsupported'; }
    },

    // Font detection fingerprint
    async fonts() {
        const testFonts = [
            'Arial', 'Courier New', 'Georgia', 'Times New Roman', 'Verdana',
            'Trebuchet MS', 'Palatino', 'Garamond', 'Bookman', 'Comic Sans MS',
            'Impact', 'Lucida Console', 'Tahoma', 'Century Gothic',
            'Calibri', 'Cambria', 'Consolas', 'Segoe UI', 'Helvetica',
            'Monaco', 'Menlo', 'Ubuntu', 'Roboto', 'Fira Code',
            'Source Code Pro', 'SF Pro', 'Cascadia Code', 'JetBrains Mono'
        ];
        const c = document.createElement('canvas');
        const ctx = c.getContext('2d');
        const baseline = 'monospace';
        const testStr = 'mmmmmmmmmmlli';
        ctx.font = `72px ${baseline}`;
        const baseWidth = ctx.measureText(testStr).width;
        const detected = testFonts.filter(f => {
            ctx.font = `72px '${f}', ${baseline}`;
            return ctx.measureText(testStr).width !== baseWidth;
        });
        return await sha256(detected.join(','));
    },

    // Speech voices fingerprint
    async speechVoices() {
        try {
            const voices = speechSynthesis.getVoices();
            if (voices.length === 0) {
                await new Promise(r => {
                    speechSynthesis.onvoiceschanged = r;
                    setTimeout(r, 1000);
                });
            }
            const v = speechSynthesis.getVoices();
            const data = v.map(v => `${v.name}|${v.lang}|${v.localService}`).join(';');
            return await sha256(data || 'none');
        } catch { return 'unsupported'; }
    },

    // Math operations fingerprint - unique to JS engine
    async math() {
        const ops = [
            Math.acos(0.123456789), Math.acosh(1e10), Math.asin(0.123456789),
            Math.asinh(1), Math.atan(2), Math.atanh(0.5), Math.atan2(1, 2),
            Math.cbrt(100), Math.cosh(1), Math.expm1(1), Math.log1p(10),
            Math.sinh(1), Math.tan(-1e300), Math.pow(Math.PI, -10)
        ].map(String).join('|');
        return await sha256(ops);
    },

    // Timing benchmark fingerprint
    async timing() {
        const times = [];
        for (let i = 0; i < 5; i++) {
            const t0 = performance.now();
            let x = 0;
            for (let j = 0; j < 100000; j++) x += Math.sqrt(j);
            times.push(Math.round((performance.now() - t0) * 100));
        }
        // Use median to reduce variance
        times.sort((a, b) => a - b);
        const median = times[2];
        return await sha256(`timing-${median}`);
    },

    // Error stack trace fingerprint
    async errorStack() {
        try {
            null.x;
        } catch (e) {
            const stack = e.stack || '';
            // Normalize paths to focus on structure
            const normalized = stack.replace(/https?:\/\/[^\s]+/g, 'URL').replace(/\d+/g, 'N');
            return await sha256(normalized);
        }
        return 'unsupported';
    },

    // WASM fingerprint
    async wasm() {
        try {
            if (typeof WebAssembly === 'undefined') return 'unsupported';
            const module = new WebAssembly.Module(new Uint8Array([
                0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 127, 3, 2, 1, 0, 7, 8, 1, 4, 116, 101, 115, 116, 0, 0, 10, 6, 1, 4, 0, 65, 42, 11
            ]));
            const instance = new WebAssembly.Instance(module);
            const result = instance.exports.test();
            return await sha256(`wasm-${result}-${typeof WebAssembly.validate}`);
        } catch { return 'unsupported'; }
    },

    // WebGPU fingerprint
    async webgpu() {
        try {
            if (!navigator.gpu) return 'unsupported';
            const adapter = await navigator.gpu.requestAdapter();
            if (!adapter) return 'no-adapter';
            const info = adapter.info || {};
            const features = [...(adapter.features || [])].join(',');
            const limits = adapter.limits ? JSON.stringify({
                maxTextureDimension2D: adapter.limits.maxTextureDimension2D,
                maxBufferSize: adapter.limits.maxBufferSize,
                maxComputeWorkgroupSizeX: adapter.limits.maxComputeWorkgroupSizeX
            }) : '';
            return await sha256(`${info.vendor}|${info.architecture}|${features}|${limits}`);
        } catch { return 'unsupported'; }
    },

    // Generate composite fingerprint from all sources
    async generateAll() {
        const [canvas, webgl, audio, fonts, voices, math, timing, errorStack, wasm, webgpu] =
            await Promise.all([
                this.canvas(), this.webgl(), this.audio(), this.fonts(),
                this.speechVoices(), this.math(), this.timing(), this.errorStack(),
                this.wasm(), this.webgpu()
            ]);

        const navData = [
            navigator.userAgent, navigator.language, navigator.languages?.join(','),
            navigator.platform, navigator.hardwareConcurrency, navigator.deviceMemory,
            screen.width, screen.height, screen.colorDepth, screen.pixelDepth,
            new Date().getTimezoneOffset()
        ].join('|');
        const navHash = await sha256(navData);

        // Composite master fingerprint
        const composite = await sha256([canvas, webgl, audio, fonts, voices, math, navHash].join('|'));

        // Cross-browser ID using stable components
        const crossBrowserId = await sha256([math, fonts, webgl, audio].join('|'));

        // Confidence score based on number of successful fingerprints
        const components = [canvas, webgl, audio, fonts, voices, math, timing, errorStack, wasm, webgpu];
        const successful = components.filter(c => c !== 'unsupported' && c !== 'no-adapter').length;
        const confidence = Math.round((successful / components.length) * 100);

        // Store cross-browser ID in localStorage + IndexedDB for persistence
        try { localStorage.setItem('wia_xbid', crossBrowserId); } catch { }
        try {
            const req = indexedDB.open('wia_store', 1);
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains('ids')) db.createObjectStore('ids');
            };
            req.onsuccess = (e) => {
                const db = e.target.result;
                const tx = db.transaction('ids', 'readwrite');
                tx.objectStore('ids').put(crossBrowserId, 'xbid');
            };
        } catch { }

        return {
            composite, crossBrowserId, confidence,
            hashes: { canvas, webgl, audio, fonts, voices, math, timing, errorStack, wasm, webgpu, navigator: navHash }
        };
    }
};

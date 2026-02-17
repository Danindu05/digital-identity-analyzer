/**
 * persistence.js — Tracking Persistence Simulation
 * Estimates how durable client tracking is across sessions
 * using cookie, fingerprint, IP, and storage heuristics.
 */

const PersistenceAnalyzer = {
    /**
     * Compute tracking persistence from all collected data
     * @param {Object} data - allData from runFullTrace
     * @returns {Object} Persistence scores and overall rating
     */
    analyze(data) {
        const cookie = this.scoreCookiePersistence(data);
        const fingerprint = this.scoreFingerprintStability(data);
        const ip = this.scoreIPStability(data);
        const storage = this.scoreStoragePersistence(data);

        // Weighted overall: fingerprint is most durable, cookies least
        // Weights: cookie=15%, fingerprint=40%, IP=20%, storage=25%
        const overallScore = Math.round(
            cookie.score * 0.15 +
            fingerprint.score * 0.40 +
            ip.score * 0.20 +
            storage.score * 0.25
        );

        const overallLevel = overallScore >= 70 ? 'HIGH' : overallScore >= 40 ? 'MEDIUM' : 'LOW';

        return {
            cookie,
            fingerprint,
            ip,
            storage,
            overall: {
                score: overallScore,
                level: overallLevel,
                description: this.getDescription(overallLevel, overallScore)
            }
        };
    },

    /**
     * Cookie Persistence Score
     * HIGH = cookies enabled + 3rd party likely + persistent storage
     * LOW = cookies disabled or incognito
     */
    scoreCookiePersistence(data) {
        let score = 0;
        const details = [];

        // Base: cookies enabled
        if (navigator.cookieEnabled) {
            score += 30;
            details.push('Cookies enabled');
        } else {
            details.push('Cookies disabled - tracking severely limited');
            return { score: 5, level: 'LOW', details };
        }

        // Test if persistent cookies survive (write test cookie with 1yr expiry)
        try {
            document.cookie = '_nt_persist=1; max-age=31536000; SameSite=Lax';
            if (document.cookie.includes('_nt_persist')) {
                score += 25;
                details.push('Persistent cookie write successful');
                // Clean up
                document.cookie = '_nt_persist=; max-age=0';
            }
        } catch (e) {
            details.push('Cookie write blocked');
        }

        // Check storage quota (high quota = not incognito/ephemeral)
        if (data.storage?.quota && data.storage.quota !== 'N/A') {
            score += 15;
            details.push('Storage quota available (not ephemeral session)');
        }

        // Third-party cookie indicators
        if (navigator.doNotTrack !== '1') {
            score += 10;
            details.push('Do-Not-Track not set');
        }

        // Incognito check reduces score
        if (data.browser?.incognito === true || data.browser?.incognito === 'detected') {
            score -= 30;
            details.push('Incognito mode detected - cookies ephemeral');
        } else {
            score += 20;
            details.push('Normal browsing mode');
        }

        score = Math.max(0, Math.min(100, score));
        const level = score >= 70 ? 'HIGH' : score >= 40 ? 'MEDIUM' : 'LOW';
        return { score, level, details };
    },

    /**
     * Fingerprint Stability Score
     * Based on how many stable fingerprint hashes are available.
     * Canvas, WebGL, Audio, Fonts, Math, WASM are highly stable cross-session.
     * Navigator and Screen can change (resize, updates).
     */
    scoreFingerprintStability(data) {
        let score = 0;
        const details = [];
        const fp = data.fingerprint || {};
        const hashes = fp.hashes || {};

        // Highly stable hashes (rarely change between sessions)
        const stableHashes = ['canvas', 'webgl', 'audio', 'fonts', 'math', 'wasm', 'webgpu'];
        // Semi-stable (may change with OS/browser updates)
        const semiStable = ['navigator', 'errorStack', 'speech'];
        // Volatile (changes with window size, device orientation)
        const volatile = ['screen', 'timing'];

        let stableCount = 0;
        stableHashes.forEach(h => {
            if (hashes[h] && hashes[h] !== 'N/A') {
                stableCount++;
                score += 12; // Each stable hash = 12 pts (max 84)
            }
        });
        if (stableCount > 0) {
            details.push(`${stableCount} highly-stable hashes (canvas/WebGL/audio/fonts/math/WASM/WebGPU)`);
        }

        semiStable.forEach(h => {
            if (hashes[h] && hashes[h] !== 'N/A') {
                score += 4;
                details.push(`${h} hash available (semi-stable)`);
            }
        });

        volatile.forEach(h => {
            if (hashes[h] && hashes[h] !== 'N/A') {
                score += 2;
                details.push(`${h} hash available (volatile)`);
            }
        });

        // Cross-browser ID present = extremely stable fingerprint
        if (fp.crossBrowserId) {
            score += 5;
            details.push('Cross-browser ID generated');
        }

        score = Math.min(100, score);
        const level = score >= 70 ? 'HIGH' : score >= 40 ? 'MEDIUM' : 'LOW';
        return { score, level, details };
    },

    /**
     * IP Stability Score
     * WiFi/broadband = stable, cellular = volatile, VPN = obfuscated
     */
    scoreIPStability(data) {
        let score = 50; // Base: assume moderate stability
        const details = [];
        const net = data.network || {};
        const loc = data.location || {};
        const conn = net.connection || {};

        // Connection type assessment
        const connType = (conn.type || conn.effectiveType || '').toLowerCase();
        if (['wifi', 'ethernet'].includes(connType) || connType === '4g') {
            score += 20;
            details.push(`Connection type: ${connType} (stable)`);
        } else if (['cellular', '3g', '2g'].includes(connType)) {
            score -= 20;
            details.push(`Connection type: ${connType} (volatile IP)`);
        } else {
            details.push('Connection type unknown');
        }

        // ISP type (mobile ISPs typically use CGNAT / rotating IPs)
        const isp = (loc.isp || '').toLowerCase();
        if (isp.includes('mobile') || isp.includes('cellular') || isp.includes('wireless')) {
            score -= 15;
            details.push('Mobile ISP detected - IP likely rotates');
        } else if (isp.includes('fiber') || isp.includes('broadband') || isp.includes('cable')) {
            score += 10;
            details.push('Fixed-line ISP - IP likely stable');
        }

        // VPN detection
        if (data.vpn?.vpnLikely) {
            score -= 25;
            details.push('VPN detected - IP is masked/rotating');
        } else {
            score += 15;
            details.push('No VPN - direct IP exposure');
        }

        // WebRTC leak = IP is exposed even through VPN
        if (net.webrtc?.localIPs?.length > 0) {
            score += 10;
            details.push('WebRTC leaks local IPs (trackable even with VPN)');
        }

        score = Math.max(0, Math.min(100, score));
        const level = score >= 70 ? 'HIGH' : score >= 40 ? 'MEDIUM' : 'LOW';
        return { score, level, details };
    },

    /**
     * Storage Persistence Score
     * Tests durability of client-side storage mechanisms
     */
    scoreStoragePersistence(data) {
        let score = 0;
        const details = [];
        const stor = data.storage || {};

        // localStorage (persists until cleared)
        if (stor.localStorage) {
            score += 30;
            details.push('localStorage available (persists indefinitely)');
        }

        // IndexedDB (large persistent storage)
        if (stor.indexedDB) {
            score += 25;
            details.push('IndexedDB available (large persistent store)');
        }

        // sessionStorage (per-tab only, less useful)
        if (stor.sessionStorage) {
            score += 5;
            details.push('sessionStorage available (tab-scoped only)');
        }

        // Service Worker (can persist background tracking)
        if ('serviceWorker' in navigator) {
            score += 20;
            details.push('Service Workers supported (background persistence)');
        }

        // Cache API
        if ('caches' in window) {
            score += 10;
            details.push('Cache API available (persistent cache storage)');
        }

        // Storage quota available
        if (stor.quota && stor.quota !== 'N/A') {
            score += 10;
            details.push(`Storage quota: ${stor.quota}`);
        }

        score = Math.min(100, score);
        const level = score >= 70 ? 'HIGH' : score >= 40 ? 'MEDIUM' : 'LOW';
        return { score, level, details };
    },

    /**
     * Generate human-readable description of overall persistence
     */
    getDescription(level, score) {
        if (level === 'HIGH') {
            return `This client has ${score}% estimated cross-session survival. Fingerprints are highly stable, storage mechanisms are fully available, and IP tracking is feasible. Advertisers can reliably identify this browser across visits.`;
        } else if (level === 'MEDIUM') {
            return `This client has ${score}% estimated cross-session survival. Some tracking vectors are available but privacy measures or network volatility reduce reliability. Partial re-identification is possible.`;
        }
        return `This client has ${score}% estimated cross-session survival. Significant privacy hardening or ephemeral browsing limits tracking persistence. Re-identification across sessions is difficult.`;
    }
};

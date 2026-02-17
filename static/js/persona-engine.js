/**
 * persona-engine.js — Digital Persona Prediction Engine
 * Synthesizes all collected data into a readable narrative profile
 * using weighted deterministic logic (no randomness).
 */

const PersonaEngine = {
    /**
     * Generate comprehensive digital persona from all collected data
     * @param {Object} data - allData from runFullTrace
     * @returns {Object} Persona report with narrative and trait scores
     */
    generate(data) {
        const techFamiliarity = this.scoreTechFamiliarity(data);
        const privacyPosture = this.scorePrivacyPosture(data);
        const engagement = this.scoreEngagementStyle(data);
        const botLikelihood = this.scoreBotLikelihood(data);
        const apiExposure = this.scoreAPIExposure(data);
        const hardwareTier = this.classifyHardwareTier(data);

        // Overall confidence: weighted average of individual confidences
        const confidence = Math.round(
            techFamiliarity.confidence * 0.25 +
            privacyPosture.confidence * 0.20 +
            engagement.confidence * 0.15 +
            botLikelihood.confidence * 0.15 +
            apiExposure.confidence * 0.15 +
            hardwareTier.confidence * 0.10
        );

        // Build likely profile label
        const profileLabel = this.buildProfileLabel(data, techFamiliarity, privacyPosture, hardwareTier);

        // Build narrative description
        const narrative = this.buildNarrative(data, {
            techFamiliarity, privacyPosture, engagement,
            botLikelihood, apiExposure, hardwareTier, confidence, profileLabel
        });

        return {
            profileLabel,
            confidence,
            traits: {
                techFamiliarity,
                privacyPosture,
                engagement,
                botLikelihood,
                apiExposure,
                hardwareTier
            },
            narrative
        };
    },

    /**
     * Tech Familiarity: inferred from GPU, APIs, browser choice, dev tools signals
     * Higher score = more technically sophisticated user
     */
    scoreTechFamiliarity(data) {
        let score = 50;
        const signals = [];

        // GPU tier indicates technical hardware choices
        const gpu = (data.hardware?.gpu?.renderer || '').toLowerCase();
        if (/rtx|quadro|radeon pro|firepro/i.test(gpu)) {
            score += 15;
            signals.push('High-performance GPU');
        } else if (/gtx|radeon rx|arc a/i.test(gpu)) {
            score += 8;
            signals.push('Gaming/mid-range GPU');
        }

        // High core count
        const cores = navigator.hardwareConcurrency || 4;
        if (cores >= 12) { score += 10; signals.push(`${cores}-core CPU (power user)`); }
        else if (cores >= 8) { score += 5; signals.push(`${cores}-core CPU`); }

        // RAM
        const ram = navigator.deviceMemory || 4;
        if (ram >= 16) { score += 10; signals.push(`${ram}GB RAM (developer-grade)`); }

        // Browser choice
        const browser = (data.browser?.name || '').toLowerCase();
        if (browser.includes('firefox')) { score += 8; signals.push('Firefox user (tech-savvy signal)'); }
        else if (browser.includes('edge')) { score -= 3; signals.push('Edge user (default browser signal)'); }

        // API surface knowledge (having many APIs = likely builds for web)
        if (data.apis?.browserAPIs) {
            const count = Object.values(data.apis.browserAPIs).filter(v => v === true).length;
            if (count >= 8) { score += 5; signals.push('Broad API surface exposure'); }
        }

        // WebGPU support = cutting-edge browser
        if (data.apis?.webAPIs?.webgpu) {
            score += 5;
            signals.push('WebGPU supported (modern runtime)');
        }

        score = Math.max(0, Math.min(100, score));
        const level = score >= 70 ? 'Advanced' : score >= 45 ? 'Intermediate' : 'Basic';

        return {
            score, level, signals,
            confidence: Math.min(95, 50 + signals.length * 7)
        };
    },

    /**
     * Privacy Posture: how hardened is this user against tracking?
     * Higher score = more privacy-conscious
     */
    scorePrivacyPosture(data) {
        let score = 50; // neutral baseline
        const signals = [];

        // Permissions analysis
        if (data.permissions) {
            const denied = Object.values(data.permissions).filter(v => v === 'denied').length;
            const granted = Object.values(data.permissions).filter(v => v === 'granted').length;
            if (denied >= 3) { score += 15; signals.push(`${denied} permissions actively denied`); }
            if (granted >= 3) { score -= 10; signals.push(`${granted} permissions granted (tracking-friendly)`); }
        }

        // DNT enabled
        if (navigator.doNotTrack === '1') {
            score += 15;
            signals.push('Do-Not-Track enabled');
        } else {
            score -= 5;
            signals.push('Do-Not-Track not set');
        }

        // VPN usage
        if (data.vpn?.vpnLikely) {
            score += 20;
            signals.push('VPN detected (IP masking)');
        }

        // WebRTC leak (bad for privacy)
        if (data.network?.webrtc?.localIPs?.length > 0) {
            score -= 10;
            signals.push('WebRTC leaks local IP (privacy gap)');
        }

        // Cookie status
        if (!navigator.cookieEnabled) {
            score += 15;
            signals.push('Cookies disabled');
        }

        // Storage availability (more storage = more tracking vectors)
        if (data.storage?.localStorage && data.storage?.indexedDB) {
            score -= 5;
            signals.push('Full storage access (tracking-friendly)');
        }

        score = Math.max(0, Math.min(100, score));
        const level = score >= 65 ? 'Hardened' : score >= 35 ? 'Standard' : 'Minimal';

        return {
            score, level, signals,
            confidence: Math.min(95, 45 + signals.length * 8)
        };
    },

    /**
     * Engagement Style: how the user interacts with the page
     * Derived from behavior tracker if available
     */
    scoreEngagementStyle(data) {
        let score = 50;
        const signals = [];

        // Check if behavior tracking has data
        if (typeof BehaviorTracker !== 'undefined') {
            const b = BehaviorTracker.getSnapshot();

            // Mouse activity
            const clicks = b.mouse?.clickCount || 0;
            if (clicks > 10) { score += 10; signals.push('Active clicker'); }
            else if (clicks <= 2) { score -= 5; signals.push('Minimal interaction'); }

            // Scroll behavior
            const scrollDepth = parseInt(b.scroll?.depth) || 0;
            if (scrollDepth >= 80) { score += 15; signals.push('Deep scroller (high engagement)'); }
            else if (scrollDepth <= 20) { score -= 10; signals.push('Shallow scroll (low engagement)'); }

            // Typing behavior
            const keys = b.typing?.keysPressed || 0;
            if (keys > 20) { score += 10; signals.push('Active keyboard user'); }
        } else {
            signals.push('Behavior tracking not initialized');
        }

        // Attention data
        if (typeof AttentionTracker !== 'undefined') {
            const a = AttentionTracker.getSnapshot();
            const switches = a.tabSwitches || 0;
            if (switches === 0) { score += 10; signals.push('Focused session (no tab switches)'); }
            else if (switches >= 5) { score -= 10; signals.push('Distracted browsing pattern'); }
        }

        score = Math.max(0, Math.min(100, score));
        const level = score >= 65 ? 'Highly Engaged' : score >= 35 ? 'Moderate' : 'Passive';

        return {
            score, level, signals,
            confidence: Math.min(90, 40 + signals.length * 10)
        };
    },

    /**
     * Bot Likelihood: is this a real human or automated?
     * Lower score = more likely human
     */
    scoreBotLikelihood(data) {
        let score = 10; // Assume human by default
        const signals = [];

        // Headless browser detection
        if (data.browser?.headless?.detected) {
            score += 40;
            signals.push('Headless browser indicators found');
        } else {
            signals.push('No headless indicators');
        }

        // Automation detection
        if (data.browser?.automation?.detected) {
            score += 30;
            signals.push('Automation framework detected');
        }

        // WebDriver flag
        if (navigator.webdriver) {
            score += 25;
            signals.push('navigator.webdriver = true');
        }

        // VM detection
        if (data.browser?.vm?.detected) {
            score += 15;
            signals.push('Virtual machine detected');
        }

        // Interaction quality (bots have no real mouse movement)
        if (typeof BehaviorTracker !== 'undefined') {
            const b = BehaviorTracker.getSnapshot();
            if ((b.mouse?.moveCount || 0) > 10) {
                score -= 10;
                signals.push('Natural mouse movement detected');
            }
        }

        // Touch capability = likely real device
        if (navigator.maxTouchPoints > 0) {
            score -= 5;
            signals.push('Touch-capable device');
        }

        score = Math.max(0, Math.min(100, score));
        const level = score >= 50 ? 'Suspicious' : score >= 20 ? 'Low' : 'Human-like';

        return {
            score, level, signals,
            confidence: Math.min(95, 60 + signals.length * 5)
        };
    },

    /**
     * API Exposure: how broad is the attack surface?
     */
    scoreAPIExposure(data) {
        let score = 0;
        const signals = [];

        if (data.apis?.browserAPIs) {
            const count = Object.values(data.apis.browserAPIs).filter(v => v === true).length;
            const total = Object.keys(data.apis.browserAPIs).length;
            score += Math.round((count / Math.max(total, 1)) * 60);
            signals.push(`${count}/${total} browser APIs exposed`);
        }

        if (data.apis?.webAPIs) {
            const count = Object.values(data.apis.webAPIs).filter(v => v === true).length;
            const total = Object.keys(data.apis.webAPIs).length;
            score += Math.round((count / Math.max(total, 1)) * 40);
            signals.push(`${count}/${total} web APIs available`);
        }

        score = Math.min(100, score);
        const level = score >= 70 ? 'High' : score >= 40 ? 'Moderate' : 'Limited';

        return {
            score, level, signals,
            confidence: Math.min(95, 70 + signals.length * 10)
        };
    },

    /**
     * Hardware Tier classification
     */
    classifyHardwareTier(data) {
        const cores = navigator.hardwareConcurrency || 4;
        const ram = navigator.deviceMemory || 4;
        const gpu = (data.hardware?.gpu?.renderer || '').toLowerCase();
        const signals = [];

        let score = 50;
        if (cores >= 16) { score += 25; signals.push(`${cores} cores (workstation-class)`); }
        else if (cores >= 8) { score += 15; signals.push(`${cores} cores (high-performance)`); }
        else if (cores <= 2) { score -= 15; signals.push(`${cores} cores (entry-level)`); }
        else { signals.push(`${cores} cores`); }

        if (ram >= 32) { score += 20; signals.push(`${ram}GB RAM`); }
        else if (ram >= 16) { score += 10; signals.push(`${ram}GB RAM`); }
        else if (ram <= 4) { score -= 10; signals.push(`${ram}GB RAM (limited)`); }

        if (/rtx 4|rtx 50|rx 7[89]/i.test(gpu)) { score += 20; signals.push('Current-gen GPU'); }
        else if (/rtx 3|rx 6|arc a/i.test(gpu)) { score += 10; signals.push('Last-gen GPU'); }
        else if (/gtx 7|gtx 6|hd\s/i.test(gpu)) { score -= 15; signals.push('Legacy GPU'); }

        score = Math.max(0, Math.min(100, score));
        const level = score >= 70 ? 'High-Performance' : score >= 40 ? 'Mid-Range' : 'Budget';

        return {
            score, level, signals,
            confidence: Math.min(95, 55 + signals.length * 10)
        };
    },

    /**
     * Build the main profile label
     */
    buildProfileLabel(data, tech, privacy, hw) {
        const os = (data.browser?.os || 'unknown').split(' ')[0]; // "Windows", "macOS", etc
        const deviceType = navigator.maxTouchPoints > 0 ? 'mobile' : 'desktop';

        let userType = 'standard';
        if (tech.score >= 70) userType = 'tech-savvy';
        else if (tech.score >= 50) userType = 'intermediate';
        else userType = 'casual';

        return `${this.capitalize(userType)} ${deviceType} user on ${os}`;
    },

    /**
     * Build narrative text array (displayed line-by-line)
     */
    buildNarrative(data, analysis) {
        const lines = [];
        const { techFamiliarity, privacyPosture, engagement, botLikelihood, apiExposure, hardwareTier } = analysis;

        lines.push(`SUBJECT PROFILE: ${analysis.profileLabel}`);
        lines.push(`CONFIDENCE: ${analysis.confidence}%`);
        lines.push('');
        lines.push(`> Hardware classified as ${hardwareTier.level} (score: ${hardwareTier.score}/100)`);
        lines.push(`> Technical familiarity: ${techFamiliarity.level} (score: ${techFamiliarity.score}/100)`);
        lines.push(`> Privacy posture: ${privacyPosture.level} (score: ${privacyPosture.score}/100)`);
        lines.push(`> Bot suspicion: ${botLikelihood.level} (score: ${botLikelihood.score}/100)`);
        lines.push(`> Engagement pattern: ${engagement.level}`);
        lines.push(`> API surface exposure: ${apiExposure.level} (${apiExposure.score}%)`);
        lines.push('');

        // Key findings
        lines.push('KEY FINDINGS:');
        if (techFamiliarity.signals.length > 0) {
            lines.push(`  [TECH] ${techFamiliarity.signals[0]}`);
        }
        if (privacyPosture.signals.length > 0) {
            lines.push(`  [PRIV] ${privacyPosture.signals[0]}`);
        }
        if (botLikelihood.signals.length > 0) {
            lines.push(`  [AUTH] ${botLikelihood.signals[0]}`);
        }
        if (hardwareTier.signals.length > 0) {
            lines.push(`  [HW]   ${hardwareTier.signals[0]}`);
        }

        return lines;
    },

    capitalize(s) {
        return s.charAt(0).toUpperCase() + s.slice(1);
    }
};

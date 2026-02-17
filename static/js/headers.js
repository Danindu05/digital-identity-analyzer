/**
 * headers.js — CDN & HTTP Header Analysis
 * Fetches and analyzes HTTP response headers via server endpoint
 * to fingerprint hosting environment and security posture.
 */

const HeaderAnalyzer = {
    /**
     * Fetch headers from server endpoint and analyze them
     * @returns {Object} Parsed header analysis
     */
    async analyze() {
        try {
            const res = await fetch('/api/headers');
            const data = await res.json();
            if (data.error) {
                return { error: data.error, headers: {}, analysis: {} };
            }
            return this.parseHeaders(data.headers || {});
        } catch (e) {
            return { error: e.message, headers: {}, analysis: {} };
        }
    },

    /**
     * Parse raw headers into structured analysis
     * @param {Object} headers - Raw header key-value pairs
     * @returns {Object} Structured analysis
     */
    parseHeaders(headers) {
        // Normalize header keys to lowercase for consistent lookup
        const h = {};
        Object.entries(headers).forEach(([k, v]) => { h[k.toLowerCase()] = v; });

        return {
            headers: h,
            analysis: {
                server: this.detectServer(h),
                cdn: this.detectCDN(h),
                security: this.analyzeSecurityHeaders(h),
                cache: this.analyzeCachePolicy(h),
                misc: this.analyzeMiscHeaders(h)
            }
        };
    },

    /**
     * Detect server software from headers
     * Server header reveals backend technology
     */
    detectServer(h) {
        const server = h['server'] || 'Not disclosed';
        const powered = h['x-powered-by'] || null;

        return {
            server,
            poweredBy: powered,
            // Server disclosure is an information leak
            strength: server === 'Not disclosed' ? 'STRONG' : 'WEAK'
        };
    },

    /**
     * Detect CDN provider from signature headers
     * Each CDN adds distinctive headers
     */
    detectCDN(h) {
        const signatures = [
            // Cloudflare
            { name: 'Cloudflare', checks: ['cf-ray', 'cf-cache-status', 'cf-request-id'], serverMatch: 'cloudflare' },
            // Vercel
            { name: 'Vercel', checks: ['x-vercel-id', 'x-vercel-cache'], serverMatch: 'vercel' },
            // Netlify
            { name: 'Netlify', checks: ['x-nf-request-id', 'netlify'], serverMatch: 'netlify' },
            // AWS CloudFront
            { name: 'AWS CloudFront', checks: ['x-amz-cf-id', 'x-amz-cf-pop', 'x-amz-request-id'], serverMatch: 'amazons3' },
            // Fastly
            { name: 'Fastly', checks: ['x-served-by', 'x-cache', 'x-timer'], serverMatch: 'fastly' },
            // Akamai
            { name: 'Akamai', checks: ['x-akamai-request-id'], serverMatch: 'akamai' },
            // Google Cloud / Firebase
            { name: 'Google Cloud', checks: ['x-cloud-trace-context', 'x-goog-'], serverMatch: 'gse' },
            // Nginx (not a CDN but common reverse proxy)
            { name: 'Nginx', checks: [], serverMatch: 'nginx' },
            // Apache
            { name: 'Apache', checks: [], serverMatch: 'apache' },
        ];

        const detected = [];
        const serverVal = (h['server'] || '').toLowerCase();

        for (const sig of signatures) {
            // Check signature headers
            const headerMatch = sig.checks.some(check =>
                Object.keys(h).some(k => k.includes(check))
            );
            // Check server header
            const serverMatchFound = sig.serverMatch && serverVal.includes(sig.serverMatch);

            if (headerMatch || serverMatchFound) {
                detected.push(sig.name);
            }
        }

        return {
            detected: detected.length > 0,
            providers: detected,
            displayName: detected.length > 0 ? detected.join(', ') : 'None detected'
        };
    },

    /**
     * Analyze security headers for strength rating
     * Each header is classified: STRONG, MODERATE, MISSING
     */
    analyzeSecurityHeaders(h) {
        const checks = [];

        // Content-Security-Policy
        const csp = h['content-security-policy'] || h['content-security-policy-report-only'];
        if (csp) {
            // Check CSP strictness: does it have default-src, script-src restrictions?
            const hasDefaultSrc = csp.includes('default-src');
            const hasScriptSrc = csp.includes('script-src');
            const hasUnsafeInline = csp.includes("'unsafe-inline'");
            const hasUnsafeEval = csp.includes("'unsafe-eval'");

            let strength = 'MODERATE';
            if (hasDefaultSrc && hasScriptSrc && !hasUnsafeInline && !hasUnsafeEval) {
                strength = 'STRONG';
            } else if (hasUnsafeInline || hasUnsafeEval) {
                strength = 'WEAK';
            }
            checks.push({ name: 'Content-Security-Policy', value: csp.substring(0, 80) + '...', strength });
        } else {
            checks.push({ name: 'Content-Security-Policy', value: 'Not set', strength: 'MISSING' });
        }

        // Strict-Transport-Security (HSTS)
        const hsts = h['strict-transport-security'];
        if (hsts) {
            const hasPreload = hsts.includes('preload');
            const hasSubdomains = hsts.includes('includeSubDomains');
            const maxAgeMatch = hsts.match(/max-age=(\d+)/);
            const maxAge = maxAgeMatch ? parseInt(maxAgeMatch[1]) : 0;

            let strength = 'MODERATE';
            if (maxAge >= 31536000 && hasSubdomains) strength = 'STRONG'; // 1yr+ with subdomains
            if (maxAge < 86400) strength = 'WEAK'; // Less than 1 day

            checks.push({ name: 'HSTS', value: hsts, strength });
        } else {
            checks.push({ name: 'HSTS', value: 'Not set', strength: 'MISSING' });
        }

        // X-Frame-Options
        const xfo = h['x-frame-options'];
        if (xfo) {
            const strength = xfo.toUpperCase() === 'DENY' ? 'STRONG' : 'MODERATE';
            checks.push({ name: 'X-Frame-Options', value: xfo, strength });
        } else {
            checks.push({ name: 'X-Frame-Options', value: 'Not set', strength: 'MISSING' });
        }

        // Referrer-Policy
        const rp = h['referrer-policy'];
        if (rp) {
            const strict = ['no-referrer', 'same-origin', 'strict-origin', 'strict-origin-when-cross-origin'];
            const strength = strict.includes(rp.toLowerCase()) ? 'STRONG' : 'MODERATE';
            checks.push({ name: 'Referrer-Policy', value: rp, strength });
        } else {
            checks.push({ name: 'Referrer-Policy', value: 'Not set', strength: 'MISSING' });
        }

        // X-Content-Type-Options
        const xcto = h['x-content-type-options'];
        if (xcto) {
            checks.push({ name: 'X-Content-Type-Options', value: xcto, strength: 'STRONG' });
        } else {
            checks.push({ name: 'X-Content-Type-Options', value: 'Not set', strength: 'MISSING' });
        }

        // Permissions-Policy (formerly Feature-Policy)
        const pp = h['permissions-policy'] || h['feature-policy'];
        if (pp) {
            checks.push({ name: 'Permissions-Policy', value: pp.substring(0, 60) + '...', strength: 'MODERATE' });
        } else {
            checks.push({ name: 'Permissions-Policy', value: 'Not set', strength: 'MISSING' });
        }

        // Overall security rating
        const strongCount = checks.filter(c => c.strength === 'STRONG').length;
        const missingCount = checks.filter(c => c.strength === 'MISSING').length;
        let overallStrength = 'MODERATE';
        if (strongCount >= 4) overallStrength = 'STRONG';
        else if (missingCount >= 4) overallStrength = 'WEAK';

        return { checks, overallStrength };
    },

    /**
     * Analyze cache control policy
     */
    analyzeCachePolicy(h) {
        const cc = h['cache-control'] || '';
        const pragma = h['pragma'] || '';
        const etag = h['etag'] || null;
        const lastMod = h['last-modified'] || null;

        let policy = 'Unknown';
        let strength = 'MODERATE';

        if (cc.includes('no-store') || cc.includes('no-cache')) {
            policy = 'No caching (strict)';
            strength = 'STRONG';
        } else if (cc.includes('private')) {
            policy = 'Private caching';
            strength = 'MODERATE';
        } else if (cc.includes('public') || cc.includes('max-age')) {
            policy = 'Public caching';
            strength = 'WEAK';
        } else if (!cc) {
            policy = 'No cache headers';
            strength = 'MISSING';
        }

        return {
            cacheControl: cc || 'Not set',
            policy,
            strength,
            hasETag: !!etag,
            hasLastModified: !!lastMod
        };
    },

    /**
     * Analyze miscellaneous interesting headers
     */
    analyzeMiscHeaders(h) {
        const misc = [];

        if (h['x-request-id']) misc.push({ name: 'Request ID', value: h['x-request-id'] });
        if (h['x-response-time']) misc.push({ name: 'Response Time', value: h['x-response-time'] });
        if (h['x-dns-prefetch-control']) misc.push({ name: 'DNS Prefetch', value: h['x-dns-prefetch-control'] });
        if (h['x-xss-protection']) misc.push({ name: 'XSS Protection', value: h['x-xss-protection'] });
        if (h['access-control-allow-origin']) misc.push({ name: 'CORS', value: h['access-control-allow-origin'] });
        if (h['content-type']) misc.push({ name: 'Content-Type', value: h['content-type'] });
        if (h['x-runtime']) misc.push({ name: 'Runtime', value: h['x-runtime'] });

        return misc;
    }
};

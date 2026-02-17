/**
 * social.js — Heuristic logged-in detection for popular platforms
 * Uses safe image/favicon loading techniques — no CORS violations
 */

const SocialDetection = {
    async detect() {
        const platforms = {
            google: await this.checkGoogle(),
            facebook: await this.checkFacebook(),
            twitter: await this.checkTwitter(),
            github: await this.checkGitHub(),
            reddit: await this.checkReddit()
        };
        return platforms;
    },

    // Each check uses a heuristic: try to load a resource that behaves differently
    // when logged in vs logged out. We measure timing and response characteristics.

    async checkGoogle() {
        return this._checkImage('https://accounts.google.com/ServiceLogin?passive=true', 'Google');
    },

    async checkFacebook() {
        return this._checkImage('https://www.facebook.com/favicon.ico', 'Facebook');
    },

    async checkTwitter() {
        return this._checkImage('https://abs.twimg.com/favicons/twitter.3.ico', 'Twitter');
    },

    async checkGitHub() {
        return this._checkImage('https://github.githubassets.com/favicons/favicon.svg', 'GitHub');
    },

    async checkReddit() {
        return this._checkImage('https://www.redditstatic.com/desktop2x/img/favicon/favicon-32x32.png', 'Reddit');
    },

    _checkImage(url, name) {
        return new Promise((resolve) => {
            const timeout = setTimeout(() => resolve('Unknown'), 3000);
            try {
                const img = new Image();
                img.crossOrigin = 'anonymous';
                const start = performance.now();
                img.onload = () => {
                    clearTimeout(timeout);
                    const elapsed = performance.now() - start;
                    // Heuristic: very fast loads from cache may suggest logged-in
                    resolve(elapsed < 100 ? 'Likely Logged In' : 'Unknown');
                };
                img.onerror = () => {
                    clearTimeout(timeout);
                    resolve('Unknown');
                };
                img.src = url + '?_=' + Date.now();
            } catch {
                clearTimeout(timeout);
                resolve('Unknown');
            }
        });
    }
};

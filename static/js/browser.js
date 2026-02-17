/**
 * browser.js — Browser/OS detection, incognito, headless, VM, automation
 */

const Browser = {
    collect() {
        return {
            name: this.detectBrowser(),
            os: this.detectOS(),
            incognito: 'checking...',
            headless: this.detectHeadless(),
            vm: this.detectVM(),
            automation: this.detectAutomation(),
            historyLength: history.length
        };
    },

    detectBrowser() {
        const ua = navigator.userAgent;
        if (ua.includes('Firefox/')) return 'Firefox ' + ua.split('Firefox/')[1].split(' ')[0];
        if (ua.includes('Edg/')) return 'Edge ' + ua.split('Edg/')[1].split(' ')[0];
        if (ua.includes('OPR/')) return 'Opera ' + ua.split('OPR/')[1].split(' ')[0];
        if (ua.includes('Chrome/')) return 'Chrome ' + ua.split('Chrome/')[1].split(' ')[0];
        if (ua.includes('Safari/') && !ua.includes('Chrome')) return 'Safari ' + (ua.split('Version/')[1]?.split(' ')[0] || '');
        return ua;
    },

    detectOS() {
        const ua = navigator.userAgent;
        if (ua.includes('Windows NT 10.0')) return 'Windows 10/11';
        if (ua.includes('Windows NT 6.3')) return 'Windows 8.1';
        if (ua.includes('Windows NT 6.2')) return 'Windows 8';
        if (ua.includes('Mac OS X')) {
            const ver = ua.match(/Mac OS X (\d+[._]\d+[._]?\d*)/);
            return 'macOS ' + (ver ? ver[1].replace(/_/g, '.') : '');
        }
        if (ua.includes('Android')) return 'Android ' + (ua.match(/Android (\d+\.?\d*)/)?.[1] || '');
        if (ua.includes('Linux')) return 'Linux';
        if (ua.includes('iPhone') || ua.includes('iPad')) return 'iOS';
        if (ua.includes('CrOS')) return 'ChromeOS';
        return navigator.platform || 'Unknown';
    },

    async detectIncognito() {
        // Chrome: Check storage quota (incognito has ~120MB limit)
        try {
            if (navigator.storage && navigator.storage.estimate) {
                const est = await navigator.storage.estimate();
                if (est.quota && est.quota < 130 * 1024 * 1024) return true;
            }
        } catch { }

        // Firefox: IndexedDB not available in private
        try {
            const db = indexedDB.open('incognitoTest');
            await new Promise((resolve, reject) => {
                db.onsuccess = resolve;
                db.onerror = () => reject(true);
            });
        } catch {
            return true;
        }

        return false;
    },

    detectHeadless() {
        const indicators = [];
        if (navigator.webdriver) indicators.push('navigator.webdriver is true');
        if (!window.chrome && navigator.userAgent.includes('Chrome')) indicators.push('window.chrome missing');
        if (navigator.languages?.length === 0) indicators.push('No languages');
        if (navigator.plugins?.length === 0 && !navigator.userAgent.includes('Firefox')) indicators.push('No plugins');

        return {
            detected: indicators.length > 0,
            indicators
        };
    },

    detectVM() {
        const indicators = [];
        const renderer = (() => {
            try {
                const c = document.createElement('canvas');
                const gl = c.getContext('webgl');
                const dbg = gl?.getExtension('WEBGL_debug_renderer_info');
                return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '';
            } catch { return ''; }
        })();

        const vmRenderers = ['vmware', 'virtualbox', 'parallels', 'hyper-v', 'qemu', 'llvmpipe', 'swiftshader'];
        if (vmRenderers.some(v => renderer.toLowerCase().includes(v))) {
            indicators.push(`GPU renderer suggests VM: ${renderer}`);
        }

        if (screen.width === 800 && screen.height === 600) indicators.push('Common VM screen resolution');
        if (navigator.hardwareConcurrency === 1) indicators.push('Single CPU core');

        return {
            detected: indicators.length > 0,
            indicators
        };
    },

    detectAutomation() {
        const indicators = [];
        if (navigator.webdriver) indicators.push('WebDriver detected');
        if (window._phantom || window.__phantomas) indicators.push('PhantomJS detected');
        if (window.__nightmare) indicators.push('Nightmare detected');
        if (document.__selenium_unwrapped || window._Selenium_IDE_Recorder) indicators.push('Selenium detected');
        if (window.callPhantom || window._phantom) indicators.push('PhantomJS detected');
        if (window.domAutomation || window.domAutomationController) indicators.push('Chrome automation');

        return {
            detected: indicators.length > 0,
            indicators
        };
    }
};

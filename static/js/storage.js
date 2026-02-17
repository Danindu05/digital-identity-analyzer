/**
 * storage.js — Storage API detection and usage stats
 */

const StorageInfo = {
    async collect() {
        const ls = this.checkLocalStorage();
        const ss = this.checkSessionStorage();
        const idb = this.checkIndexedDB();
        const cookies = navigator.cookieEnabled;
        const quota = await this.getStorageQuota();

        return {
            localStorage: ls,
            sessionStorage: ss,
            indexedDB: idb,
            cookiesEnabled: cookies,
            usage: quota.usage,
            quota: quota.quota,
            usagePercent: quota.percent
        };
    },

    checkLocalStorage() {
        try { localStorage.setItem('_test', '1'); localStorage.removeItem('_test'); return true; }
        catch { return false; }
    },

    checkSessionStorage() {
        try { sessionStorage.setItem('_test', '1'); sessionStorage.removeItem('_test'); return true; }
        catch { return false; }
    },

    checkIndexedDB() {
        return !!window.indexedDB;
    },

    async getStorageQuota() {
        try {
            if (navigator.storage && navigator.storage.estimate) {
                const est = await navigator.storage.estimate();
                return {
                    usage: formatBytes(est.usage || 0),
                    quota: formatBytes(est.quota || 0),
                    percent: est.quota ? Math.round((est.usage / est.quota) * 100) : 0
                };
            }
        } catch { }
        return { usage: 'N/A', quota: 'N/A', percent: 0 };
    }
};

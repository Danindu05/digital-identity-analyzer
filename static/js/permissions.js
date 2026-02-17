/**
 * permissions.js — Permissions API status checking
 */

const PermissionsInfo = {
    async collect() {
        const perms = [
            'geolocation', 'notifications', 'camera', 'microphone',
            'accelerometer', 'gyroscope', 'magnetometer',
            'clipboard-read', 'clipboard-write'
        ];

        const results = {};
        await Promise.all(perms.map(async (name) => {
            try {
                const status = await navigator.permissions.query({ name });
                results[name] = status.state; // 'granted', 'denied', 'prompt'
            } catch {
                results[name] = 'not supported';
            }
        }));

        return results;
    }
};

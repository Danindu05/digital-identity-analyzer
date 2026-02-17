/**
 * network.js — Connection info, WebRTC, VPN detection
 */

const Network = {
    async collect() {
        const connection = this.getConnection();
        const webrtc = await this.getWebRTCInfo();
        return { connection, webrtc };
    },

    getConnection() {
        const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
        if (!conn) return { type: 'N/A', downlink: 'N/A', rtt: 'N/A', saveData: 'N/A' };
        return {
            type: conn.effectiveType || conn.type || 'N/A',
            downlink: conn.downlink ? conn.downlink + ' Mbps' : 'N/A',
            rtt: conn.rtt ? conn.rtt + ' ms' : 'N/A',
            saveData: conn.saveData ? 'Yes' : 'No'
        };
    },

    async getWebRTCInfo() {
        try {
            if (!window.RTCPeerConnection) return { supported: false, localIPs: [] };
            const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
            const ips = [];
            return new Promise((resolve) => {
                const timeout = setTimeout(() => {
                    pc.close();
                    resolve({ supported: true, localIPs: ips });
                }, 3000);
                pc.createDataChannel('');
                pc.createOffer().then(offer => pc.setLocalDescription(offer));
                pc.onicecandidate = (e) => {
                    if (!e.candidate) return;
                    const match = e.candidate.candidate.match(/(\d+\.\d+\.\d+\.\d+)/);
                    if (match && !ips.includes(match[1])) ips.push(match[1]);
                };
            });
        } catch {
            return { supported: false, localIPs: [] };
        }
    }
};

// VPN/Proxy detection module
const VPNDetection = {
    async detect(ipData, webrtcData) {
        const results = {
            webrtcMismatch: false,
            timezoneMismatch: false,
            vpnLikely: false,
            details: []
        };

        // 1. WebRTC IP mismatch
        if (webrtcData?.localIPs?.length > 0 && ipData?.ip) {
            const localIps = webrtcData.localIPs;
            // If WebRTC reveals a different public IP
            const hasPublicIP = localIps.some(ip => !ip.startsWith('192.168.') && !ip.startsWith('10.') && !ip.startsWith('172.'));
            if (hasPublicIP) {
                const mismatch = !localIps.includes(ipData.ip);
                results.webrtcMismatch = mismatch;
                if (mismatch) results.details.push('WebRTC reveals different public IP');
            }
        }

        // 2. Timezone mismatch
        if (ipData?.timezone) {
            const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
            if (browserTz !== ipData.timezone) {
                results.timezoneMismatch = true;
                results.details.push(`Browser timezone (${browserTz}) ≠ IP timezone (${ipData.timezone})`);
            }
        }

        // 3. Heuristics
        if (ipData?.org) {
            const vpnKeywords = ['vpn', 'proxy', 'hosting', 'cloud', 'datacenter', 'server', 'digital ocean', 'aws', 'azure', 'google cloud'];
            const orgLower = ipData.org.toLowerCase();
            if (vpnKeywords.some(k => orgLower.includes(k))) {
                results.details.push(`ISP/Org suggests VPN/hosting: ${ipData.org}`);
            }
        }

        results.vpnLikely = results.webrtcMismatch || results.timezoneMismatch || results.details.length > 1;
        return results;
    }
};

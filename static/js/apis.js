/**
 * apis.js — Web API support detection
 */

const APIs = {
    collectSupport() {
        return {
            bluetooth: 'bluetooth' in navigator,
            usb: 'usb' in navigator,
            midi: 'requestMIDIAccess' in navigator,
            gamepads: 'getGamepads' in navigator,
            webgpu: 'gpu' in navigator,
            sharedArrayBuffer: typeof SharedArrayBuffer !== 'undefined'
        };
    },

    collectWebAPIs() {
        return {
            serviceWorker: 'serviceWorker' in navigator,
            webWorker: typeof Worker !== 'undefined',
            webAssembly: typeof WebAssembly !== 'undefined',
            webSocket: typeof WebSocket !== 'undefined',
            webRTC: !!(window.RTCPeerConnection || window.webkitRTCPeerConnection),
            notifications: 'Notification' in window,
            pushAPI: 'PushManager' in window,
            paymentRequest: 'PaymentRequest' in window,
            credentialsAPI: 'credentials' in navigator,
            clipboardAPI: 'clipboard' in navigator
        };
    }
};

/**
 * media.js — Media devices and codec detection
 */

const Media = {
    async collectDevices() {
        try {
            if (!navigator.mediaDevices?.enumerateDevices) {
                return { microphones: 0, cameras: 0, speakers: 0 };
            }
            const devices = await navigator.mediaDevices.enumerateDevices();
            return {
                microphones: devices.filter(d => d.kind === 'audioinput').length,
                cameras: devices.filter(d => d.kind === 'videoinput').length,
                speakers: devices.filter(d => d.kind === 'audiooutput').length
            };
        } catch {
            return { microphones: 'N/A', cameras: 'N/A', speakers: 'N/A' };
        }
    },

    collectCodecs() {
        const video = {
            'H.264': 'video/mp4; codecs="avc1.42E01E"',
            'H.265 (HEVC)': 'video/mp4; codecs="hev1.1.6.L93.B0"',
            'VP8': 'video/webm; codecs="vp8"',
            'VP9': 'video/webm; codecs="vp9"',
            'AV1': 'video/mp4; codecs="av01.0.01M.08"'
        };

        const audio = {
            'AAC': 'audio/mp4; codecs="mp4a.40.2"',
            'MP3': 'audio/mpeg',
            'Opus': 'audio/webm; codecs="opus"',
            'Vorbis': 'audio/webm; codecs="vorbis"',
            'FLAC': 'audio/flac',
            'WAV': 'audio/wav'
        };

        const checkCodec = (mime) => {
            try {
                const el = document.createElement('video');
                const result = el.canPlayType(mime);
                return result === 'probably' || result === 'maybe' ? 'Supported' : 'Not Supported';
            } catch { return 'Unknown'; }
        };

        const videoResults = {};
        for (const [name, mime] of Object.entries(video)) {
            videoResults[name] = checkCodec(mime);
        }

        const audioResults = {};
        for (const [name, mime] of Object.entries(audio)) {
            audioResults[name] = checkCodec(mime);
        }

        return { video: videoResults, audio: audioResults };
    },

    async collectDRM() {
        const drm = { widevine: false, fairplay: false, playready: false };

        try {
            if (navigator.requestMediaKeySystemAccess) {
                const config = [{
                    initDataTypes: ['cenc'],
                    videoCapabilities: [{ contentType: 'video/mp4; codecs="avc1.42E01E"' }]
                }];

                try {
                    await navigator.requestMediaKeySystemAccess('com.widevine.alpha', config);
                    drm.widevine = true;
                } catch { }

                try {
                    await navigator.requestMediaKeySystemAccess('com.apple.fps.1_0', [{
                        initDataTypes: ['sinf'],
                        videoCapabilities: [{ contentType: 'video/mp4; codecs="avc1.42E01E"' }]
                    }]);
                    drm.fairplay = true;
                } catch { }

                try {
                    await navigator.requestMediaKeySystemAccess('com.microsoft.playready', config);
                    drm.playready = true;
                } catch { }
            }
        } catch { }

        return drm;
    }
};

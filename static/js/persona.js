/**
 * persona.js — Behavioral persona detection + personality/interests inference
 * Uses heuristics based on hardware specs, browser APIs, GPU, etc.
 */

const Persona = {
    /**
     * Infer behavioral persona probabilities (0-100)
     * @param {Object} data - Collected browser/hardware data
     */
    inferPersona(data) {
        const gpu = data.hardware?.gpu || {};
        const screen = data.hardware?.screen || {};
        const memory = data.hardware?.memory || {};
        const cores = navigator.hardwareConcurrency || 4;
        const ram = navigator.deviceMemory || 4;
        const apis = data.apiSupport || {};
        const webAPIs = data.webAPIs || {};
        const browserName = data.browser?.name || '';

        // Developer detection
        let developer = 0;
        if (cores >= 8) developer += 20;
        if (ram >= 16) developer += 15;
        if (webAPIs.webAssembly) developer += 10;
        if (apis.sharedArrayBuffer) developer += 10;
        if (browserName.includes('Chrome') || browserName.includes('Firefox')) developer += 10;
        if (gpu.renderer?.includes('NVIDIA') || gpu.renderer?.includes('AMD')) developer += 5;
        if (performance.memory) developer += 15; // DevTools-aware browser
        if (screen.resolution?.includes('1920') || screen.resolution?.includes('2560') || screen.resolution?.includes('3840')) developer += 15;
        developer = Math.min(100, developer);

        // Gamer detection
        let gamer = 0;
        const gpuR = (gpu.renderer || '').toLowerCase();
        if (gpuR.includes('rtx') || gpuR.includes('radeon rx') || gpuR.includes('geforce')) gamer += 35;
        if (gpuR.includes('nvidia') || gpuR.includes('amd')) gamer += 15;
        if (apis.gamepads) gamer += 15;
        if (cores >= 8) gamer += 10;
        if (ram >= 16) gamer += 10;
        if (apis.webgpu) gamer += 15;
        gamer = Math.min(100, gamer);

        // Designer detection
        let designer = 0;
        const pixelRatio = window.devicePixelRatio || 1;
        if (pixelRatio >= 2) designer += 20;
        if (screen.colorDepth >= 30) designer += 15;
        if (gpuR.includes('nvidia') || gpuR.includes('amd') || gpuR.includes('apple')) designer += 15;
        if (screen.resolution?.includes('2560') || screen.resolution?.includes('3840') || screen.resolution?.includes('5120')) designer += 20;
        if (navigator.userAgent.includes('Mac')) designer += 15;
        if (apis.webgpu) designer += 15;
        designer = Math.min(100, designer);

        // Power User
        let powerUser = 0;
        if (cores >= 8) powerUser += 15;
        if (ram >= 16) powerUser += 15;
        if (history.length > 10) powerUser += 10;
        if (gpuR.includes('rtx') || gpuR.includes('radeon')) powerUser += 15;
        if (screen.resolution?.includes('2560') || screen.resolution?.includes('3840')) powerUser += 15;
        if (apis.sharedArrayBuffer) powerUser += 10;
        if (apis.webgpu) powerUser += 10;
        powerUser = Math.min(100, Math.round(powerUser * 1.1));

        // Privacy Conscious
        let privacyConscious = 0;
        if (navigator.doNotTrack === '1') privacyConscious += 25;
        if (!navigator.cookieEnabled) privacyConscious += 20;
        if (browserName.includes('Firefox')) privacyConscious += 15;
        if (navigator.globalPrivacyControl) privacyConscious += 20;
        if (navigator.plugins?.length === 0) privacyConscious += 10;
        if (!window.chrome) privacyConscious += 10;
        privacyConscious = Math.min(100, privacyConscious);

        // Tech Savvy
        let techSavvy = Math.round((developer + powerUser) / 2);
        if (apis.webgpu) techSavvy += 10;
        if (webAPIs.webAssembly) techSavvy += 5;
        techSavvy = Math.min(100, techSavvy);

        // Mobile User
        let mobileUser = 0;
        if (navigator.maxTouchPoints > 0) mobileUser += 25;
        if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) mobileUser += 40;
        if (screen.orientation?.type?.includes('portrait')) mobileUser += 15;
        if (window.innerWidth < 768) mobileUser += 20;
        mobileUser = Math.min(100, mobileUser);

        // Work Device
        let workDevice = 0;
        if (cores >= 4) workDevice += 10;
        if (ram >= 8) workDevice += 10;
        if (screen.resolution?.includes('1920') || screen.resolution?.includes('2560')) workDevice += 15;
        if (navigator.userAgent.includes('Windows')) workDevice += 15;
        if (!gpuR.includes('rtx') && !gpuR.includes('radeon rx 7')) workDevice += 10;
        if (history.length > 5) workDevice += 10;
        workDevice = Math.min(100, Math.round(workDevice * 1.3));

        return {
            developer, gamer, designer, powerUser,
            privacyConscious, techSavvy, mobileUser, workDevice
        };
    },

    /**
     * Infer personality traits and interests
     * @param {Object} data - Collected browser/hardware data
     */
    inferPersonality(data) {
        const gpu = data.hardware?.gpu || {};
        const cores = navigator.hardwareConcurrency || 4;
        const ram = navigator.deviceMemory || 4;
        const apis = data.apiSupport || {};
        const gpuR = (gpu.renderer || '').toLowerCase();

        let analytical = 40;
        if (cores >= 8) analytical += 15;
        if (ram >= 16) analytical += 10;
        if (apis.sharedArrayBuffer) analytical += 10;
        if (performance.memory) analytical += 15;
        analytical = Math.min(100, analytical);

        let detailOriented = 35;
        if (window.devicePixelRatio >= 2) detailOriented += 15;
        if (screen.colorDepth >= 24) detailOriented += 10;
        if (cores >= 6) detailOriented += 10;
        if (screen.width >= 1920) detailOriented += 15;
        detailOriented = Math.min(100, detailOriented);

        const interests = [];
        if (cores >= 6 && ram >= 8) interests.push('Software Development');
        interests.push('Technology');
        if (gpuR.includes('rtx') || gpuR.includes('radeon rx') || apis.gamepads) interests.push('Gaming');
        if (window.devicePixelRatio >= 2 || screen.width >= 2560) interests.push('Design');
        interests.push('Entertainment');
        if (apis.midi) interests.push('Music Production');

        return { analytical, detailOriented, interests };
    }
};

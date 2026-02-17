/**
 * hardware.js — Screen, CPU, GPU, RAM, battery, sensor detection
 */

const Hardware = {
    async collect() {
        const screen = this.getScreen();
        const cpu = this.getCPU();
        const gpu = this.getGPU();
        const battery = await this.getBattery();
        const sensors = this.getSensors();
        const memory = this.getMemory();
        return { screen, cpu, gpu, battery, sensors, memory };
    },

    getScreen() {
        return {
            resolution: `${window.screen.width} × ${window.screen.height}`,
            availResolution: `${window.screen.availWidth} × ${window.screen.availHeight}`,
            colorDepth: window.screen.colorDepth,
            pixelRatio: window.devicePixelRatio,
            orientation: screen.orientation?.type || 'unknown',
            touchPoints: navigator.maxTouchPoints || 0
        };
    },

    getCPU() {
        return {
            cores: navigator.hardwareConcurrency || 'N/A',
            architecture: navigator.userAgentData?.platform || navigator.platform || 'N/A'
        };
    },

    getGPU() {
        try {
            const c = document.createElement('canvas');
            const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
            if (!gl) return { vendor: 'N/A', renderer: 'N/A', version: 'N/A', extensions: 0 };
            const dbg = gl.getExtension('WEBGL_debug_renderer_info');
            return {
                vendor: dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
                renderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
                version: gl.getParameter(gl.VERSION),
                extensions: gl.getSupportedExtensions()?.length || 0
            };
        } catch {
            return { vendor: 'N/A', renderer: 'N/A', version: 'N/A', extensions: 0 };
        }
    },

    async getBattery() {
        try {
            if (!navigator.getBattery) return { level: 'N/A', charging: 'N/A' };
            const b = await navigator.getBattery();
            return {
                level: Math.round(b.level * 100) + '%',
                charging: b.charging ? 'Yes' : 'No'
            };
        } catch {
            return { level: 'N/A', charging: 'N/A' };
        }
    },

    getSensors() {
        const check = (name) => {
            try { return name in window ? 'Available' : 'Not Available'; }
            catch { return 'Not Available'; }
        };
        return {
            accelerometer: check('Accelerometer'),
            gyroscope: check('Gyroscope'),
            magnetometer: check('Magnetometer'),
            ambientLight: check('AmbientLightSensor'),
            proximity: check('ProximitySensor'),
            linearAcceleration: check('LinearAccelerationSensor'),
            gravity: check('GravitySensor'),
            orientation: check('AbsoluteOrientationSensor')
        };
    },

    getMemory() {
        if (performance.memory) {
            return {
                heapLimit: formatBytes(performance.memory.jsHeapSizeLimit),
                totalHeap: formatBytes(performance.memory.totalJSHeapSize),
                usedHeap: formatBytes(performance.memory.usedJSHeapSize)
            };
        }
        return { heapLimit: 'N/A', totalHeap: 'N/A', usedHeap: 'N/A' };
    }
};

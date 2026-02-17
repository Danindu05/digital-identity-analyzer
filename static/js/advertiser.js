/**
 * advertiser.js — Advertiser profile using local heuristics
 * Infers device tier, value, age, income level, age range, occupation
 * All inference is done client-side based on hardware/software signals
 */

const AdvertiserProfile = {
    infer(data) {
        const gpu = data.hardware?.gpu || {};
        const screen = data.hardware?.screen || {};
        const cores = navigator.hardwareConcurrency || 4;
        const ram = navigator.deviceMemory || 4;
        const browserName = data.browser?.name || '';
        const os = data.browser?.os || '';
        const conn = data.network?.connection || {};

        // Normalize GPU renderer — WebGL returns long ANGLE strings
        // e.g. "ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Ti Direct3D11 vs_5_0...)"
        const rawRenderer = (gpu.renderer || '').toLowerCase();

        // Human Score (0-100)
        let humanScore = 70;
        if (navigator.maxTouchPoints > 0 || cores > 1) humanScore += 10;
        if (!navigator.webdriver) humanScore += 10;
        if (navigator.languages?.length > 1) humanScore += 5;
        if (history.length > 2) humanScore += 5;
        humanScore = Math.min(100, humanScore);

        // Fraud Risk
        const fraudIndicators = [];
        if (navigator.webdriver) fraudIndicators.push('webdriver');
        if (data.browser?.headless?.detected) fraudIndicators.push('headless');
        if (data.browser?.automation?.detected) fraudIndicators.push('automation');
        if (data.browser?.vm?.detected) fraudIndicators.push('VM');
        const fraudRisk = fraudIndicators.length >= 2 ? 'High' : fraudIndicators.length === 1 ? 'Medium' : 'Low';

        // Device Tier — check GPU, cores, RAM
        let deviceTier = 'Mid-Range';
        if (cores >= 16 || (cores >= 12 && ram >= 32)) {
            deviceTier = 'Enterprise';
        } else if (
            cores >= 8 || ram >= 16 ||
            /rtx\s*(40|50)/i.test(rawRenderer) ||
            /rtx\s*30/i.test(rawRenderer) ||
            /radeon\s*rx\s*7/i.test(rawRenderer) ||
            /apple\s*m[234]/i.test(rawRenderer)
        ) {
            deviceTier = 'Premium';
        } else if (cores <= 2 || ram <= 2 ||
            /gtx\s*(7[0-5]|6[0-9])|gt\s*(7[0-3]|6[0-4])|radeon\s*hd/i.test(rawRenderer)
        ) {
            deviceTier = 'Budget';
        }

        // Device Value
        const deviceValues = {
            'Budget': '$200-$400',
            'Mid-Range': '$500-$900',
            'Premium': '$1,000-$2,500',
            'Enterprise': '$2,500+'
        };
        const deviceValue = deviceValues[deviceTier];

        // Device Age — match GPU generation patterns in ANGLE strings
        let deviceAge = '2-4 years';
        if (/rtx\s*(40[5-9]|50)|rx\s*[89]\d{2}|apple\s*m[34]|arc\s*[ab]\d{3}/i.test(rawRenderer)) {
            deviceAge = 'Less than 1 year';
        } else if (/rtx\s*(30[5-9]|40[0-4])|rx\s*7\d{3}|apple\s*m[12]\s*(pro|max|ultra)?|arc\s*a7/i.test(rawRenderer)) {
            deviceAge = '1-2 years';
        } else if (/rtx\s*(20[6-9]|30[0-4])|gtx\s*16\d{2}|rx\s*[56]\d{3}|apple\s*m1\b/i.test(rawRenderer)) {
            deviceAge = '2-4 years';
        } else if (/gtx\s*10\d{2}|gtx\s*9[0-8]\d|rx\s*(580|570|560|480|470)|hd\s*(6|5)\d{3}/i.test(rawRenderer)) {
            deviceAge = '5+ years';
        } else if (/gtx\s*(7[0-5]|6[0-9])\d|gt\s*(7[0-3]|6[0-4])\d|radeon\s*hd/i.test(rawRenderer)) {
            deviceAge = '7+ years';
        } else if (/intel.*uhd|intel.*iris/i.test(rawRenderer)) {
            // Integrated Intel — check generation
            if (/uhd\s*7[7-9]\d|iris\s*xe/i.test(rawRenderer)) deviceAge = '1-3 years';
            else if (/uhd\s*(6[3-9]|7[0-6])\d/i.test(rawRenderer)) deviceAge = '2-4 years';
            else deviceAge = '3-5 years';
        } else if (/geforce|radeon|nvidia/i.test(rawRenderer)) {
            deviceAge = '2-4 years'; // generic Nvidia/AMD
        }

        // Income Level
        let incomeLevel = 'Middle';
        if (deviceTier === 'Enterprise') incomeLevel = 'High';
        else if (deviceTier === 'Premium') incomeLevel = 'Upper-Middle';
        else if (deviceTier === 'Budget') incomeLevel = 'Low';

        // Age Range (heuristic)
        let ageRange = '25-34';
        if (browserName.includes('Edge') && os.includes('Windows')) ageRange = '35-44';
        else if (browserName.includes('Safari') && os.includes('macOS')) ageRange = '25-34';
        else if (browserName.includes('Chrome') && deviceTier === 'Premium') ageRange = '25-34';
        else if (browserName.includes('Firefox')) ageRange = '25-44';
        else if (deviceTier === 'Budget') ageRange = '18-24';
        else if (deviceTier === 'Enterprise') ageRange = '30-45';

        // Occupation
        let occupation = 'Office Worker';
        if (cores >= 8 && ram >= 16) {
            if (/quadro|pro\s*(w|a)\d/i.test(rawRenderer)) occupation = 'Creative Professional';
            else if (/rtx/i.test(rawRenderer) && cores >= 12) occupation = 'Software Developer';
            else if (/rtx|radeon\s*pro/i.test(rawRenderer)) occupation = 'Developer/Designer';
            else occupation = 'Tech Professional';
        } else if (os.includes('macOS') && deviceTier === 'Premium') {
            occupation = 'Creative Professional';
        } else if (deviceTier === 'Budget' && /Android|iPhone/i.test(navigator.userAgent)) {
            occupation = 'Student';
        }

        return {
            humanScore, fraudRisk, deviceTier, deviceValue,
            deviceAge, incomeLevel, ageRange, occupation
        };
    }
};

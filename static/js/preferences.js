/**
 * preferences.js — System preferences detection via CSS media queries
 */

const Preferences = {
    collect() {
        return {
            colorScheme: this.query('prefers-color-scheme', ['dark', 'light']),
            reducedMotion: this.matches('prefers-reduced-motion: reduce'),
            reducedTransparency: this.matches('prefers-reduced-transparency: reduce'),
            contrast: this.query('prefers-contrast', ['more', 'less', 'custom', 'no-preference']),
            forcedColors: this.matches('forced-colors: active'),
            colorGamut: this.query('color-gamut', ['srgb', 'p3', 'rec2020']),
            hdr: this.matches('dynamic-range: high'),
            invertedColors: this.matches('inverted-colors: inverted')
        };
    },

    matches(query) {
        try { return window.matchMedia(`(${query})`).matches; }
        catch { return false; }
    },

    query(feature, values) {
        for (const val of values) {
            try {
                if (window.matchMedia(`(${feature}: ${val})`).matches) return val;
            } catch { }
        }
        return 'no-preference';
    }
};

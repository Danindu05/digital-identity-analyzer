/**
 * attention.js — Tab switches, focus time, away time, session tracking
 */

const AttentionTracker = {
    tabSwitches: 0,
    focusTime: 0,
    awayTime: 0,
    sessionStart: Date.now(),
    firstInteraction: null,
    lastFocusStart: Date.now(),
    isVisible: true,

    init() {
        document.addEventListener('visibilitychange', () => {
            const now = Date.now();
            if (document.hidden) {
                // Tab switched away
                this.tabSwitches++;
                this.focusTime += now - this.lastFocusStart;
                this.isVisible = false;
            } else {
                // Tab returned
                this.awayTime += now - (this.lastFocusStart + this.focusTime);
                this.lastFocusStart = now;
                this.isVisible = true;
            }
        });

        // Track first interaction
        const events = ['click', 'keydown', 'mousemove', 'touchstart', 'scroll'];
        const handler = () => {
            if (!this.firstInteraction) {
                this.firstInteraction = Date.now();
            }
            events.forEach(e => document.removeEventListener(e, handler));
        };
        events.forEach(e => document.addEventListener(e, handler, { once: false }));
    },

    getSnapshot() {
        const now = Date.now();
        const totalFocus = this.focusTime + (this.isVisible ? (now - this.lastFocusStart) : 0);
        const sessionDuration = now - this.sessionStart;

        return {
            tabSwitches: this.tabSwitches,
            focusTime: Math.round(totalFocus / 1000) + ' s',
            awayTime: Math.round((sessionDuration - totalFocus) / 1000) + ' s',
            sessionDuration: Math.round(sessionDuration / 1000) + ' s',
            firstInteraction: this.firstInteraction
                ? new Date(this.firstInteraction).toLocaleTimeString()
                : 'None yet'
        };
    }
};

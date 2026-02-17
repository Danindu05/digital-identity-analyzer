/**
 * emotion.js — Emotion simulation + copy/paste tracking
 * Rage clicks, exit intent, engagement %, handedness, and clipboard activity
 */

const EmotionTracker = {
    rageClicks: 0,
    exitIntents: 0,
    recentClicks: [],
    engagement: 0,
    mouseDirections: { left: 0, right: 0 },

    // Copy/paste tracking
    textSelections: 0,
    lastSelectedText: '',
    copyCount: 0,
    pasteCount: 0,
    rightClickCount: 0,
    screenshotAttempts: 0,

    init() {
        // Rage click detection: 3+ clicks within 500ms in same area
        document.addEventListener('click', (e) => {
            const now = Date.now();
            this.recentClicks.push({ x: e.clientX, y: e.clientY, t: now });
            this.recentClicks = this.recentClicks.filter(c => now - c.t < 500);

            if (this.recentClicks.length >= 3) {
                const first = this.recentClicks[0];
                const allClose = this.recentClicks.every(c =>
                    Math.abs(c.x - first.x) < 50 && Math.abs(c.y - first.y) < 50
                );
                if (allClose) {
                    this.rageClicks++;
                    this.recentClicks = [];
                }
            }
        });

        // Exit intent (mouse moves toward top of viewport)
        document.addEventListener('mouseleave', (e) => {
            if (e.clientY <= 5 && e.relatedTarget === null) {
                this.exitIntents++;
            }
        });

        // Handedness detection via mouse direction bias
        let lastX = null;
        document.addEventListener('mousemove', (e) => {
            if (lastX !== null) {
                if (e.clientX > lastX) this.mouseDirections.right++;
                else if (e.clientX < lastX) this.mouseDirections.left++;
            }
            lastX = e.clientX;
        });

        // Text selection tracking
        document.addEventListener('selectionchange', () => {
            const sel = window.getSelection()?.toString();
            if (sel && sel.length > 0) {
                this.textSelections++;
                this.lastSelectedText = sel.substring(0, 100);
            }
        });

        // Copy tracking
        document.addEventListener('copy', () => { this.copyCount++; });
        document.addEventListener('paste', () => { this.pasteCount++; });

        // Right click tracking
        document.addEventListener('contextmenu', () => { this.rightClickCount++; });

        // Screenshot attempt detection (PrintScreen key)
        document.addEventListener('keydown', (e) => {
            if (e.key === 'PrintScreen') this.screenshotAttempts++;
        });

        // Engagement calculation (updated periodically)
        setInterval(() => {
            this.updateEngagement();
        }, 2000);
    },

    updateEngagement() {
        // Engagement = weighted combination of actions
        const actions = (
            BehaviorTracker.mouse.clickCount * 2 +
            BehaviorTracker.mouse.moveCount * 0.01 +
            BehaviorTracker.scroll.eventCount * 0.5 +
            BehaviorTracker.typing.keysPressed * 1.5
        );
        const sessionSec = Math.max(1, (Date.now() - AttentionTracker.sessionStart) / 1000);
        this.engagement = Math.min(100, Math.round((actions / sessionSec) * 10));
    },

    getSnapshot() {
        const total = this.mouseDirections.left + this.mouseDirections.right;
        let handedness = 'Unknown';
        if (total > 20) {
            handedness = this.mouseDirections.right > this.mouseDirections.left * 1.3
                ? 'Likely Right-Handed'
                : this.mouseDirections.left > this.mouseDirections.right * 1.3
                    ? 'Likely Left-Handed'
                    : 'Ambidextrous';
        }

        return {
            emotion: {
                rageClicks: this.rageClicks,
                exitIntents: this.exitIntents,
                engagement: this.engagement + '%',
                handedness
            },
            clipboard: {
                textSelections: this.textSelections,
                lastSelectedText: this.lastSelectedText || 'None',
                copyCount: this.copyCount,
                pasteCount: this.pasteCount,
                rightClickCount: this.rightClickCount,
                screenshotAttempts: this.screenshotAttempts
            }
        };
    }
};

/**
 * behavior.js — Mouse, scroll, and typing behavior tracking (session only)
 * No data stored beyond the current session
 */

const BehaviorTracker = {
    mouse: {
        positions: [],
        speed: 0,
        acceleration: 0,
        moveCount: 0,
        distance: 0,
        clickCount: 0,
        clicks: [],
        lastClickTime: 0,
        avgClickInterval: 0,
        idleTime: 0,
        lastMoveTime: Date.now()
    },

    scroll: {
        speed: 0,
        maxDepth: 0,
        directionChanges: 0,
        lastDirection: null,
        eventCount: 0,
        lastScrollY: 0
    },

    typing: {
        keysPressed: 0,
        holdTimes: [],
        intervals: [],
        lastKeyDown: 0,
        lastKeyUp: 0,
        avgHoldTime: 0,
        avgInterval: 0,
        typingSpeed: 0
    },

    init() {
        // Mouse tracking
        document.addEventListener('mousemove', (e) => {
            const now = Date.now();
            this.mouse.moveCount++;

            if (this.mouse.positions.length > 0) {
                const last = this.mouse.positions[this.mouse.positions.length - 1];
                const dx = e.clientX - last.x;
                const dy = e.clientY - last.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                this.mouse.distance += dist;

                const dt = now - last.t;
                if (dt > 0) {
                    const newSpeed = dist / dt;
                    this.mouse.acceleration = Math.abs(newSpeed - this.mouse.speed);
                    this.mouse.speed = newSpeed;
                }
            }

            this.mouse.positions.push({ x: e.clientX, y: e.clientY, t: now });
            if (this.mouse.positions.length > 100) this.mouse.positions.shift();
            this.mouse.lastMoveTime = now;
        });

        document.addEventListener('click', () => {
            const now = Date.now();
            this.mouse.clickCount++;
            if (this.mouse.lastClickTime > 0) {
                this.mouse.clicks.push(now - this.mouse.lastClickTime);
                if (this.mouse.clicks.length > 50) this.mouse.clicks.shift();
                this.mouse.avgClickInterval = Math.round(
                    this.mouse.clicks.reduce((a, b) => a + b, 0) / this.mouse.clicks.length
                );
            }
            this.mouse.lastClickTime = now;
        });

        // Scroll tracking
        window.addEventListener('scroll', () => {
            this.scroll.eventCount++;
            const scrollY = window.scrollY;
            const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
            this.scroll.maxDepth = Math.max(this.scroll.maxDepth, maxScroll > 0 ? Math.round((scrollY / maxScroll) * 100) : 0);

            const dir = scrollY > this.scroll.lastScrollY ? 'down' : 'up';
            if (this.scroll.lastDirection && dir !== this.scroll.lastDirection) {
                this.scroll.directionChanges++;
            }
            this.scroll.lastDirection = dir;
            this.scroll.lastScrollY = scrollY;
        });

        // Typing tracking
        document.addEventListener('keydown', () => {
            const now = Date.now();
            this.typing.keysPressed++;
            if (this.typing.lastKeyUp > 0) {
                this.typing.intervals.push(now - this.typing.lastKeyUp);
                if (this.typing.intervals.length > 50) this.typing.intervals.shift();
                this.typing.avgInterval = Math.round(
                    this.typing.intervals.reduce((a, b) => a + b, 0) / this.typing.intervals.length
                );
            }
            this.typing.lastKeyDown = now;
        });

        document.addEventListener('keyup', () => {
            const now = Date.now();
            if (this.typing.lastKeyDown > 0) {
                this.typing.holdTimes.push(now - this.typing.lastKeyDown);
                if (this.typing.holdTimes.length > 50) this.typing.holdTimes.shift();
                this.typing.avgHoldTime = Math.round(
                    this.typing.holdTimes.reduce((a, b) => a + b, 0) / this.typing.holdTimes.length
                );
            }
            this.typing.lastKeyUp = now;
            // WPM estimate (rough: 5 chars = 1 word)
            this.typing.typingSpeed = this.typing.avgInterval > 0
                ? Math.round(60000 / (this.typing.avgInterval * 5))
                : 0;
        });

        // Idle tracking
        setInterval(() => {
            const idle = Date.now() - this.mouse.lastMoveTime;
            this.mouse.idleTime = Math.round(idle / 1000);
        }, 1000);
    },

    getSnapshot() {
        return {
            mouse: {
                speed: this.mouse.speed.toFixed(2) + ' px/ms',
                acceleration: this.mouse.acceleration.toFixed(2) + ' px/ms²',
                moveCount: this.mouse.moveCount,
                distance: Math.round(this.mouse.distance) + ' px',
                clickCount: this.mouse.clickCount,
                avgClickInterval: this.mouse.avgClickInterval + ' ms',
                idleTime: this.mouse.idleTime + ' s'
            },
            scroll: {
                speed: this.scroll.speed + ' px/s',
                depth: this.scroll.maxDepth + '%',
                directionChanges: this.scroll.directionChanges,
                eventCount: this.scroll.eventCount
            },
            typing: {
                keysPressed: this.typing.keysPressed,
                avgHoldTime: this.typing.avgHoldTime + ' ms',
                avgInterval: this.typing.avgInterval + ' ms',
                typingSpeed: this.typing.typingSpeed + ' WPM'
            }
        };
    }
};

const CountdownTimer = (() => {
    if (window.__noahCountdownInstance) {
        return window.__noahCountdownInstance;
    }

    const config = {
        targetDate: "2025-09-01",
        targetName: "开学",
        units: [
            ["day", "今日", "小时"],
            ["week", "本周", "天"],
            ["month", "本月", "天"],
            ["year", "本年", "天"]
        ]
    };

    const [TARGET_Y, TARGET_M, TARGET_D] = config.targetDate.split("-").map(Number);
    const TARGET_DAY_MS = new Date(TARGET_Y, TARGET_M - 1, TARGET_D).getTime();
    const DAY_MS = 86400000;

    let timer = 0;
    let cachedHourKey = "";
    let cachedSnapshot = null;

    function computeSnapshot(now) {
        const year = now.getFullYear();
        const month = now.getMonth();
        const date = now.getDate();
        const hours = now.getHours();
        const hourKey = `${year}-${month}-${date}-${hours}`;

        if (cachedSnapshot && cachedHourKey === hourKey) {
            return cachedSnapshot;
        }

        const todayMs = new Date(year, month, date).getTime();
        const diffDays = Math.round((TARGET_DAY_MS - todayMs) / DAY_MS);

        const dayOfWeek = now.getDay();
        const weekPassed = dayOfWeek === 0 ? 6 : dayOfWeek - 1;

        const monthTotal = new Date(year, month + 1, 0).getDate();
        const monthPassed = date - 1;

        const yearStartMs = new Date(year, 0, 1).getTime();
        const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
        const yearTotal = isLeap ? 366 : 365;
        const yearPassed = Math.floor((now.getTime() - yearStartMs) / DAY_MS);

        const metrics = {
            day: { remaining: 24 - hours, percentage: (hours / 24) * 100 },
            week: { remaining: 6 - weekPassed, percentage: ((weekPassed + 1) / 7) * 100 },
            month: { remaining: monthTotal - monthPassed, percentage: (monthPassed / monthTotal) * 100 },
            year: { remaining: yearTotal - yearPassed, percentage: (yearPassed / yearTotal) * 100 }
        };

        let rightHtml = "";
        for (let i = 0; i < config.units.length; i++) {
            const [key, text, unit] = config.units[i];
            const { remaining, percentage } = metrics[key];
            rightHtml += `<div class="cd-count-item"><div class="cd-item-name">${text}</div><div class="cd-item-progress"><div class="cd-progress-bar" style="width: ${percentage}%; opacity: ${percentage / 100}"></div><span class="cd-percentage ${percentage >= 46 ? "cd-many" : ""}">${percentage.toFixed(2)}%</span><span class="cd-remaining ${percentage >= 60 ? "cd-many" : ""}"><span class="cd-tip">还剩</span>${remaining}<span class="cd-tip">${unit}</span></span></div></div>`;
        }

        cachedHourKey = hourKey;
        cachedSnapshot = {
            hourKey,
            labelText: diffDays < 0 ? "已过去" : "距离",
            absDays: String(Math.abs(diffDays)),
            rightHtml
        };
        return cachedSnapshot;
    }

    function updateCountdown() {
        const countRight = document.getElementById("countRight");
        if (!countRight) return;
        const eventName = document.getElementById("eventName");
        const eventDate = document.getElementById("eventDate");
        const daysUntil = document.getElementById("daysUntil");
        if (!eventName || !eventDate || !daysUntil) return;

        const snapshot = computeSnapshot(new Date());
        if (countRight.dataset.cdHourKey === snapshot.hourKey) return;

        const labelEl = eventName.closest(".cd-count-left")?.querySelector(".cd-text");
        if (labelEl && labelEl.textContent !== snapshot.labelText) {
            labelEl.textContent = snapshot.labelText;
        }
        if (eventName.textContent !== config.targetName) {
            eventName.textContent = config.targetName;
        }
        if (eventDate.textContent !== config.targetDate) {
            eventDate.textContent = config.targetDate;
        }
        if (daysUntil.textContent !== snapshot.absDays) {
            daysUntil.textContent = snapshot.absDays;
        }

        countRight.innerHTML = snapshot.rightHtml;
        countRight.dataset.cdHourKey = snapshot.hourKey;
    }

    function injectStyles() {
        if (document.getElementById("countdown-widget-style")) return;
        const styleSheet = document.createElement("style");
        styleSheet.id = "countdown-widget-style";
        styleSheet.textContent = `
            .card-countdown .item-content {
                display: flex;
                contain: layout style;
            }
            .cd-count-left {
                position: relative;
                display: flex;
                flex-direction: column;
                margin-right: 0.8rem;
                line-height: 1.5;
                align-items: center;
                justify-content: center;
            }
            .cd-count-left .cd-text {
                font-size: 14px;
            }
            .cd-count-left .cd-name {
                font-weight: bold;
                font-size: 18px;
            }
            .cd-count-left .cd-time {
                font-size: 30px;
                font-weight: bold;
                color: var(--anzhiyu-main);
            }
            .cd-count-left .cd-date {
                font-size: 12px;
                opacity: 0.6;
            }
            .cd-count-left::after {
                content: "";
                position: absolute;
                right: -0.8rem;
                width: 2px;
                height: 80%;
                background-color: var(--anzhiyu-main);
                opacity: 0.5;
            }
            .cd-count-right {
                flex: 1;
                margin-left: .8rem;
                display: flex;
                flex-direction: column;
                justify-content: space-between;
            }
            .cd-count-item {
                display: flex;
                flex-direction: row;
                align-items: center;
                height: 24px;
            }
            .cd-item-name {
                font-size: 14px;
                margin-right: 0.8rem;
                white-space: nowrap;
            }
            .cd-item-progress {
                position: relative;
                display: flex;
                flex-direction: row;
                align-items: center;
                justify-content: space-between;
                height: 100%;
                width: 100%;
                border-radius: 8px;
                background-color: var(--anzhiyu-background);
                overflow: hidden;
            }
            .cd-progress-bar {
                height: 100%;
                border-radius: 8px;
                background-color: var(--anzhiyu-main);
            }
            .cd-percentage,
            .cd-remaining {
                position: absolute;
                font-size: 12px;
                margin: 0 6px;
                transition: opacity 0.3s ease-in-out, transform 0.3s ease-in-out;
            }
            .cd-many {
                color: #fff;
            }
            .cd-remaining {
                opacity: 0;
                transform: translateX(10px);
            }
            .card-countdown .item-content:hover .cd-remaining {
                transform: translateX(0);
                opacity: 1;
            }
            .card-countdown .item-content:hover .cd-percentage {
                transform: translateX(-10px);
                opacity: 0;
            }
        `;
        document.head.appendChild(styleSheet);
    }

    function stop() {
        if (timer) {
            clearInterval(timer);
            timer = 0;
        }
    }

    function start() {
        stop();
        if (!document.getElementById("countRight")) return;
        injectStyles();
        updateCountdown();
        if (!document.hidden) {
            timer = setInterval(updateCountdown, 600000);
        }
    }

    document.addEventListener("pjax:send", stop);
    document.addEventListener("pjax:complete", start);
    document.addEventListener(
        "visibilitychange",
        () => {
            if (document.hidden) {
                stop();
            } else {
                start();
            }
        },
        { passive: true }
    );

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start, { once: true });
    } else {
        start();
    }

    const api = { start, stop };
    window.__noahCountdownInstance = api;
    return api;
})();

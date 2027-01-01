// 欢迎语非首屏组件：仅当页面存在 #welcome-info 且浏览器空闲时请求定位，并通过内存 + sessionStorage 缓存避免 PJAX 与多页面重复请求。
(() => {
    if (window.__noahTxmapInitialized) return;
    window.__noahTxmapInitialized = true;

    const STORAGE_KEY = "__noah_ip_loc_v1";
    const STORAGE_TTL_MS = 30 * 60 * 1000;
    const BLOGGER_LNG = 117.218868;
    const BLOGGER_LAT = 32.967890;

    const NATION_DESC = {
        "日本": "よろしく，一起去看樱花吗",
        "美国": "Let us live in peace!",
        "英国": "想同你一起夜乘伦敦眼",
        "俄罗斯": "干了这瓶伏特加！",
        "法国": "C'est La Vie",
        "德国": "Die Zeit verging im Fluge.",
        "澳大利亚": "一起去大堡礁吧！",
        "加拿大": "拾起一片枫叶赠予你"
    };

    const PROVINCE_DESC = {
        "北京市": "北——京——欢迎你~~~",
        "天津市": "讲段相声吧",
        "河北省": "山势巍巍成壁垒，天下雄关铁马金戈由此向，无限江山",
        "山西省": "展开坐具长三尺，已占山河五百余",
        "内蒙古自治区": "天苍苍，野茫茫，风吹草低见牛羊",
        "辽宁省": "我想吃烤鸡架！",
        "吉林省": "状元阁就是东北烧烤之王",
        "黑龙江省": "很喜欢哈尔滨大剧院",
        "上海市": "众所周知，中国只有两个城市",
        "浙江省": "东风渐绿西湖柳，雁已还人未南归",
        "安徽省": "蚌埠住了，芜湖起飞",
        "福建省": "井邑白云间，岩城远带山",
        "江西省": "落霞与孤鹜齐飞，秋水共长天一色",
        "山东省": "遥望齐州九点烟，一泓海水杯中泻",
        "湖南省": "74751，长沙斯塔克",
        "广西壮族自治区": "桂林山水甲天下",
        "海南省": "朝观日出逐白浪，夕看云起收霞光",
        "四川省": "康康川妹子",
        "贵州省": "茅台，学生，再塞200",
        "云南省": "玉龙飞舞云缠绕，万仞冰川直耸天",
        "西藏自治区": "躺在茫茫草原上，仰望蓝天",
        "陕西省": "来份臊子面加馍",
        "甘肃省": "羌笛何须怨杨柳，春风不度玉门关",
        "青海省": "牛肉干和老酸奶都好好吃",
        "宁夏回族自治区": "大漠孤烟直，长河落日圆",
        "新疆维吾尔自治区": "驼铃古道丝绸路，胡马犹闻唐汉风",
        "台湾省": "我在这头，大陆在那头",
        "香港特别行政区": "永定贼有残留地鬼嚎，迎击光非岁玉",
        "澳门特别行政区": "性感荷官，在线发牌"
    };

    const CITY_DESC = {
        "江苏省": {
            "南京市": "这是我挺想去的城市啦",
            "苏州市": "上有天堂，下有苏杭",
            "_default": "散装是必须要散装的"
        },
        "河南省": {
            "郑州市": "豫州之域，天地之中",
            "南阳市": "臣本布衣，躬耕于南阳此南阳非彼南阳！",
            "驻马店市": "峰峰有奇石，石石挟仙气嵖岈山的花很美哦！",
            "开封市": "刚正不阿包青天",
            "洛阳市": "洛阳牡丹甲天下",
            "_default": "可否带我品尝河南烩面啦？"
        },
        "湖北省": {
            "黄冈市": "红安将军县！辈出将才！",
            "_default": "来碗热干面~"
        },
        "广东省": {
            "广州市": "看小蛮腰，喝早茶了嘛~",
            "深圳市": "今天你逛商场了嘛~",
            "阳江市": "阳春合水！博主家乡~ 欢迎来玩~",
            "_default": "来两斤福建人~"
        }
    };

    let ipLocation = null;
    let cachedMeta = null;
    let requestInFlight = false;
    let idleHandle = 0;
    let idleIsCallback = false;

    function escapeHtml(value) {
        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function readStoredLocation() {
        try {
            const raw = sessionStorage.getItem(STORAGE_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (!parsed || Date.now() - parsed.ts > STORAGE_TTL_MS) {
                sessionStorage.removeItem(STORAGE_KEY);
                return null;
            }
            return parsed.data;
        } catch {
            return null;
        }
    }

    function writeStoredLocation(data) {
        try {
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ts: Date.now(), data }));
        } catch {
            // ignore storage quota errors
        }
    }

    function getDistance(e1, n1, e2, n2) {
        const R = 6371;
        const { sin, cos, asin, PI, hypot } = Math;
        const rad1E = (e1 * PI) / 180;
        const rad1N = (n1 * PI) / 180;
        const rad2E = (e2 * PI) / 180;
        const rad2N = (n2 * PI) / 180;
        const c = hypot(
            cos(rad1N) * cos(rad1E) - cos(rad2N) * cos(rad2E),
            cos(rad1N) * sin(rad1E) - cos(rad2N) * sin(rad2E),
            sin(rad1N) - sin(rad2N)
        );
        return Math.round(asin(c / 2) * 2 * R);
    }

    function computeStaticMeta(data) {
        if (!data?.result?.location || !data?.result?.ad_info) return null;
        const { location, ad_info: ad, ip: rawIp } = data.result;
        const dist = getDistance(BLOGGER_LNG, BLOGGER_LAT, location.lng, location.lat);
        let pos = ad.nation || "未知";
        const ip = rawIp || "未知";
        let posdesc;

        if (ad.nation === "中国") {
            pos = [ad.province, ad.city, ad.district].filter(Boolean).join(" ");
            const cityMap = CITY_DESC[ad.province];
            if (cityMap) {
                posdesc = cityMap[ad.city] || cityMap._default;
            } else {
                posdesc = PROVINCE_DESC[ad.province] || "带我去你的城市逛逛吧！";
            }
        } else {
            posdesc = NATION_DESC[ad.nation] || "带我去你的国家逛逛吧";
        }

        return {
            dist: escapeHtml(dist),
            pos: escapeHtml(pos),
            ip: escapeHtml(ip),
            posdesc: escapeHtml(posdesc)
        };
    }

    function getTimeGreeting(hour) {
        if (hour >= 5 && hour < 11) return "<span>🌤️ 早上好，一日之计在于晨</span>";
        if (hour >= 11 && hour < 13) return "<span>☀️ 中午好，记得午休喔~</span>";
        if (hour >= 13 && hour < 17) return "<span>🕞 下午好，饮茶先啦！</span>";
        if (hour >= 17 && hour < 19) return "<span>🚶‍♂️ 即将下班，记得按时吃饭~</span>";
        if (hour >= 19 && hour < 24) return "<span>🌙 晚上好，夜生活嗨起来！</span>";
        return "夜深了，早点休息，少熬夜";
    }

    function showWelcome() {
        const el = document.getElementById("welcome-info");
        if (!el) return;
        if (!cachedMeta && ipLocation) {
            cachedMeta = computeStaticMeta(ipLocation);
        }
        if (!cachedMeta) return;

        const hour = new Date().getHours();
        const renderKey = `${cachedMeta.ip}_${hour}`;
        if (el.dataset.welcomeKey === renderKey) return;

        const timeChange = getTimeGreeting(hour);
        const html = `欢迎来自 <b><span style="color: var(--kouseki-ip-color);font-size: var(--kouseki-gl-size)">${cachedMeta.pos}</span></b> 的小友💖<br>${cachedMeta.posdesc}🍂<br>当前位置距博主约 <b><span style="color: var(--kouseki-ip-color)">${cachedMeta.dist}</span></b> 公里！<br>您的IP地址为：<b><span>${cachedMeta.ip}</span></b><br>${timeChange} <br>`;

        window.requestAnimationFrame(() => {
            const target = document.getElementById("welcome-info");
            if (!target) return;
            target.innerHTML = html;
            target.dataset.welcomeKey = renderKey;
        });
    }

    function loadIpLocation() {
        idleHandle = 0;
        if (requestInFlight || ipLocation || !document.getElementById("welcome-info")) return;

        const stored = readStoredLocation();
        if (stored) {
            ipLocation = stored;
            cachedMeta = computeStaticMeta(stored);
            showWelcome();
            return;
        }

        requestInFlight = true;
        const callbackName = `__noahIpLocation_${Date.now()}`;
        const script = document.createElement("script");
        let timeoutId = 0;

        const cleanup = () => {
            if (timeoutId) {
                window.clearTimeout(timeoutId);
                timeoutId = 0;
            }
            requestInFlight = false;
            delete window[callbackName];
            script.remove();
        };

        window[callbackName] = response => {
            cleanup();
            if (response?.result?.location && response?.result?.ad_info) {
                ipLocation = response;
                cachedMeta = computeStaticMeta(response);
                writeStoredLocation(response);
                showWelcome();
            }
        };

        script.src = `https://apis.map.qq.com/ws/location/v1/ip?key=KZCBZ-W77WT-2BQXI-LLGEZ-REID6-SVBUT&output=jsonp&callback=${callbackName}`;
        script.async = true;
        script.onerror = cleanup;
        document.head.appendChild(script);
        timeoutId = window.setTimeout(cleanup, 6000);
    }

    function cancelScheduledWelcome() {
        if (!idleHandle) return;
        if (idleIsCallback && "cancelIdleCallback" in window) {
            window.cancelIdleCallback(idleHandle);
        } else {
            window.clearTimeout(idleHandle);
        }
        idleHandle = 0;
    }

    function scheduleWelcome() {
        if (!document.getElementById("welcome-info")) return;
        if (!ipLocation) {
            const stored = readStoredLocation();
            if (stored) {
                ipLocation = stored;
                cachedMeta = computeStaticMeta(stored);
            }
        }
        if (ipLocation) {
            showWelcome();
            return;
        }
        cancelScheduledWelcome();
        if ("requestIdleCallback" in window) {
            idleIsCallback = true;
            idleHandle = window.requestIdleCallback(loadIpLocation, { timeout: 2500 });
        } else {
            idleIsCallback = false;
            idleHandle = window.setTimeout(loadIpLocation, 1200);
        }
    }

    window.loadIpLocation = loadIpLocation;
    window.showWelcome = showWelcome;

    document.addEventListener("pjax:send", cancelScheduledWelcome);
    document.addEventListener("pjax:complete", scheduleWelcome);
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", scheduleWelcome, { once: true });
    } else {
        scheduleWelcome();
    }
})();

/**
 * Noah's Blog — Instant ~0ms Navigation, Speculation Rules & Core Web Vitals Booster
 * 100% 本地自包含脚本（零外部 CDN 依赖），完整兼容 Anzhiyu 主题与 PJAX 生命周期。
 */
(() => {
  if (window.__noahPerfBoostInitialized) return;
  window.__noahPerfBoostInitialized = true;

  const MAX_CACHE_ENTRIES = 32;
  const FRESH_TTL_MS = 60 * 1000;
  const MAX_TTL_MS = 5 * 60 * 1000;
  const MAX_IDLE_CONCURRENCY = 2;
  const MAX_VIEWPORT_PREFETCH_PER_VIEW = 8;
  const HOVER_DELAY_MS = 35;

  const STATIC_EXT_RE = /\.(?:avif|bmp|css|csv|eot|flac|gif|gz|ico|jfif|jpeg|jpg|js|json|m4a|map|mov|mp3|mp4|ogg|otf|pdf|png|rar|svg|tar|ttf|txt|wav|webm|webmanifest|webp|woff2?|xml|zip)$/i;
  const PJAX_ONCLICK_RE = /pjax\.loadUrl\(\s*(['"])([^'"]+)\1\s*\)/;
  const CSS_BG_URL_RE = /url\(\s*['"]?([^'")]+)['"]?\s*\)/i;
  const LOCAL_SWIPER_JS = "/assets/scripts/a2dc22126849-swiper.min.js";

  /** @type {Map<string, { html: string, responseURL: string, ts: number }>} */
  const htmlCache = new Map();
  /** @type {Map<string, Promise<{ html: string, responseURL: string } | null>>} */
  const inflight = new Map();
  /** @type {string[]} */
  const idleQueue = [];
  let activeIdleCount = 0;
  let hoverTimer = 0;
  let viewportObserver = null;
  let dynamicImgObserver = null;
  let swiperLoadingPromise = null;

  function canPrefetch(isHighPriority = false) {
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (conn) {
      if (conn.saveData) return false;
      const eff = String(conn.effectiveType || "").toLowerCase();
      if (eff === "slow-2g" || eff === "2g") return false;
      if (!isHighPriority && eff === "3g") return false;
    }
    return true;
  }

  function scheduleIdle(fn, timeout = 1200) {
    if ("requestIdleCallback" in window) {
      return window.requestIdleCallback(fn, { timeout });
    }
    return window.setTimeout(fn, 180);
  }

  function normalizeInternalUrl(rawHref) {
    if (!rawHref || typeof rawHref !== "string") return null;
    const trimmed = rawHref.trim();
    if (
      !trimmed ||
      trimmed[0] === "#" ||
      trimmed.startsWith("javascript:") ||
      trimmed.startsWith("mailto:") ||
      trimmed.startsWith("tel:") ||
      trimmed.startsWith("data:")
    ) {
      return null;
    }

    let parsed;
    try {
      parsed = new URL(trimmed, window.location.href);
    } catch {
      return null;
    }

    if (parsed.origin !== window.location.origin) return null;

    const pathname = parsed.pathname;
    if (
      pathname.startsWith("/api/") ||
      pathname.startsWith("/assets/") ||
      pathname.startsWith("/plugins/") ||
      pathname.startsWith("/cdn-cgi/") ||
      pathname === "/404.html" ||
      STATIC_EXT_RE.test(pathname)
    ) {
      return null;
    }

    parsed.hash = "";
    return parsed.href;
  }

  function isCurrentPageKey(cacheKey) {
    return cacheKey === normalizeInternalUrl(window.location.href);
  }

  function isPjaxCompatibleHtml(html) {
    return (
      typeof html === "string" &&
      html.length > 256 &&
      html.includes('id="body-wrap"') &&
      html.includes('id="config-diff"')
    );
  }

  function putCache(key, entry) {
    if (!key) return;
    if (htmlCache.has(key)) {
      htmlCache.delete(key);
    } else {
      while (htmlCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = htmlCache.keys().next().value;
        if (oldestKey === undefined) break;
        htmlCache.delete(oldestKey);
      }
    }
    htmlCache.set(key, entry);
  }

  function getCache(key) {
    const entry = htmlCache.get(key);
    if (!entry) return null;
    const age = Date.now() - entry.ts;
    if (age > MAX_TTL_MS) {
      htmlCache.delete(key);
      return null;
    }
    // 刷新 LRU 顺序
    htmlCache.delete(key);
    htmlCache.set(key, entry);
    return { entry, isStale: age > FRESH_TTL_MS };
  }

  function doFetchHtml(cacheKey, priority) {
    if (inflight.has(cacheKey)) return inflight.get(cacheKey);

    const fetchOpts = {
      method: "GET",
      credentials: "same-origin",
      headers: {
        Accept: "text/html,application/xhtml+xml",
        "X-Noah-Prefetch": "1",
      },
    };
    if (priority === "low") {
      fetchOpts.priority = "low";
    } else if (priority === "high") {
      fetchOpts.priority = "high";
    }

    const p = window
      .fetch(cacheKey, fetchOpts)
      .then(async res => {
        if (!res.ok) return null;
        const ct = (res.headers.get("content-type") || "").toLowerCase();
        if (ct && !ct.includes("text/html")) return null;
        const html = await res.text();
        if (!isPjaxCompatibleHtml(html)) return null;

        const responseURL = res.url || cacheKey;
        const entry = { html, responseURL, ts: Date.now() };
        putCache(cacheKey, entry);
        const finalKey = normalizeInternalUrl(responseURL);
        if (finalKey && finalKey !== cacheKey) {
          putCache(finalKey, entry);
        }
        return { html, responseURL };
      })
      .catch(() => null)
      .finally(() => {
        inflight.delete(cacheKey);
      });

    inflight.set(cacheKey, p);
    return p;
  }

  function pumpIdleQueue() {
    while (activeIdleCount < MAX_IDLE_CONCURRENCY && idleQueue.length > 0) {
      const nextKey = idleQueue.shift();
      if (!nextKey || inflight.has(nextKey)) continue;
      const hit = getCache(nextKey);
      if (hit && !hit.isStale) continue;

      activeIdleCount++;
      doFetchHtml(nextKey, "low").finally(() => {
        activeIdleCount = Math.max(0, activeIdleCount - 1);
        pumpIdleQueue();
      });
    }
  }

  function prefetchUrl(rawHref, priority = "low", forceRevalidate = false) {
    const cacheKey = normalizeInternalUrl(rawHref);
    if (!cacheKey) return null;
    if (!forceRevalidate && isCurrentPageKey(cacheKey) && htmlCache.has(cacheKey)) return null;
    if (!canPrefetch(priority === "high")) return null;

    if (!forceRevalidate) {
      const hit = getCache(cacheKey);
      if (hit && !hit.isStale) return Promise.resolve(hit.entry);
    }

    if (priority === "high") {
      return doFetchHtml(cacheKey, "high");
    }

    if (!idleQueue.includes(cacheKey) && !inflight.has(cacheKey)) {
      if (idleQueue.length >= MAX_CACHE_ENTRIES) idleQueue.shift();
      idleQueue.push(cacheKey);
      pumpIdleQueue();
    }
    return null;
  }

  function extractTargetUrl(node) {
    if (!node || typeof node.closest !== "function") return null;
    const link = node.closest('a[href], [onclick*="pjax.loadUrl"]');
    if (!link) return null;

    if (link.tagName === "A") {
      if (link.target === "_blank" || link.hasAttribute("download")) return null;
      const rel = (link.getAttribute("rel") || "").toLowerCase();
      if (rel.includes("external") || rel.includes("nofollow")) return null;
      const href = link.getAttribute("href");
      if (href && !href.startsWith("javascript:")) return href;
    }

    const onclick = link.getAttribute("onclick") || "";
    const match = onclick.match(PJAX_ONCLICK_RE);
    return match ? match[2] : null;
  }

  /**
   * 1. Chromium Speculation Rules API（原生后台预取/预渲染同源页面，完整导航延迟趋近 0ms）
   */
  function injectSpeculationRules() {
    if (document.getElementById("noah-speculation-rules")) return;
    if (!canPrefetch(true)) return;
    if (!window.HTMLScriptElement || typeof HTMLScriptElement.supports !== "function") return;
    if (!HTMLScriptElement.supports("speculationrules")) return;

    const excludeRules = [
      { not: { href_matches: "/api/*" } },
      { not: { href_matches: "/assets/*" } },
      { not: { href_matches: "/plugins/*" } },
      { not: { href_matches: "/*.xml" } },
      { not: { href_matches: "/*.json" } },
      { not: { href_matches: "/*.txt" } },
      { not: { href_matches: "/*.webmanifest" } },
      { not: { href_matches: "/404.html" } },
      { not: { selector_matches: "[target=_blank], [download], [rel~=external], [rel~=nofollow], [data-no-prefetch]" } },
    ];

    const rules = {
      prefetch: [
        {
          source: "document",
          where: { and: [{ href_matches: "/*" }, ...excludeRules] },
          eagerness: "moderate",
        },
      ],
      prerender: [
        {
          source: "document",
          where: { and: [{ href_matches: "/*" }, ...excludeRules] },
          eagerness: "conservative",
        },
      ],
    };

    const script = document.createElement("script");
    script.id = "noah-speculation-rules";
    script.type = "speculationrules";
    script.textContent = JSON.stringify(rules);
    document.head.appendChild(script);
  }

  /**
   * 2. PJAX 零延迟内存加速通道（将 100~300ms XHR 网络往返降为 ~0.01ms 微任务内存命中）
   */
  function patchPjaxInstance() {
    const pjaxInstance = window.pjax;
    if (!pjaxInstance || typeof pjaxInstance.doRequest !== "function" || pjaxInstance.__noahFastPjaxPatched) {
      return;
    }

    const origDoRequest = pjaxInstance.doRequest;
    pjaxInstance.__noahFastPjaxPatched = true;

    pjaxInstance.doRequest = function fastPjaxDoRequest(locationHref, options, callback) {
      const opts = options || {};
      const reqOpts = opts.requestOptions || {};
      const method = String(reqOpts.requestMethod || "GET").toUpperCase();
      const hasPayload = Boolean((reqOpts.requestParams && reqOpts.requestParams.length) || reqOpts.formData);
      const cacheKey = !opts.cacheBust && method === "GET" && !hasPayload ? normalizeInternalUrl(locationHref) : null;

      if (!cacheKey) {
        return origDoRequest.call(this, locationHref, options, callback);
      }

      // 离开当前落地页前，后台缓存当前页干净服务端 HTML，使浏览器后退同样 0ms 瞬开
      const currentKey = normalizeInternalUrl(window.location.href);
      if (currentKey && currentKey !== cacheKey && !htmlCache.has(currentKey)) {
        prefetchUrl(currentKey, "low");
      }

      // (A) 命中内存缓存：~0.01ms 微任务直接交付，若超过新鲜窗口则后台静默 SWR 更新
      const hit = getCache(cacheKey);
      if (hit) {
        if (hit.isStale) {
          prefetchUrl(cacheKey, "low", true);
        }
        const syntheticReq = {
          readyState: 1,
          status: 200,
          responseText: "",
          responseURL: hit.entry.responseURL || cacheKey,
          aborted: false,
          onreadystatechange: null,
          getResponseHeader() {
            return null;
          },
          abort() {
            this.aborted = true;
            this.readyState = 0;
          },
        };
        queueMicrotask(() => {
          if (syntheticReq.aborted) return;
          syntheticReq.readyState = 4;
          syntheticReq.responseText = hit.entry.html;
          callback(hit.entry.html, syntheticReq, locationHref, options);
        });
        return syntheticReq;
      }

      // (B) 命中正在进行中的悬停预取 Promise：直接复用在途请求，消除重复请求与等待浪费
      const pending = inflight.get(cacheKey);
      if (pending) {
        const piggybackReq = {
          readyState: 1,
          status: 0,
          responseText: "",
          responseURL: cacheKey,
          aborted: false,
          fallbackReq: null,
          onreadystatechange: null,
          getResponseHeader(name) {
            return this.fallbackReq ? this.fallbackReq.getResponseHeader(name) : null;
          },
          abort() {
            this.aborted = true;
            this.readyState = 0;
            if (this.fallbackReq && this.fallbackReq.readyState < 4) {
              this.fallbackReq.abort();
            }
          },
        };
        pending.then(result => {
          if (piggybackReq.aborted) return;
          if (result && isPjaxCompatibleHtml(result.html)) {
            piggybackReq.readyState = 4;
            piggybackReq.status = 200;
            piggybackReq.responseText = result.html;
            piggybackReq.responseURL = result.responseURL || cacheKey;
            callback(result.html, piggybackReq, locationHref, options);
          } else {
            piggybackReq.fallbackReq = origDoRequest.call(this, locationHref, options, callback);
          }
        });
        return piggybackReq;
      }

      // (C) 未预取时走原生 XHR，并将成功响应写入 LRU 缓存供前进/后退复用
      return origDoRequest.call(this, locationHref, options, (responseText, request, loc, cbOpts) => {
        if (request && request.status === 200 && isPjaxCompatibleHtml(responseText)) {
          const responseURL = request.responseURL || cacheKey;
          const entry = { html: responseText, responseURL, ts: Date.now() };
          putCache(cacheKey, entry);
          const finalKey = normalizeInternalUrl(responseURL);
          if (finalKey && finalKey !== cacheKey) {
            putCache(finalKey, entry);
          }
        }
        callback(responseText, request, loc, cbOpts);
      });
    };
  }

  /**
   * 3. 悬停 / 触控 / 焦点 + 视口空闲预取（同时支持 <a href> 与 onclick="pjax.loadUrl(...)" 卡片）
   */
  function setupInteractionPrefetch() {
    document.addEventListener(
      "mouseover",
      e => {
        const raw = extractTargetUrl(e.target);
        if (!raw) return;
        window.clearTimeout(hoverTimer);
        hoverTimer = window.setTimeout(() => {
          prefetchUrl(raw, "high");
        }, HOVER_DELAY_MS);
      },
      { passive: true }
    );

    const immediateHandler = e => {
      const raw = extractTargetUrl(e.target);
      if (raw) prefetchUrl(raw, "high");
    };

    document.addEventListener("pointerdown", immediateHandler, { passive: true });
    document.addEventListener("touchstart", immediateHandler, { passive: true });
    document.addEventListener("focusin", immediateHandler, { passive: true });
  }

  function observeViewportLinks() {
    if (viewportObserver) {
      viewportObserver.disconnect();
      viewportObserver = null;
    }
    if (!("IntersectionObserver" in window) || !canPrefetch(false)) return;

    let queuedThisView = 0;
    viewportObserver = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          viewportObserver.unobserve(entry.target);
          if (queuedThisView >= MAX_VIEWPORT_PREFETCH_PER_VIEW) {
            viewportObserver.disconnect();
            return;
          }
          const raw = extractTargetUrl(entry.target);
          const key = normalizeInternalUrl(raw);
          if (key && !isCurrentPageKey(key) && !htmlCache.has(key)) {
            queuedThisView++;
            prefetchUrl(key, "low");
          }
        }
      },
      { rootMargin: "160px 0px" }
    );

    const candidates = document.querySelectorAll(
      '#recent-posts a.article-title, .topGroup .recent-post-item, #album .card-album .card, nav.pagination-post a, #menus a.site-page[href^="/"]'
    );
    candidates.forEach(el => viewportObserver.observe(el));
  }

  /**
   * 4. 首屏 LCP 图像优先级提升 & 离屏图片异步解码/懒加载升级
   */
  function extractLocalBgUrl(el) {
    if (!el) return null;
    const inlineStyle = el.getAttribute("style") || "";
    const match = inlineStyle.match(CSS_BG_URL_RE);
    if (!match || !match[1]) return null;
    const url = match[1].trim();
    return url.startsWith("/") && !url.startsWith("//") ? url : null;
  }

  function optimizeImages() {
    const vh = window.innerHeight || document.documentElement.clientHeight || 800;

    // 预加载首屏头图背景（复用单个 <link id="noah-lcp-preload"> 避免 PJAX 节点累积）
    const heroBgUrl =
      extractLocalBgUrl(document.getElementById("page-header")) ||
      extractLocalBgUrl(document.querySelector("#single_top .author-content-item.single")) ||
      extractLocalBgUrl(document.querySelector(".author-content-item.single"));

    if (heroBgUrl) {
      let preloadLink = document.getElementById("noah-lcp-preload");
      if (!preloadLink) {
        preloadLink = document.createElement("link");
        preloadLink.id = "noah-lcp-preload";
        preloadLink.rel = "preload";
        preloadLink.as = "image";
        preloadLink.setAttribute("fetchpriority", "high");
        document.head.appendChild(preloadLink);
      }
      if (preloadLink.getAttribute("href") !== heroBgUrl) {
        preloadLink.setAttribute("href", heroBgUrl);
      }
    }

    // 标记首屏第一张可见主封面图为高优先级 LCP，其余离屏图片升级为 decoding="async" + loading="lazy"
    let lcpPromoted = Boolean(heroBgUrl);
    const images = document.querySelectorAll("img");
    for (const img of images) {
      const inHiddenChrome = Boolean(img.closest("#sidebar, #console, #footer, .reward-main"));
      const inFjGallery = Boolean(img.closest(".fj-gallery"));

      if (!lcpPromoted && !inHiddenChrome && (img.classList.contains("post_bg") || img.closest("#post-info, #article-container"))) {
        const rect = img.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < vh * 0.9) {
          img.setAttribute("fetchpriority", "high");
          img.setAttribute("decoding", "sync");
          if (img.getAttribute("loading") === "lazy") {
            img.removeAttribute("loading");
          }
          lcpPromoted = true;
          continue;
        }
      }

      if (!img.hasAttribute("decoding")) {
        img.setAttribute("decoding", "async");
      }

      // 对未使用 vanilla-lazyload (data-lazy-src) 且不在 fjGallery 动态测量批次内的离屏图片启用原生懒加载
      if (!inFjGallery && !img.hasAttribute("data-lazy-src") && !img.hasAttribute("loading")) {
        if (inHiddenChrome) {
          img.setAttribute("loading", "lazy");
        } else {
          const rect = img.getBoundingClientRect();
          if (rect.top >= vh * 1.1) {
            img.setAttribute("loading", "lazy");
          }
        }
      }
    }

    // 监听相册瀑布流 / 评论区 / 朋友圈动态插入的 <img>，自动赋予异步解码避免滚动主线程卡顿
    if (dynamicImgObserver) {
      dynamicImgObserver.disconnect();
      dynamicImgObserver = null;
    }
    const dynamicRoots = document.querySelectorAll(".fj-gallery, #waline-wrap, #friends-circle-container");
    if (dynamicRoots.length > 0 && "MutationObserver" in window) {
      dynamicImgObserver = new MutationObserver(mutations => {
        for (const m of mutations) {
          for (const node of m.addedNodes) {
            if (!node || node.nodeType !== 1) continue;
            if (node.tagName === "IMG") {
              if (!node.hasAttribute("decoding")) node.setAttribute("decoding", "async");
            } else if (typeof node.querySelectorAll === "function") {
              node.querySelectorAll("img:not([decoding])").forEach(childImg => {
                childImg.setAttribute("decoding", "async");
              });
            }
          }
        }
      });
      dynamicRoots.forEach(root => dynamicImgObserver.observe(root, { childList: true, subtree: true }));
    }
  }

  /**
   * 5. 按需异步补充那年今日侧栏 Swiper（替代原先每页同步阻塞 + PJAX 重复执行的 151KB swiper-bundle）
   */
  function initHistorySwiperIfReady() {
    const container = document.getElementById("history-container");
    const wrapper = document.getElementById("history_container_wrapper");
    if (!container || !wrapper || typeof window.Swiper !== "function") return;
    if (container.swiper || container.classList.contains("swiper-container-initialized")) return;
    const slideCount = wrapper.querySelectorAll(".swiper-slide").length;
    if (slideCount === 0) return;

    const instance = new window.Swiper(".history_swiper-container", {
      passiveListeners: true,
      spaceBetween: 30,
      effect: "coverflow",
      coverflowEffect: { rotate: 30, slideShadows: false },
      loop: slideCount > 1,
      direction: "vertical",
      autoplay: { disableOnInteraction: true, delay: 5000 },
      mousewheel: false,
    });
    if (instance && instance.autoplay) {
      container.onmouseenter = () => instance.autoplay.stop();
      container.onmouseleave = () => instance.autoplay.start();
    }
  }

  function ensureHistorySwiper() {
    if (!document.getElementById("history-container")) return;
    if (typeof window.Swiper === "function") {
      initHistorySwiperIfReady();
      return;
    }
    if (!swiperLoadingPromise) {
      const loader =
        typeof window.getScript === "function"
          ? window.getScript(LOCAL_SWIPER_JS)
          : new Promise((resolve, reject) => {
              const s = document.createElement("script");
              s.src = LOCAL_SWIPER_JS;
              s.async = true;
              s.onload = () => resolve();
              s.onerror = reject;
              document.head.appendChild(s);
            });
      swiperLoadingPromise = loader.catch(() => {
        swiperLoadingPromise = null;
      });
    }
    swiperLoadingPromise.then(() => {
      initHistorySwiperIfReady();
    });
  }

  /**
   * 6. 后台标签页无限动画挂起控制
   */
  function syncTabVisibility() {
    document.documentElement.classList.toggle("perf-tab-hidden", document.hidden);
  }

  function onPageReady() {
    patchPjaxInstance();
    optimizeImages();
    ensureHistorySwiper();
    scheduleIdle(() => {
      injectSpeculationRules();
      observeViewportLinks();
    });
  }

  function onPjaxSend() {
    window.clearTimeout(hoverTimer);
    idleQueue.length = 0;
    if (viewportObserver) {
      viewportObserver.disconnect();
      viewportObserver = null;
    }
    if (dynamicImgObserver) {
      dynamicImgObserver.disconnect();
      dynamicImgObserver = null;
    }
  }

  setupInteractionPrefetch();
  syncTabVisibility();
  document.addEventListener("visibilitychange", syncTabVisibility, { passive: true });
  document.addEventListener("pjax:send", onPjaxSend);
  document.addEventListener("pjax:complete", onPageReady);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", onPageReady, { once: true });
  } else {
    onPageReady();
  }
  window.addEventListener("load", patchPjaxInstance, { once: true });
})();

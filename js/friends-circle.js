(() => {
  "use strict";

  if (window.friendsCircle) {
    window.friendsCircle.init();
    return;
  }

  const isLocalHost = ["localhost", "127.0.0.1"].includes(window.location.hostname);
  const FRIENDS_DATA_PATHS = isLocalHost
    ? [...new Set([
      "/api/friends-circle",
      "http://localhost:8788/api/friends-circle",
      "https://blog.noah0932.top/api/friends-circle",
    ])]
    : [...new Set([
      "/api/friends-circle",
      "https://blog.noah0932.top/api/friends-circle",
    ])];
  const FALLBACK_AVATAR = "/assets/images/181f27c2864d-bitbug_favicon.ico";
  const FRESH_TTL = 5 * 60 * 1000;
  const SWR_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
  const STORAGE_KEY = "noah-friends-circle-cache-v2";
  const LEGACY_STORAGE_KEY = "noah-friends-circle-cache-v1";
  const MAX_SUMMARY_LENGTH = 500;
  const MAX_DATE_CACHE = 128;

  const ALLOWED_SUMMARY_TAGS = new Set([
    "A", "B", "BLOCKQUOTE", "BR", "CODE", "EM", "H1", "H2", "H3", "H4",
    "I", "LI", "OL", "P", "PRE", "STRONG", "UL",
  ]);
  const BLOCKED_SUMMARY_TAGS = new Set([
    "AUDIO", "BUTTON", "EMBED", "FORM", "IFRAME", "INPUT", "OBJECT", "SCRIPT",
    "SOURCE", "STYLE", "TEXTAREA", "VIDEO",
  ]);

  let activeRequest = null;
  let requestVersion = 0;
  let cachedPosts = null;
  let cachedAt = 0;
  let cachedEtag = "";
  let cachedFingerprint = "";
  let cachedTemplateFragment = null;
  let sharedDomParser = null;

  const dateFormatCache = new Map();
  const containersWithAvatarHandler = typeof WeakSet === "function" ? new WeakSet() : null;

  const getDomParser = () => {
    if (!sharedDomParser) sharedDomParser = new DOMParser();
    return sharedDomParser;
  };

  const computePostsFingerprint = posts => {
    let h = 2166136261;
    for (let i = 0; i < posts.length; i++) {
      const post = posts[i];
      const key = `${post.link}|${post.pubDate || ""}|${post.title}`;
      for (let j = 0; j < key.length; j++) {
        h ^= key.charCodeAt(j);
        h = Math.imul(h, 16777619);
      }
    }
    return `${posts.length}:${(h >>> 0).toString(16)}`;
  };

  const parseStoredPayload = raw => {
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.posts) || !parsed.cachedAt) return null;
    if (Date.now() - parsed.cachedAt >= SWR_MAX_AGE) return null;
    return parsed;
  };

  const readStoredPosts = () => {
    const storages = [];
    try {
      if (window.localStorage) storages.push(window.localStorage);
    } catch {
      // Storage blocked
    }
    try {
      if (window.sessionStorage) storages.push(window.sessionStorage);
    } catch {
      // Storage blocked
    }

    for (let i = 0; i < storages.length; i++) {
      const storage = storages[i];
      try {
        const current = parseStoredPayload(storage.getItem(STORAGE_KEY));
        if (current) {
          cachedPosts = current.posts;
          cachedAt = current.cachedAt;
          cachedEtag = typeof current.etag === "string" ? current.etag : "";
          cachedFingerprint = typeof current.fingerprint === "string" && current.fingerprint
            ? current.fingerprint
            : computePostsFingerprint(current.posts);
          return;
        }
        const legacy = parseStoredPayload(storage.getItem(LEGACY_STORAGE_KEY));
        if (legacy) {
          cachedPosts = legacy.posts;
          cachedAt = legacy.cachedAt;
          cachedEtag = "";
          cachedFingerprint = computePostsFingerprint(legacy.posts);
          return;
        }
      } catch {
        // Ignore malformed cache entries
      }
    }
  };

  const storePosts = (posts, etag, fingerprint) => {
    const payload = JSON.stringify({
      posts,
      cachedAt,
      etag: etag || "",
      fingerprint: fingerprint || "",
    });
    try {
      if (window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, payload);
        return;
      }
    } catch {
      // Quota full or localStorage disabled; fall back to sessionStorage
    }
    try {
      if (window.sessionStorage) {
        window.sessionStorage.setItem(STORAGE_KEY, payload);
      }
    } catch {
      // Continue with memory cache only
    }
  };

  const clearStoredPosts = () => {
    try {
      window.localStorage?.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    try {
      window.sessionStorage?.removeItem(STORAGE_KEY);
      window.sessionStorage?.removeItem(LEGACY_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const createElement = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };

  const formatDate = value => {
    if (!value) return "日期未知";
    const cached = dateFormatCache.get(value);
    if (cached !== undefined) return cached;

    const date = new Date(value);
    const formatted = Number.isNaN(date.getTime())
      ? "日期未知"
      : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

    if (dateFormatCache.size >= MAX_DATE_CACHE) {
      const oldest = dateFormatCache.keys().next().value;
      if (oldest !== undefined) dateFormatCache.delete(oldest);
    }
    dateFormatCache.set(value, formatted);
    return formatted;
  };

  const createLoading = () => {
    const loading = createElement("div", "friends-circle-loading");
    loading.append(
      createElement("p", "", "正在加载朋友圈..."),
      createElement("div", "loading-spinner")
    );
    return loading;
  };

  const createMessage = (message, isError = false) => {
    const wrapper = createElement("div", isError ? "friends-circle-error" : "friends-circle-empty");
    wrapper.appendChild(createElement("p", "", message));
    if (isError) {
      const retry = createElement("button", "friends-circle-retry", "重新加载");
      retry.type = "button";
      retry.addEventListener("click", () => {
        cachedPosts = null;
        cachedAt = 0;
        cachedEtag = "";
        cachedFingerprint = "";
        cachedTemplateFragment = null;
        clearStoredPosts();
        const container = findContainer();
        if (container) delete container.dataset.friendsCircleReady;
        init();
      });
      wrapper.appendChild(retry);
    }
    return wrapper;
  };

  const normalizeHttpUrl = (value, baseUrl) => {
    if (!value) return "";
    try {
      const url = new URL(value, baseUrl);
      return url.protocol === "http:" || url.protocol === "https:" ? url.href : "";
    } catch {
      return "";
    }
  };

  const isSameOriginPath = path => {
    try {
      const origin = window.location.origin || `${window.location.protocol}//${window.location.host}`;
      return new URL(path, origin).origin === origin;
    } catch {
      return path.startsWith("/");
    }
  };

  const createSafeImage = (source, baseUrl) => {
    const src = normalizeHttpUrl(source.getAttribute("src"), baseUrl);
    if (!src) return null;
    const image = document.createElement("img");
    image.src = src;
    image.alt = source.getAttribute("alt") || "文章配图";
    image.loading = "lazy";
    image.decoding = "async";
    image.referrerPolicy = "no-referrer";
    return image;
  };

  const sanitizeSummaryHtml = (html, baseUrl) => {
    const fragment = document.createDocumentFragment();
    if (!html) return fragment;

    // Fast path: plain text summary without any HTML tags skips DOMParser entirely
    if (html.indexOf("<") === -1) {
      const trimmed = html.slice(0, MAX_SUMMARY_LENGTH);
      if (trimmed) fragment.appendChild(document.createTextNode(trimmed));
      return fragment;
    }

    const parsed = getDomParser().parseFromString(html, "text/html");
    const firstImage = parsed.body.querySelector("img[src]");
    const safeImage = firstImage ? createSafeImage(firstImage, baseUrl) : null;
    if (safeImage) fragment.appendChild(safeImage);

    let remainingLength = MAX_SUMMARY_LENGTH;
    const appendNode = (source, parent) => {
      if (remainingLength <= 0) return;
      if (source.nodeType === Node.TEXT_NODE) {
        const text = source.textContent || "";
        if (!text) return;
        const chunk = text.length > remainingLength ? text.slice(0, remainingLength) : text;
        remainingLength -= chunk.length;
        parent.appendChild(document.createTextNode(chunk));
        return;
      }
      if (source.nodeType !== Node.ELEMENT_NODE) return;

      const tagName = source.tagName.toUpperCase();
      if (BLOCKED_SUMMARY_TAGS.has(tagName) || tagName === "IMG") return;

      let target = parent;
      if (ALLOWED_SUMMARY_TAGS.has(tagName)) {
        const element = document.createElement(tagName.toLowerCase());
        if (tagName === "A") {
          const href = normalizeHttpUrl(source.getAttribute("href"), baseUrl);
          if (href) {
            element.href = href;
            element.target = "_blank";
            element.rel = "noopener noreferrer nofollow";
          }
        }
        parent.appendChild(element);
        target = element;
      }

      const children = source.childNodes;
      for (let i = 0, len = children.length; i < len && remainingLength > 0; i++) {
        appendNode(children[i], target);
      }
    };

    const rootChildren = parsed.body.childNodes;
    for (let i = 0, len = rootChildren.length; i < len && remainingLength > 0; i++) {
      appendNode(rootChildren[i], fragment);
    }
    return fragment;
  };

  const createPostSummary = post => {
    const summary = createElement("div", "post-summary");
    if (post.summaryHtml) summary.appendChild(sanitizeSummaryHtml(post.summaryHtml, post.link));
    if (!summary.hasChildNodes()) summary.textContent = post.summary || "暂无摘要";
    return summary;
  };

  const createPostCard = post => {
    const card = createElement("article", "friend-post-card");
    if (card.style) {
      card.style.contentVisibility = "auto";
      card.style.containIntrinsicSize = "auto 240px";
    }

    const author = createElement("div", "author-info");
    const avatar = createElement("img", "author-avatar");
    avatar.src = post.avatar || FALLBACK_AVATAR;
    avatar.alt = `${post.author || "友链作者"}的头像`;
    avatar.loading = "lazy";
    avatar.decoding = "async";
    author.append(avatar, createElement("span", "author-name", post.author || "未知作者"));

    const content = createElement("div", "post-content");
    const title = createElement("a", "post-title", post.title);
    title.href = post.link;
    title.target = "_blank";
    title.rel = "noopener noreferrer";
    content.append(title, createPostSummary(post));

    const meta = createElement("div", "post-meta");
    meta.appendChild(createElement("span", "post-date", formatDate(post.pubDate)));
    card.append(author, content, meta);
    return card;
  };

  const attachAvatarFallback = container => {
    if (containersWithAvatarHandler) {
      if (containersWithAvatarHandler.has(container)) return;
      containersWithAvatarHandler.add(container);
    }
    container.addEventListener("error", event => {
      const target = event?.target;
      if (!target || target.tagName !== "IMG" || !target.classList?.contains("author-avatar")) return;
      if (typeof target.src === "string" && target.src.endsWith(FALLBACK_AVATAR)) return;
      target.src = FALLBACK_AVATAR;
    }, true);
  };

  const buildCardsFragment = posts => {
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < posts.length; i++) {
      fragment.appendChild(createPostCard(posts[i]));
    }
    return fragment;
  };

  const renderPosts = (container, posts, fingerprint = "") => {
    attachAvatarFallback(container);
    if (posts.length === 0) {
      container.replaceChildren(createMessage("未能加载到朋友们的动态。"));
    } else if (
      fingerprint &&
      fingerprint === cachedFingerprint &&
      cachedTemplateFragment &&
      typeof cachedTemplateFragment.cloneNode === "function"
    ) {
      container.replaceChildren(cachedTemplateFragment.cloneNode(true));
    } else {
      const fragment = buildCardsFragment(posts);
      if (fingerprint && typeof fragment.cloneNode === "function") {
        cachedTemplateFragment = fragment.cloneNode(true);
      } else {
        cachedTemplateFragment = null;
      }
      container.replaceChildren(fragment);
    }
    container.dataset.friendsCircleReady = "true";
    if (fingerprint) container.dataset.friendsCircleFingerprint = fingerprint;
  };

  const loadPosts = async (signal, knownEtag = "") => {
    let lastError = null;
    for (let i = 0; i < FRIENDS_DATA_PATHS.length; i++) {
      const path = FRIENDS_DATA_PATHS[i];
      try {
        const useConditional = Boolean(knownEtag && isSameOriginPath(path));
        const options = useConditional
          ? { signal, cache: "no-cache", headers: { "If-None-Match": knownEtag } }
          : { signal, cache: "default" };
        const response = await fetch(path, options);
        if (response.status === 304 && cachedPosts) {
          return {
            notModified: true,
            etag: response.headers.get("etag") || knownEtag,
            posts: cachedPosts,
          };
        }
        if (!response.ok) {
          lastError = new Error(`加载朋友圈数据失败：HTTP ${response.status}`);
          continue;
        }
        const rawPosts = await response.json();
        if (!Array.isArray(rawPosts)) throw new Error("朋友圈数据格式错误");
        const posts = rawPosts.filter(post => post && post.link && post.title);
        return {
          notModified: false,
          etag: response.headers.get("etag") || "",
          posts,
        };
      } catch (error) {
        if (error?.name === "AbortError") throw error;
        lastError = error;
      }
    }
    throw lastError || new Error("朋友圈接口不可用");
  };

  const findContainer = () => document.querySelector("#friends-circle-container, #fcircle-container");

  const abort = () => {
    requestVersion += 1;
    activeRequest?.abort();
    activeRequest = null;
  };

  const revalidateInBackground = async container => {
    if (activeRequest) return;
    const currentVersion = requestVersion;
    const controller = new AbortController();
    activeRequest = controller;

    try {
      const result = await loadPosts(controller.signal, cachedEtag);
      if (currentVersion !== requestVersion) return;

      cachedAt = Date.now();
      if (result.notModified) {
        if (result.etag) cachedEtag = result.etag;
        storePosts(cachedPosts, cachedEtag, cachedFingerprint);
        return;
      }

      const nextFingerprint = computePostsFingerprint(result.posts);
      const changed = nextFingerprint !== cachedFingerprint;
      cachedPosts = result.posts;
      cachedEtag = result.etag || "";
      if (changed) {
        cachedFingerprint = nextFingerprint;
        cachedTemplateFragment = null;
      }
      storePosts(cachedPosts, cachedEtag, cachedFingerprint);

      if (changed && findContainer() === container) {
        renderPosts(container, cachedPosts, cachedFingerprint);
      }
    } catch {
      // SWR background refresh failed: keep displaying the cached posts silently
    } finally {
      if (activeRequest === controller) activeRequest = null;
    }
  };

  const init = async () => {
    const container = findContainer();
    if (!container || container.dataset.friendsCircleReady === "true") return;

    if (!cachedPosts) readStoredPosts();

    if (cachedPosts) {
      if (!cachedFingerprint) cachedFingerprint = computePostsFingerprint(cachedPosts);
      renderPosts(container, cachedPosts, cachedFingerprint);
      if (Date.now() - cachedAt >= FRESH_TTL) {
        revalidateInBackground(container);
      }
      return;
    }

    abort();
    const currentVersion = requestVersion;
    const controller = new AbortController();
    activeRequest = controller;
    container.replaceChildren(createLoading());

    try {
      const result = await loadPosts(controller.signal, "");
      if (currentVersion !== requestVersion || findContainer() !== container) return;
      cachedPosts = result.posts;
      cachedAt = Date.now();
      cachedEtag = result.etag || "";
      cachedFingerprint = computePostsFingerprint(cachedPosts);
      cachedTemplateFragment = null;
      storePosts(cachedPosts, cachedEtag, cachedFingerprint);
      renderPosts(container, cachedPosts, cachedFingerprint);
    } catch (error) {
      if (error?.name === "AbortError" || currentVersion !== requestVersion) return;
      console.error("Error building friends circle:", error);
      container.replaceChildren(createMessage("加载朋友圈失败，请稍后重试。", true));
    } finally {
      if (activeRequest === controller) activeRequest = null;
    }
  };

  window.friendsCircle = { init, abort };
  document.addEventListener("pjax:send", abort);
  document.addEventListener("pjax:complete", init);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();

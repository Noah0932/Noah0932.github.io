(() => {
  const replay = document.querySelector('#issue-replay');
  if (!replay || replay.dataset.bound || !window.HTMLDialogElement?.prototype.showModal) return;
  replay.dataset.bound = 'true';

  function openBook() {
    if (document.getElementById('issue-reader')) return;
    const reader = document.createElement('dialog');
    const frame = document.createElement('iframe');
    reader.id = 'issue-reader';
    reader.setAttribute('aria-label', 'Noah 的 2026 年度手记');
    frame.title = '十二月刊序章，滚动翻页或按 Esc 阅读正文';
    frame.src = replay.href;
    const style = document.createElement('style');
    style.textContent = `
      html:has(#issue-reader[open]) { overflow: hidden; }
      #issue-reader { position: fixed; inset: 0; width: 100%; height: 100%; max-width: none; max-height: none;
        padding: 0; border: 0; margin: 0; background: #fff; overflow: hidden; }
      #issue-reader::backdrop { background: transparent; }
      #issue-reader iframe { display: block; width: 100%; height: 100%; border: 0; margin: 0; border-radius: 0; }`;
    reader.append(style, frame);

    // Leave the article usable if the frame is blocked, missing or fails to initialise.
    const events = new AbortController();
    const options = { signal: events.signal };
    const destroy = () => {
      events.abort();
      clearTimeout(timeout);
      reader.remove();
    };
    const timeout = setTimeout(destroy, 12000);
    document.addEventListener('pjax:send', destroy, options);
    reader.addEventListener('close', destroy, options);
    window.addEventListener('message', event => {
      if (event.source !== frame.contentWindow || event.origin !== location.origin) return;
      if (event.data === 'yearbook:ready' && !reader.open) {
        clearTimeout(timeout);
        reader.showModal();
        frame.focus({ preventScroll: true });
      }
      if (event.data === 'yearbook:read' && reader.open) {
        const close = () => reader.close();
        if (matchMedia('(prefers-reduced-motion: reduce)').matches || !reader.animate) return close();
        reader.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 360, fill: 'forwards' })
          .finished.then(close, close);
      }
    }, options);
    document.getElementById('body-wrap').append(reader);
  }

  replay.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openBook();
  });
  if (!location.hash && window.scrollY < 100) openBook();
})();

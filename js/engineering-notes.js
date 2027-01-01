// A separate custom element per article also handles PJAX navigation.
if (!customElements.get('noah-demo')) {
  customElements.define('noah-demo', class extends HTMLElement {
    connectedCallback() {
      if (this.bound) return;
      const buttons = [...this.querySelectorAll('button')];
      if (buttons.length !== 3) return;
      this.bound = true;
      for (const [index, button] of buttons.entries()) {
        button.addEventListener('click', () => this.select(index));
      }
      this.select(buttons.findIndex(b => b.getAttribute('aria-pressed') === 'true'));
    }

    select(step) {
      this.dataset.step = step;
      this.querySelectorAll('button').forEach((button, index) => {
        button.setAttribute('aria-pressed', String(index === step));
      });
      const result = this.querySelector('.demo-result');
      const title = result.querySelector('b');
      const detail = result.querySelector('p');
      const sample = result.querySelector('samp');
      if (this.dataset.kind === 'stream') {
        const bytes = new TextEncoder().encode('data: 你\n\n');
        const received = [7, 10, 11][step];
        this.querySelectorAll('.byte-strip span').forEach((el, i) => {
          el.classList.toggle('arrived', i < received);
          el.classList.toggle('partial', i === 6 && step === 0);
        });
        const text = new TextDecoder().decode(bytes.slice(0, received), {stream: true});
        title.textContent = '读到 ' + received + ' / ' + bytes.length + ' 字节';
        sample.textContent = text.replaceAll('\n', '↵');
        detail.textContent = [
          '「你」只到了第一个字节。解码器暂时保留 E4。',
          '汉字已经完整。第一个 ↵ 结束了这一行，还没有空行，暂不交付。',
          '第二个 ↵ 形成空行。收到一条完整的 SSE 事件，内容是「你」。'
        ][step];
      } else if (this.dataset.kind === 'assets') {
        const pkg = '/@fortawesome/fontawesome-free@6.4.0/css/all.min.css';
        const css = step ? '/assets/vendor' + pkg : 'https://cdn.cbd.int' + pkg;
        const font = step === 2 ? '/assets/fonts/05691299121a-fa-solid-900.woff2' : '../webfonts/fa-solid-900.woff2';
        const url = new URL(font, new URL(css, location.origin));
        const paths = this.querySelectorAll('.asset-paths samp');
        paths[0].textContent = css;
        paths[1].textContent = font;
        title.textContent = ['字体在上游的 webfonts 目录', '目标目录没有这个文件', '路径与本站字体文件一致'][step];
        sample.textContent = step ? url.pathname : url.href;
        detail.textContent = [
          '先退回上一级目录，再进入同一套包里的 webfonts。',
          '相对地址跟着样式表一起搬了家，字体却在另一个目录。',
          '用清单里的站内路径替换原来的引用，浏览器就能找到这份字体。'
        ][step];
      } else if (this.dataset.kind === 'feeds') {
        const links = new Set();
        this.querySelectorAll('.feed-grid span').forEach((el, i) => {
          const failed = step > 0 && i === 2;
          const duplicate = step === 2 && i === 1;
          el.classList.toggle('failed', failed);
          el.classList.toggle('duplicate', duplicate);
          for (let j = 0; j < 3; j++) {
            const icon = el.children[j] || el.appendChild(document.createElement('i'));
            const key = (duplicate && !j ? 0 : i) + '/' + j;
            icon.className = failed ? 'missing' : links.has(key) ? 'shared' : '';
            if (!failed) links.add(key);
          }
        });
        title.textContent = (step === 0 ? '7 家' : '6 家') + ' × 3 篇' + (step === 2 ? ' − 1 篇' : '') + ' = ' + links.size + ' 篇';
        detail.textContent = [
          '每个短条代表一篇文章。选中前 7 家，每家先取最前面 3 条。',
          'C 没能返回文章，留下 6 家。后面的订阅源不会自动补位。',
          'C 仍然没有响应。B 的第一条和 A 的第一条链接相同，合并后再少一篇。'
        ][step];
      }
    }
  });
}

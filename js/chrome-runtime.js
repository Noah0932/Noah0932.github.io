// Custom elements are upgraded on both initial load and PJAX navigation.
if (!customElements.get('chrome-runtime')) {
  customElements.define('chrome-runtime', class extends HTMLElement {
    connectedCallback() {
      if (this.ready) return;
      const fields = [...this.querySelectorAll('input')];
      const rows = [...this.querySelectorAll('.cl-bars > div')];
      const button = this.querySelector('button');
      const output = this.querySelector('output');
      if (!button || !output || fields.length !== 3 || rows.length !== 2) return;
      this.ready = true;

      // The theme's PJAX handler otherwise changes the hash without scrolling.
      const nav = this.closest('#chrome-linux')?.querySelector('.cl-index');
      nav?.addEventListener('click', event => {
        const link = event.target.closest('a[href^="#"]');
        if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const heading = document.getElementById(decodeURIComponent(link.hash.slice(1)));
        if (!heading) return;
        event.preventDefault();
        event.stopPropagation();
        if (location.hash !== link.hash) history.pushState(history.state, '', link.hash);
        heading.scrollIntoView({ block: 'start', behavior: 'instant' });
      }, true);

      function duration(minutes) {
        const whole = Math.round(minutes);
        if (!whole) return '不到 1 分钟';
        const h = Math.floor(whole / 60);
        const m = whole % 60;
        return [h && h + ' 小时', m && m + ' 分钟'].filter(Boolean).join(' ');
      }

      function update() {
        const valid = fields.every(f => Number.isFinite(f.valueAsNumber) && f.validity.valid);
        const [wh, before, after] = fields.map(f => f.valueAsNumber);
        const minutes = valid ? [60 * wh / before, 60 * wh / after] : [0, 0];
        rows.forEach((row, i) => {
          row.querySelector('strong').textContent = valid ? duration(minutes[i]) : '—';
          row.querySelector('b').style.width = valid ? 100 * minutes[i] / Math.max(...minutes) + '%' : '0';
        });
        if (!valid) {
          output.textContent = '请填写 0.1 到 1000 之间的数值，功率用放电时的读数。';
          return;
        }
        const delta = minutes[1] - minutes[0];
        if (Math.abs(delta) < 1) {
          output.textContent = '按相同的剩余电量估算，两次续航相差不到 1 分钟。';
          return;
        }
        const change = delta > 0 ? '多用' : '少用';
        output.textContent = '按相同的剩余电量估算，调整后' + change + '约 ' + duration(Math.abs(delta)) + '。';
      }

      this.addEventListener('input', update);
      button.hidden = false;
      button.addEventListener('click', () => {
        fields.forEach(f => { f.value = f.defaultValue; });
        update();
      });
      update();
    }
  });
}

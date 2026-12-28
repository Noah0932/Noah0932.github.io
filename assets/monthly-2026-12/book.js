'use strict';

// Each entry supplies the chapter, its catalogue row and the back of its photograph.
const album = '/assets/images/album/';
const notes = [
  {
    mark: '05', date: '2026.05.16', month: 'MAY', period: '过去', theme: 'blocks',
    title: '拿博客试了下 DeepSeek',
    photo: 'blocks.webp', back: '/assets/images/dd7a6c274172-467d6ad2aab9bd0a67807079fc1fbe61.jpg',
    captions: ['方块世界的傍晚', '另一处水边的光影'],
    lines: [
      '当时一共试了三个项目，一个 MC 模组，一个主页，还有这个博客。',
      '三个都给我改得一塌糊涂......'
    ],
    afterword: '不过我那会儿用的是 OpenCode，还特意在文章最后补了一句，怀疑是 IDE 的问题。用来干点日常的活儿倒是挺好使的。',
    link: '/posts/deepseek-v4-pro-Usage-Notes/', source: '当时写的使用小记'
  },
  {
    mark: '06', date: '2026.06.06', month: 'JUN', period: '过去', theme: 'album',
    title: '高考前一天',
    photo: 'school.webp', back: album + 'f84d8ff039b2-20260606-school.webp',
    captions: ['06:58:16　楼顶的太阳', '06:58:17　地上的彩色方格'],
    prints: [['garden.webp', '夏天的院子'], ['cat.webp', '凑到镜头前的灰猫']],
    lines: [
      '中间这张是 6 月 6 号早上在安徽的学校里拍的。',
      '以前写学校的事，标签一直用的「校园日常」。',
      '这次传照片，相册叫「学生时代」了。'
    ],
    afterword: '背面那张拍的是教学楼前面那条路。我看了下照片详情，两张就差了一秒。',
    link: '/wordScenery/', source: '学生时代'
  },
  {
    mark: '07', date: '2026.07.19 — 07.24', month: 'JUL', period: '过去', theme: 'mail',
    title: '杭州 · AdventureX',
    photo: album + '321df7278c0d-20260722-daily.webp', back: album + '69088388b227-20260723-daily.webp',
    captions: ['杭州，水里的 AdventureX', '橙色挂绳和「旅人」胸牌'],
    lines: [
      '19 号到的杭州，24 号回的安徽。',
      '刚在小米云相册里搜了下杭州，出来 287 个结果。'
    ],
    afterword: '那几天倒也更了篇博客。刚到杭州，当天下午就跑去发了篇领 EdgeOne 免费套餐的教程。至于 AdventureX，一直拖到年底才写。',
    link: '/posts/free-more-Edgeone-plan/', source: '7 月 19 号发的那篇'
  },
  {
    mark: '08', date: '2026.08.30 — 08.31', month: 'AUG', period: '过去', theme: 'shanghai',
    title: '8 月底到上海了',
    photo: album + '268cbb3e0238-20260830-daily.webp', back: album + '2a7c44a651fc-20260831-daily.webp',
    captions: ['晚上十点，像太空舱的走廊', '第二天中午，柳树下的小路'],
    prints: [[album + 'b7a746456573-20260830-daily.webp', '夜里亮灯的楼'], [album + '2a7c44a651fc-20260831-daily.webp', '树荫下的人行道']],
    lines: [
      '我说把 9 月以前拍的都放学校那个相册里。',
      '结果把上海也放进去了......'
    ],
    afterword: '这张是 30 号晚上拍的。翻过来那张是第二天中午，照片下面还带着小米那个「前程似锦，未来可期」的水印。',
    link: '/dailyPhoto/', source: '我的日常'
  },
  {
    mark: '11', date: '2026.11.20', month: 'NOV', period: '过去', theme: 'friends',
    title: '友链朋友圈',
    photo: 'sky.webp', back: 'town.webp', captions: ['友人帐', '隔着树梢看远处的楼'],
    lines: [
      '之前每加一个友链，朋友圈那边也得跟着改一遍。',
      '这次干脆让它自己去读博客的友链列表了。'
    ],
    afterword: '用的还是阿里云 ESA 的免费套餐。现在改一次友链，重新生成博客，朋友圈也就跟着更新了。具体怎么搞的我单独写了篇文章。',
    link: '/posts/Aliyun-ESA-Edge-RSS-Aggregator/', source: '友链朋友圈是怎么做的'
  },
  {
    mark: '12', date: '2026.12.01', month: 'DEC', period: '最近', theme: 'linux',
    title: 'Linux 上也能用小米互联了',
    photo: '/assets/images/hyperconnect-mirrored-windows.jpg', back: '/assets/images/hyperconnect-device-workbench.png',
    captions: ['Linux 上的妙享桌面', '手机设备工作台'],
    lines: [
      '之前一直眼馋 Windows 上的妙享桌面。',
      '奈何我平时用的是 Linux，手机又是小米。',
      '所以就自己搞了一个。'
    ],
    afterword: '图里的相册和便签其实都开在手机上，可以单独拎出来放到电脑桌面。互传和剪贴板也能用了。各位有用 Linux 的可以试试，有问题记得提 Issue。',
    link: '/posts/HyperConnect-Linux/', source: '项目介绍和下载地址'
  },
  {
    mark: '未来', date: '2027.01', month: '未来', period: '未来', theme: 'future',
    title: '明年的月刊',
    photo: 'fields.webp', back: album + 'def5dafad433-20261125-daily.webp', captions: ['蓝天和草地', '11 月 25 号拍的红叶'],
    lines: [
      '今年第一次写月刊，已经是 12 月底了。',
      '明年要不试试从 1 月开始写？'
    ],
    afterword: '先不说每月一篇了，看看下个月能不能更出来。顺便提一嘴，去年发的送明信片的帖子还有效，有想要的可以去留言。',
    link: '/posts/postcard-v1/', source: '送你一张明信片'
  }
];

const $ = selector => document.querySelector(selector);
const pages = $('#pages');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const catalog = $('#catalog');
const note = $('#note');
const seek = $('#seek');
const welcome = $('#welcome');
const last = notes.length + 1;
let current = -1;
let opened = 0;

function illustration(item) {
  const photo = '<img loading="lazy" src="' + item.photo + '" alt="' + item.captions[0] + '">';
  if (item.prints) {
    const [left, right] = item.prints.map(([src, alt]) => `<img loading="lazy" src="${src}" alt="${alt}">`);
    return `<div class="prints">${left}${photo}${right}</div>`;
  }
  if (item.theme === 'friends') {
    const portraits = ['9ac944d9a5d6-avatar-1.jpg', '553a8e13a5b9-9da9d1d515d273d4794015f2321f6e04-1.png',
      'cc309dbcf142-avatar.256-1.png', '98bcd641ed07-avatar-1.png'];
    return '<div class="art">' + photo + '</div><div class="portraits">' +
      portraits.map(src => '<img alt="" loading="lazy" src="/assets/images/' + src + '">').join('') + '</div>';
  }
  return '<div class="' + (['linux', 'mail'].includes(item.theme) ? 'frame' : 'art') + '">' + photo + '</div>';
}

function addButton(parent, html, label, action) {
  const button = document.createElement('button');
  button.innerHTML = html;
  button.setAttribute('aria-label', label);
  button.addEventListener('click', action);
  $(parent).append(button);
  return button;
}

notes.forEach((item, i) => {
  const section = document.createElement('section');
  section.className = 'page chapter ' + item.theme;
  section.dataset.mark = item.mark;
  section.innerHTML = `
    <div class="visual">${illustration(item)}</div>
    <div class="copy">
      <div class="dateline">${item.date}<i></i>${item.period}</div>
      <h2>${item.title}</h2>
      ${item.lines.map(line => '<p>' + line + '</p>').join('')}
      <button class="more" aria-haspopup="dialog"><svg viewBox="0 0 24 24"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/><circle cx="12" cy="12" r="4"/></svg>手记与出处</button>
    </div>`;
  section.querySelector('.more').onclick = () => openNote(i);
  $('.letter').before(section);
  addButton('#negatives', `<img src="${item.photo}" alt="" loading="lazy"><b>0${i + 1}</b>`, item.title, () => go(i + 1));
});

const chapters = Array.from(pages.children);
const labels = ['过去、最近、未来', ...notes.map(item => item.title), '给未来的明信片'];
seek.max = last;
const marks = chapters.map((page, i) => {
  const label = page.dataset.mark;
  const month = notes[i - 1]?.month || label;
  const title = labels[i];
  addButton('#entries', `<b>${label}</b><span>${title}</span><small>${month}</small>`, title, () => {
    catalog.close();
    go(i);
  });
  return addButton('#marks', label, title, () => go(i));
});

function activate(i) {
  if (current === i) return;
  chapters[current]?.classList.remove('active');
  marks[current]?.removeAttribute('aria-current');
  current = i;
  chapters[i].classList.add('active');
  marks[i].setAttribute('aria-current', 'step');
  document.body.classList.toggle('night', i === 1);
  $('footer').hidden = i === 0;
  $('#next').setAttribute('aria-label', i === last ? '回到序章' : '下一章');
  $('#next').classList.toggle('reset', i === last);
  seek.value = i;
  seek.setAttribute('aria-valuetext', labels[i]);
  $('#timeline').style.setProperty('--position', (i + .5) / chapters.length * 100 + '%');
}

function go(i, instant = false) {
  welcome.hidden = true;
  const target = chapters[Math.max(0, Math.min(i, last))];
  pages.scrollTo({ top: target.offsetTop, behavior: instant || reduced.matches ? 'instant' : 'smooth' });
}

// Touch uses native snap scrolling. A short wheel tick would otherwise snap back
// to the same chapter on tall screens. Group trackpad momentum into one turn.
let delta = 0;
let lastWheel = -Infinity;
let lastTurn = -Infinity;
window.addEventListener('wheel', event => {
  if (event.ctrlKey || event.metaKey || note.open || catalog.open || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
  if (chapters[current].offsetHeight > pages.clientHeight + 1) return;
  event.preventDefault();
  const now = performance.now();
  const gap = now - lastWheel;
  lastWheel = now;
  if (gap > 160 || Math.sign(delta) !== Math.sign(event.deltaY)) delta = 0;
  if (now - lastTurn < 500 || (gap < 100 && now - lastTurn < 900)) return;
  delta += event.deltaY * (event.deltaMode === 1 ? 18 : event.deltaMode === 2 ? pages.clientHeight : 1);
  if (Math.abs(delta) < 30) return;
  go(current + Math.sign(delta));
  lastTurn = now;
  delta = 0;
}, { passive: false });

function trackPage() {
  const center = pages.scrollTop + pages.clientHeight / 2;
  const i = chapters.findIndex(page => page.offsetTop + page.offsetHeight > center);
  activate(i === -1 ? last : i);
}
pages.addEventListener('scroll', trackPage, { passive: true });
window.addEventListener('resize', trackPage);
$('#prev').onclick = () => go(current - 1);
$('#next').onclick = () => go(current === last ? 0 : current + 1);
$('#start').onclick = () => go(1);
$('#contents').onclick = () => {
  welcome.hidden = true;
  catalog.showModal();
};
$('#first').onclick = () => { catalog.close(); go(1); };
seek.oninput = () => go(seek.valueAsNumber, true);

function openNote(i) {
  opened = (i + notes.length) % notes.length;
  const item = notes[opened];
  $('#note .eyebrow').textContent = item.date + '　/　' + item.period;
  $('#note-heading').textContent = item.title;
  $('#note .text').innerHTML = [...item.lines, item.afterword].map(line => '<p>' + line + '</p>').join('');
  $('#source').textContent = item.source + ' ↗';
  $('#source').href = item.link;
  $('#flip img').src = item.photo;
  $('#flip img:last-child').src = item.back;
  $('#flip img').alt = item.captions[0];
  $('#flip img:last-child').alt = item.captions[1];
  flip(false);
  $('.paging span').textContent = (opened + 1) + '　/　' + notes.length;
  if (!note.open) note.showModal();
  note.scrollTop = 0;
}

function flip(back) {
  $('#flip').setAttribute('aria-pressed', String(back));
  $('#turn').textContent = back ? '翻回正面 ↻' : '翻到背面 ↻';
  $('#note figcaption span').textContent = notes[opened].captions[Number(back)];
}
$('#turn').onclick = $('#flip').onclick = () => flip($('#flip').getAttribute('aria-pressed') !== 'true');
$('#older').onclick = () => openNote(opened - 1);
$('#newer').onclick = () => openNote(opened + 1);
for (const panel of [catalog, note]) {
  panel.querySelector('.close').onclick = () => panel.close();
  panel.onclick = event => {
    if (event.target !== panel) return;
    const r = panel.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) panel.close();
  };
}

function read(event) {
  if (parent === window) return;
  event.preventDefault();
  parent.postMessage('yearbook:read', location.origin);
}
document.querySelectorAll('[data-read]').forEach(link => link.addEventListener('click', read));
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
  if (note.open && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
    event.preventDefault();
    openNote(opened + (event.key === 'ArrowLeft' ? -1 : 1));
    return;
  }
  if (catalog.open || note.open) return;
  if (event.key === 'Escape') return read(event);
  if (event.target.matches('input, textarea') || (event.key === ' ' && event.target.closest('button,a'))) return;
  const targets = { ArrowRight: current + 1, ArrowLeft: current - 1, ArrowDown: current + 1,
    ArrowUp: current - 1, PageDown: current + 1, PageUp: current - 1, ' ': current + (event.shiftKey ? -1 : 1),
    Home: 0, End: last };
  if (Object.hasOwn(targets, event.key)) {
    event.preventDefault();
    go(targets[event.key]);
  }
});

// The card is composed locally. No message, date or photo is sent to a server.
$('#card').onsubmit = async event => {
  event.preventDefault();
  const years = Number($('#years').value);
  const year = 2026 + years;
  const message = '写给 ' + year + ' 年的我';
  $('#destination').textContent = message;
  $('.address label').hidden = true;
  $('#destination').hidden = $('#rewrite').hidden = false;
  $('#submit').hidden = true;
  $('#question').textContent = '这张留给 ' + year + ' 年的你。';
  const picture = $('#landscape');
  await picture.decode().catch(() => {});
  if (!picture.naturalWidth || $('#destination').hidden) return;
  const canvas = document.createElement('canvas');
  canvas.width = 1360;
  canvas.height = 980;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fffdf8';
  ctx.fillRect(0, 0, 1360, 980);
  ctx.drawImage(picture, 40, 40, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1b3a52';
  ctx.font = 'bold 60px "Noto Serif CJK SC", serif';
  ctx.fillText(message, 680, 855);
  ctx.font = '28px "Noto Serif CJK SC", serif';
  ctx.fillText('NoahのBlog　·　2026.12', 680, 925);
  $('#save').href = canvas.toDataURL('image/jpeg', .94);
  $('#save').download = 'Noah-' + year + '.jpg';
  $('#save').hidden = false;
};
$('#rewrite').onclick = () => {
  $('#destination').hidden = $('#rewrite').hidden = $('#save').hidden = true;
  $('.address label').hidden = $('#submit').hidden = false;
  $('#question').textContent = '这张明信片，留给几年后的自己？';
  $('#years').select();
};

trackPage();
if (!reduced.matches) {
  welcome.hidden = false;
  const skip = () => { welcome.hidden = true; };
  welcome.addEventListener('click', skip);
  window.addEventListener('touchstart', skip, { once: true, passive: true });
  setTimeout(skip, 2850);
}
if (parent !== window) parent.postMessage('yearbook:ready', location.origin);

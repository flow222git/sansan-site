import { h } from './dom.js';
import { compact } from './browse.js';

// 手機先看作品。標籤收起後，保留已選條件、結果數及「看全部」。
export function filters(title, rows, status) {
  const panel = h('details', { class: 'work-filter__panel', open: !compact() },
    h('summary', null, title), rows);
  panel.addEventListener('click', (event) => {
    if (!compact() || !event.target.closest('button')) return;
    panel.open = false;
    const heading = panel.querySelector('summary');
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'nearest' });
  });
  return h('section', { class: 'work-filter', 'aria-label': title }, panel, status);
}

// 作品與館藏都很長。用原生選單移到分類標題，只列出篩選後有結果的段落。
export function sectionJump(groups) {
  const jump = h('select', {
    class: 'work-jump', 'aria-label': '跳到作品分類',
    onChange: () => {
      const group = groups.find((g) => (g.id ?? g.title) === jump.value);
      const heading = group?.el.querySelector('h2, h3');
      if (!heading) return;
      heading.focus({ preventScroll: true });
      heading.scrollIntoView();
      jump.value = '';
    },
  });
  const sync = () => {
    const visible = groups.filter((g) => !g.el.hidden);
    jump.hidden = visible.length < 2;
    jump.replaceChildren(h('option', { value: '' }, '跳到分類'),
      ...visible.map((g) => h('option', { value: g.id ?? g.title }, g.title)));
  };
  sync();
  return { jump, sync };
}

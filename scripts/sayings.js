/* global hexo */
'use strict';

const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const timelinePath = 'sayings/';
const dateFormat = new Intl.DateTimeFormat('zh-CN', {
  timeZone: hexo.config.timezone || 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23'
});
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, character => entities[character]);
}

function sortedSayings(data = []) {
  if (!Array.isArray(data)) {
    throw new Error('source/_data/sayings.json 必须是 JSON 数组');
  }

  return data.map((entry, index) => {
    const { date, text } = entry || {};
    const hasTimeZone = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(date);
    const timestamp = hasTimeZone ? Date.parse(date) : NaN;
    if (!Number.isFinite(timestamp) || typeof text !== 'string' || !text.trim()) {
      throw new Error(`source/_data/sayings.json 第 ${index + 1} 条需要带时区的 ISO 时间和非空正文`);
    }
    return { timestamp, text };
  }).sort((a, b) => b.timestamp - a.timestamp);
}

function renderList(entries) {
  const items = entries.map(({ timestamp, text }) => {
    const date = new Date(timestamp);
    return `<li class="saying-item"><time class="saying-time" datetime="${date.toISOString()}">${dateFormat.format(date)}</time><div class="saying-text">${escapeHtml(text)}</div></li>`;
  });
  return `<ol class="saying-list">${items.join('\n')}</ol>`;
}

hexo.extend.generator.register('sayings', locals => {
  const entries = sortedSayings(locals.data.sayings);
  return {
    path: `${timelinePath}index.html`,
    layout: 'page',
    data: {
      title: '说说',
      type: 'sayings',
      comments: false,
      content: entries.length ? renderList(entries) : '<p class="saying-empty">还没有说说。</p>'
    }
  };
});

hexo.extend.helper.register('recent_sayings', function() {
  const entries = sortedSayings(this.site.data.sayings).slice(0, 3);
  if (!entries.length) return '';

  const url = escapeHtml(this.url_for(timelinePath));
  return `<section class="saying-home" aria-labelledby="recent-sayings-title">
    <div class="saying-heading"><h2 id="recent-sayings-title">最近说说</h2><a href="${url}">查看全部</a></div>
    ${renderList(entries)}
  </section>`;
});

hexo.extend.filter.register('before_generate', () => {
  const template = readFileSync(join(hexo.base_dir, 'templates/index.swig'), 'utf8');
  hexo.theme.setView('index.swig', template);
});

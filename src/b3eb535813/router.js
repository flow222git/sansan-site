// 雜湊路由：#/card/koan-zhaozhou-tea?path=path-ordinary-mind&step=1

const ROUTES = [
  { name: 'home', pattern: /^$/ },
  { name: 'wander', pattern: /^wander$/ },
  { name: 'card', pattern: /^card\/([a-z0-9-]+)$/, keys: ['id'] },
  { name: 'art', pattern: /^art\/([a-z0-9-]+)$/, keys: ['id'] },
  { name: 'oneDrop', pattern: /^one-drop$/ },
  { name: 'paths', pattern: /^paths$/ },
  { name: 'koans', pattern: /^koans$/ },
  { name: 'story', pattern: /^story\/([a-z0-9-]+)$/, keys: ['id'] },
  { name: 'path', pattern: /^path\/([a-z0-9-]+)$/, keys: ['id'] },
  { name: 'temples', pattern: /^temples(?:\/(gardens|list|works))?$/, keys: ['tab'] },
  { name: 'garden', pattern: /^garden$/ },
  { name: 'myGarden', pattern: /^my-garden$/ },
  { name: 'pick', pattern: /^pick$/ },
  { name: 'works', pattern: /^works$/ },
  { name: 'master', pattern: /^master$/ },
  { name: 'rest', pattern: /^rest$/ },
  { name: 'action', pattern: /^action\/(sit|walk|work|tea|stone|sweep)$/, keys: ['id'] },
  { name: 'breath', pattern: /^breath$/ },
  { name: 'breathe', pattern: /^breath\/(three|count|scan)$/, keys: ['key'] },
  { name: 'hut', pattern: /^hut$/ },
  { name: 'start', pattern: /^start$/ },
];

export function parseHash(hash = '') {
  const raw = hash.replace(/^#\/?/, '');
  const [pathPart, queryPart = ''] = raw.split('?');
  const clean = pathPart.replace(/\/+$/, '');
  const query = Object.fromEntries(new URLSearchParams(queryPart));
  for (const route of ROUTES) {
    const m = clean.match(route.pattern);
    if (m) {
      const params = Object.fromEntries((route.keys ?? []).map((k, i) => [k, m[i + 1]]));
      return { name: route.name, params, query };
    }
  }
  return { name: 'notfound', params: {}, query };
}

export function href(pathname, query) {
  const qs = query ? new URLSearchParams(query).toString() : '';
  return `#/${pathname}${qs ? `?${qs}` : ''}`;
}

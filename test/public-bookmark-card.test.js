import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const component = readFileSync(new URL('../src/components/public/PublicBookmarkCard.vue', import.meta.url), 'utf8');

assert.match(component, /bookmark-list-item/);
assert.match(component, /bookmark-list-content/);
assert.match(component, /bookmark\.url/);
assert.match(component, /暂无总结，可能还在处理或需要补充信息。/);
assert.match(component, /meta-row/);
assert.match(component, /pageTypeLabel/);
assert.match(component, /公开/);

// Highlight splitter: fragments become text nodes and our own mark elements, never parsed HTML.
const test = require('node:test');
const assert = require('node:assert');
const { appendMarked } = require('../extensions/warpsearch-search/assets/warpsearch-search.js');

// Tiny DOM shim: enough for createElement/createTextNode/appendChild/textContent.
const doc = {
  createElement: (tag) => ({ tag, children: [], ownerDocument: doc, appendChild(c) { this.children.push(c); return c; },
    set textContent(v) { this.children = [{ text: String(v) }]; } }),
  createTextNode: (text) => ({ text }),
};
const render = (fragment) => appendMarked(doc.createElement('div'), fragment).children;

test('marks matches as mark elements with text content', () => {
  assert.deepStrictEqual(render('Light <mark>running</mark> shoes').map((n) => n.tag || n.text), ['Light ', 'mark', ' shoes']);
  assert.strictEqual(render('<mark>run</mark>')[0].children[0].text, 'run');
  assert.strictEqual(render('a <mark>b')[1].children[0].text, 'b');
});

test('source HTML and stray tags stay text', () => {
  const nodes = render('</mark><script>alert(1)</script> <mark>shoe</mark><mark>');
  assert.ok(nodes.filter((n) => n.tag).every((n) => n.tag === 'mark' && n.children.every((c) => !c.tag)));
  assert.strictEqual(nodes[0].text, '</mark><script>alert(1)</script> ');
  assert.strictEqual(nodes.filter((n) => n.tag).length, 1);
});

// Run with: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { listingType, isEmployer, safeUrl, esc } from '../assets/js/lib/listings.js';
import { countListings } from '../assets/js/stats.js';

const data = JSON.parse(readFileSync(new URL('../data/opportunities.json', import.meta.url)));

test('every listing has a title, a working-looking URL and at least one category', () => {
  for (const o of data) {
    assert.ok(o.title && o.title.trim(), 'missing title');
    assert.ok(safeUrl(o.url), `bad URL for ${o.title}`);
    assert.ok(Array.isArray(o.categories) && o.categories.length, `no category for ${o.title}`);
  }
});

test('employer career pages are never counted as opportunities', () => {
  const c = countListings(data);
  assert.equal(c.employer, data.filter(isEmployer).length);
  assert.equal(c.opportunities + c.employer, data.length);
  assert.equal(c.research + c.internship + c.fellowship, c.opportunities);
});

test('listingType rules', () => {
  assert.equal(listingType({ title: 'Acme Inc.', categories: ['fulltime'] }), 'employer');
  assert.equal(listingType({ title: 'Summer Undergraduate Research Fellowship', categories: ['stem'] }), 'fellowship');
  assert.equal(listingType({ title: 'Software Engineering Intern', categories: ['stem'] }), 'internship');
  assert.equal(listingType({ title: 'Summer Research Program', categories: ['health'] }), 'research');
  assert.equal(listingType({ title: 'Anything', categories: ['stem'], type: 'fellowship' }), 'fellowship');
});

test('safeUrl and esc block unsafe values', () => {
  assert.equal(safeUrl('javascript:alert(1)'), '');
  assert.equal(safeUrl('https://example.org'), 'https://example.org');
  assert.equal(esc('<b>"x"&</b>'), '&lt;b&gt;&quot;x&quot;&amp;&lt;/b&gt;');
});

const test = require('node:test');
const assert = require('node:assert/strict');
const { normalize, move } = require('../finzoni-experience.js');

test('widget preferences deduplicate known sections and never persist records or unknown fields', () => {
  const defaults = normalize();
  const prefs = normalize({
    order: ['goals-strip', 'goals-strip', 'unknown'],
    hidden: ['feed-card', 'feed-card', 'unknown'],
    haptics: 'false', privacy: true, records: [{ amount: 123 }]
  });
  assert.deepEqual(prefs, {
    order: ['goals-strip', ...defaults.order.filter(id => id !== 'goals-strip')],
    hidden: ['feed-card'], haptics: false, privacy: true
  });
  assert.deepEqual(normalize({ order: true, hidden: null }), defaults);
});

test('widget movement respects first and last positions and is reversible', () => {
  const { order } = normalize();
  const [first, second] = order;
  move(order, first, -1);
  move(order, order.at(-1), 1);
  move(order, 'unknown', 1);
  assert.deepEqual(order, normalize().order);
  move(order, first, 1);
  assert.deepEqual(order.slice(0, 2), [second, first]);
  move(order, first, -1);
  assert.deepEqual(order, normalize().order);
});

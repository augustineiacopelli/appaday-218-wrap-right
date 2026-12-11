'use strict';
var fs = require('fs'), vm = require('vm'), assert = require('assert'), path = require('path');
var file = process.argv[2] || path.join(__dirname, 'index.html');
var html = fs.readFileSync(file, 'utf8');
var a = html.indexOf('/* CORE-START */'), b = html.indexOf('/* CORE-END */');
assert(a > 0 && b > a, 'core markers not found');
var ctx = vm.createContext({});
vm.runInContext(html.slice(a, b), ctx);
var W = ctx.WRAP;
var n = 0;
function t(name, fn) { fn(); n++; console.log('ok  ' + name); }
function near(x, y, e) { assert(Math.abs(x - y) <= (e || 1e-9), x + ' vs ' + y); }
var EX = { overlap: 0, endMargin: 0, exact: true };

t('identity: diagonal minus standard = (L-W)^2/2', function () {
  [[10, 10, 3, 0], [20, 10, 4, 50], [12, 8, 2, 8], [6, 6, 6, 0]].forEach(function (c) {
    var std = W.standardCut(c[0], c[1], c[2], EX, 0).cands[0];
    var dia = W.diagonalCut(c[0], c[1], c[2], EX, 0);
    near(dia.area - std.area, c[3], 1e-9);
    near(W.compare(c[0], c[1], c[2], EX, 0).identity, c[3], 1e-9);
  });
  near(W.diagonalCut(20, 10, 4, EX, 0).area, 722, 1e-9);
  near(W.standardCut(20, 10, 4, EX, 0).cands[0].area, 672, 1e-9);
  // never cheaper than the best standard cut
  for (var i = 0; i < 300; i++) {
    var L = 3 + Math.random() * 30, Wd = 3 + Math.random() * 30, H = 1 + Math.random() * 12;
    var c = W.compare(L, Wd, H, EX, 0);
    assert(c.diagonal.area >= c.standard.best.area - 1e-6, 'diagonal beat standard');
  }
});
t('standardCut 12x8x2 is 21 x 15 and fits a 30 in roll', function () {
  var s = W.standardCut(12, 8, 2, { overlap: 1, endMargin: 0.5 }, 30);
  assert.strictEqual(s.best.around, 21); assert.strictEqual(s.best.along, 15);
  assert(s.best.fits); assert.strictEqual(s.best.across, 21); assert.strictEqual(s.best.length, 15);
});
t('orientation and too-big boxes', function () {
  var s = W.standardCut(30, 4, 4, { overlap: 1, endMargin: 0.5 }, 24);
  assert(s.best.fits && s.best.across <= 24);
  var big = W.standardCut(40, 40, 40, { overlap: 1, endMargin: 0.5 }, 30);
  assert(big.cands.every(function (c) { return !c.fits; }));
  assert.strictEqual(big.fits, false);
  var adv = W.advise('box', { L: 40, W: 40, H: 40 }, {}, 30);
  assert.strictEqual(adv.level, 'warn'); assert(adv.bag && adv.text.length > 10);
  assert(/Nothing fits/.test(W.rollWarning(30, 'in')));
});
t('diagonalCut uses the smallest dimension as height', function () {
  var d = W.diagonalCut(4, 10, 12, { overlap: 1, endMargin: 0.5 }, 0);
  near(d.side, W.roundUpQuarter((12 + 10 + 8) / Math.SQRT2 + 1));
  assert.strictEqual(d.height, 4);
  assert.strictEqual(W.diagonalCut(12, 10, 4, {}, 0).side, d.side);
});
t('cylinderCut d3 len12', function () {
  var c = W.cylinderCut(3, 12, { overlap: 1, endMargin: 0.5 }, 30);
  assert.strictEqual(c.around, 10.5); assert.strictEqual(c.along, 16);
});
t('rounding and formatting', function () {
  assert.strictEqual(W.roundUpQuarter(26.01), 26.25);
  assert.strictEqual(W.roundUpQuarter(26), 26);
  assert.strictEqual(W.roundUpQuarter(26.26), 26.5);
  assert.strictEqual(W.fmtIn(26.25), '26 1/4');
  assert.strictEqual(W.fmtIn(0.5), '1/2');
  assert.strictEqual(W.fmtIn(17), '17');
  for (var x = 5; x < 80; x += 0.37) {
    var cm = W.fromIn(x, 'cm');
    near(W.toIn(cm, 'cm'), x, 1e-9);
    var up = W.roundUp(x, 'cm');
    assert(up >= x - 1e-9 && up - x <= 0.5 / 2.54 + 1e-9);
    assert(Math.abs(W.fromIn(up, 'cm') * 2 - Math.round(W.fromIn(up, 'cm') * 2)) < 1e-6, 'half cm step');
  }
  assert.strictEqual(W.fmtLen(W.roundUp(26, 'cm'), 'cm'), '66.5 cm');
});
function overlap(p, q) { return p.x < q.x + q.w - 1e-9 && q.x < p.x + p.w - 1e-9 && p.y < q.y + q.l - 1e-9 && q.y < p.y + p.l - 1e-9; }
t('packPlan geometry, scraps first, roll shelves, leftovers', function () {
  var gifts = [{ id: 'a', w: 10, l: 14 }, { id: 'b', w: 8, l: 8 }, { id: 'c', w: 20, l: 15 }, { id: 'd', w: 12, l: 9 }, { id: 'e', w: 40, l: 50 }, { id: 'f', w: 6, l: 30 }];
  var scraps = [{ id: 's1', w: 16, l: 20 }, { id: 's2', w: 9, l: 9 }];
  var roll = { width: 30, remaining: 200 };
  var p = W.packPlan(gifts, roll, scraps, { minScrap: 6 });
  var sizes = { s1: scraps[0], s2: scraps[1], roll: { w: 30, l: 1e9 } };
  p.placements.forEach(function (q) {
    var src = sizes[q.source];
    assert(src, 'unknown source ' + q.source);
    assert(q.x >= -1e-9 && q.y >= -1e-9 && q.x + q.w <= src.w + 1e-9 && q.y + q.l <= src.l + 1e-9, 'inside source ' + q.giftId);
    var g = gifts.filter(function (z) { return z.id === q.giftId; })[0];
    var okDims = (Math.abs(q.w - g.w) < 1e-9 && Math.abs(q.l - g.l) < 1e-9) || (Math.abs(q.w - g.l) < 1e-9 && Math.abs(q.l - g.w) < 1e-9);
    assert(okDims);
  });
  for (var i = 0; i < p.placements.length; i++) for (var j = i + 1; j < p.placements.length; j++) {
    if (p.placements[i].source === p.placements[j].source) assert(!overlap(p.placements[i], p.placements[j]), 'overlap');
  }
  var sc = p.placements.filter(function (q) { return q.source !== 'roll'; }).map(function (q) { return q.giftId; });
  assert(sc.indexOf('c') >= 0, 'largest fitting gift goes to a scrap (rotated)');
  var sum = 0; p.shelves.forEach(function (s) { sum += s.len; });
  near(p.rollUsed, sum);
  assert.strictEqual(JSON.stringify(p.unplaced.map(function (g) { return g.id; })), '["e"]');
  assert.strictEqual(p.overRoll, false);
  near(p.rollRemaining, 200 - p.rollUsed);
  p.newScraps.forEach(function (s) { assert(s.w >= 6 - 1e-9 && s.l >= 6 - 1e-9); });
  // every gift placed once or unplaced
  assert.strictEqual(p.placements.length + p.unplaced.length, gifts.length);
});
t('packPlan: scraps used before roll, over-roll flag, tiny leftovers dropped', function () {
  var p = W.packPlan([{ id: 'x', w: 8, l: 8 }], { width: 30, remaining: 100 }, [{ id: 's', w: 10, l: 10 }], { minScrap: 6 });
  assert.strictEqual(p.placements[0].source, 's'); assert.strictEqual(p.rollUsed, 0);
  assert.strictEqual(p.newScraps.length, 0, 'leftover 2 in strips are dropped');
  var q = W.packPlan([{ id: 'y', w: 20, l: 20 }, { id: 'z', w: 20, l: 20 }], { width: 24, remaining: 30 }, [], { minScrap: 6 });
  assert.strictEqual(q.rollUsed, 40); assert.strictEqual(q.overRoll, true);
  var r = W.packPlan([{ id: 'w', w: 25, l: 40 }], { width: 24, remaining: 100 }, [], {});
  assert.strictEqual(r.unplaced.length, 1);
  var m = W.packPlan([{ id: 'k', w: 20, l: 10 }], { width: 30, remaining: 100 }, [], { minScrap: 6 });
  assert.strictEqual(m.newScraps.length, 1); near(m.newScraps[0].w, 10); near(m.newScraps[0].l, 10);
  var m2 = W.packPlan([{ id: 'k', w: 27, l: 10 }], { width: 30, remaining: 100 }, [], { minScrap: 6 });
  assert.strictEqual(m2.newScraps.length, 0);
});
t('validateAI', function () {
  assert.strictEqual(W.validateAI({ approach: 'cube', dims: {} }), null);
  assert.strictEqual(W.validateAI(null), null);
  assert.strictEqual(W.validateAI({ approach: 'box', dims: { L: 10, W: 5 } }), null);
  var v = W.validateAI({ approach: 'box', dims: { L: 500, W: 0.01, H: 4 }, confidence: 'high', reason: 'x', tips: ['a', 'b'.repeat(300), 'c', 'd', 'e', 5] });
  assert.strictEqual(v.dims.L, 60); assert.strictEqual(v.dims.W, 0.25); assert.strictEqual(v.dims.H, 4);
  assert.strictEqual(v.tips.length, 4); assert(v.tips[1].length <= 140);
  assert.strictEqual(W.validateAI({ approach: 'bag' }).approach, 'bag');
  assert.strictEqual(W.validateAI({ approach: 'tube', dims: { d: 3, len: 12 } }).dims.len, 12);
});
console.log('\n' + n + ' test groups passed');

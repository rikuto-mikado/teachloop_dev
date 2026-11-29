// Generates golden fixtures for classroom/matching.py from the prototype's buildGroups_.
//
// Usage: node scripts/gen_matching_golden.mjs <path/to/demo.gs> > classroom/tests/fixtures/matching_golden.json
//
// Inputs are deterministic (no shuffle): ok = o1..oN, unsure = u1..uN, help = h1..hN.
// Covers every (ok, unsure, help) split with total <= 16 plus a few large classes.
import { readFileSync } from 'node:fs';

const src = readFileSync(process.argv[2], 'utf8');
const start = src.indexOf('function buildGroups_(');
const end = src.indexOf('/** 配列をシャッフル', start);
if (start < 0 || end < 0) throw new Error('buildGroups_ not found in ' + process.argv[2]);
const buildGroups_ = new Function(src.slice(start, end) + '\nreturn buildGroups_;')();

const mk = (prefix, n) => Array.from({ length: n }, (_, i) => ({ studentId: `${prefix}${i + 1}`, name: `${prefix}${i + 1}` }));
const splits = [];
for (let t = 0; t <= 16; t++)
  for (let o = 0; o <= t; o++)
    for (let u = 0; u <= t - o; u++) splits.push([o, u, t - o - u]);
splits.push([20, 20, 10], [10, 10, 30], [0, 0, 50], [50, 0, 0], [0, 50, 0], [25, 0, 25], [5, 15, 30], [17, 16, 17]);

const cases = splits.map(([o, u, h]) => ({
  ok: o, unsure: u, help: h,
  groups: buildGroups_(mk('o', o), mk('u', u), mk('h', h)).map(g => ({
    type: g.type,
    members: g.members.map(m => [m.studentId, m.role]),
  })),
}));
process.stdout.write(JSON.stringify({ source: 'demo.gs buildGroups_', cases }) + '\n');

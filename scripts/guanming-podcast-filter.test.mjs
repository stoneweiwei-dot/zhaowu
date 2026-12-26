import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// The episode-title filter is duplicated in the API handlers and the page;
// all three copies must accept the same Guanming titles and nothing else.
const files=['api/guanming-podcast.js','api/guanming-podcast-audio.js','src/routes/knowledge.guanming-podcast.tsx'];
const patterns=files.map((f)=>{
  const src=readFileSync(new URL(`../${f}`,import.meta.url),'utf8');
  const m=src.match(/\/\^\(\?:昭梧\)\?\[觀观\]命[^/]*\//);
  assert.ok(m,`${f} carries the shared episode filter`);
  return new RegExp(m[0].slice(1,-1));
});

const accepted=[
  '觀命第十三課：文昌',
  '觀命每週一集：冬至',
  '昭梧觀命每週一集｜冬至',
  '觀命・每週一集 冬至',
  '观命每周一集：冬至',
  '觀命：每週一集',
];
const rejected=[
  '哲學短文 EP42',
  '每週一集：冬至',
  '昭梧每週一集',
  '觀命',
];

test('guanming podcast filter accepts weekly episodes in all title spellings',()=>{
  for(const re of patterns){
    for(const t of accepted) assert.ok(re.test(t),`should accept ${t}`);
    for(const t of rejected) assert.ok(!re.test(t),`should reject ${t}`);
  }
});

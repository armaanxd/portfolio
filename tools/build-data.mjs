// Builds data/deepfake.json from the deepfake-detector CSVs. `--html` also rewrites the bars block in index.html.
import { readFileSync, writeFileSync } from 'node:fs';
const R = process.env.DF_RESULTS || `${process.env.HOME}/Projects/deepfake-detector/results`;
const csv = f => Object.fromEntries(readFileSync(`${R}/${f}`, 'utf8').trim().split('\n').slice(1)
  .map(l => l.split(',')).map(c => [c[0], c]));
const r3 = x => Math.round(Number(x) * 1000) / 1000;
const A = csv('metrics_A.csv'), B = csv('metrics_B_match.csv'), S = csv('shortcut_metadata.csv');
const LABEL = { sd14: 'SD 1.4', sd15: 'SD 1.5', wukong: 'Wukong', midjourney: 'Midjourney', glide: 'GLIDE', vqdm: 'VQDM', adm: 'ADM', biggan: 'BigGAN' };
const SEEN = ['sd14', 'sd15']; // trained on SD 1.4; SD 1.5 is a near-identical sibling
const ids = Object.keys(LABEL);
const order = [...SEEN, ...ids.filter(i => !SEEN.includes(i)).sort((x, y) => B[y][2] - B[x][2])];
const data = {
  generators: order.map(id => ({ id, label: LABEL[id], seen: SEEN.includes(id), a: r3(A[id][2]), b: r3(B[id][2]) })),
  shortcut: { raw: r3(S.raw[1]), matched: r3(S.proc_match[1]) },
};
writeFileSync('data/deepfake.json', JSON.stringify(data, null, 2) + '\n');

if (process.argv.includes('--html')) {
  const f = (v) => v.toFixed(2);
  const rows = data.generators.map((g, i) => `
          <li class="gen${g.seen ? ' gen--seen' : ''}${g.a < 0.5 ? ' gen--flip' : ''}" style="--i:${i}">
            <span class="gen__name">${g.label}${g.id === 'sd14' ? '<small>trained on</small>' : g.seen ? '<small>same family</small>' : ''}</span>
            <span class="bar bar--a" data-auc="${g.a}" style="--v:${g.a}"><b>${f(g.a)}</b></span>
            <span class="bar bar--b" data-auc="${g.b}" style="--v:${g.b}"><b>${f(g.b)}</b></span>
          </li>`).join('');
  const html = readFileSync('index.html', 'utf8');
  const [pre, rest] = html.split('<!-- bars:start -->');
  const post = rest.split('<!-- bars:end -->')[1];
  writeFileSync('index.html', `${pre}<!-- bars:start -->${rows}\n          <!-- bars:end -->${post}`);
}
console.log('wrote data/deepfake.json' + (process.argv.includes('--html') ? ' + index.html bars' : ''));

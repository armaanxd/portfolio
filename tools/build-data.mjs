// Builds data/deepfake.json from the deepfake-detector CSVs. `--html` also rewrites the bars block in index.html.
import { readFileSync, writeFileSync } from 'node:fs';
const R = process.env.DF_RESULTS || `${process.env.HOME}/Projects/deepfake-detector/results`;
const csv = f => Object.fromEntries(readFileSync(`${R}/${f}`, 'utf8').trim().split('\n').slice(1)
  .map(l => l.split(',')).map(c => [c[0], c]));
const r3 = x => Math.round(Number(x) * 1000) / 1000;
const A = csv('metrics_A.csv'), B = csv('metrics_B_match.csv'), S = csv('shortcut_metadata.csv');
const LABEL = { sd14: 'SD 1.4', sd15: 'SD 1.5', wukong: 'Wukong', midjourney: 'Midjourney', glide: 'GLIDE', vqdm: 'VQDM', adm: 'ADM', biggan: 'BigGAN' };
const SEEN = ['sd14', 'sd15', 'wukong']; // trained on SD 1.4; SD 1.5 and Wukong are SD-based (README: in-distribution)
const ids = Object.keys(LABEL);
const order = [...SEEN, ...ids.filter(i => !SEEN.includes(i)).sort((x, y) => B[y][2] - B[x][2])]; // seen first, then unseen by CLIP AUC
const data = {
  generators: order.map(id => ({ id, label: LABEL[id], seen: SEEN.includes(id), a: r3(A[id][2]), b: r3(B[id][2]) })),
  shortcut: { raw: r3(S.raw[1]), matched: r3(S.proc_match[1]) },
};
writeFileSync('data/deepfake.json', JSON.stringify(data, null, 2) + '\n');

if (process.argv.includes('--html')) {
  const f = (id, M) => Number(M[id][2]).toFixed(2); // label from the raw value, not the 3dp-rounded one
  const rows = data.generators.map((g, i) => `
          <li class="gen${g.seen ? ' gen--seen' : ''}${g.a < 0.5 ? ' gen--flip' : ''}" style="--i:${i}">
            <span class="gen__name">${g.label}${g.id === 'sd14' ? '<small>trained on</small>' : g.seen ? '<small>same family</small>' : ''}</span>
            <span class="bar bar--a" data-auc="${g.a}"${g.a < 0.5 ? ` data-tag="${g.a < 0.45 ? 'below chance' : 'coin flip'}"` : ''} style="--v:${g.a}"><b>${f(g.id, A)}</b></span>
            <span class="bar bar--b" data-auc="${g.b}" style="--v:${g.b}"><b>${f(g.id, B)}</b></span>
          </li>`).join('');
  const html = readFileSync('index.html', 'utf8');
  const [pre, rest] = html.split('<!-- bars:start -->');
  const post = rest.split('<!-- bars:end -->')[1];
  writeFileSync('index.html', `${pre}<!-- bars:start -->${rows}\n          <!-- bars:end -->${post}`);
}
if (process.argv.includes('--html')) {
  const rows = data.generators.map(g => `
        <tr${g.a < 0.5 ? ' class="flip"' : ''}><th scope="row">${g.label}${g.id === 'sd14' ? ' <small>trained on</small>' : g.seen ? ' <small>same family</small>' : ''}</th><td class="num">${g.a.toFixed(3)}</td><td class="num">${g.b.toFixed(3)}</td></tr>`).join('');
  const html = readFileSync('deepfake.html', 'utf8');
  if (html.includes('<!-- table:start -->')) {
    const [pre, rest] = html.split('<!-- table:start -->');
    writeFileSync('deepfake.html', `${pre}<!-- table:start -->${rows}\n        <!-- table:end -->${rest.split('<!-- table:end -->')[1]}`);
  }
}
console.log('wrote data/deepfake.json' + (process.argv.includes('--html') ? ' + index.html bars' : ''));

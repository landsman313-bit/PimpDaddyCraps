import { Batch } from './sim.js';
let stop = false;
onmessage = async e => {
  const m = e.data; if (m.cmd === 'stop') { stop = true; return; }
  stop = false; const { systems, set, count, seed } = m;
  for (let i = 0; i < systems.length && !stop; i++) {
    const b = new Batch(systems[i], set, seed); let k = 20;
    while (b.n < count && !stop) {
      const t = performance.now(); b.run(Math.min(k, count - b.n)); const dt = performance.now() - t;
      k = Math.max(1, Math.min(200000, Math.round(k * 120 / Math.max(dt, 1)))); postMessage({ at: i, done: b.n }); await new Promise(r => setTimeout(r, 0));
    }
    if (b.n) postMessage({ at: i, result: b.result() });
  }
  postMessage({ finished: true, stopped: stop });
};

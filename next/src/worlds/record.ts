// Each milestone, written with the same points.
import { textTargets } from '../field';
import { $, N, boxOf, put, rng, still, type Rgb, type World } from '../util';
import type { Record_ } from '../work';

const GOLD: Rgb[] = [[255, 208, 110], [255, 180, 80], [255, 232, 170]];

export function record(data: Record_): World {
  const word = $('#r-word');
  const rand = rng(17), ph = Float32Array.from({ length: N }, () => rand() * Math.PI * 2);
  let targets: Float32Array = new Float32Array(N * 2), current = 0, changed = 0;
  const from = new Float32Array(N * 2), now_ = new Float32Array(N * 2);

  function write() {
    const box = boxOf('#record .stage');
    word.textContent = data.milestones[current][0];
    word.style.fontSize = '200px';
    const natural = word.getBoundingClientRect().width;
    const size = Math.min((200 * box.w * 0.96) / natural, box.h * 0.85);
    word.style.fontSize = `${size}px`;
    word.style.left = `${box.x + (box.w - (natural * size) / 200) / 2}px`;
    word.style.top = `${box.y + (box.h - size) / 2}px`;
    targets = textTargets([word], N);
  }
  const buttons = data.milestones.map(([value, title, context, group], i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = '<b></b><span></span><small></small>';
    b.children[0].textContent = value; b.children[1].textContent = title; b.children[2].textContent = `${context} · ${group}`;
    b.addEventListener('click', () => select(i));
    $('#r-list').append(b);
    return b;
  });
  function select(i: number) {
    current = i; from.set(now_); changed = performance.now();
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    write();
  }

  const world: World = {
    dirty: false,
    layout: write,
    enter() { buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === current))); changed = 0; },
    draw() {},
    frame(now, _dt, out) {
      const m = still ? 1 : Math.min(1, (now - changed) / 900), e = 1 - (1 - m) ** 3;
      const size = innerWidth < 700 ? 2.8 : 3.4;
      for (let i = 0; i < N; i++) {
        const lift = still ? 0 : Math.sin(Math.PI * e) * 60;
        const x = changed ? from[2 * i] + (targets[2 * i] - from[2 * i]) * e + Math.cos(ph[i]) * lift : targets[2 * i];
        const y = changed ? from[2 * i + 1] + (targets[2 * i + 1] - from[2 * i + 1]) * e + Math.sin(ph[i]) * lift : targets[2 * i + 1];
        now_[2 * i] = x; now_[2 * i + 1] = y;
        put(out, i, x, y, GOLD[i % 3], 1, size);
      }
    },
  };
  return world;
}

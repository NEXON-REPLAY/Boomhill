// 크레이지아케이드 샘플 키트 로더. 의존성 없음, ES module.
//
//   import { loadKit, drawSprite, streamAnim } from './kit.js';
//   const kit = await loadKit('./');                       // kit.json 과 시트를 모두 읽음
//   drawSprite(ctx, kit, 'characters', 'dao', 'walk_down', tMs, x, y);
//
// x, y 는 "칸의 왼쪽 위" 픽셀 좌표(칸 크기 kit.meta.cell_size = 40). 칸 사이를 움직이는 캐릭터는 소수 좌표를 그대로 넘기면 된다.

export async function loadKit(base = './') {
  const meta = await (await fetch(base + 'kit.json')).json();
  const images = {};
  const jobs = [];
  for (const group of ['characters', 'tiles', 'effects', 'items']) {
    for (const [id, s] of Object.entries(meta[group])) {
      const img = new Image();
      img.src = base + s.file;
      images[group + '/' + id] = img;
      jobs.push(img.decode());
    }
  }
  await Promise.all(jobs);
  return { meta, images };
}

// 애니메이션의 tMs 시점 프레임 번호. loop=false 면 끝나면 null, hold=true 면 끝난 뒤 마지막 프레임을 계속 돌려준다.
export function animFrame(anim, tMs, hold = false) {
  const total = anim.frame_ms.reduce((a, b) => a + b, 0);
  if (!anim.loop && tMs < 0) return null; // 아직 시작 전(물줄기 시작 지연 등)
  let t = anim.loop ? ((tMs % total) + total) % total : tMs;
  if (t >= total) return hold ? anim.frames[anim.frames.length - 1] : null;
  for (let i = 0; i < anim.frames.length; i++) {
    if (t < anim.frame_ms[i]) return anim.frames[i];
    t -= anim.frame_ms[i];
  }
  return null;
}

// 애니메이션이 끝났는지(반복 애니메이션은 늘 false).
export function animDone(kit, group, id, animName, tMs) {
  const a = kit.meta[group][id].animations[animName];
  return !a.loop && tMs >= animDuration(kit, group, id, animName);
}

// 칸 (col, row) 에 서 있는(또는 그 줄로 걸친) 것을 어느 줄에서 그릴지. kit.json draw_order 참고.
export function drawRowOf(kit, yPx) {
  const C = kit.meta.cell_size;
  return Math.floor((yPx + C - 1) / C);
}

// 애니메이션 길이(ms). loop=false 애니메이션이 끝나는 시점 계산용.
export function animDuration(kit, group, id, animName) {
  return kit.meta[group][id].animations[animName].frame_ms.reduce((a, b) => a + b, 0);
}

// 스프라이트 한 프레임을 칸 (x, y) 에 그린다. 그린 프레임 번호를 돌려준다(끝난 애니메이션이면 null).
// opts.hold = true: 반복하지 않는 애니메이션이 끝나면 마지막 프레임에 멈춰 계속 그린다(갇힘 물방울의 trap, 캐릭터 die 의 끝 등).
export function drawSprite(ctx, kit, group, id, animName, tMs, x, y, opts = {}) {
  const s = kit.meta[group][id];
  const anim = s.animations[animName];
  if (!anim) throw new Error(`${group}/${id}: 애니메이션 '${animName}' 없음. 있는 것: ${Object.keys(s.animations).join(', ')}`);
  const f = animFrame(anim, tMs, !!opts.hold);
  if (f == null) return null;
  drawFrame(ctx, kit, group, id, f, x, y);
  return f;
}

export function drawFrame(ctx, kit, group, id, f, x, y) {
  const s = kit.meta[group][id];
  const img = kit.images[group + '/' + id];
  const sx = (f % s.columns) * s.frame_w;
  const sy = Math.floor(f / s.columns) * s.frame_h;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, sx, sy, s.frame_w, s.frame_h,
    Math.round(x + s.offset.x), Math.round(y + s.offset.y), s.frame_w, s.frame_h);
}

// 물줄기 애니메이션 이름(원작 규칙).
// dir: 'C'(터진 칸) 또는 'L', 'U', 'R', 'D'. d: 터진 칸에서 떨어진 칸 수(1부터, 'C' 는 0). power: 물풍선의 세기.
// 가운데는 FireC{power}, 줄기는 Fire{dir}{power - d + 1}. 막혀서 줄기가 짧아져도 power 기준이다. 10 이상은 10.
export function streamAnim(dir, d, power) {
  const pad = (n) => String(Math.max(1, Math.min(10, n))).padStart(2, '0');
  return dir === 'C' ? 'FireC' + pad(power) : 'Fire' + dir + pad(power - d + 1);
}

// 줄기의 시작 지연(원작 규칙). 터진 칸에서 d 칸째 줄기는 (d - 1) 틱 늦게 시작한다.
export function streamDelayMs(kit, d) {
  return Math.max(0, d - 1) * kit.meta.tick_ms;
}

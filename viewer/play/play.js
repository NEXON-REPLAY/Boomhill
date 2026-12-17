// 미니게임 페이지: 게임마다 카드 하나. 게임 파일은 게임 자료 옆 catalog/starter.html 이고 이 화면 안에서 연다.
// 주소 끝의 #bnb, #bubblefighter 로 바로 열 수 있다. 게임을 늘리려면 PLAYS 에 한 줄을 더하고 그림을 viewer/play/<id>.webp 로 둔다.
(function () {
  'use strict';
  const PLAYS = [
    { id: 'bnb', title: '크레이지아케이드 물풍선 게임', about: '물풍선으로 상자를 부수고 몬스터를 모두 잡으면 이깁니다. 캐릭터와 맵 테마를 바꿀 수 있습니다.', keys: '방향키 이동, 스페이스 물풍선' },
    { id: 'bubblefighter', title: '버블파이터 물총 게임', about: '물방울로 좀비를 모두 가두면 이깁니다. 캐릭터, 무기, 장신구, 맵을 바꿀 수 있습니다.', keys: 'W A S D 이동, 스페이스 뛰기, 마우스를 끌어 둘러보기, 누르면 발사' },
  ];
  const $ = (id) => document.getElementById(id);
  const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  let rows = [], back = null;

  function route() {
    const p = rows.find((x) => '#' + x.id === location.hash);
    if (!p) {
      if ($('player').hidden) return;
      $('player').hidden = true;
      $('playFrame').src = 'about:blank';   // 게임을 멈춘다
      document.body.style.overflow = '';
      back?.focus();
      return;
    }
    back = document.getElementById('go-' + p.id);
    $('playTitle').textContent = p.title;
    $('playKeys').textContent = p.keys;
    $('playNew').href = p.url;
    $('player').hidden = false;
    document.body.style.overflow = 'hidden';
    $('playFrame').src = p.url;
  }
  const close = () => { history.replaceState(null, '', location.pathname + location.search); route(); };
  // 게임 화면에 바로 키가 들어가게 한다. Esc 는 어디서나 닫기
  const esc = (e) => { if (e.key === 'Escape' && !$('player').hidden) close(); };
  $('playFrame').addEventListener('load', () => {
    if ($('player').hidden) return;
    const w = $('playFrame').contentWindow;
    w.focus();
    try { w.addEventListener('keydown', esc); } catch { /* 다른 주소면 닫기 버튼으로 */ }
  });
  addEventListener('keydown', esc);
  $('playClose').onclick = close;
  addEventListener('hashchange', route);

  fetch('games/index.json').then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status)))).then((site) => {
    rows = PLAYS.flatMap((p) => {
      const g = site.games.find((x) => x.id === p.id && !x.pending);
      return g ? [{ ...p, game: g.title, url: g.base.replace(/2d\/$/, '') + 'catalog/starter.html', repo: g.repo?.url }] : [];
    });
    $('plays').replaceChildren(...rows.map((p) => {
      const open = () => { location.hash = p.id; };
      const card = el('article', { className: 'play-card' },
        el('button', { className: 'shot', type: 'button', onclick: open, tabIndex: -1 }, el('img', { src: 'viewer/play/' + p.id + '.webp', alt: p.title + ' 게임 장면', width: 960, height: 540 })),
        el('div', { className: 'body' }, el('h2', {}, p.title), el('p', {}, p.about), el('p', {}, '조작: ' + p.keys),
          el('div', { className: 'go' }, el('button', { type: 'button', id: 'go-' + p.id, onclick: open }, '바로 하기'),
            ...(p.repo ? [el('a', { href: p.repo + '/tree/main/catalog' }, '만든 방법과 코드')] : []))));
      card.dataset.game = p.id;
      return card;
    }));
    route();
  }).catch(() => { $('plays').replaceChildren(el('p', { className: 'lede' }, '게임 목록을 불러오지 못했습니다. 잠시 뒤 새로고침해 주세요.')); });
})();

# 크레이지아케이드 샘플 키트

Boomhill Open Assets 의 크레이지아케이드(BnB) 2D 에셋 중 **물풍선 게임 한 판을 만들 만큼**을 골라, 바로 그릴 수 있게 정리한 키트입니다.
원본 그림은 [크레이지아케이드 저장소](https://nexon-replay.github.io/Boomhill-BnB/)에 있고, 이 키트는 그중 일부를 합성하고 다시 배열한 것입니다.

이용 조건은 이 저장소의 [LICENSE](https://github.com/NEXON-REPLAY/Boomhill/blob/main/LICENSE) 와 [NOTICE](https://github.com/NEXON-REPLAY/Boomhill/blob/main/NOTICE) 를 따릅니다.
결과물의 출처와 저작권 표기는 NOTICE 에 링크된 출처 및 저작권 표기 가이드와 콘텐츠 고유번호 표기 가이드를 따릅니다.

## AI 가 읽는 순서

1. 이 파일
2. `kit.json`: 모든 스프라이트의 이름, 프레임, 애니메이션, 게임 수치
3. `kit.js`: 로더와 그리기 함수
4. `preview.html`: 모든 스프라이트를 실제로 그려 보는 예

이 키트에 없는 그림이 필요할 때만 [AI 안내(llms.txt)](https://nexon-replay.github.io/Boomhill/llms.txt) 를 보세요.

## 핵심 규칙

- 칸 하나는 **40×40 픽셀**(`kit.json` 의 `cell_size`)입니다. 맵 크기는 자유입니다. 모든 좌표는 칸의 왼쪽 위 픽셀입니다.
- 모든 시트는 **프레임 크기가 균일**하고, 그릴 위치 보정값 `offset` 이 미리 계산돼 있습니다.
  프레임 i 를 시트에서 `(i % columns × frame_w, ⌊i / columns⌋ × frame_h)` 로 잘라 `(칸x + offset.x, 칸y + offset.y)` 에 그립니다. `kit.js` 의 `drawSprite` 가 이 일을 합니다.
- 픽셀 그림이므로 보간을 끕니다(`imageSmoothingEnabled = false`, CSS `image-rendering: pixelated`).
- 시간 단위는 원작과 같은 30ms 틱(`kit.json` 의 `tick_ms`)입니다.

### 캔버스 여백

집, 나무, 캐릭터는 칸 위로 솟습니다. 가장 큰 것은 **위로 69px**(`kit.json` 의 `overhang.top`)입니다.
맨 윗줄이 잘리지 않게 캔버스 위쪽에 `overhang.top` 만큼 여백을 두고, 맵을 그 아래부터 그리세요(`ctx.translate(0, overhang.top)`). 좌우와 아래는 15px 이하라 보통 무시해도 됩니다.

### 그리는 순서 (`kit.json` 의 `draw_order`)

1. 바닥(`grass`, `road` 등)을 맵 전체에 먼저 그립니다.
2. 그다음 **위쪽 줄부터 아래쪽 줄로**, 한 줄 안에서는 이 순서로 그립니다.
   아이템, 블록(부서지는 중이면 `break`), 물풍선, 물줄기, 캐릭터, 갇힘 물방울
3. 칸 사이를 움직이는 캐릭터는 몸 아래쪽이 걸친 줄에서 그립니다: `drawRowOf(kit, y)`.

## 들어 있는 것

| 묶음 | id | 애니메이션 |
|---|---|---|
| characters | `dao` 다오, `bazzi` 배찌, `dizni` 디지니, `marid` 마리드 | `walk_down/up/left/right`(반복), `idle_down/up/left/right`, `trapped`(물풍선에 갇힘, 반복), `release`(구출), `die`, `faint`, `hurrah`(승리) |
| tiles | `grass`, `grass_alt`, `road` (바닥) | `default` |
| tiles | `box_red`, `box_orange` (부서짐, `kind: breakable`) | `default`, `break` |
| tiles | `house_red`, `house_blue`, `tree` (막힘, `kind: solid`) | `default` |
| effects | `balloon` 놓인 물풍선 | `idle`(반복) |
| effects | `stream` 물줄기 | `FireC01~10`, `FireL/U/R/D01~10`. 이름은 `streamAnim()` 으로 고릅니다 |
| effects | `trap_bubble` 갇힌 캐릭터를 감싸는 물방울 | `trap`, `pop_die`, `pop_rescue` |
| items | `balloon_up` 물풍선, `power_up` 물약, `speed_up` 롤러스케이트, `max_power` | `default` |

캐릭터 시트는 원본의 부위 레이어를 **원작 순서대로 이미 합성**한 것입니다(얼굴, 몸, 머리 순서로, 부위마다 Static 다음 Adjust). 레이어를 신경 쓸 필요가 없습니다.

## 물줄기 그리는 법

물풍선이 터지면:
- 터진 칸: `streamAnim('C', 0, power)`. `power` 는 **물풍선의 세기**입니다.
- 네 방향: 터진 칸에서 `d` 칸째(`d = 1..n`)에 `streamAnim(dir, d, power)` 를 재생합니다(`dir` 은 `'L'`, `'U'`, `'R'`, `'D'`).
  `n` 은 그 방향으로 **실제로 뻗은 칸 수**입니다. 막힌 블록(`kind: solid`) 앞에서 멈추고, 부서지는 상자(`kind: breakable`)는 그 칸까지 포함하고 멈춥니다.
  이름은 막혀서 짧아져도 **power 기준**이라, 끝까지 뻗은 줄기만 끝 칸이 `…01`(줄기 끝 모양)이 됩니다.
- 줄기는 멀수록 조금씩 늦게 시작합니다. `d` 칸째는 `streamDelayMs(kit, d)` 만큼 늦게 재생을 시작하세요(1칸 30ms).

모든 물줄기 애니메이션은 반복하지 않고 0.3~0.6초 뒤 끝납니다. `drawSprite` 가 null 을 돌려주면 끝난 것입니다.

## 갇힘, 구출, 탈락

캐릭터가 물줄기에 맞으면:
- 캐릭터 `trapped` 를 반복 재생하고, 그 위에 `trap_bubble` 의 `trap` 을 `{ hold: true }` 로 재생합니다(커진 뒤 마지막 프레임에 멈춤).
- 갇힌 직후 `trapped_grace_ms`(480ms) 동안은 구출이나 탈락 판정을 하지 않습니다.
- `trapped_ms_before_die`(6초)가 지나면 `pop_die` 와 함께 탈락합니다. 마지막 `trapped_warning_ms`(1.5초) 동안 물방울이 점점 진해집니다.
- 그 전에 같은 편이 닿으면 `pop_rescue` 와 캐릭터 `release` 를 재생하고 걷기로 돌아갑니다.

```js
drawSprite(ctx, kit, 'characters', 'bazzi', 'trapped', t, x, y);
drawSprite(ctx, kit, 'effects', 'trap_bubble', 'trap', t, x, y, { hold: true });
```

반복하지 않는 애니메이션이 끝났는지는 `animDone(kit, group, id, anim, t)` 로 확인합니다.

## 게임 수치 (`kit.json` 의 `game_defaults`)

원작 수치입니다. 캐릭터별 능력치는 다오 기준입니다.

| 항목 | 값 |
|---|---|
| 물풍선이 터지기까지 | 2.8초 |
| 이동 속도 | 틱당 5px(초당 약 4.2칸), 최대 7 |
| 롤러스케이트 | 이동 속도 +1 |
| 동시에 놓을 수 있는 물풍선 | 처음 1개, 최대 10개 |
| 물줄기 세기 | 처음 1, 최대 7 |
| 갇힌 뒤 탈락까지 | 6초 |
| 상자에서 나오는 아이템 비율 | 물풍선 3650, 물약 2800, 롤러스케이트 2000, 최대 물줄기 150 (상대 비율) |

`confirmed: false` 로 표시한 두 값(물줄기가 판정을 가지는 시간 0.5초, 상자에서 아이템이 나올 확률 35%)은 원작에서 확정되지 않은 제안값입니다. 필요에 맞게 바꿔 쓰세요.

## 참고: 원작 데이터로 확정되지 않은 값

원작 기준으로 확인한 것: 레이어 합성 순서, 칸 기준점(칸 왼쪽, 칸 위쪽 + 39), 물줄기 번호와 시작 지연, 갇힘과 구출과 탈락의 애니메이션과 시간, 위 게임 수치, 아이템 효과.

아직 확정되지 않은 것:
- `trap_bubble` 의 `trap` 프레임 간격(80ms)
- 캐릭터 `die`(쓰러지는 긴 동작)가 원작 게임 안에서 쓰인 곳
- `game_defaults` 에서 `confirmed: false` 인 값

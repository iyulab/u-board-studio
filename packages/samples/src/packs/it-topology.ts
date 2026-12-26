// A service's servers in the order a request passes them, each drawn as the face it shows in a rack: twenty lamps, lit as
// far as its CPU. A link is as wide as it is loaded; on a pale ground the one busy path is the only colour, which is the
// answer to why the response time above is what it is.

import type { Board, Query } from '@iyulab/u-board/domain';
import { CONDENSED, FIGURES, WORDS } from '../drawing-kit.js';
import type { SamplePack } from '../sample-pack.js';
import { snapshot } from '../snapshots/it-topology.js';

const board: Board = {
  board: {
    theme: 'light',
    accent: '#14161a',
    skin: { palette: { paper: '#e6e9e4', ink: '#14161a', muted: '#5b625c', rule: '#c3c9c1', backdrop: '#e6e9e4' }, font: WORDS },
    fonts: [CONDENSED],
  },
  statuses: {
    up: { tone: 'idle', label: '정상' },
    degraded: { tone: 'warn', label: '저하' },
    down: { tone: 'alarm', label: '중단' },
    ok: { tone: 'idle', label: '정상' },
    busy: { tone: 'warn', label: '혼잡', emphasis: 'blink' },
  },
  elements: {
    server: {
      template: '<article class="{{state}}" style="--c:{{cpu}}"><h2>{{name}}</h2><b>{{cpu}}<small>%</small></b><i></i></article>',
      style: `article{position:relative;height:100%;box-sizing:border-box;padding:14px 18px;background:#14161a;color:#f2f5f0;border-radius:5px;font-family:${WORDS};--on:#a9e5b6}h2{margin:0;font-size:20px;font-weight:700;white-space:nowrap}b{position:absolute;right:16px;top:12px;font:600 44px/1 ${FIGURES}}small{font-size:20px;margin-left:2px}i{position:absolute;left:18px;right:18px;bottom:16px;height:22px;background:linear-gradient(90deg,var(--on) calc(1% * var(--c)),#363b41 0);-webkit-mask:repeating-linear-gradient(90deg,#000 0 6px,transparent 6px 10px);mask:repeating-linear-gradient(90deg,#000 0 6px,transparent 6px 10px)}.degraded{--on:#ff8a1f;box-shadow:0 0 0 5px #ff6a00}.degraded b{color:#ffa552}.down{--on:#ff4b3e;box-shadow:0 0 0 5px #e02a1c}`,
      props: { name: 'string', state: 'string', cpu: 'number' },
    },
    net: { template: '<p>인터넷</p>', style: `p{margin:0;height:100%;display:grid;place-items:center;border:5px solid #14161a;box-sizing:border-box;border-radius:50%;color:#14161a;font:700 22px/1 ${WORDS}}` },
    slow: {
      template: '<section><h1>응답 시간 p95</h1><p><b>{{ms}}</b>ms</p></section>',
      style: `section{height:100%;color:#14161a;font-family:${WORDS}}h1{margin:0 0 18px;font-size:30px;font-weight:700}p{margin:0;display:flex;align-items:flex-end;gap:10px;font:600 52px/.8 ${FIGURES}}b{font:600 220px/.76 ${FIGURES};letter-spacing:-.04em;margin-left:-6px;color:#e65300}`,
      props: { ms: 'number' },
    },
    figures: {
      template: '<dl><div><dt>요청 / 초</dt><dd>{{rps | grouped:0}}</dd></div><div><dt>오류율</dt><dd>{{err | fixed:1}}%</dd></div><div><dt>열린 경보</dt><dd>{{alerts}}</dd></div></dl>',
      style: `dl{height:100%;margin:0;display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:28px;font-family:${WORDS};color:#14161a}div{border-top:4px solid #14161a;padding-top:12px}dt{font-size:20px;font-weight:700}dd{margin:8px 0 0;font:600 84px/1 ${FIGURES}}`,
      props: { rps: 'number', err: 'number', alerts: 'number' },
    },
  },
  data: {
    summary: { from: 'nms', path: '/nms/summary', time: 'updatedAt', fresh: 120, fields: { requestsPerSecond: {}, p95Ms: {}, errorRate: {}, openAlerts: {} } },
    links: { from: 'nms', path: '/nms/links', list: '/value', key: 'id', time: 'updatedAt', fresh: 120, fields: { state: { state: { ok: 'ok', busy: 'busy', down: 'down', '*': 'ok' } }, mbps: { format: 'number:0' }, utilization: {} } },
    servers: { from: 'nms', path: '/nms/servers', list: '/value', key: 'id', time: 'updatedAt', fresh: 120, fields: { name: {}, cpu: {}, state: { state: { up: 'up', degraded: 'degraded', down: 'down', '*': 'up' } } } },
    traffic: { from: 'nms', path: '/nms/traffic', list: '/value', fresh: 120, answerTime: '/updatedAt', fields: { t: { format: 'time' }, mbps: { label: '인터넷 회선' } } },
  } satisfies Record<string, Query>,
  parts: {
    slow: { as: 'element', element: 'slow', of: 'summary', bind: { ms: 'p95Ms' } },
    figures: { as: 'element', element: 'figures', of: 'summary', bind: { rps: 'requestsPerSecond', err: 'errorRate', alerts: 'openAlerts' } },
    net: { as: 'element', element: 'net' },
    server: { as: 'element', element: 'server', each: 'servers', bind: { name: 'name', cpu: 'cpu', state: 'state.status' } },
    traffic: { as: 'chart.line', of: 'traffic', title: '인터넷 회선 (Mbps)', frame: 'none', x: 't', y: 'mbps', xAxisType: 'time', xFormat: 'time', valueAxisZero: false, legend: false, colors: ['#14161a'] },
  },
  layout: {
    kind: 'canvas',
    size: [1600, 900],
    place: {
      slow: [48, 48, 560, 256],
      figures: [840, 48, 712, 172],
      net: [48, 420, 124, 124],
      server: {
        fw: [218, 432, 190, 100], lb: [462, 432, 222, 100],
        'web-01': [742, 322, 190, 100], 'web-02': [742, 542, 190, 100],
        'was-01': [1012, 322, 200, 100], 'was-02': [1012, 542, 200, 100],
        'db-primary': [1332, 432, 220, 100], cache: [1332, 592, 220, 100], 'db-replica': [1332, 272, 220, 100],
      },
      traffic: [48, 712, 1504, 150],
    },
    links: Object.fromEntries(
      (
        [
          ['isp-fw', 'net', 'server/fw'],
          ['fw-lb', 'server/fw', 'server/lb'],
          ['lb-web-01', 'server/lb', 'server/web-01'],
          ['lb-web-02', 'server/lb', 'server/web-02'],
          ['web-01-was-01', 'server/web-01', 'server/was-01'],
          ['web-02-was-02', 'server/web-02', 'server/was-02'],
          ['was-01-db', 'server/was-01', 'server/db-primary'],
          ['was-02-cache', 'server/was-02', 'server/cache'],
          ['was-02-db', 'server/was-02', 'server/db-primary'],
          ['db-repl', 'server/db-primary', 'server/db-replica'],
        ] as const
      ).map(([id, from, to]) => [id, { from, to, of: `links[${id}]`, show: 'state', weight: { field: 'utilization', bands: [5, 25, 9, 50, 14, 80, 22] }, route: 'orthogonal' }]),
    ),
  },
};

export const itTopology: SamplePack = {
  id: "it-topology",
  title: {
    "ko": "서비스 운영 토폴로지",
    "en": "Service operations topology"
  },
  field: {
    "ko": "IT 운영",
    "en": "IT operations"
  },
  kind: {
    "ko": "서버 앞면으로 그린 구성도",
    "en": "A topology drawn in server faces"
  },
  domain: "it",
  styles: [
    "drawing",
    "print"
  ],
  summary: {
    "ko": "인터넷에서 데이터베이스까지 서버를 랙에 꽂힌 앞면으로 — 막대 불빛이 CPU만큼 켜지고, 선의 굵기가 회선 사용률입니다. 붐비는 길만 주황으로 달아올라 느려진 까닭이 어디인지 보입니다. 위에는 응답 시간을 크게, 아래에는 인터넷 회선. 예시 데이터입니다.",
    "en": "Servers from the internet to the database as the faces they show in a rack — lamps lit as far as the CPU, a line as wide as its link is loaded. Only a busy path glows orange, which is where the slowness comes from. The response time large on top, the internet line below. Example data."
  },
  connectors: [
    {
      "key": "nms",
      "name": "예시 서버·네트워크 감시 API",
      "example": true,
      "attribution": {
        "text": "예시 데이터 — 실제 서비스가 아닙니다"
      }
    }
  ],
  board,
  snapshot,
};

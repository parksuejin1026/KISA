const common = [
  [150, 20],
  [80, 78],
  [215, 78],
  [35, 136],
  [167, 136],
  [257, 136],
]
const edges = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 4],
  [2, 5],
]
const diagrams = {
  short: {
    points: common,
    edges,
    description: 'A의 왼쪽과 오른쪽 자식은 B, C. B의 왼쪽 자식은 D. C의 왼쪽과 오른쪽 자식은 E, F.',
  },
  tree: {
    points: [...common, [125, 194], [210, 194]],
    edges: [...edges, [4, 6], [4, 7]],
    description:
      'A의 왼쪽과 오른쪽 자식은 B, C. B의 왼쪽 자식은 D. C의 두 자식은 E, F. E의 두 자식은 G, H.',
  },
  degree: {
    points: [
      [140, 20],
      [65, 78],
      [210, 78],
      [145, 136],
      [210, 136],
      [275, 136],
      [107, 194],
      [183, 194],
    ],
    edges: [
      [0, 1],
      [0, 2],
      [2, 3],
      [2, 4],
      [2, 5],
      [3, 6],
      [3, 7],
    ],
    description: 'A의 자식은 B, C. C의 자식은 D, E, F. D의 자식은 G, H.',
  },
  module: {
    points: [
      [150, 20],
      [55, 78],
      [150, 78],
      [245, 78],
      [25, 136],
      [150, 136],
      [100, 194],
      [200, 194],
    ],
    edges: [
      [0, 1],
      [0, 2],
      [0, 3],
      [1, 4],
      [1, 5],
      [2, 5],
      [3, 5],
      [5, 6],
      [5, 7],
    ],
    description: 'A는 B, C, D를 호출한다. B는 E와 F를, C와 D는 각각 F를 호출한다. F는 G와 H를 호출한다.',
  },
  expression: {
    labels: '+**/ABCDE',
    points: [
      [205, 20],
      [150, 74],
      [100, 128],
      [60, 182],
      [24, 236],
      [96, 236],
      [160, 182],
      [210, 128],
      [260, 74],
    ],
    edges: [
      [0, 1],
      [0, 8],
      [1, 2],
      [1, 7],
      [2, 3],
      [2, 6],
      [3, 4],
      [3, 5],
    ],
    description:
      '루트 +의 자식은 곱셈과 E. 이 곱셈의 자식은 다시 곱셈과 D. 아래쪽 곱셈의 자식은 나눗셈과 C. 나눗셈의 자식은 A와 B.',
  },
}
export default function Diagram({ type }) {
  const { points, edges, labels = 'ABCDEFGH', description } = diagrams[type]
  const height = Math.max(...points.map((p) => p[1])) + 20
  return (
    <svg className="diagram" role="img" aria-label={description} viewBox={'0 0 300 ' + height}>
      {edges.map(([a, b]) => (
        <line
          key={a + '-' + b}
          x1={points[a][0]}
          y1={points[a][1]}
          x2={points[b][0]}
          y2={points[b][1]}
          stroke="var(--muted)"
        />
      ))}
      {points.map(([x, y], i) => (
        <g key={i} transform={'translate(' + x + ' ' + y + ')'}>
          <rect
            x="-17"
            y="-17"
            width="34"
            height="34"
            rx={type === 'module' ? 4 : 17}
            fill="var(--soft)"
            stroke="var(--blue)"
          />
          <text textAnchor="middle" y="6" fill="var(--text)" fontWeight="650" fontSize="18">
            {labels[i]}
          </text>
        </g>
      ))}
    </svg>
  )
}

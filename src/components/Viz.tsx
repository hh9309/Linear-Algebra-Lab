import React from 'react'
import type { Matrix, Vec } from '../lib/linalg'
import { fmtNum } from '../lib/linalg'

const AX = '#CBD5E1'
const GRID = '#EEF2F7'
const INK = '#334155'
const BLUE = '#2563EB'
const TEAL = '#0D9488'
const ROSE = '#E11D48'
const AMBER = '#D97706'

function use2D(viewW: number, viewH: number, scale = 42) {
  const cx = viewW / 2, cy = viewH / 2
  return {
    X: (x: number) => cx + x * scale,
    Y: (y: number) => cy - y * scale,
    cx, cy, scale,
  }
}

const Arrow: React.FC<{
  x1: number; y1: number; x2: number; y2: number; color: string; label?: string; dashed?: boolean; width?: number
}> = ({ x1, y1, x2, y2, color, label, dashed, width = 2 }) => {
  const dx = x2 - x1, dy = y2 - y1
  const len = Math.hypot(dx, dy) || 1
  const ux = dx / len, uy = dy / len
  const head = 8
  const bx = x2 - ux * head, by = y2 - uy * head
  const px = -uy * 4, py = ux * 4
  return <g>
    <line x1={x1} y1={y1} x2={bx} y2={by} stroke={color} strokeWidth={width}
      strokeDasharray={dashed ? '5 4' : undefined} strokeLinecap="round" />
    <polygon points={`${x2},${y2} ${bx + px},${by + py} ${bx - px},${by - py}`} fill={color} />
    {label && <text x={x2 + ux * 12 + 4} y={y2 + uy * 12 + 4} fontSize="11"
      fontFamily="JetBrains Mono, monospace" fontWeight="600" fill={color}>{label}</text>}
  </g>
}

const Grid: React.FC<{ w: number; h: number; scale: number }> = ({ w, h, scale }) => {
  const { X, Y } = use2D(w, h, scale)
  const xs: number[] = [], ys: number[] = []
  for (let i = -12; i <= 12; i++) {
    const x = X(i); if (x >= 0 && x <= w) xs.push(x)
    const y = Y(i); if (y >= 0 && y <= h) ys.push(y)
  }
  return <g>
    {xs.map((x, i) => <line key={'x' + i} x1={x} y1={0} x2={x} y2={h} stroke={x === X(0) ? '#94A3B8' : GRID} strokeWidth={x === X(0) ? 1.3 : 1} />)}
    {ys.map((y, i) => <line key={'y' + i} x1={0} y1={y} x2={w} y2={y} stroke={y === Y(0) ? '#94A3B8' : GRID} strokeWidth={y === Y(0) ? 1.3 : 1} />)}
    <text x={w - 16} y={Y(0) - 6} fontSize="10" fill="#94A3B8" fontFamily="JetBrains Mono">x</text>
    <text x={X(0) + 7} y={14} fontSize="10" fill="#94A3B8" fontFamily="JetBrains Mono">y</text>
  </g>
}

// 1. 2×2 线性变换：单位正方形 → 变换后平行四边形
export const LinearTransform2D: React.FC<{
  A: Matrix; vec?: Vec; scale?: number
}> = ({ A, vec = [1, 1], scale = 46 }) => {
  const w = 420, h = 300
  const { X, Y } = use2D(w, h, scale)
  const a = A[0][0], b = A[1][0], c = A[0][1], d = A[1][1] // 列向量
  const p1 = [a, b], p2 = [c, d], p3 = [a + c, b + d]
  const det = a * d - b * c
  const tv = [a * vec[0] + c * vec[1], b * vec[0] + d * vec[1]]
  return <svg viewBox={`0 0 ${w} ${h}`} className="w-full rounded-lg border border-slate-100 bg-white">
    <Grid w={w} h={h} scale={scale} />
    {/* 原单位正方形 */}
    <polygon points={`${X(0)},${Y(0)} ${X(1)},${Y(0)} ${X(1)},${Y(1)} ${X(0)},${Y(1)}`}
      fill="#F1F5F9" stroke="#94A3B8" strokeWidth="1.2" strokeDasharray="4 3" />
    {/* 变换后平行四边形 */}
    <polygon points={`${X(0)},${Y(0)} ${X(p1[0])},${Y(p1[1])} ${X(p3[0])},${Y(p3[1])} ${X(p2[0])},${Y(p2[1])}`}
      fill={det < 0 ? 'rgba(225,29,72,0.12)' : 'rgba(37,99,235,0.12)'}
      stroke={det < 0 ? ROSE : BLUE} strokeWidth="1.8" />
    <Arrow x1={X(0)} y1={Y(0)} x2={X(p1[0])} y2={Y(p1[1])} color={BLUE} label="Ae₁" />
    <Arrow x1={X(0)} y1={Y(0)} x2={X(p2[0])} y2={Y(p2[1])} color={TEAL} label="Ae₂" />
    <Arrow x1={X(0)} y1={Y(0)} x2={X(vec[0])} y2={Y(vec[1])} color="#94A3B8" dashed label="v" />
    <Arrow x1={X(0)} y1={Y(0)} x2={X(tv[0])} y2={Y(tv[1])} color={AMBER} label="Av" />
    <circle cx={X(0)} cy={Y(0)} r="3" fill={INK} />
    <g transform={`translate(12, 12)`}>
      <rect width="176" height="24" rx="5" fill="rgba(255,255,255,0.9)" stroke="#E2E8F0" />
      <text x="9" y="16" fontSize="11" fill={INK} fontFamily="JetBrains Mono">
        det(A) = {fmtNum(det, 2)} · 面积缩放
      </text>
    </g>
  </svg>
}

// 2. 向量组 2D 图
export const VectorPlot2D: React.FC<{ vectors: Vec[]; dependent?: boolean }> = ({ vectors, dependent }) => {
  const w = 420, h = 300, scale = 46
  const { X, Y } = use2D(w, h, scale)
  const colors = [BLUE, TEAL, AMBER, ROSE, '#7C3AED']
  const v2 = vectors.filter(v => v.length >= 2)
  const [v1, v2nd] = v2
  const spanParallelogram = v1 && v2nd && !dependent
    ? <polygon
        points={`${X(0)},${Y(0)} ${X(v1[0])},${Y(v1[1])} ${X(v1[0] + v2nd[0])},${Y(v1[1] + v2nd[1])} ${X(v2nd[0])},${Y(v2nd[1])}`}
        fill="rgba(37,99,235,0.08)" stroke="#BFDBFE" strokeWidth="1" strokeDasharray="3 3" />
    : null
  const lineVec = dependent && v1 && v2nd ? v2nd : null
  return <svg viewBox={`0 0 ${w} ${h}`} className="w-full rounded-lg border border-slate-100 bg-white">
    <Grid w={w} h={h} scale={scale} />
    {spanParallelogram}
    {lineVec && <line x1={X(-lineVec[0] * 3)} y1={Y(-lineVec[1] * 3)}
      x2={X(lineVec[0] * 3)} y2={Y(lineVec[1] * 3)}
      stroke={BLUE} strokeWidth="1.2" strokeDasharray="5 4" opacity="0.55" />}
    {v2.map((v, i) => (
      <Arrow key={i} x1={X(0)} y1={Y(0)} x2={X(v[0])} y2={Y(v[1])}
        color={colors[i % colors.length]} label={`α${i + 1}`} />
    ))}
    <circle cx={X(0)} cy={Y(0)} r="3" fill={INK} />
    <g transform="translate(12,12)">
      <rect width="150" height="24" rx="5" fill="rgba(255,255,255,0.9)" stroke="#E2E8F0" />
      <text x="9" y="16" fontSize="11" fill={dependent ? ROSE : TEAL} fontWeight="600">
        {dependent ? '共线 · 线性相关' : '张成平面 · 线性无关'}
      </text>
    </g>
  </svg>
}

// 3. 特征值几何：单位圆经 2×2 对称矩阵映射为椭圆，标出特征向量不变方向
export const EigenPlot2D: React.FC<{ A: Matrix; eigen: { value: number; vector: Vec }[] }> = ({ A, eigen }) => {
  const w = 420, h = 300, scale = 44
  const { X, Y } = use2D(w, h, scale)
  const pts = Array.from({ length: 73 }, (_, k) => {
    const t = k * Math.PI * 2 / 72
    const x = Math.cos(t), y = Math.sin(t)
    return [A[0][0] * x + A[0][1] * y, A[1][0] * x + A[1][1] * y]
  })
  const poly = pts.map(p => `${X(p[0])},${Y(p[1])}`).join(' ')
  return <svg viewBox={`0 0 ${w} ${h}`} className="w-full rounded-lg border border-slate-100 bg-white">
    <Grid w={w} h={h} scale={scale} />
    <circle cx={X(0)} cy={Y(0)} r={scale} fill="none" stroke="#94A3B8" strokeWidth="1.2" strokeDasharray="4 3" />
    <polygon points={poly} fill="rgba(37,99,235,0.10)" stroke={BLUE} strokeWidth="1.8" />
    {eigen.map((e, i) => {
      const nm = Math.hypot(e.vector[0], e.vector[1]) || 1
      const ux = e.vector[0] / nm, uy = e.vector[1] / nm
      const L = 2.9
      return <g key={i}>
        <line x1={X(-ux * L)} y1={Y(-uy * L)} x2={X(ux * L)} y2={Y(uy * L)}
          stroke={i === 0 ? TEAL : ROSE} strokeWidth="1.2" strokeDasharray="5 3" opacity="0.7" />
        <Arrow x1={X(0)} y1={Y(0)} x2={X(ux * Math.abs(e.value))} y2={Y(uy * Math.abs(e.value))}
          color={i === 0 ? TEAL : ROSE} label={`λ${i + 1}=${fmtNum(e.value, 2)}`} />
      </g>
    })}
    <circle cx={X(0)} cy={Y(0)} r="3" fill={INK} />
  </svg>
}

// 4. 二次型等值线 q(x,y)=ax²+2bxy+cy²
export const QuadContour2D: React.FC<{ A: Matrix }> = ({ A }) => {
  const w = 420, h = 300, scale = 48
  const { X, Y } = use2D(w, h, scale)
  const a = A[0][0], b = (A[0][1] + A[1][0]) / 2, c = A[1][1]
  const det = a * c - b * b
  const levels = [0.6, 1.5, 3, 5]
  const paths: { level: number; d: string }[] = []
  const N = 160, R = 4.2
  for (const level of levels) {
    let seg = ''; let pen = false
    for (let i = 0; i <= N; i++) {
      const t = (i / N) * Math.PI * 2
      // 由 q(x,y)=level 沿射线求交点 r = sqrt(level / q(cosθ,sinθ))
      const dx = Math.cos(t), dy = Math.sin(t)
      const q = a * dx * dx + 2 * b * dx * dy + c * dy * dy
      if (q > 1e-6) {
        const r = Math.min(R, Math.sqrt(level / q))
        seg += `${pen ? 'L' : 'M'}${X(r * dx).toFixed(1)},${Y(r * dy).toFixed(1)} `
        pen = true
      } else { pen = false }
    }
    if (seg) paths.push({ level, d: seg })
  }
  // 特征向量轴
  const tr = a + c, disc = Math.sqrt((a - c) ** 2 + 4 * b * b)
  const l1 = tr / 2 + disc / 2, l2 = tr / 2 - disc / 2
  const eigVec = (l: number): Vec => {
    if (Math.abs(b) > 1e-8) return [b, l - a]
    return Math.abs(a - l) < 1e-8 ? [1, 0] : [0, 1]
  }
  const e1 = eigVec(l1), e2 = eigVec(l2)
  const n1 = Math.hypot(...e1) || 1, n2 = Math.hypot(...e2) || 1
  return <svg viewBox={`0 0 ${w} ${h}`} className="w-full rounded-lg border border-slate-100 bg-white">
    <Grid w={w} h={h} scale={scale} />
    {paths.map((p, i) => <path key={i} d={p.d} fill="none" stroke={BLUE}
      strokeWidth={i === 0 ? 1.8 : 1.1} opacity={0.75 - i * 0.13} />)}
    <line x1={X(-e1[0] / n1 * 3.2)} y1={Y(-e1[1] / n1 * 3.2)}
      x2={X(e1[0] / n1 * 3.2)} y2={Y(e1[1] / n1 * 3.2)}
      stroke={TEAL} strokeWidth="1.3" strokeDasharray="5 3" />
    <line x1={X(-e2[0] / n2 * 3.2)} y1={Y(-e2[1] / n2 * 3.2)}
      x2={X(e2[0] / n2 * 3.2)} y2={Y(e2[1] / n2 * 3.2)}
      stroke={AMBER} strokeWidth="1.3" strokeDasharray="5 3" />
    <text x={X(e1[0] / n1 * 3.2) + 4} y={Y(e1[1] / n1 * 3.2) - 4} fontSize="10" fill={TEAL} fontFamily="JetBrains Mono">
      λ₁={fmtNum(l1, 2)}
    </text>
    <g transform="translate(12,12)">
      <rect width="168" height="24" rx="5" fill="rgba(255,255,255,0.9)" stroke="#E2E8F0" />
      <text x="9" y="16" fontSize="11" fill={INK} fontFamily="JetBrains Mono">
        q = {fmtNum(a)}x² + {fmtNum(2 * b)}xy + {fmtNum(c)}y²
      </text>
    </g>
    <text x="12" y={h - 10} fontSize="10" fill="#94A3B8">
      {det > 1e-8 && a > 0 ? '正定 · 闭合椭圆等值线' : det < -1e-8 ? '不定 · 双曲型鞍点' : '退化 / 半定 · 抛物柱面'}
    </text>
  </svg>
}

// 5. 二维线性方程组几何
export const SystemGeometry2D: React.FC<{ A: Matrix; b: Vec }> = ({ A, b }) => {
  const w = 420, h = 300, scale = 44
  const { X, Y } = use2D(w, h, scale)
  const lines = [
    { a: A[0][0], c: A[0][1], d: b[0], color: BLUE, name: 'L₁' },
    { a: A[1][0], c: A[1][1], d: b[1], color: TEAL, name: 'L₂' },
  ]
  const det = A[0][0] * A[1][1] - A[0][1] * A[1][0]
  const sol = Math.abs(det) > 1e-9
    ? [(b[0] * A[1][1] - A[0][1] * b[1]) / det, (A[0][0] * b[1] - b[0] * A[1][0]) / det]
    : null
  return <svg viewBox={`0 0 ${w} ${h}`} className="w-full rounded-lg border border-slate-100 bg-white">
    <Grid w={w} h={h} scale={scale} />
    {lines.map((L, i) => {
      const hasA = Math.abs(L.a) > 1e-9, hasC = Math.abs(L.c) > 1e-9
      let p1: [number, number], p2: [number, number]
      if (hasC && hasA) { p1 = [-5, (L.d + 5 * L.a) / L.c]; p2 = [5, (L.d - 5 * L.a) / L.c] }
      else if (hasA) { const x = L.d / L.a; p1 = [x, -5]; p2 = [x, 5] }
      else { const y = L.d / L.c; p1 = [-5, y]; p2 = [5, y] }
      return <line key={i} x1={X(p1[0])} y1={Y(p1[1])} x2={X(p2[0])} y2={Y(p2[1])}
        stroke={L.color} strokeWidth="2" />
    })}
    {sol && <g>
      <circle cx={X(sol[0])} cy={Y(sol[1])} r="6" fill={ROSE} stroke="white" strokeWidth="2" />
      <text x={X(sol[0]) + 10} y={Y(sol[1]) - 8} fontSize="11" fill={ROSE} fontFamily="JetBrains Mono" fontWeight="600">
        ({fmtNum(sol[0], 2)}, {fmtNum(sol[1], 2)})
      </text>
    </g>}
    <g transform="translate(12,12)">
      <rect width="164" height="24" rx="5" fill="rgba(255,255,255,0.9)" stroke="#E2E8F0" />
      <text x="9" y="16" fontSize="11" fill={INK}>
        <tspan fill={BLUE}>━ L₁</tspan>  <tspan fill={TEAL}>━ L₂</tspan>  {sol ? '唯一交点' : '平行 / 重合'}
      </text>
    </g>
  </svg>
}

// 6. 三阶行列式体积示意
export const DetVolume3D: React.FC<{ det: number }> = ({ det }) => {
  const O = [90, 200], A = [210, 165], B = [55, 125], C = [140, 60]
  const P = [A[0] + B[0] - O[0], A[1] + B[1] - O[1]]
  const Q = [A[0] + C[0] - O[0], A[1] + C[1] - O[1]]
  const R = [B[0] + C[0] - O[0], B[1] + C[1] - O[1]]
  const S = [P[0] + C[0] - O[0], P[1] + C[1] - O[1]]
  const pts = (...arr: number[][]) => arr.flat().join(',')
  return <svg viewBox="0 0 320 250" className="w-full rounded-lg border border-slate-100 bg-white">
    <polygon points={pts(O, A, P, B)} fill="rgba(37,99,235,0.06)" />
    <polygon points={pts(B, P, S, R)} fill="rgba(37,99,235,0.10)" />
    <polygon points={pts(A, Q, S, P)} fill="rgba(13,148,136,0.10)" />
    <g stroke={BLUE} strokeWidth="1.8" fill="none">
      <polygon points={pts(O, A, Q, C)} />
      <polygon points={pts(B, P, S, R)} />
      <polyline points={pts(O, B)} /><polyline points={pts(A, P)} />
      <polyline points={pts(C, R)} /><polyline points={pts(Q, S)} />
    </g>
    <Arrow x1={O[0]} y1={O[1]} x2={A[0]} y2={A[1]} color={BLUE} label="α₁" />
    <Arrow x1={O[0]} y1={O[1]} x2={B[0]} y2={B[1]} color={TEAL} label="α₂" />
    <Arrow x1={O[0]} y1={O[1]} x2={C[0]} y2={C[1]} color={AMBER} label="α₃" />
    <text x="12" y="236" fontSize="11" fill={INK} fontFamily="JetBrains Mono">
      有向体积 V = det(α₁,α₂,α₃) = {fmtNum(det, 2)}
    </text>
  </svg>
}

// 3×3 特征值谱条形图
export const EigenSpectrum: React.FC<{ values: number[] }> = ({ values }) => {
  const w = 420, h = 300
  const left = 56, right = 24, top = 46, bottom = 48
  const min = Math.min(0, ...values), max = Math.max(0, ...values)
  const span = Math.max(1, max - min) * 1.15
  const lo = min - (max - min) * 0.08, hi = lo + span
  const X = (v: number) => left + ((v - lo) / (hi - lo)) * (w - left - right)
  const zeroX = X(0)
  const rowH = (h - top - bottom) / Math.max(1, values.length)
  return <svg viewBox={`0 0 ${w} ${h}`} className="w-full rounded-lg border border-slate-100 bg-white">
    <line x1={zeroX} y1={top - 10} x2={zeroX} y2={h - bottom} stroke="#94A3B8" strokeWidth="1.3" />
    <text x={zeroX} y={h - 18} textAnchor="middle" fontSize="10" fill="#94A3B8" fontFamily="JetBrains Mono">0</text>
    <text x={left} y={22} fontSize="11" fill="#475569" fontWeight="600">特征值谱（横轴为 λ）</text>
    {values.map((v, i) => {
      const y = top + i * rowH + rowH / 2
      const x = X(v)
      const color = v > 1e-8 ? BLUE : v < -1e-8 ? ROSE : '#94A3B8'
      return <g key={i}>
        <text x={left - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#64748B" fontFamily="JetBrains Mono">λ{i + 1}</text>
        <rect x={Math.min(zeroX, x)} y={y - 10} width={Math.max(2, Math.abs(x - zeroX))} height="20" rx="4"
          fill={color} opacity="0.82" />
        <text x={v >= 0 ? x + 7 : x - 7} y={y + 4} textAnchor={v >= 0 ? 'start' : 'end'}
          fontSize="11" fontFamily="JetBrains Mono" fontWeight="600" fill={color}>{fmtNum(v, 3)}</text>
      </g>
    })}
    <text x={12} y={h - 18} fontSize="10" fill="#94A3B8">全部为正 ⇒ 正定</text>
  </svg>
}

// 7. 矩阵结构热力图（pivot 高亮）
export const MatrixHeatmap: React.FC<{ mat: number[][]; pivots?: number[] }> = ({ mat, pivots = [] }) => {
  const cell = 44, pad = 26
  const w = pad * 2 + mat[0].length * cell, h = pad * 2 + mat.length * cell
  const max = Math.max(1, ...mat.flat().map(Math.abs))
  return <svg viewBox={`0 0 ${w} ${h}`} className="max-w-full" style={{ width: w }}>
    {mat.map((row, i) => row.map((v, j) => {
      const intensity = Math.abs(v) / max
      const isPivot = pivots[j] === i
      const fill = Math.abs(v) < 1e-9 ? '#F8FAFC'
        : isPivot ? '#2563EB'
        : `rgba(37, 99, 235, ${(0.08 + intensity * 0.42).toFixed(3)})`
      return <g key={`${i}-${j}`}>
        <rect x={pad + j * cell + 2} y={pad + i * cell + 2} width={cell - 4} height={cell - 4}
          rx="5" fill={fill} stroke={isPivot ? '#1D4ED8' : '#E2E8F0'} />
        <text x={pad + j * cell + cell / 2} y={pad + i * cell + cell / 2 + 4}
          textAnchor="middle" fontSize="11" fontFamily="JetBrains Mono"
          fill={isPivot ? 'white' : Math.abs(v) < 1e-9 ? '#CBD5E1' : '#1E293B'}>
          {Math.abs(v) < 1e-9 ? '0' : fmtNum(v, 1)}
        </text>
      </g>
    }))}
    <text x={pad} y={16} fontSize="10" fill="#94A3B8">列 j →</text>
    <text x={4} y={pad + 12} fontSize="10" fill="#94A3B8">行</text>
  </svg>
}

import React from 'react'
import type { Matrix } from '../lib/linalg'
import { fmtNum } from '../lib/linalg'

/** 与 Python 脚本中三张 matplotlib 图一一对应的英文标注 SVG 输出 */
const HeatmapFig: React.FC<{ A: Matrix; title: string }> = ({ A, title }) => {
  const n = A.length, m = A[0].length
  const cell = 34, padL = 52, padT = 42, padB = 40, padR = 26
  const w = padL + m * cell + padR, h = padT + n * cell + padB
  const max = Math.max(1, ...A.flat().map(Math.abs))
  return <svg viewBox={`0 0 ${w} ${h}`} className="w-full">
    <text x={w / 2} y={20} textAnchor="middle" fontSize="11" fontWeight="600" fill="#1E293B">{title}</text>
    <text x={padL + m * cell / 2} y={h - 8} textAnchor="middle" fontSize="9" fill="#64748B">Column index</text>
    <text x={12} y={padT + n * cell / 2} textAnchor="middle" fontSize="9" fill="#64748B"
      transform={`rotate(-90 12 ${padT + n * cell / 2})`}>Row index</text>
    {A.map((row, i) => row.map((v, j) => {
      const t = Math.abs(v) / max
      return <g key={`${i}-${j}`}>
        <rect x={padL + j * cell} y={padT + i * cell} width={cell - 1} height={cell - 1}
          fill={`rgba(37,99,235,${(0.06 + t * 0.72).toFixed(3)})`} stroke="#E2E8F0" />
        <text x={padL + j * cell + cell / 2} y={padT + i * cell + cell / 2 + 3}
          textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono" fill="#0F172A">{fmtNum(v, 1)}</text>
        <text x={padL + j * cell + cell / 2} y={padT - 6} textAnchor="middle" fontSize="8" fill="#94A3B8">{j + 1}</text>
        <text x={padL - 6} y={padT + i * cell + cell / 2 + 3} textAnchor="end" fontSize="8" fill="#94A3B8">{i + 1}</text>
      </g>
    }))}
    <text x={padL + m * cell + 8} y={padT + 6} fontSize="8" fill="#94A3B8">Entry value</text>
  </svg>
}

const SpectrumFig: React.FC<{ values: number[]; title: string }> = ({ values, title }) => {
  const w = 240, h = 178, L = 34, R = 12, T = 34, B = 38
  const min = Math.min(0, ...values), max = Math.max(0, ...values)
  const hi = max + Math.max(0.5, (max - min) * 0.15), lo = min - Math.max(0.5, (max - min) * 0.1)
  const span = hi - lo || 1
  const Y = (v: number) => T + (hi - v) / span * (h - T - B)
  const zeroY = Y(0)
  const bw = (w - L - R) / Math.max(1, values.length) * 0.6
  return <svg viewBox={`0 0 ${w} ${h}`} className="w-full">
    <text x={w / 2} y={16} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#1E293B">{title}</text>
    <text x={12} y={(h - B + T) / 2} textAnchor="middle" fontSize="8.5" fill="#64748B"
      transform={`rotate(-90 12 ${(h - B + T) / 2})`}>Eigenvalue</text>
    <text x={(L + w - R) / 2} y={h - 6} textAnchor="middle" fontSize="8.5" fill="#64748B">Eigenvalue index</text>
    <line x1={L} y1={zeroY} x2={w - R} y2={zeroY} stroke="#94A3B8" strokeWidth="1" />
    {values.map((v, i) => {
      const x = L + (i + 0.5) * (w - L - R) / values.length - bw / 2
      const y = Y(v), color = v > 1e-8 ? '#2563EB' : v < -1e-8 ? '#E11D48' : '#94A3B8'
      return <g key={i}>
        <rect x={x} y={Math.min(y, zeroY)} width={bw} height={Math.max(1.5, Math.abs(y - zeroY))}
          fill={color} opacity="0.85" rx="2" />
        <text x={x + bw / 2} y={h - B + 11} textAnchor="middle" fontSize="8" fill="#94A3B8">{i + 1}</text>
      </g>
    })}
    <g transform={`translate(${L + 4}, ${T - 8})`}>
      <rect x="0" y="0" width="7" height="7" fill="#2563EB" rx="1" />
      <text x="11" y="6.5" fontSize="7.5" fill="#64748B">Positive</text>
      <rect x="56" y="0" width="7" height="7" fill="#E11D48" rx="1" />
      <text x="67" y="6.5" fontSize="7.5" fill="#64748B">Negative</text>
    </g>
  </svg>
}

const ContourFig: React.FC<{ Q: Matrix; title: string }> = ({ Q, title }) => {
  const w = 240, h = 178, cx = w / 2, cy = h / 2 + 4, scale = 22
  const a = Q[0][0], b = (Q[0][1] + Q[1][0]) / 2, c = Q[1][1]
  const levels = [0.5, 1.5, 3, 5]
  const paths = levels.map(level => {
    let d = '', pen = false
    for (let i = 0; i <= 120; i++) {
      const t = i / 120 * Math.PI * 2, dx = Math.cos(t), dy = Math.sin(t)
      const q = a * dx * dx + 2 * b * dx * dy + c * dy * dy
      if (q > 1e-6) {
        const r = Math.min(3.6, Math.sqrt(level / q))
        d += `${pen ? 'L' : 'M'}${(cx + r * dx * scale).toFixed(1)},${(cy - r * dy * scale).toFixed(1)} `
        pen = true
      } else pen = false
    }
    return d
  })
  return <svg viewBox={`0 0 ${w} ${h}`} className="w-full">
    <text x={w / 2} y={16} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#1E293B">{title}</text>
    <text x={cx} y={h - 6} textAnchor="middle" fontSize="8.5" fill="#64748B">x</text>
    <text x={10} y={cy} fontSize="8.5" fill="#64748B">y</text>
    <line x1={8} y1={cy} x2={w - 8} y2={cy} stroke="#E2E8F0" />
    <line x1={cx} y1={24} x2={cx} y2={h - 16} stroke="#E2E8F0" />
    {paths.map((d, i) => <path key={i} d={d} fill="none" stroke="#2563EB"
      strokeWidth={i === 0 ? 1.5 : 1} opacity={0.8 - i * 0.13} />)}
  </svg>
}

interface Props {
  A: Matrix
  Q: Matrix
  eigs: number[]
  console: string
  table: { metric: string; value: string }[]
  figure?: string | null
  runtime?: 'pyodide' | 'fallback'
  durationMs?: number
}

export const PythonRunOutput: React.FC<Props> = ({ A, Q, eigs, table, console, figure, runtime = 'fallback', durationMs }) => (
  <div className="space-y-3">
    {figure && <div>
      <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-700">
        <span>Figure Output (matplotlib / Pyodide)</span>
        <span className="font-mono font-normal text-slate-400">Quadratic Form Contours</span>
      </div>
      <img src={figure} alt="matplotlib figure" className="w-full rounded-lg border border-slate-200 bg-white" />
    </div>}
    {/* Console stdout */}
    <div>
      <div className="mb-1.5 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-700">
        <span className="h-2 w-2 rounded-full bg-teal-500" /> Console Output (stdout)
        <span className="ml-auto rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-normal text-slate-500">
          {runtime === 'pyodide' ? 'Browser Python (Pyodide)' : 'Exact Engine'}
          {durationMs != null ? ` · ${(durationMs / 1000).toFixed(1)}s` : ''}
        </span>
      </div>
      <pre className="max-h-44 overflow-auto rounded-lg bg-slate-900 p-3.5 font-mono text-[10.5px] leading-relaxed text-slate-100">
        {console}
      </pre>
    </div>

    {/* Summary table */}
    <div>
      <div className="mb-1.5 text-[11px] font-semibold text-slate-700">Summary Table</div>
      <div className="overflow-hidden rounded-lg border border-slate-200">
        <table className="w-full text-left text-[11px]">
          <thead><tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
            <th className="px-3 py-1.5 font-medium">Metric</th><th className="px-3 py-1.5 font-medium">Value</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100">
            {table.map(r => <tr key={r.metric}>
              <td className="px-3 py-1.5 font-mono text-slate-600">{r.metric}</td>
              <td className="px-3 py-1.5 font-mono font-semibold text-slate-900">{r.value}</td>
            </tr>)}
          </tbody>
        </table>
      </div>
    </div>

    {/* Figures */}
    <div>
      <div className="mb-1.5 text-[11px] font-semibold text-slate-700">Figures (matplotlib equivalent)</div>
      <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-1.5"><HeatmapFig A={A} title="Matrix A Heatmap" /></div>
        <div className="rounded-lg border border-slate-200 bg-white p-1.5"><SpectrumFig values={eigs} title="Eigenvalue Spectrum of Q" /></div>
        <div className="rounded-lg border border-slate-200 bg-white p-1.5"><ContourFig Q={Q} title="Quadratic Form Contours" /></div>
      </div>
    </div>
  </div>
)

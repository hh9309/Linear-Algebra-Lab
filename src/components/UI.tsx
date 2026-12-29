import React, { useMemo } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import { Frac, type Matrix } from '../lib/linalg'

export const MathTex: React.FC<{ tex: string; block?: boolean; className?: string }> = ({ tex, block = false, className = '' }) => {
  const html = useMemo(() => {
    try { return katex.renderToString(tex, { displayMode: block, throwOnError: false, strict: false }) }
    catch { return tex }
  }, [tex, block])
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />
}

export const SectionHeader: React.FC<{
  tier: string; title: string; desc: string; action?: React.ReactNode
}> = ({ tier, title, desc, action }) => (
  <div className="flex flex-wrap items-start justify-between gap-4">
    <div className="min-w-0 max-w-3xl">
      <p className="text-xs font-medium text-slate-500">{tier}</p>
      <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">{title}</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{desc}</p>
    </div>
    {action && <div className="shrink-0">{action}</div>}
  </div>
)

export const SliceTabs: React.FC<{
  tabs: { id: string; label: string }[]; active: string; onChange: (id: string) => void
}> = ({ tabs, active, onChange }) => (
  <div className="flex flex-wrap gap-1.5 rounded-lg bg-slate-100 p-1">
    {tabs.map(t => (
      <button key={t.id} onClick={() => onChange(t.id)}
        className={`whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-medium transition-all ${
          active === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
        }`}>{t.label}</button>
    ))}
  </div>
)

export const Card: React.FC<{ children: React.ReactNode; className?: string; title?: React.ReactNode; subtitle?: React.ReactNode }> =
  ({ children, className = '', title, subtitle }) => (
    <div className={`rounded-xl border border-slate-200 bg-white ${className}`}>
      {(title || subtitle) && (
        <div className="border-b border-slate-100 px-5 py-3.5">
          {title && <h3 className="text-sm font-semibold text-slate-900">{title}</h3>}
          {subtitle && <p className="mt-0.5 text-[11px] text-slate-500">{subtitle}</p>}
        </div>
      )}
      {children}
    </div>
  )

export const Metric: React.FC<{ label: string; value: React.ReactNode; hint?: string; accent?: 'blue' | 'teal' | 'amber' | 'rose' | 'slate' }> =
  ({ label, value, hint, accent = 'slate' }) => {
    const colors = {
      blue: 'text-blue-700', teal: 'text-teal-700', amber: 'text-amber-700',
      rose: 'text-rose-700', slate: 'text-slate-900',
    }
    return (
      <div className="rounded-lg border border-slate-200 bg-slate-50/60 px-3.5 py-2.5">
        <div className="text-[11px] text-slate-500">{label}</div>
        <div className={`mt-0.5 font-mono text-lg font-semibold tabular-nums ${colors[accent]}`}>{value}</div>
        {hint && <div className="mt-0.5 text-[10px] text-slate-400">{hint}</div>}
      </div>
    )
  }

export const Tag: React.FC<{ children: React.ReactNode; color?: 'blue' | 'teal' | 'amber' | 'rose' | 'slate'; className?: string }> =
  ({ children, color = 'slate', className = '' }) => {
    const c = {
      blue: 'bg-blue-50 text-blue-700 border-blue-100',
      teal: 'bg-teal-50 text-teal-700 border-teal-100',
      amber: 'bg-amber-50 text-amber-700 border-amber-100',
      rose: 'bg-rose-50 text-rose-700 border-rose-100',
      slate: 'bg-slate-100 text-slate-600 border-slate-200',
    }[color]
    return <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${c} ${className}`}>{children}</span>
  }

export const MatrixView: React.FC<{
  mat: (Frac | number)[][]
  highlightRow?: number
  highlightCol?: number
  pivot?: { r: number; c: number }
  className?: string
  compact?: boolean
}> = ({ mat, highlightRow, highlightCol, pivot, className = '', compact = false }) => {
  const fmt = (x: Frac | number) => typeof x === 'number'
    ? (Math.abs(x) < 1e-9 ? '0' : Number.isInteger(x) ? `${x}` : x.toFixed(2).replace(/\.?0+$/, ''))
    : x.toString()
  return (
    <div className={`inline-flex items-stretch gap-1 ${className}`}>
      <span className="my-1 w-2 border-y border-l border-slate-300 rounded-l-[3px]" />
      <div className={`grid gap-x-3 gap-y-1 ${compact ? 'px-1 py-1' : 'px-2 py-1.5'}`}
        style={{ gridTemplateColumns: `repeat(${mat[0]?.length || 1}, minmax(2.2rem, auto))` }}>
        {mat.map((row, i) => row.map((v, j) => {
          const isPivot = pivot && pivot.r === i && pivot.c === j
          const isRow = highlightRow === i
          const isCol = highlightCol === j
          const bg = isPivot ? 'bg-blue-100 text-blue-800'
            : isRow ? 'bg-blue-50/80 text-blue-800'
            : isCol ? 'bg-teal-50/80 text-teal-800' : ''
          return (
            <div key={`${i}-${j}`}
              className={`text-center font-mono tabular-nums rounded px-1 ${compact ? 'text-[11px]' : 'text-xs'} ${bg}`}>
              {fmt(v)}
            </div>
          )
        }))}
      </div>
      <span className="my-1 w-2 border-y border-r border-slate-300 rounded-r-[3px]" />
    </div>
  )
}

export const MatrixEditor: React.FC<{
  value: Matrix; onChange: (m: Matrix) => void
  label?: string; highlightRow?: number; highlightCol?: number
  min?: number; max?: number
}> = ({ value, onChange, label, highlightRow, highlightCol, min = 1, max = 4 }) => {
  const rows = value.length, cols = value[0]?.length || 1
  const setCell = (i: number, j: number, s: string) => {
    const v = s === '' || s === '-' ? 0 : Number(s)
    if (!Number.isFinite(v)) return
    const next = value.map(r => [...r])
    next[i][j] = v
    onChange(next)
  }
  const resize = (r: number, c: number) => {
    onChange(Array.from({ length: r }, (_, i) =>
      Array.from({ length: c }, (_, j) => value[i]?.[j] ?? (i === j ? 1 : 0))))
  }
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {label && <span className="text-xs font-semibold text-slate-700">{label}</span>}
        <div className="flex items-center gap-1 text-[11px] text-slate-500">
          <span>阶数</span>
          <select value={rows} onChange={e => resize(Number(e.target.value), cols)}
            className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[11px]">
            {Array.from({ length: max - min + 1 }, (_, i) => min + i).map(n => <option key={n}>{n}</option>)}
          </select>
          <span>×</span>
          <select value={cols} onChange={e => resize(rows, Number(e.target.value))}
            className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[11px]">
            {Array.from({ length: max - min + 1 }, (_, i) => min + i).map(n => <option key={n}>{n}</option>)}
          </select>
        </div>
      </div>
      <div className="inline-flex items-stretch">
        <span className="my-1 w-2 border-y border-l border-slate-300 rounded-l-[3px]" />
        <div className="grid gap-1.5 px-2 py-1.5" style={{ gridTemplateColumns: `repeat(${cols}, 3.6rem)` }}>
          {value.map((row, i) => row.map((v, j) => (
            <input key={`${i}-${j}`} value={v} onChange={e => setCell(i, j, e.target.value)}
              className={`w-full rounded border px-1.5 py-1 text-center font-mono text-xs tabular-nums focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-100 ${
                highlightRow === i ? 'border-blue-300 bg-blue-50/60' : 'border-slate-200 bg-white'
              }`} />
          )))}
        </div>
        <span className="my-1 w-2 border-y border-r border-slate-300 rounded-r-[3px]" />
      </div>
    </div>
  )
}

export const StepStrip: React.FC<{
  steps: { title: string; desc: string; content: React.ReactNode }[]
  active: number
  onSelect: (i: number) => void
}> = ({ steps, active, onSelect }) => (
  <div className="space-y-3">
    <div className="flex flex-wrap gap-1.5">
      {steps.map((s, i) => (
        <button key={i} onClick={() => onSelect(i)}
          className={`rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
            active === i ? 'border-blue-200 bg-blue-50 text-blue-700'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}>
          <span className="font-mono mr-1">{String(i + 1).padStart(2, '0')}</span>{s.title}
        </button>
      ))}
    </div>
    {steps[active] && (
      <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
        <p className="text-xs font-medium text-slate-700">{steps[active].desc}</p>
        <div className="mt-3">{steps[active].content}</div>
      </div>
    )}
  </div>
)

export const InfoBox: React.FC<{ title?: string; children: React.ReactNode; tone?: 'blue' | 'amber' | 'teal' | 'rose' | 'slate'; className?: string }> =
  ({ title, children, tone = 'blue', className = '' }) => {
    const c = {
      blue: 'border-blue-100 bg-blue-50/60 text-blue-900',
      amber: 'border-amber-100 bg-amber-50/60 text-amber-900',
      teal: 'border-teal-100 bg-teal-50/60 text-teal-900',
      rose: 'border-rose-100 bg-rose-50/60 text-rose-900',
      slate: 'border-slate-200 bg-slate-50 text-slate-700',
    }[tone]
    return <div className={`rounded-lg border px-4 py-3 text-xs leading-relaxed ${c} ${className}`}>
      {title && <div className="mb-1 font-semibold">{title}</div>}
      {children}
    </div>
  }

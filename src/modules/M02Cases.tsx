import React from 'react'
import { Card, MathTex, MatrixView, SectionHeader, Tag } from '../components/UI'
import { CASES, caseMetrics, MODULE_META, type CaseData } from '../data/labData'

export const M02Cases: React.FC<{
  activeCase: CaseData
  onSelectCase: (id: string) => void
  onJump: (id: string) => void
}> = ({ activeCase, onSelectCase, onJump }) => {
  const meta = MODULE_META['02']
  return <div className="space-y-5">
    <SectionHeader {...meta} action={
      <button onClick={() => onJump('03')} className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700">
        03 行列式计算与可视化 →
      </button>} />

    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-100 bg-blue-50/70 px-4 py-2.5 text-xs text-blue-900">
      <span>当前实验标的：<strong>{activeCase.code} · {activeCase.industry}</strong> — {activeCase.name}</span>
      <button onClick={() => onJump('07')} className="font-medium text-blue-700 hover:underline">载入实验台求解方程组 →</button>
    </div>

    <div className="grid gap-4 md:grid-cols-2">
      {CASES.map(c => {
        const m = caseMetrics(c)
        const active = c.id === activeCase.id
        return <Card key={c.id} className={`p-5 transition-shadow ${active ? 'border-blue-400 ring-1 ring-blue-100 shadow-sm' : 'hover:shadow-sm'}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] font-semibold text-blue-700">{c.code}</span>
              <span className="text-[11px] text-slate-400">·</span>
              <span className="text-[11px] text-slate-500">{c.industry}</span>
            </div>
            {active ? <Tag color="blue">当前载入</Tag> : <Tag color="slate">3 阶方阵</Tag>}
          </div>
          <h3 className="mt-2.5 text-sm font-semibold text-slate-900">{c.name}</h3>
          <p className="mt-1 text-[11px] text-slate-500">标的矩阵：{c.subject}</p>
          <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{c.description}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {c.characteristics.map(ch => <Tag key={ch} color="teal">{ch}</Tag>)}
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2 rounded-lg bg-slate-50 p-2.5 text-center">
            <div><div className="text-[10px] text-slate-500">行列式 |A|</div><div className="mt-0.5 font-mono text-xs font-semibold text-slate-900">{m.det.toFixed(m.det % 1 === 0 ? 0 : 2)}</div></div>
            <div><div className="text-[10px] text-slate-500">矩阵秩 r</div><div className="mt-0.5 font-mono text-xs font-semibold text-slate-900">{m.rank}</div></div>
            <div><div className="text-[10px] text-slate-500">最小特征值</div><div className="mt-0.5 font-mono text-xs font-semibold text-slate-900">{m.eigMin.toFixed(2)}</div></div>
            <div><div className="text-[10px] text-slate-500">最大特征值</div><div className="mt-0.5 font-mono text-xs font-semibold text-slate-900">{m.eigMax.toFixed(2)}</div></div>
          </div>
          <div className="mt-3.5 flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-500">核心痛点：{c.challenge.slice(0, 22)}…</span>
            <button onClick={() => { onSelectCase(c.id); onJump('03') }}
              className={`shrink-0 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${
                active ? 'bg-blue-600 text-white hover:bg-blue-700' : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}>
              {active ? '探查矩阵数据 →' : '载入案例数据 →'}
            </button>
          </div>
        </Card>
      })}
    </div>

    <Card title="当前案例矩阵快照" subtitle={`${activeCase.code} · ${activeCase.subject}`}>
      <div className="grid gap-5 p-5 md:grid-cols-3">
        <div>
          <p className="mb-2 text-xs font-semibold text-slate-700">系数 / 特征矩阵 A</p>
          <MatrixView mat={activeCase.detMat} />
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold text-slate-700">方程组右端项 b</p>
          <MatrixView mat={[activeCase.b]} />
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold text-slate-700">数学建模要点</p>
          <p className="text-xs leading-relaxed text-slate-600">{activeCase.note}</p>
          <div className="mt-2"><MathTex tex="Ax=b,\quad |A|=\det(A)" /></div>
        </div>
      </div>
    </Card>
  </div>
}

import React, { useEffect, useState } from 'react'
import { Card, InfoBox, MathTex, MatrixView, Metric, SectionHeader, SliceTabs, Tag } from '../components/UI'
import { VectorPlot2D } from '../components/Viz'
import { analyzeVectorGroup, dot, type Vec } from '../lib/linalg'
import { MODULE_META, type CaseData } from '../data/labData'

const TABS = [
  { id: 'judge', label: '01. 线性相关性判定' },
  { id: 'geom', label: '02. 二维张成与几何直观' },
  { id: 'gram', label: '03. Gram 矩阵与施密特正交化' },
]

export const M06Vectors: React.FC<{ activeCase: CaseData }> = ({ activeCase }) => {
  const [tab, setTab] = useState('judge')
  const [vectors, setVectors] = useState<Vec[]>(activeCase.vectors.slice(0, 3).map(v => v.slice(0, 3)))
  useEffect(() => { setVectors(activeCase.vectors.slice(0, 3).map(v => v.slice(0, 3))) }, [activeCase.id])

  const res = analyzeVectorGroup(vectors)
  const dim = vectors[0]?.length || 3
  const updateCell = (i: number, j: number, val: number) => {
    setVectors(vs => vs.map((v, k) => k === i ? v.map((x, t) => t === j ? val : x) : v))
  }
  const addVector = () => {
    if (vectors.length >= 4) return
    setVectors([...vectors, Array(dim).fill(0).map((_, i) => i === vectors.length ? 1 : 0)])
  }
  const removeVector = (i: number) => { if (vectors.length > 2) setVectors(vectors.filter((_, k) => k !== i)) }
  const changeDim = (d: number) => setVectors(vectors.map(v => Array.from({ length: d }, (_, j) => v[j] ?? (j < vectors.length ? 1 : 0))))

  // Gram–Schmidt（前两个向量展示）
  const gs = (() => {
    const vs = vectors.map(v => [...v])
    const us: Vec[] = []
    for (const v of vs) {
      let u = [...v]
      for (const e of us) {
        const den = dot(e, e)
        if (den > 1e-12) { const p = dot(v, e) / den; u = u.map((x, i) => x - p * e[i]) }
      }
      if (Math.hypot(...u) > 1e-9) us.push(u)
    }
    return us
  })()

  const meta = MODULE_META['06']
  const v2 = vectors.map(v => v.slice(0, 2))

  return <div className="space-y-5">
    <SectionHeader {...meta} action={<Tag color="blue">当前案例：{activeCase.code}</Tag>} />
    <SliceTabs tabs={TABS} active={tab} onChange={setTab} />

    {tab === 'judge' && <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
      <Card title="编辑向量组 α₁, α₂, …" subtitle="以行输入，支持 2~3 维、2~4 个向量">
        <div className="space-y-4 p-5">
          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <span>维数 n =</span>
            <select value={dim} onChange={e => changeDim(Number(e.target.value))}
              className="rounded border border-slate-200 px-2 py-0.5 font-mono">
              <option value={2}>2</option><option value={3}>3</option>
            </select>
            <span className="ml-auto">向量个数 m = {vectors.length}</span>
          </div>
          <div className="space-y-2">
            {vectors.map((v, i) => <div key={i} className="flex items-center gap-2">
              <span className="w-7 font-mono text-xs text-slate-600">α{i + 1}</span>
              <div className="flex gap-1.5">
                {v.map((x, j) => <input key={j} type="number" value={x}
                  onChange={e => updateCell(i, j, Number(e.target.value))}
                  className="w-14 rounded border border-slate-200 px-2 py-1 text-center font-mono text-xs focus:border-blue-400 focus:outline-none" />)}
              </div>
              <button onClick={() => removeVector(i)} disabled={vectors.length <= 2}
                className="ml-auto rounded px-1.5 py-0.5 text-[11px] text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30">✕</button>
            </div>)}
          </div>
          <div className="flex gap-2">
            <button onClick={addVector} disabled={vectors.length >= 4}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-40">+ 增加向量</button>
            <button onClick={() => { setVectors([[1, 2, 3], [2, 4, 6], [0, 1, 1]]); changeDim(3) }}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50">线性相关例</button>
          </div>
        </div>
      </Card>
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <Metric label="向量组的秩" value={res.rank} accent="blue" hint="极大无关组向量个数" />
          <Metric label="线性相关性" value={res.independent ? '线性无关' : '线性相关'} accent={res.independent ? 'teal' : 'rose'} />
          <Metric label="自由度" value={vectors.length - res.rank} hint="表出系数自由参数" />
        </div>
        <Card title="列向量矩阵化简与判定" subtitle="将 αᵢ 按列排成 A = (α₁, α₂, …)，行最简形主元列即极大无关组">
          <div className="space-y-3 p-5">
            <div className="flex flex-wrap items-center gap-6">
              <div><div className="mb-1 text-[11px] text-slate-500">列向量矩阵 A</div>
                <MatrixView mat={Array.from({ length: dim }, (_, i) => vectors.map(v => v[i]))} /></div>
              <div className="text-xs text-slate-600">
                <MathTex tex={`r(\\alpha_1,\\ldots,\\alpha_${vectors.length})=${res.rank}`} />
                <div className="mt-1">向量个数 m = {vectors.length}，维数 n = {dim}</div>
                {vectors.length > dim && <Tag color="rose" className="mt-1">m &gt; n ⇒ 必线性相关</Tag>}
              </div>
            </div>
            <InfoBox tone={res.independent ? 'teal' : 'amber'}>
              {res.independent
                ? '主元个数等于向量个数，不存在非零系数使线性组合为零，故向量组线性无关。'
                : `存在非零系数 k₁,…,kₘ 使 k₁α₁ + … + kₘαₘ = 0，故向量组线性相关。`}
            </InfoBox>
          </div>
        </Card>
        <Card title="极大线性无关组" subtitle="由行最简形主元列确定">
          <div className="space-y-2 p-5">
            <div className="flex flex-wrap gap-2">
              {res.maximalIndices.map(i => <Tag key={i} color="blue">α{i + 1}</Tag>)}
            </div>
            {res.relations.length > 0 && <div className="space-y-1.5 pt-2">
              <div className="text-xs font-semibold text-slate-700">其余向量的线性表出：</div>
              {res.relations.map((r, i) => <div key={i} className="rounded bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-700">{r}</div>)}
            </div>}
          </div>
        </Card>
      </div>
    </div>}

    {tab === 'geom' && <div className="grid gap-4 lg:grid-cols-2">
      <Card title="前两个向量在 ℝ² 中的几何关系" subtitle="观察张成的平行四边形或共线特征">
        <div className="p-5"><VectorPlot2D vectors={v2} dependent={res.rank < 2} /></div>
      </Card>
      <Card title="线性组合与张成空间" subtitle="span{α₁, α₂} 的维度由秩决定">
        <div className="space-y-3 p-5">
          <InfoBox tone={res.rank >= 2 ? 'teal' : 'amber'}>
            {res.rank >= 2
              ? 'α₁ 与 α₂ 不共线，二者张成整个二维平面 ℝ²，可唯一表出任意二维向量。'
              : 'α₁ 与 α₂ 共线（或含零向量），张成空间退化为过原点的一条直线，无法表出平面内全部向量。'}
          </InfoBox>
          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
            <MathTex tex="\operatorname{span}\{\alpha_1,\alpha_2\}=\{k_1\alpha_1+k_2\alpha_2\mid k_1,k_2\in\mathbb{R}\}" block />
          </div>
          <div className="text-xs text-slate-600">
            线性无关的几何本质：<strong>不存在非零伸缩系数使两个非零向量互相抵消</strong>；在 ℝⁿ 中最多有 n 个线性无关向量。
          </div>
        </div>
      </Card>
    </div>}

    {tab === 'gram' && <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Gram 矩阵判定" subtitle="G = AᵀA，行（列）无关 ⇔ |G| ≠ 0">
        <div className="space-y-3 p-5">
          <div className="flex flex-wrap gap-6">
            <div><div className="mb-1 text-[11px] text-slate-500">列矩阵 A</div>
              <MatrixView mat={Array.from({ length: dim }, (_, i) => vectors.map(v => v[i]))} compact /></div>
            <div><div className="mb-1 text-[11px] text-slate-500">Gram 矩阵 G = AᵀA</div>
              <MatrixView mat={vectors.map(v => vectors.map(u => dot(v, u)))} compact /></div>
          </div>
          <InfoBox tone="slate">G 必为对称半正定矩阵；G 正定 ⇔ 向量组线性无关。</InfoBox>
        </div>
      </Card>
      <Card title="Gram–Schmidt 正交化" subtitle="从线性无关组构造两两正交的单位向量组">
        <div className="space-y-3 p-5">
          <div className="text-xs font-semibold text-slate-700">正交化结果 βᵢ：</div>
          {gs.map((u, i) => <div key={i} className="flex items-center gap-3 rounded bg-slate-50 px-3 py-2">
            <Tag color="blue">β{i + 1}</Tag>
            <span className="font-mono text-xs text-slate-800">({u.map(x => Number(x.toFixed(3))).join(', ')})</span>
          </div>)}
          <MathTex tex="\beta_1=\alpha_1,\quad\beta_k=\alpha_k-\sum_{j=1}^{k-1}\frac{(\alpha_k,\beta_j)}{(\beta_j,\beta_j)}\beta_j" block />
        </div>
      </Card>
    </div>}
  </div>
}

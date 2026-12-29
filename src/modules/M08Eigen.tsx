import React, { useEffect, useState } from 'react'
import { Card, InfoBox, MathTex, MatrixEditor, MatrixView, Metric, SectionHeader, SliceTabs, Tag } from '../components/UI'
import { EigenPlot2D, EigenSpectrum } from '../components/Viz'
import { eigenAnalysis, inverseFrac, type Matrix } from '../lib/linalg'
import { MODULE_META, type CaseData } from '../data/labData'

const TABS = [
  { id: 'values', label: '01. 特征多项式与特征值' },
  { id: 'vectors', label: '02. 特征向量与不变方向' },
  { id: 'diag', label: '03. 相似对角化 A = PΛP⁻¹' },
  { id: 'props', label: '04. 特征性质与考研结论' },
]

const charPolyTex = (c: number[]): string => {
  const n = c.length - 1
  const parts = c.map((coef, i) => {
    const p = n - i
    const val = Math.abs(coef) < 1e-8 ? 0 : Number(coef.toFixed(3))
    if (p === 0) return `${val}`
    const lam = p === 1 ? '\\lambda' : `\\lambda^{${p}}`
    if (val === 0) return ''
    if (val === 1) return lam
    if (val === -1) return `-${lam}`
    return `${val}${lam}`
  }).filter(Boolean)
  return parts.join(' + ').replace(/\+ -/g, '− ').replace(/^-/, '−')
}

export const M08Eigen: React.FC<{ activeCase: CaseData }> = ({ activeCase }) => {
  const [tab, setTab] = useState('values')
  const [A, setA] = useState<Matrix>(activeCase.quad)
  useEffect(() => { setA(activeCase.quad) }, [activeCase.id])

  const res = eigenAnalysis(A)
  const invP = res.P ? inverseFrac(res.P).inv : null
  const n = A.length
  const meta = MODULE_META['08']
  const plotA: Matrix = n === 2 ? A : [[A[0][0], A[0][1]], [A[1][0], A[1][1]]]
  const plotEigen = res.pairs.filter(p => Math.abs(p.vector.length) >= 2).map(p => ({ value: p.value, vector: [p.vector[0], p.vector[1]] }))

  return <div className="space-y-5">
    <SectionHeader {...meta} action={<Tag color="blue">当前案例：{activeCase.code}</Tag>} />
    <SliceTabs tabs={TABS} active={tab} onChange={setTab} />

    {tab === 'values' && <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <Card title="输入方阵 A" subtitle="支持 2~3 阶方阵">
        <div className="space-y-4 p-5">
          <MatrixEditor value={A} onChange={setA} min={2} max={3} />
          <div className="grid grid-cols-2 gap-2">
            <Metric label="迹 tr(A)" value={Number(res.trace.toFixed(3))} accent="blue" hint="= Σλᵢ" />
            <Metric label="行列式 |A|" value={Number(res.det.toFixed(3))} accent="teal" hint="= Πλᵢ" />
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => setA(activeCase.quad)} className="rounded border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-50">恢复案例</button>
            <button onClick={() => setA([[4, 1], [2, 3]])} className="rounded border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-50">2阶例</button>
            <button onClick={() => setA([[2, 0, 0], [1, 3, 1], [0, 0, 2]])} className="rounded border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-50">重根例</button>
          </div>
        </div>
      </Card>
      <div className="space-y-4">
        <Card title="特征方程" subtitle="|A − λE| = 0">
          <div className="space-y-3 p-5">
            <div className="rounded-lg bg-slate-50 p-4"><MathTex tex={`|A-\\lambda E| = ${charPolyTex(res.charPoly)} = 0`} block /></div>
            <div className="flex flex-wrap gap-2">
              {res.pairs.map((p, i) => <Tag key={i} color={i === 0 ? 'blue' : 'teal'}>
                λ{i + 1} = {Number(p.value.toFixed(3))}
              </Tag>)}
            </div>
            <InfoBox tone="slate">
              代数重数之和 = {res.pairs.reduce((s, p) => s + p.algebraic, 0)} = n = {n}；
              <MathTex tex="\sum\lambda_i=\operatorname{tr}(A),\quad\prod\lambda_i=|A|" />
            </InfoBox>
          </div>
        </Card>
        <Card title="特征值与几何重数一览">
          <div className="overflow-x-auto"><table className="w-full text-left text-xs">
            <thead><tr className="border-b border-slate-200 text-slate-500">
              <th className="px-5 py-2.5">特征值 λ</th><th className="px-3 py-2.5">代数重数</th>
              <th className="px-3 py-2.5">几何重数 n−r(A−λE)</th><th className="px-3 py-2.5">对角化条件</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {res.pairs.map((p, i) => <tr key={i}>
                <td className="px-5 py-2.5 font-mono font-semibold text-blue-700">{Number(p.value.toFixed(4))}</td>
                <td className="px-3 py-2.5 font-mono">{p.algebraic}</td>
                <td className="px-3 py-2.5 font-mono">{p.geometric}</td>
                <td className="px-3 py-2.5">{p.geometric === p.algebraic ? <Tag color="teal">满足</Tag> : <Tag color="rose">不足</Tag>}</td>
              </tr>)}
            </tbody>
          </table></div>
        </Card>
      </div>
    </div>}

    {tab === 'vectors' && <div className="grid gap-4 lg:grid-cols-2">
      <Card title={n === 2 ? '特征向量与不变方向' : '特征值谱分布'}
        subtitle={n === 2 ? '单位圆在 A 作用下变为椭圆，特征向量方向不偏转' : '三阶矩阵全部特征值及其正负性一览'}>
        <div className="p-5">
          {n === 2 ? <EigenPlot2D A={plotA} eigen={plotEigen} />
            : <EigenSpectrum values={res.pairs.flatMap(p => Array(p.algebraic).fill(p.value))} />}
        </div>
      </Card>
      <Card title="特征向量求解结果" subtitle="(A − λE)x = 0 的非零解">
        <div className="space-y-3 p-5">
          {res.pairs.map((p, i) => <div key={i} className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5">
            <div className="flex items-center justify-between">
              <Tag color={i === 0 ? 'blue' : 'teal'}>λ{i + 1} = {Number(p.value.toFixed(3))}</Tag>
              <span className="text-[11px] text-slate-500">Aξ = {Number(p.value.toFixed(3))}ξ</span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span className="font-mono text-xs text-slate-600">ξ{i + 1} ∝</span>
              <MatrixView mat={[p.vector.map(x => Number(x.toFixed(3)))]} compact />
            </div>
          </div>)}
          <InfoBox tone="blue">不同特征值对应的特征向量线性无关；实对称矩阵不同特征值的特征向量相互正交。</InfoBox>
        </div>
      </Card>
    </div>}

    {tab === 'diag' && <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-3">
        <Card title="特征向量矩阵 P" subtitle="列向量为 n 个线性无关特征向量">
          <div className="p-5">{res.P ? <MatrixView mat={res.P.map(r => r.map(x => Number(x.toFixed(3))))} compact /> : <InfoBox tone="rose">不可对角化</InfoBox>}</div>
        </Card>
        <Card title="对角矩阵 Λ" subtitle="主元为对应特征值">
          <div className="p-5">{res.D ? <MatrixView mat={res.D.map(r => r.map(x => Number(x.toFixed(3))))} compact /> : '—'}</div>
        </Card>
        <Card title="逆矩阵 P⁻¹">
          <div className="p-5">{invP ? <MatrixView mat={invP.map(r => r.map(x => Number(x.toFixed(3))))} compact /> : '—'}</div>
        </Card>
      </div>
      <Card title="相似对角化判定">
        <div className="space-y-3 p-5">
          <div className="flex flex-wrap items-center gap-3">
            <Tag color={res.diagonalizable ? 'teal' : 'rose'}>{res.diagonalizable ? 'A 可相似对角化' : 'A 不可相似对角化'}</Tag>
            {res.symmetric && <Tag color="blue">A 为实对称矩阵，可正交对角化</Tag>}
            {res.positiveDefinite && <Tag color="teal">全部特征值 &gt; 0（正定）</Tag>}
          </div>
          <InfoBox tone={res.diagonalizable ? 'blue' : 'amber'}>
            {res.diagonalizable
              ? '存在可逆矩阵 P 使 P⁻¹AP = Λ，即 A = PΛP⁻¹。由此可快速计算 Aᵏ = PΛᵏP⁻¹ 与 f(A) = Pf(Λ)P⁻¹。'
              : '某特征值的几何重数小于代数重数，线性无关特征向量不足 n 个，只能化为 Jordan 标准形。'}
          </InfoBox>
          <div className="rounded-lg bg-slate-50 p-4"><MathTex tex="A=P\Lambda P^{-1},\qquad A^{k}=P\Lambda^{k}P^{-1}" block /></div>
        </div>
      </Card>
    </div>}

    {tab === 'props' && <div className="grid gap-4 md:grid-cols-2">
      <Card title="相似不变性" className="p-5">
        <div className="space-y-2 text-xs text-slate-600">
          {['特征多项式相同', '特征值（含重数）相同', '迹 tr(A) 相同', '行列式 |A| 相同', '矩阵秩 r(A) 相同'].map(s =>
            <div key={s} className="flex items-center gap-2"><Tag color="blue">✓</Tag>{s}</div>)}
        </div>
      </Card>
      <Card title="重要判定结论" className="p-5">
        <div className="space-y-2.5 text-xs leading-relaxed text-slate-600">
          <p><strong className="text-slate-800">可对角化充分条件：</strong>n 阶矩阵有 n 个互异特征值，或 A 为实对称矩阵，或 A² = A（幂等）。</p>
          <p><strong className="text-slate-800">迹与行列式：</strong><MathTex tex="\operatorname{tr}(A)=\sum\lambda_i,\ |A|=\prod\lambda_i" /></p>
          <p><strong className="text-slate-800">幂零与可逆：</strong>A 可逆 ⇔ 全部特征值非零；A 幂零 ⇔ 全部特征值为 0。</p>
          <p><strong className="text-slate-800">多项式映射：</strong>若 f(λ) 是多项式，则 f(A) 的特征值为 f(λᵢ)。</p>
        </div>
      </Card>
    </div>}
  </div>
}

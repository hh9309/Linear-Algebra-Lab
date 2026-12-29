import React, { useEffect, useState } from 'react'
import { Card, InfoBox, MathTex, MatrixEditor, MatrixView, Metric, SectionHeader, SliceTabs, Tag } from '../components/UI'
import { QuadContour2D } from '../components/Viz'
import { analyzeQuadraticForm, fmtNum, type Matrix } from '../lib/linalg'
import { MODULE_META, type CaseData } from '../data/labData'

const TABS = [
  { id: 'std', label: '01. 标准化与正定性判别' },
  { id: 'contour', label: '02. 二次型等值线几何' },
  { id: 'sylvester', label: '03. 顺序主子式与惯性定理' },
]

export const M09QuadForm: React.FC<{ activeCase: CaseData }> = ({ activeCase }) => {
  const [tab, setTab] = useState('std')
  const [A, setA] = useState<Matrix>(activeCase.quad)
  useEffect(() => { setA(activeCase.quad) }, [activeCase.id])

  const res = analyzeQuadraticForm(A)
  const n = A.length
  const typeColor = res.positiveDefinite ? 'teal' : res.indefinite ? 'rose' : 'amber'
  const meta = MODULE_META['09']
  const plotA: Matrix = n === 2 ? A : [[A[0][0], (A[0][1] + A[1][0]) / 2], [(A[0][1] + A[1][0]) / 2, A[1][1]]]

  const quadTex = () => {
    const terms: string[] = []
    for (let i = 0; i < n; i++) {
      const diag = A[i][i]
      if (Math.abs(diag) > 1e-9) terms.push(`${fmtNum(diag, 2)}x_${i + 1}^2`)
      for (let j = i + 1; j < n; j++) {
        const c = A[i][j] + A[j][i]
        if (Math.abs(c) > 1e-9) terms.push(`${fmtNum(c, 2)}x_${i + 1}x_${j + 1}`)
      }
    }
    return `q(x_1,\\ldots,x_${n}) = ${terms.join(' + ') || '0'}`
  }

  return <div className="space-y-5">
    <SectionHeader {...meta} action={<Tag color="blue">当前案例：{activeCase.code}</Tag>} />
    <SliceTabs tabs={TABS} active={tab} onChange={setTab} />

    {tab === 'std' && <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <Card title="二次型矩阵 A" subtitle="对称矩阵，支持 2~3 元">
        <div className="space-y-4 p-5">
          <MatrixEditor value={A} onChange={m => {
            // 自动对称化便于判定
            setA(m.map((r, i) => r.map((v, j) => m[j]?.[i] ?? v)))
          }} min={2} max={3} />
          <div className="rounded-lg bg-slate-50 p-3"><MathTex tex={quadTex()} block /></div>
          <div className="grid grid-cols-2 gap-2">
            <Metric label="正惯性指数 p" value={res.positiveIndex} accent="blue" />
            <Metric label="负惯性指数 q" value={res.negativeIndex} accent="rose" />
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => setA(activeCase.quad)} className="rounded border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-50">恢复案例</button>
            <button onClick={() => setA([[2, 1], [1, 2]])} className="rounded border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-50">正定例</button>
            <button onClick={() => setA([[1, 2], [2, 1]])} className="rounded border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-50">不定例</button>
          </div>
        </div>
      </Card>
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <Metric label="类型判定" value={res.typeLabel} accent={typeColor} />
          <Metric label="矩阵秩 r" value={res.rank} accent="blue" />
          <Metric label="符号差 p−q" value={res.positiveIndex - res.negativeIndex} accent="teal" />
        </div>
        <Card title="正交变换下的标准形" subtitle="QᵀAQ = Λ = diag(λ₁, …, λₙ)">
          <div className="space-y-4 p-5">
            <div className="rounded-lg bg-slate-50 p-4"><MathTex tex={`q = ${res.canonical}`} block /></div>
            <div className="flex flex-wrap gap-2">
              {res.eigenvalues.map((v, i) => <Tag key={i} color={v > 1e-8 ? 'blue' : v < -1e-8 ? 'rose' : 'slate'}>
                λ{i + 1} = {fmtNum(v, 3)}
              </Tag>)}
            </div>
            <InfoBox tone="slate">
              标准形由正交变换 x = Qy 得到，系数即特征值；规范形系数为 ±1 与 0，惯性指数在合同变换下保持不变（Sylvester 惯性定理）。
            </InfoBox>
          </div>
        </Card>
        <InfoBox title="判定结论" tone={typeColor === 'teal' ? 'teal' : typeColor === 'rose' ? 'amber' : 'blue'}>
          {res.positiveDefinite && '各阶顺序主子式全为正，全部特征值 > 0，故二次型正定；对应 Hessian 矩阵正定，临界点为严格极小值。'}
          {res.negativeDefinite && '顺序主子式正负交替，全部特征值 < 0，故二次型负定。'}
          {res.indefinite && '特征值有正有负，故二次型不定；等值线呈双曲型，临界点为鞍点。'}
          {!res.positiveDefinite && !res.negativeDefinite && !res.indefinite && '特征值含 0 或符号单一但存在零特征值，二次型为半定或退化。'}
        </InfoBox>
      </div>
    </div>}

    {tab === 'contour' && <div className="grid gap-4 lg:grid-cols-2">
      <Card title="q(x, y) = c 等值线" subtitle={n === 3 ? '取前两元主子块作二维截面示意' : '直线方向为主轴（特征向量方向）'}>
        <div className="p-5"><QuadContour2D A={plotA} /></div>
      </Card>
      <Card title="几何形态与优化意义" subtitle="从等值线形状读出正定性">
        <div className="space-y-3 p-5">
          <div className="space-y-2 text-xs leading-relaxed text-slate-600">
            <p><strong className="text-slate-800">正定：</strong>等值线为闭合椭圆，q &gt; 0 对一切 x ≠ 0 成立，原点为严格极小点。</p>
            <p><strong className="text-slate-800">负定：</strong>闭合椭圆但 q &lt; 0，原点为严格极大点。</p>
            <p><strong className="text-slate-800">不定：</strong>双曲线族，沿某方向 q → +∞，另一方向 q → −∞，原点为鞍点。</p>
            <p><strong className="text-slate-800">半正定：</strong>平行直线带，存在非零方向使 q = 0。</p>
          </div>
          <InfoBox tone="blue">
            <MathTex tex="\nabla^2 f(x_0)\succ 0 \Rightarrow x_0\text{ 为严格极小点}" block />
            多元函数极值的二阶充分条件正由二次型的正定性刻画。
          </InfoBox>
        </div>
      </Card>
    </div>}

    {tab === 'sylvester' && <div className="grid gap-4 lg:grid-cols-2">
      <Card title="各阶顺序主子式" subtitle="Sylvester 判别法：全部 Δₖ > 0 ⇔ 正定">
        <div className="divide-y divide-slate-100">
          {res.leadingMinors.map((m, i) => (
            <div key={i} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-slate-500">Δ{i + 1}</span>
                <MatrixView mat={A.slice(0, i + 1).map(r => r.slice(0, i + 1))} compact />
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-semibold text-slate-900">{fmtNum(m, 3)}</span>
                <Tag color={m > 1e-8 ? 'teal' : m < -1e-8 ? 'rose' : 'slate'}>{m > 1e-8 ? '> 0' : m < -1e-8 ? '< 0' : '= 0'}</Tag>
              </div>
            </div>
          ))}
        </div>
      </Card>
      <Card title="合同变换与惯性定理" subtitle="初等行列同步变换不改变二次型秩与惯性指数">
        <div className="space-y-3 p-5">
          <MathTex tex="A\simeq B\ (\text{合同})\iff \exists\,C\ \text{可逆},\ B=C^\mathsf{T}AC" block />
          <MathTex tex="r(A)=p+q,\quad \text{规范形}=\mathrm{diag}(\underbrace{1,\ldots,1}_{p},\underbrace{-1,\ldots,-1}_{q},0,\ldots,0)" block />
          <div className="flex flex-wrap gap-2">
            <Tag color="blue">p = {res.positiveIndex}</Tag>
            <Tag color="rose">q = {res.negativeIndex}</Tag>
            <Tag color="teal">r = {res.rank}</Tag>
          </div>
          <InfoBox tone="slate">合同变换（CᵀAC）与相似变换（C⁻¹AC）不同：前者保持惯性指数，后者保持特征值。实对称矩阵的正交变换兼具两者。</InfoBox>
        </div>
      </Card>
    </div>}
  </div>
}

import React, { useEffect, useState } from 'react'
import { Card, InfoBox, MathTex, MatrixEditor, MatrixView, Metric, SectionHeader, SliceTabs, StepStrip, Tag } from '../components/UI'
import { SystemGeometry2D } from '../components/Viz'
import { solveSystem, type Matrix, type Vec } from '../lib/linalg'
import { MODULE_META, type CaseData } from '../data/labData'

const TABS = [
  { id: 'solve', label: '01. 求解与解的结构' },
  { id: 'steps', label: '02. 增广矩阵消元切片' },
  { id: 'geom', label: '03. 解的几何解释' },
]

export const M07System: React.FC<{ activeCase: CaseData }> = ({ activeCase }) => {
  const [tab, setTab] = useState('solve')
  const [A, setA] = useState<Matrix>(activeCase.A)
  const [b, setB] = useState<Vec>(activeCase.b)
  const [si, setSi] = useState(0)
  useEffect(() => { setA(activeCase.A); setB(activeCase.b); setSi(0) }, [activeCase.id])

  const res = solveSystem(A, b)
  const n = A[0].length
  const isHomogeneous = b.every(x => Math.abs(x) < 1e-9)
  const steps = (res.ops.length ? res.ops : [{ desc: '矩阵已为最简形，无需行变换', mat: res.rrefAug }]).map((o, i) => ({
    title: i === 0 ? '增广矩阵' : `变换 ${i}`,
    desc: o.desc,
    content: <div className="flex flex-wrap items-center gap-6">
      <MatrixView mat={o.mat} compact />
      <div className="text-[11px] text-slate-500">最后一列为常数列 b，竖线左侧为系数矩阵 A</div>
    </div>,
  }))
  const statusLabel = res.status === 'unique' ? '唯一解' : res.status === 'infinite' ? '无穷多解' : '无解'
  const statusColor = res.status === 'none' ? 'rose' : res.status === 'unique' ? 'teal' : 'amber'
  const meta = MODULE_META['07']

  const solutionTex = () => {
    if (res.status === 'none') return '\\text{方程组不相容，无解}'
    if (!res.particular) return ''
    const p = `\\eta^{*}=${res.particular.map(x => x.toLatex()).join(',')}^{\\mathsf{T}}`
    if (res.status === 'unique') return `x=${p}`
    const terms = res.nullBasis.map((v, i) => `k_{${i + 1}}${v.map(x => x.toLatex()).join(',')}^{\\mathsf{T}}`).join(' + ')
    return `x=${p} + ${terms}`
  }

  const geoA = A.length === 2 && A[0].length === 2 ? A : [[A[0][0], A[0][1] ?? 0], [A[1][0], A[1][1] ?? 0]] as Matrix
  const geoB = A.length === 2 && A[0].length === 2 ? b : [b[0], b[1]]

  return <div className="space-y-5">
    <SectionHeader {...meta} action={<Tag color="blue">当前案例：{activeCase.code}</Tag>} />
    <SliceTabs tabs={TABS} active={tab} onChange={setTab} />

    {tab === 'solve' && <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <Card title="输入方程组 Ax = b" subtitle="支持 2~4 个未知量">
        <div className="space-y-4 p-5">
          <MatrixEditor value={A} onChange={m => { setA(m); setSi(0) }} label="系数矩阵 A" min={2} max={4} />
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-700">常数列 b</span>
            <div className="flex flex-wrap gap-1.5">
              {b.map((v, i) => <input key={i} type="number" value={v}
                onChange={e => { const nb = [...b]; nb[i] = Number(e.target.value); setB(nb); setSi(0) }}
                className="w-14 rounded border border-slate-200 px-2 py-1 text-center font-mono text-xs focus:border-blue-400 focus:outline-none" />)}
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => { setB(A.map(() => 0)); setSi(0) }} className="rounded border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-50">转为齐次</button>
            <button onClick={() => { setA(activeCase.A); setB(activeCase.b); setSi(0) }} className="rounded border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-50">恢复案例</button>
            <button onClick={() => { setA([[1, 2, 3], [2, 4, 6], [1, 1, 1]]); setB([1, 2, 3]); setSi(0) }} className="rounded border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-50">无穷多解例</button>
            <button onClick={() => { setA([[1, 1, 1], [1, 1, 1]]); setB([1, 2]); setSi(0) }} className="rounded border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-50">矛盾例</button>
          </div>
        </div>
      </Card>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Metric label="r(A)" value={res.rankA} accent="blue" />
          <Metric label="r(A|b)" value={res.rankAug} accent="blue" />
          <Metric label="解的状态" value={statusLabel} accent={statusColor} hint={isHomogeneous ? '齐次方程组' : '非齐次方程组'} />
          <Metric label="基础解系维数" value={res.status === 'none' ? 0 : n - res.rankA} accent="teal" hint="n − r(A)" />
        </div>
        <Card title="解的结构定理输出" subtitle="非齐次通解 = 特解 + 对应齐次方程组的通解">
          <div className="space-y-4 p-5">
            <InfoBox tone={statusColor === 'rose' ? 'amber' : 'blue'}>
              <div className="font-semibold">{res.status === 'none'
                ? 'r(A) < r(A|b)：b 不属于 A 的列空间，方程组不相容。'
                : res.status === 'unique'
                  ? `r(A) = r(A|b) = n = ${n}：方程组有唯一解。`
                  : `r(A) = r(A|b) = ${res.rankA} < n = ${n}：有 ${n - res.rankA} 个自由未知量，方程组有无穷多解。`}</div>
            </InfoBox>
            {res.status !== 'none' && <div className="rounded-lg bg-slate-50 p-4">
              <MathTex tex={solutionTex()} block />
            </div>}
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <div className="mb-2 text-xs font-semibold text-slate-700">特解 η*</div>
                {res.particular ? <MatrixView mat={[res.particular.map(x => x.toNumber())]} compact /> : <span className="text-xs text-slate-400">无</span>}
              </div>
              <div>
                <div className="mb-2 text-xs font-semibold text-slate-700">基础解系（齐次通解基）</div>
                {res.nullBasis.length ? <div className="space-y-2">
                  {res.nullBasis.map((v, i) => <div key={i} className="flex items-center gap-2">
                    <Tag color="teal">ξ{i + 1}</Tag><MatrixView mat={[v.map(x => x.toNumber())]} compact />
                  </div>)}
                </div> : <span className="text-xs text-slate-400">零空间仅含零向量</span>}
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>}

    {tab === 'steps' && <Card title="增广矩阵 (A | b) 行最简形过程" subtitle="逐步展示主元与自由变量的确定">
      <div className="p-5"><StepStrip steps={steps} active={Math.min(si, steps.length - 1)} onSelect={setSi} /></div>
    </Card>}

    {tab === 'geom' && <div className="grid gap-4 lg:grid-cols-2">
      <Card title="二维方程组：两条直线的交点" subtitle="蓝色 L₁ 与青色 L₂ 的解即交点坐标">
        <div className="p-5"><SystemGeometry2D A={geoA} b={geoB} /></div>
      </Card>
      <Card title="高维几何解读" subtitle="列向量线性组合视角">
        <div className="space-y-3 p-5">
          <InfoBox tone="blue">
            <MathTex tex="x_1\alpha_1+\cdots+x_n\alpha_n=b" block />
            求解 Ax = b 等价于寻找系数 x，使列向量的线性组合恰好等于 b。
          </InfoBox>
          <div className="space-y-2 text-xs leading-relaxed text-slate-600">
            <p><strong className="text-slate-800">唯一解：</strong>b 位于列空间 C(A) 中且列线性无关，表示方法唯一（两直线交于一点 / 三平面交于一点）。</p>
            <p><strong className="text-slate-800">无穷多解：</strong>列相关，解集为过特解、沿零空间 N(A) 平移的仿射子空间（两直线重合 / 三平面交于一条直线）。</p>
            <p><strong className="text-slate-800">无解：</strong>b 落在列空间之外（两直线平行 / 平面互相矛盾）。</p>
          </div>
          <InfoBox tone="teal">
            齐次方程组 Ax = 0 永远有零解；有非零解 ⇔ r(A) &lt; n ⇔ 列向量线性相关。
          </InfoBox>
        </div>
      </Card>
    </div>}
  </div>
}

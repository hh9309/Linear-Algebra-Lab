import React, { useEffect, useState } from 'react'
import { Card, InfoBox, MathTex, MatrixEditor, MatrixView, Metric, SectionHeader, SliceTabs, StepStrip, Tag } from '../components/UI'
import { MatrixHeatmap } from '../components/Viz'
import { ElementaryInverseAnim } from '../components/ElementaryInverseAnim'
import { refStepsFrac, rrefFrac, fmat, rank, type Matrix } from '../lib/linalg'
import { MODULE_META, type CaseData } from '../data/labData'

const TABS = [
  { id: 'steps', label: '01. 初等行变换切片回放' },
  { id: 'rank', label: '02. 行最简形与矩阵的秩' },
  { id: 'theory', label: '03. 秩的性质与几何解释' },
]

export const M05RowRank: React.FC<{ activeCase: CaseData }> = ({ activeCase }) => {
  const [tab, setTab] = useState('steps')
  const [A, setA] = useState<Matrix>(activeCase.detMat)
  const [si, setSi] = useState(0)
  useEffect(() => { setA(activeCase.detMat); setSi(0) }, [activeCase.id])

  const ref = refStepsFrac(fmat(A))
  const rref = rrefFrac(fmat(A))
  const rk = rref.pivots.length
  const ncols = A[0].length
  const freeCols = Array.from({ length: ncols }, (_, j) => j).filter(j => !rref.pivots.includes(j))
  const steps = ref.ops.map((o, i) => ({
    title: i === 0 ? '初始' : o.type === 'swap' ? '换行' : o.type === 'scale' ? '倍乘' : '倍加',
    desc: i === 0 ? '原始矩阵 A，开始按从左到右寻找主元' : o.desc,
    content: <div className="flex flex-wrap items-center gap-6">
      <MatrixView mat={o.mat} highlightRow={o.i} pivot={o.type === 'swap' ? undefined : undefined} />
      <div className="text-[11px] text-slate-500">
        {o.type === 'swap' && '初等变换 ①：交换两行（行列式变号，秩不变）'}
        {o.type === 'scale' && '初等变换 ②：非零常数倍乘某行（秩不变）'}
        {o.type === 'add' && '初等变换 ③：某行的倍数加到另一行（秩不变）'}
      </div>
    </div>,
  }))
  const meta = MODULE_META['05']

  return <div className="space-y-5">
    <SectionHeader {...meta} action={<Tag color="blue">当前案例：{activeCase.code}</Tag>} />
    <SliceTabs tabs={TABS} active={tab} onChange={setTab} />

    {tab === 'steps' && <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <Card title="输入矩阵 A" subtitle="支持 2~4 阶，逐次回放消元">
        <div className="space-y-4 p-5">
          <MatrixEditor value={A} onChange={m => { setA(m); setSi(0) }} min={2} max={4} />
          <div className="grid grid-cols-2 gap-2">
            <Metric label="矩阵秩 r(A)" value={rk} accent="blue" />
            <Metric label="自由列数" value={freeCols.length} accent="teal" />
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => { setA([[1, 2, 3], [2, 4, 6], [1, 1, 1]]); setSi(0) }}
              className="rounded border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-50">行成比例例</button>
            <button onClick={() => { setA(activeCase.detMat); setSi(0) }}
              className="rounded border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-50">恢复案例</button>
          </div>
        </div>
      </Card>
      <div className="space-y-4">
        <Card title="行阶梯形（REF）生成过程" subtitle="逐步回放每一次初等行变换">
          <div className="p-5"><StepStrip steps={steps} active={Math.min(si, steps.length - 1)} onSelect={setSi} /></div>
        </Card>
        <ElementaryInverseAnim A={A} />
      </div>
    </div>}

    {tab === 'rank' && <div className="grid gap-4 lg:grid-cols-2">
      <Card title="行最简形 RREF" subtitle="主元列为 1，其余为 0">
        <div className="space-y-3 p-5">
          <MatrixView mat={rref.mat} />
          <div className="flex flex-wrap gap-2 pt-2">
            <Tag color="blue">主元列：{rref.pivots.map(c => `第 ${c + 1} 列`).join('、') || '无'}</Tag>
            <Tag color="amber">自由列：{freeCols.map(c => `第 ${c + 1} 列`).join('、') || '无'}</Tag>
          </div>
          <InfoBox tone="slate">
            <MathTex tex="r(A)=\text{行阶梯形非零行数}=\text{列空间维数}" block />
          </InfoBox>
        </div>
      </Card>
      <Card title="主元结构热力图" subtitle="蓝色高亮为主元位置">
        <div className="flex flex-col items-center gap-4 p-5">
          <MatrixHeatmap mat={rref.mat.map(r => r.map(x => x.toNumber()))}
            pivots={rref.pivots.reduce<number[]>((acc, c, i) => { acc[c] = i; return acc }, [])} />
          <div className="text-center text-[11px] text-slate-500">
            行秩 = 列秩 = <strong className="font-mono text-blue-700">{rk}</strong>；
            齐次方程 Ax = 0 基础解系含 <strong className="font-mono text-teal-700">{ncols - rk}</strong> 个向量
          </div>
        </div>
      </Card>
    </div>}

    {tab === 'theory' && <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="秩的核心不等式" className="p-5">
          <div className="space-y-3 text-xs text-slate-700">
            <MathTex tex="0\le r(A)\le\min\{m,n\}" block />
            <MathTex tex="r(A+B)\le r(A)+r(B)" block />
            <MathTex tex="r(AB)\le\min\{r(A),r(B)\}" block />
            <MathTex tex="r(A)+r(B)-n\le r(AB)\quad (A\in\mathbb{R}^{m\times n},B\in\mathbb{R}^{n\times p})" block />
          </div>
        </Card>
        <Card title="初等变换与等价标准形" className="p-5">
          <p className="text-xs leading-relaxed text-slate-600">任意秩为 r 的 m×n 矩阵 A，经初等行、列变换必等价于</p>
          <div className="my-3 flex items-center justify-center gap-3">
            <MathTex tex="A\simeq\begin{pmatrix}E_r&O\\O&O\end{pmatrix}" block />
          </div>
          <InfoBox tone="teal">初等变换不改变矩阵的秩，但一般不保持行列式值（换行变号、倍乘缩放）与特征值。</InfoBox>
        </Card>
      </div>
      <Card title="满秩条件等价链" subtitle="n 阶方阵的秩等于 n 的所有等价表述" className="p-5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {['r(A) = n', '|A| ≠ 0', 'A 可逆', 'A 行/列满秩', 'A 等价于 E', 'Ax = 0 只有零解', '0 不是特征值'].map((s, i) => (
            <React.Fragment key={s}>
              {i > 0 && <span className="text-blue-500">⇔</span>}
              <Tag color={i === 0 ? 'blue' : 'slate'}>{s}</Tag>
            </React.Fragment>
          ))}
        </div>
      </Card>
    </div>}
  </div>
}

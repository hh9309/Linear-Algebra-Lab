import React, { useEffect, useState } from 'react'
import { Card, InfoBox, MathTex, MatrixEditor, MatrixView, Metric, SectionHeader, SliceTabs, StepStrip, Tag } from '../components/UI'
import { adjugate, determinantFrac, inverseFrac, matAdd, matMul, matSub, matTranspose, type Matrix } from '../lib/linalg'
import { MODULE_META, type CaseData } from '../data/labData'

const TABS = [
  { id: 'calc', label: '01. 矩阵运算计算器' },
  { id: 'mul', label: '02. 乘法过程逐项追踪' },
  { id: 'inv', label: '03. 逆矩阵与伴随矩阵' },
  { id: 'trans', label: '04. 转置、对称与正交' },
]

const OPS = [
  { id: 'add', label: 'A + B', tex: 'A+B' },
  { id: 'sub', label: 'A − B', tex: 'A-B' },
  { id: 'mul', label: 'A · B', tex: 'AB' },
  { id: 'mul2', label: 'B · A', tex: 'BA' },
  { id: 'trans', label: 'Aᵀ', tex: 'A^{\\mathsf{T}}' },
  { id: 'scale', label: '2A', tex: '2A' },
  { id: 'det', label: '|A|', tex: '|A|' },
  { id: 'inv', label: 'A⁻¹', tex: 'A^{-1}' },
]

export const M04MatrixOps: React.FC<{ activeCase: CaseData }> = ({ activeCase }) => {
  const [tab, setTab] = useState('calc')
  const [op, setOp] = useState('mul')
  const [A, setA] = useState<Matrix>(activeCase.detMat)
  const [B, setB] = useState<Matrix>([[1, 0, 1], [0, 2, 1], [1, 1, 1]])
  const [mulCell, setMulCell] = useState(0)
  const [invStep, setInvStep] = useState(0)
  useEffect(() => { setA(activeCase.detMat); setInvStep(0) }, [activeCase.id])

  const detA = determinantFrac(A)
  const inv = inverseFrac(A)
  const sameShape = A.length === B.length && A[0].length === B[0].length
  const canMulAB = A[0].length === B.length
  const canMulBA = B[0].length === A.length

  const result = (() => {
    switch (op) {
      case 'add': return sameShape ? matAdd(A, B) : null
      case 'sub': return sameShape ? matSub(A, B) : null
      case 'mul': return canMulAB ? matMul(A, B) : null
      case 'mul2': return canMulBA ? matMul(B, A) : null
      case 'trans': return matTranspose(A)
      case 'scale': return A.map(r => r.map(v => 2 * v))
      case 'det': return null
      case 'inv': return inv.inv
      default: return null
    }
  })()

  const meta = MODULE_META['04']
  const m = A.length, k = A[0].length, n = B[0].length
  const mulSteps = Array.from({ length: m * n }, (_, idx) => {
    const i = Math.floor(idx / n), j = idx % n
    const terms = Array.from({ length: k }, (_, t) => `${A[i][t]}·${B[t][j]}`).join(' + ')
    const sum = Array.from({ length: k }, (_, t) => A[i][t] * B[t][j]).reduce((a, b) => a + b, 0)
    return {
      title: `c${i + 1}${j + 1}`,
      desc: `结果第 ${i + 1} 行第 ${j + 1} 列 = A 第 ${i + 1} 行 · B 第 ${j + 1} 列`,
      content: <div className="space-y-2">
        <div className="font-mono text-xs text-slate-700">{terms} = <span className="font-semibold text-blue-700">{sum}</span></div>
        <div className="flex flex-wrap items-center gap-8">
          <div><div className="mb-1 text-[11px] text-slate-500">A 的第 {i + 1} 行</div><MatrixView mat={[A[i]]} highlightRow={0} compact /></div>
          <div><div className="mb-1 text-[11px] text-slate-500">B 的第 {j + 1} 列</div><MatrixView mat={B.map(r => [r[j]])} highlightCol={0} compact /></div>
        </div>
      </div>,
    }
  })

  const invSteps = inv.ops.map((o, i) => ({
    title: i === 0 ? '增广' : `变换 ${i + 1}`,
    desc: o.desc,
    content: <div className="flex flex-wrap items-center gap-4">
      <div><div className="mb-1 text-[10px] text-slate-500">(A | E)</div><MatrixView mat={o.mat} compact /></div>
      <div className="text-[11px] text-slate-500">目标：左侧化为单位矩阵 E</div>
    </div>,
  }))

  return <div className="space-y-5">
    <SectionHeader {...meta} action={<Tag color="blue">当前案例：{activeCase.code}</Tag>} />
    <SliceTabs tabs={TABS} active={tab} onChange={setTab} />

    {tab === 'calc' && <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5 rounded-lg bg-slate-100 p-1">
        {OPS.map(o => <button key={o.id} onClick={() => setOp(o.id)}
          className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors ${op === o.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
          {o.label}</button>)}
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_1fr_1fr]">
        <Card title="矩阵 A" subtitle="可编辑，随案例联动">
          <div className="p-5"><MatrixEditor value={A} onChange={setA} min={2} max={4} /></div>
        </Card>
        <Card title="矩阵 B" subtitle="可编辑，用于二元运算">
          <div className="p-5"><MatrixEditor value={B} onChange={setB} min={2} max={4} /></div>
        </Card>
        <Card title="运算结果" subtitle={<span className="font-mono">{OPS.find(o => o.id === op)?.label}</span>}>
          <div className="p-5">
            {op === 'det' ? <div className="space-y-3">
              <Metric label="|A|" value={detA.value.toString()} accent="blue" hint="精确有理数" />
              <InfoBox tone={detA.value.isZero ? 'rose' : 'teal'}>
                {detA.value.isZero ? 'A 为奇异矩阵，不可逆。' : 'A 非奇异，存在唯一逆矩阵。'}
              </InfoBox>
            </div>
              : result ? <div className="space-y-3"><MatrixView mat={result} />
                {op === 'inv' && <div className="text-[11px] text-slate-500">验证：A · A⁻¹ = E</div>}
              </div>
              : <InfoBox tone="amber">维度不满足运算条件，请调整矩阵阶数。</InfoBox>}
          </div>
        </Card>
      </div>
      <InfoBox title="运算规则要点" tone="slate">
        <MathTex tex="(AB)^\mathsf{T}=B^\mathsf{T}A^\mathsf{T},\quad (AB)^{-1}=B^{-1}A^{-1},\quad |AB|=|A|\,|B|" block />
        矩阵乘法一般不满足交换律：AB 与 BA 通常不相等，但两者迹相同 tr(AB) = tr(BA)。
      </InfoBox>
    </div>}

    {tab === 'mul' && <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
      <Card title="矩阵乘法维度" subtitle="A(m×k) · B(k×n) = C(m×n)">
        <div className="space-y-3 p-5">
          <div className="flex items-center justify-center gap-4 rounded-lg bg-slate-50 py-4">
            <MatrixView mat={A} compact />
            <span className="text-lg text-slate-400">×</span>
            <MatrixView mat={B} compact />
          </div>
          <div className="text-center font-mono text-xs text-slate-600">
            ({m}×{k}) · ({k}×{n}) = ({m}×{n})
          </div>
          <InfoBox tone="blue">逐项点击右侧切片，查看每个元素的内积来源。共 {m * n} 个切片。</InfoBox>
        </div>
      </Card>
      <Card title="内积计算切片" subtitle="行 × 列 对应元素相乘再相加">
        <div className="p-5"><StepStrip steps={mulSteps} active={Math.min(mulCell, mulSteps.length - 1)} onSelect={setMulCell} /></div>
      </Card>
    </div>}

    {tab === 'inv' && <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
      <Card title="逆矩阵与伴随矩阵" subtitle="两种求逆方法对照">
        <div className="space-y-3 p-5">
          <div className="grid grid-cols-2 gap-2">
            <Metric label="|A|" value={detA.value.toString()} accent={detA.value.isZero ? 'rose' : 'blue'} />
            <Metric label="可逆" value={inv.inv ? '是' : '否'} accent={inv.inv ? 'teal' : 'rose'} />
          </div>
          <MathTex tex="A^{-1}=\frac{1}{|A|}A^{*}" block />
          <div className="text-xs font-semibold text-slate-700">伴随矩阵 A* = (Aᵢⱼ)ᵀ</div>
          <MatrixView mat={adjugate(A)} compact />
        </div>
      </Card>
      <Card title="Gauss–Jordan 求逆切片" subtitle="(A | E) 经初等行变换化为 (E | A⁻¹)">
        <div className="p-5">
          {inv.inv ? <StepStrip steps={invSteps} active={Math.min(invStep, invSteps.length - 1)} onSelect={setInvStep} />
            : <InfoBox tone="rose">|A| = 0，矩阵不可逆，无法执行 Gauss–Jordan 求逆。</InfoBox>}
        </div>
      </Card>
    </div>}

    {tab === 'trans' && <div className="grid gap-4 md:grid-cols-2">
      <Card title="A 与 Aᵀ 对照">
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <div><div className="mb-2 text-xs font-semibold text-slate-700">A</div><MatrixView mat={A} /></div>
          <div><div className="mb-2 text-xs font-semibold text-slate-700">Aᵀ</div><MatrixView mat={matTranspose(A)} /></div>
        </div>
      </Card>
      <Card title="对称性判定">
        <div className="space-y-3 p-5">
          <div className="flex flex-wrap gap-2">
            <Tag color={A.length === A[0].length && A.every((r, i) => r.every((v, j) => v === A[j][i])) ? 'teal' : 'rose'}>
              {A.length === A[0].length && A.every((r, i) => r.every((v, j) => v === A[j][i])) ? '对称矩阵 A = Aᵀ' : '非对称矩阵'}
            </Tag>
            <Tag color={A.length === A[0].length && A.every((r, i) => r.every((v, j) => v === -A[j][i])) ? 'teal' : 'slate'}>
              反对称判定
            </Tag>
          </div>
          <InfoBox tone="slate">
            实对称矩阵必可正交对角化，且全部特征值为实数；不同特征值对应的特征向量相互正交。
          </InfoBox>
        </div>
      </Card>
    </div>}
  </div>
}

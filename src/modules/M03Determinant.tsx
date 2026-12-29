import React, { useEffect, useState } from 'react'
import { Card, InfoBox, MathTex, MatrixEditor, MatrixView, Metric, SectionHeader, SliceTabs, StepStrip, Tag } from '../components/UI'
import { DetVolume3D, LinearTransform2D } from '../components/Viz'
import { cofactor, determinant, determinantFrac, type Matrix } from '../lib/linalg'
import { MODULE_META, type CaseData } from '../data/labData'

const TABS = [
  { id: 'gauss', label: '01. 高斯消元与行列式值' },
  { id: 'laplace', label: '02. 按行/列展开（代数余子式）' },
  { id: 'geom', label: '03. 几何意义：面积与体积' },
  { id: 'prop', label: '04. 重要性质的交互验证' },
]

export const M03Determinant: React.FC<{ activeCase: CaseData }> = ({ activeCase }) => {
  const [tab, setTab] = useState('gauss')
  const [M, setM] = useState<Matrix>(activeCase.detMat)
  const [step, setStep] = useState(0)
  const [propExp, setPropExp] = useState<'swap' | 'scale' | 'add' | 'transpose' | 'dup' | 'zero'>('swap')
  const [k, setK] = useState(2)
  useEffect(() => { setM(activeCase.detMat); setStep(0) }, [activeCase.id])

  const res = determinantFrac(M)
  const n = M.length
  const det = res.value.toNumber()
  const meta = MODULE_META['03']

  // 性质演示矩阵：以当前案例矩阵为基准
  const propMat = (): Matrix => {
    const B = M.map(r => [...r])
    const r0 = 0, r1 = Math.min(1, B.length - 1)
    switch (propExp) {
      case 'swap': if (r1 !== r0) [B[r0], B[r1]] = [B[r1], B[r0]]; break
      case 'scale': B[r0] = B[r0].map(x => x * k); break
      case 'add': if (r1 !== r0) B[r1] = B[r1].map((x, j) => x + k * B[r0][j]); break
      case 'transpose': return B[0].map((_, j) => B.map(r => r[j]))
      case 'dup': if (r1 !== r0) B[r1] = [...B[r0]]; break
      case 'zero': B[r0] = B[r0].map(() => 0); break
    }
    return B
  }
  const propDesc: Record<typeof propExp, { title: string; rule: string }> = {
    swap: { title: '交换两行', rule: '|Aᵀ| = |A|；交换任意两行（列），行列式变号' },
    scale: { title: '某行乘 k', rule: '|k·r₁| = k·|A|；行列式某一行所有元素同乘 k，等于原行列式乘 k' },
    add: { title: '倍加至另一行', rule: 'r₂ ← r₂ + k·r₁，行列式值不变（消元核心依据）' },
    transpose: { title: '转置', rule: '|Aᵀ| = |A|，行与列地位等价' },
    dup: { title: '两行相同', rule: '有两行（列）成比例或相同，则 |A| = 0' },
    zero: { title: '某行全零', rule: '某一行（列）元素全为 0，则 |A| = 0' },
  }
  const PM = propMat()
  const pdet = determinant(PM)

  const steps = res.steps.map((s, i) => ({
    title: i === 0 ? '原式' : i === res.steps.length - 1 ? '对角积' : `变换 ${i}`,
    desc: s.desc,
    content: <div className="flex flex-wrap items-center gap-6">
      <MatrixView mat={s.mat} />
      <div className="text-xs text-slate-600">
        <div>累计外部因子 <span className="font-mono font-semibold text-blue-700">{s.factor.toString()}</span></div>
        <div className="mt-1">当前步贡献：{i === 0 ? '—' : '保持 |A| 不变或按规则调整'}</div>
      </div>
    </div>,
  }))

  return <div className="space-y-5">
    <SectionHeader {...meta} action={<Tag color="blue">当前案例：{activeCase.code}</Tag>} />
    <SliceTabs tabs={TABS} active={tab} onChange={setTab} />

    {tab === 'gauss' && <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <Card title="输入 n 阶行列式" subtitle="支持 1~4 阶，使用有理数精确计算">
        <div className="space-y-4 p-5">
          <MatrixEditor value={M} onChange={m => { setM(m); setStep(0) }} label="|A|" min={2} max={4} />
          <div className="grid grid-cols-2 gap-2">
            <Metric label="det(A)" value={res.value.toString()} accent={det < 0 ? 'rose' : 'blue'} hint="精确有理数" />
            <Metric label="可逆性" value={Math.abs(det) < 1e-9 ? '不可逆' : '可逆'} accent={Math.abs(det) < 1e-9 ? 'rose' : 'teal'} />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {[activeCase.detMat, [[1, 2, 3], [4, 5, 6], [7, 8, 9]], [[2, 1, 0], [1, 2, 1], [0, 1, 2]]].map((m, i) => (
              <button key={i} onClick={() => { setM(m.map(r => [...r])); setStep(0) }}
                className="rounded border border-slate-200 px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-50">
                {i === 0 ? '载入案例' : i === 1 ? '奇异例' : '三对角例'}
              </button>
            ))}
          </div>
          <InfoBox tone="slate">
            <MathTex tex="|A|=(-1)^s\cdot\prod_{i=1}^{n}u_{ii}" block />
            其中 s 为消元过程行交换次数，u<sub>ii</sub> 为上三角主元。
          </InfoBox>
        </div>
      </Card>
      <Card title="消元过程切片回放" subtitle="逐步观察行变换对行列式值的影响">
        <div className="p-5"><StepStrip steps={steps} active={Math.min(step, steps.length - 1)} onSelect={setStep} /></div>
      </Card>
    </div>}

    {tab === 'laplace' && <div className="space-y-4">
      <Card title="按第 1 行展开：代数余子式分解" subtitle="|A| = Σ a₁ⱼ A₁ⱼ，其中 Aᵢⱼ = (−1)ⁱ⁺ʲ Mᵢⱼ">
        <div className="space-y-3 p-5">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead><tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-4">项</th><th className="py-2 pr-4">代数余子式 A₁ⱼ</th>
                <th className="py-2 pr-4">余子式矩阵 M₁ⱼ</th><th className="py-2 pr-4">乘积 a₁ⱼ·A₁ⱼ</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {M[0].map((a1j, j) => {
                  const A1j = cofactor(M, 0, j)
                  const minor = M.filter((_, i) => i !== 0).map(r => r.filter((_, k) => k !== j))
                  return <tr key={j}>
                    <td className="py-2.5 pr-4 font-mono text-slate-800">a₁,{j + 1} = {a1j}</td>
                    <td className="py-2.5 pr-4 font-mono">
                      <span className={A1j < 0 ? 'text-rose-600' : 'text-teal-700'}>A₁,{j + 1} = {A1j}</span>
                    </td>
                    <td className="py-2.5 pr-4"><MatrixView mat={minor} compact /></td>
                    <td className="py-2.5 font-mono font-semibold text-blue-700">{a1j * A1j}</td>
                  </tr>
                })}
              </tbody>
            </table>
          </div>
          <InfoBox tone="blue">
            <MathTex tex={`|A| = ${M[0].map((v, j) => `(${v})\\cdot(${cofactor(M, 0, j)})`).join(' + ')} = ${det}`} />
          </InfoBox>
        </div>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        <InfoBox title="按行展开定理" tone="slate">
          <MathTex tex="\sum_{j=1}^{n}a_{ij}A_{kj}=\delta_{ik}|A|" block />
          <p className="mt-1">任一行元素与另一行对应代数余子式乘积之和为 0（异乘变零定理）。</p>
        </InfoBox>
        <InfoBox title="范德蒙德行列式" tone="teal">
          <MathTex tex="V_n=\prod_{1\le i<j\le n}(x_j-x_i)" block />
          <p className="mt-1">当且仅当 x₁, x₂, …, xₙ 两两不等时 Vₙ ≠ 0。</p>
        </InfoBox>
      </div>
    </div>}

    {tab === 'geom' && <div className="grid gap-4 lg:grid-cols-2">
      <Card title="二阶行列式：有向面积" subtitle="|A| 等于列向量张成平行四边形的有向面积">
        <div className="p-5">
          <LinearTransform2D A={[[M[0][0], M[0][1] ?? 0], [M[1][0], M[1][1] ?? 0]]} />
          <div className="mt-3"><MathTex tex={`S = |a_{11}a_{22}-a_{12}a_{21}| = ${Math.abs(M[0][0] * (M[1][1] ?? 0) - (M[0][1] ?? 0) * M[1][0]).toFixed(2)}`} /></div>
        </div>
      </Card>
      <Card title="三阶行列式：有向体积" subtitle="|A| 等于三个列向量张成平行六面体的有向体积">
        <div className="p-5">
          <DetVolume3D det={det} />
          <InfoBox tone="slate" className="mt-3">
            行列式为 0 ⇔ 列向量共面（二维降维）⇔ 变换把空间「压扁」到低维超平面。
          </InfoBox>
        </div>
      </Card>
    </div>}

    {tab === 'prop' && <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
      <Card title="选择操作验证" subtitle="基于当前案例矩阵实时演算">
        <div className="space-y-3 p-5">
          <div className="grid grid-cols-2 gap-2">
            {(['swap', 'scale', 'add', 'transpose', 'dup', 'zero'] as const).map(k2 => (
              <button key={k2} onClick={() => setPropExp(k2)}
                className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                  propExp === k2 ? 'border-blue-300 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}>{propDesc[k2].title}</button>
            ))}
          </div>
          {(propExp === 'scale' || propExp === 'add') && <label className="flex items-center gap-3 text-xs text-slate-600">
            倍数 k = <input type="range" min={-3} max={3} step={0.5} value={k} onChange={e => setK(Number(e.target.value))} className="flex-1 accent-blue-600" />
            <span className="w-6 font-mono font-semibold">{k}</span>
          </label>}
          <InfoBox title={propDesc[propExp].title} tone="blue">{propDesc[propExp].rule}</InfoBox>
        </div>
      </Card>
      <Card title="变换前后对照" subtitle="验证行列式变化规律">
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
            <div className="text-xs font-semibold text-slate-600">原矩阵 |A|</div>
            <div className="mt-3"><MatrixView mat={M} /></div>
            <div className="mt-3 font-mono text-sm font-semibold text-slate-900">= {det}</div>
          </div>
          <div className="rounded-lg border border-blue-200 bg-blue-50/40 p-4">
            <div className="text-xs font-semibold text-blue-700">变换后 |A′|</div>
            <div className="mt-3"><MatrixView mat={PM} /></div>
            <div className="mt-3 font-mono text-sm font-semibold text-blue-700">= {pdet}</div>
          </div>
        </div>
      </Card>
    </div>}
  </div>
}

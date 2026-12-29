import React, { useState } from 'react'
import { Card, InfoBox, MathTex, Metric, SectionHeader, SliceTabs, Tag } from '../components/UI'
import { LinearTransform2D } from '../components/Viz'
import type { Matrix } from '../lib/linalg'
import { determinant } from '../lib/linalg'
import { MODULE_META } from '../data/labData'

const TABS = [
  { id: 'map', label: '01. 理论脉络与代数模型' },
  { id: 'space', label: '02. 矩阵作为空间变换' },
  { id: 'subspace', label: '03. 四大基本子空间' },
  { id: 'defs', label: '04. 考研核心定义速览' },
]

const ConceptMap: React.FC<{ active: string; onJump: (id: string) => void }> = ({ active, onJump }) => {
  const nodes = [
    { id: '03', x: 24, y: 34, label: '行列式', sub: 'det(A) · 有向体积', color: '#2563EB' },
    { id: '04', x: 178, y: 34, label: '矩阵', sub: 'A ∈ ℝᵐˣⁿ · 线性映射', color: '#0D9488' },
    { id: '06', x: 332, y: 34, label: '向量组', sub: 'span · 秩 · 相关性', color: '#D97706' },
    { id: '07', x: 24, y: 150, label: '线性方程组', sub: 'Ax = b · 解的结构', color: '#7C3AED' },
    { id: '08', x: 178, y: 150, label: '特征系统', sub: 'Ax = λx · 对角化', color: '#E11D48' },
    { id: '09', x: 332, y: 150, label: '二次型', sub: 'xᵀAx · 正定性', color: '#0F766E' },
  ]
  const edges: [number, number][] = [[0, 1], [1, 2], [0, 3], [1, 3], [1, 4], [2, 4], [4, 5], [3, 5]]
  return <svg viewBox="0 0 480 240" className="w-full rounded-lg border border-slate-100 bg-white">
    {edges.map(([a, b], i) => (
      <line key={i} x1={nodes[a].x + 60} y1={nodes[a].y + 26}
        x2={nodes[b].x + 60} y2={nodes[b].y + 26}
        stroke="#CBD5E1" strokeWidth="1.3" strokeDasharray="3 3" />
    ))}
    {nodes.map(n => (
      <g key={n.id} onClick={() => onJump(n.id)} className="cursor-pointer">
        <rect x={n.x} y={n.y} width="124" height="52" rx="8"
          fill={active === n.id ? '#EFF6FF' : '#FFFFFF'}
          stroke={active === n.id ? n.color : '#E2E8F0'} strokeWidth={active === n.id ? 2 : 1.2} />
        <circle cx={n.x + 14} cy={n.y + 16} r="4" fill={n.color} />
        <text x={n.x + 24} y={n.y + 20} fontSize="12" fontWeight="600" fill="#0F172A">{n.label}</text>
        <text x={n.x + 10} y={n.y + 40} fontSize="9.5" fill="#64748B" fontFamily="JetBrains Mono">{n.sub}</text>
      </g>
    ))}
  </svg>
}

export const M01Theory: React.FC<{ onJump: (id: string) => void }> = ({ onJump }) => {
  const [tab, setTab] = useState('map')
  const [A, setA] = useState<Matrix>([[2, 1], [1, 2]])
  const [vec, setVec] = useState<[number, number]>([1, -1])
  const det = determinant(A)
  const meta = MODULE_META['01']
  return <div className="space-y-5">
    <SectionHeader {...meta} action={
      <button onClick={() => onJump('02')} className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700">
        进入六大实战案例库 →
      </button>} />
    <SliceTabs tabs={TABS} active={tab} onChange={setTab} />

    {tab === 'map' && <div className="space-y-4">
      <Card title="线性代数知识拓扑" subtitle="点击任一节点直达对应实验模块">
        <div className="p-5"><ConceptMap active="" onJump={onJump} /></div>
      </Card>
      <div className="grid gap-4 md:grid-cols-3">
        <Card title="对象一：行列式" subtitle="把 n 阶方阵映射为一个数" className="p-5">
          <MathTex tex="\det(A)=|A|=\sum_{\sigma\in S_n}\operatorname{sgn}(\sigma)\prod_{i=1}^{n}a_{i\sigma(i)}" block />
          <p className="mt-3 text-xs leading-relaxed text-slate-600">刻画线性变换的有向体积缩放因子；|A| ≠ 0 ⇔ A 可逆 ⇔ 列向量线性无关。</p>
        </Card>
        <Card title="对象二：矩阵与映射" subtitle="线性变换的坐标表示" className="p-5">
          <MathTex tex="T_A:\mathbb{R}^n\to\mathbb{R}^m,\quad x\mapsto Ax" block />
          <p className="mt-3 text-xs leading-relaxed text-slate-600">矩阵乘法对应变换复合：T<sub>AB</sub> = T<sub>A</sub> ∘ T<sub>B</sub>，注意次序不可交换。</p>
        </Card>
        <Card title="对象三：线性方程组" subtitle="从向量线性组合到解空间" className="p-5">
          <MathTex tex="Ax=b \iff x_1\alpha_1+\cdots+x_n\alpha_n=b" block />
          <p className="mt-3 text-xs leading-relaxed text-slate-600">解的存在性取决于 b 是否在 A 的列空间中；解集为特解加零空间（基础解系）。</p>
        </Card>
      </div>
      <InfoBox title="数学三命题主线">行列式计算 → 矩阵秩与可逆性 → 向量组相关性 → 方程组解的结构 → 特征值/相似对角化 → 二次型标准形与正定性。六大主题本质上是同一个「有限维线性空间」的不同观察视角。</InfoBox>
    </div>}

    {tab === 'space' && <div className="grid gap-4 lg:grid-cols-2">
      <Card title="2×2 线性变换实时沙盘" subtitle="调整矩阵元素，观察单位正方形如何被拉伸、旋转或翻折">
        <div className="space-y-4 p-5">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-slate-700">A =</span>
            <MatrixSliders A={A} setA={setA} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Tag color="blue">A = 伸缩</Tag>
            <button onClick={() => setA([[0, -1], [1, 0]])} className="rounded border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-50">旋转 90°</button>
            <button onClick={() => setA([[1, 1], [0, 1]])} className="rounded border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-50">剪切</button>
            <button onClick={() => setA([[2, 0], [0, 0.5]])} className="rounded border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-50">各向异性伸缩</button>
            <button onClick={() => setA([[1, 2], [2, 4]])} className="rounded border border-slate-200 px-2 py-1 text-[11px] hover:bg-slate-50">降秩（压成直线）</button>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span>测试向量 v = ({vec[0]}, {vec[1]})</span>
            <button onClick={() => setVec([1, -1])} className="rounded border border-slate-200 px-2 py-0.5 text-[11px]">(1,−1)</button>
            <button onClick={() => setVec([2, 1])} className="rounded border border-slate-200 px-2 py-0.5 text-[11px]">(2,1)</button>
            <button onClick={() => setVec([1, 1])} className="rounded border border-slate-200 px-2 py-0.5 text-[11px]">(1,1)</button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Metric label="det(A)" value={det.toFixed(2)} accent={det < 0 ? 'rose' : 'blue'} hint="面积缩放倍数" />
            <Metric label="迹 tr(A)" value={(A[0][0] + A[1][1]).toFixed(2)} hint="特征值之和" />
            <Metric label="几何意义" value={Math.abs(det) < 1e-9 ? '降秩' : det < 0 ? '翻折' : '保向'} accent="teal" />
          </div>
        </div>
      </Card>
      <Card title="几何视图" subtitle="虚线为原单位正方形，实线为 A 作用后的像">
        <div className="p-5">
          <LinearTransform2D A={A} vec={vec} />
          <InfoBox tone="slate" className="mt-3">
            <MathTex tex={`A=${matTex(A)},\quad A${vecTex(vec)}=${vecTex([A[0][0]*vec[0]+A[0][1]*vec[1], A[1][0]*vec[0]+A[1][1]*vec[1]])}`} />
          </InfoBox>
        </div>
      </Card>
    </div>}

    {tab === 'subspace' && <div className="space-y-4">
      <Card title="矩阵 A ∈ ℝᵐˣⁿ 的四大基本子空间" subtitle="秩–零度定理：dim C(A) + dim N(A) = n，dim C(Aᵀ) + dim N(Aᵀ) = m">
        <div className="p-5"><svg viewBox="0 0 640 220" className="w-full">
          {[
            { x: 20, y: 24, title: '列空间 C(A) ⊆ ℝᵐ', sub: '由列向量张成', dim: 'dim = r', color: '#2563EB' },
            { x: 335, y: 24, title: '零空间 N(A) ⊆ ℝⁿ', sub: 'Ax = 0 的全部解', dim: 'dim = n − r', color: '#0D9488' },
            { x: 20, y: 124, title: '行空间 C(Aᵀ) ⊆ ℝⁿ', sub: '由行向量张成', dim: 'dim = r', color: '#D97706' },
            { x: 335, y: 124, title: '左零空间 N(Aᵀ) ⊆ ℝᵐ', sub: 'Aᵀy = 0 的全部解', dim: 'dim = m − r', color: '#E11D48' },
          ].map(s => <g key={s.title}>
            <rect x={s.x} y={s.y} width="285" height="78" rx="9" fill="#F8FAFC" stroke={s.color} strokeWidth="1.4" />
            <circle cx={s.x + 18} cy={s.y + 22} r="4" fill={s.color} />
            <text x={s.x + 30} y={s.y + 26} fontSize="12.5" fontWeight="600" fill="#0F172A">{s.title}</text>
            <text x={s.x + 16} y={s.y + 48} fontSize="11" fill="#64748B">{s.sub}</text>
            <text x={s.x + 16} y={s.y + 66} fontSize="11" fontFamily="JetBrains Mono" fill={s.color}>{s.dim}</text>
          </g>)}
          <text x="170" y="114" fontSize="10.5" fill="#94A3B8" textAnchor="middle">C(A) ⊥ N(Aᵀ) 于 ℝᵐ</text>
          <text x="478" y="114" fontSize="10.5" fill="#94A3B8" textAnchor="middle">C(Aᵀ) ⊥ N(A) 于 ℝⁿ</text>
        </svg></div>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        <InfoBox title="相容性判定（Ax = b）" tone="blue">
          <MathTex tex="b\in C(A) \iff \operatorname{rank}(A)=\operatorname{rank}(A\,|\,b)" block />
          <p className="mt-2">若秩相等且等于未知量个数 n，解唯一；若等于 r &lt; n，有无穷多解，自由度为 n − r。</p>
        </InfoBox>
        <InfoBox title="正交补与最小二乘" tone="teal">
          <MathTex tex="\mathbb{R}^m = C(A)\oplus N(A^\mathsf{T}),\quad b-\hat{b}\perp C(A)" block />
          <p className="mt-2">当 Ax = b 不相容时，求 C(A) 中距 b 最近的点即最小二乘解，满足正规方程 AᵀA x̂ = Aᵀb。</p>
        </InfoBox>
      </div>
    </div>}

    {tab === 'defs' && <Card title="数学三高频定义与判定定理" subtitle="可直接用于考前速记" className="overflow-hidden">
      <div className="divide-y divide-slate-100">
        {[
          ['行列式与可逆', '|A| ≠ 0 ⇔ A 可逆 ⇔ r(A) = n ⇔ A 的列（行）向量组线性无关 ⇔ 0 不是 A 的特征值'],
          ['矩阵乘法秩不等式', 'r(AB) ≤ min{r(A), r(B)}；若 A 可逆则 r(AB) = r(B)；r(A+B) ≤ r(A)+r(B)'],
          ['线性相关判据', 'n 个 n 维向量相关 ⇔ 行列式为 0；m > n 时 m 个 n 维向量必线性相关'],
          ['解的结构定理', '非齐次通解 = 特解 + 对应齐次通解；基础解系含 n − r(A) 个线性无关解向量'],
          ['相似与对角化', 'A ~ B ⇒ 特征值、迹、行列式、秩相同；n 阶 A 可对角化 ⇔ 有 n 个线性无关特征向量'],
          ['二次型正定', '各阶顺序主子式全 > 0 ⇔ 正惯性指数 = n ⇔ 全部特征值 > 0'],
        ].map(([k, v]) => <div key={k} className="grid gap-2 px-5 py-3.5 sm:grid-cols-[160px_1fr]">
          <div className="text-xs font-semibold text-slate-800">{k}</div>
          <div className="text-xs leading-relaxed text-slate-600">{v}</div>
        </div>)}
      </div>
    </Card>}
  </div>
}

const MatrixSliders: React.FC<{ A: Matrix; setA: (m: Matrix) => void }> = ({ A, setA }) => {
  const keys: [number, number, string][] = [[0, 0, 'a₁₁'], [0, 1, 'a₁₂'], [1, 0, 'a₂₁'], [1, 1, 'a₂₂']]
  return <div className="grid grid-cols-2 gap-x-4 gap-y-2">
    {keys.map(([i, j, name]) => (
      <label key={name} className="flex items-center gap-2 text-[11px] font-mono text-slate-600">
        <span className="w-7">{name}</span>
        <input type="range" min={-3} max={3} step={0.5} value={A[i][j]}
          onChange={e => { const n = A.map(r => [...r]); n[i][j] = Number(e.target.value); setA(n) }}
          className="w-24 accent-blue-600" />
        <span className="w-7 text-right tabular-nums text-slate-900">{A[i][j]}</span>
      </label>
    ))}
  </div>
}
const matTex = (A: Matrix) => `\\begin{pmatrix}${A[0][0]}&${A[0][1]}\\\\${A[1][0]}&${A[1][1]}\\end{pmatrix}`
const vecTex = (v: number[]) => `\\begin{pmatrix}${v[0]}\\\\${v[1]}\\end{pmatrix}`

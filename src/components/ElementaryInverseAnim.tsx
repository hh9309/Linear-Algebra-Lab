import React, { useEffect, useMemo, useState } from 'react'
import { Frac, fmat, ident, type Matrix } from '../lib/linalg'
import { Card, InfoBox, MathTex, MatrixView, Tag } from './UI'

type FMat = Frac[][]
const cloneF = (m: FMat): FMat => m.map(r => [...r])
const toNums = (m: FMat): Matrix => m.map(r => r.map(x => x.toNumber()))

interface AnimStep {
  P: Matrix          // 初等矩阵
  aBefore: Matrix    // A 侧变换前
  aAfter: Matrix     // A 侧变换后
  eBefore: Matrix    // 累积初等矩阵乘积变换前
  eAfter: Matrix     // 累积初等矩阵乘积变换后
  opType: 'swap' | 'scale' | 'add'
  tag: string
  desc: string
  rowChanged: number
}

/** 生成 Gauss–Jordan 消元序列：Pₖ···P₁A = E，同时记录 E → A⁻¹ 的同步累积 */
function buildSteps(A: Matrix): AnimStep[] | null {
  const n = A.length
  if (A.some(r => r.length !== n)) return null
  let cur = fmat(A)
  let acc = ident(n).map(r => r.map(Frac.from))
  const steps: AnimStep[] = []
  const sub = (s: number) => {
    const map: Record<string, string> = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄' }
    return String(s).split('').map(c => map[c] || c).join('')
  }
  const push = (P: FMat, aBefore: FMat, eBefore: FMat, opType: AnimStep['opType'], tag: string, desc: string, rowChanged: number) => {
    steps.push({
      P: toNums(P), aBefore: toNums(aBefore), aAfter: toNums(cur),
      eBefore: toNums(eBefore), eAfter: toNums(acc),
      opType, tag, desc, rowChanged,
    })
  }

  for (let c = 0; c < n; c++) {
    let p = c
    for (let i = c; i < n; i++) if (!cur[i][c].isZero) { p = i; break }
    if (p === -1) return null // 不可逆，无法化为 E

    if (p !== c) {
      const P = ident(n).map(r => r.map(Frac.from))
      ;[P[c], P[p]] = [P[p], P[c]]
      const aB = cloneF(cur), eB = cloneF(acc)
      ;[cur[c], cur[p]] = [cur[p], cur[c]]
      ;[acc[c], acc[p]] = [acc[p], acc[c]]
      push(P, aB, eB, 'swap', `E${sub(c + 1)}${sub(p + 1)} 交换`, `交换 r${c + 1} ↔ r${p + 1}：左乘交换初等矩阵`, c)
    }
    const pv = cur[c][c]
    if (pv.n !== 1) {
      const P = ident(n).map(r => r.map(Frac.from))
      P[c][c] = Frac.one().div(pv)
      const aB = cloneF(cur), eB = cloneF(acc)
      cur[c] = cur[c].map(x => x.div(pv))
      acc[c] = acc[c].map(x => x.div(pv))
      push(P, aB, eB, 'scale', `D${sub(c + 1)}(${pv.toString()}) 倍乘`, `r${c + 1} ← (1/${pv.toString()})·r${c + 1}：主元归一`, c)
    }
    for (let i = 0; i < n; i++) {
      if (i === c || cur[i][c].isZero) continue
      const k = cur[i][c]
      const P = ident(n).map(r => r.map(Frac.from))
      P[i][c] = k.neg()
      const aB = cloneF(cur), eB = cloneF(acc)
      cur[i] = cur[i].map((x, j) => x.sub(k.mul(cur[c][j])))
      acc[i] = acc[i].map((x, j) => x.sub(k.mul(acc[c][j])))
      push(P, aB, eB, 'add', `T${sub(i + 1)}${sub(c + 1)}(${k.toString()}) 倍加`, `r${i + 1} ← r${i + 1} − (${k.toString()})·r${c + 1}：消去非主元`, i)
    }
  }
  return steps
}

export const ElementaryInverseAnim: React.FC<{ A: Matrix }> = ({ A }) => {
  const steps = useMemo(() => buildSteps(A), [A])
  const [idx, setIdx] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState(1400)
  const n = A.length

  useEffect(() => { setIdx(0); setPlaying(true) }, [A])

  useEffect(() => {
    if (!playing || !steps || steps.length === 0) return
    if (idx >= steps.length) { setPlaying(false); return }
    const t = setTimeout(() => setIdx(i => i + 1), speed)
    return () => clearTimeout(t)
  }, [playing, idx, steps, speed])

  const cur = steps ? steps[Math.min(idx, steps.length) - 1] : undefined
  const aNow = idx === 0 ? A : cur?.aAfter ?? A
  const eNow = idx === 0 ? ident(n) : cur?.eAfter ?? ident(n)
  const finished = !!steps && idx >= steps.length

  return <Card title="动画演示 · 用初等矩阵化 A 为 E 并求逆" subtitle="同步追踪双轨：A → E 与 E → A⁻¹，每一步都是左乘一个初等矩阵">
    <div className="space-y-4 p-5">
      {!steps ? <InfoBox tone="amber">
        当前矩阵非方阵或行列式为 0（不可逆），无法仅用初等行变换化为单位矩阵 E。请填写满秩方阵（如恢复案例矩阵）后再演示。
      </InfoBox> : <>
        {/* 播放控制条 */}
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => { setIdx(0); setPlaying(false) }}
            className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50">⏮ 重置</button>
          <button onClick={() => { setPlaying(false); setIdx(i => Math.max(0, i - 1)) }}
            className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50">◀ 上一步</button>
          <button onClick={() => { if (finished) setIdx(0); setPlaying(p => !p) }}
            className="rounded-md bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700">
            {playing ? '⏸ 暂停' : finished ? '▶ 重播' : '▶ 播放'}
          </button>
          <button onClick={() => { setPlaying(false); setIdx(i => Math.min(steps.length, i + 1)) }}
            className="rounded-md border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 hover:bg-slate-50">下一步 ▶</button>
          <select value={speed} onChange={e => setSpeed(Number(e.target.value))}
            className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[11px] text-slate-600">
            <option value={2200}>慢速</option><option value={1400}>标准</option><option value={700}>快速</option>
          </select>
          <span className="ml-auto font-mono text-xs font-semibold text-blue-700">
            步骤 {idx} / {steps.length}
          </span>
        </div>
        {/* 进度条 */}
        <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
          <div className="h-full rounded-full bg-blue-600 transition-all duration-300"
            style={{ width: `${(idx / Math.max(1, steps.length)) * 100}%` }} />
        </div>

        {/* 当前初等矩阵 */}
        {cur && <div className="rounded-lg border border-blue-100 bg-blue-50/50 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Tag color="blue">第 {idx} 步初等矩阵 P{idx}</Tag>
              <Tag color="slate">{cur.tag}</Tag>
            </div>
            <span className="text-[11px] text-slate-600">{cur.desc}</span>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-3">
            <span className="font-mono text-xs text-slate-600">P{idx} =</span>
            <MatrixView mat={cur.P} compact highlightRow={cur.rowChanged} />
            <span className="text-[11px] text-slate-500">（由 E 施行同一行变换得到）</span>
          </div>
        </div>}

        {/* 双轨动画区 */}
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-blue-700">上轨：A → E</span>
              <span className="font-mono text-[10px] text-slate-400">Pₖ···P₁·A = E</span>
            </div>
            <div className="mt-3 flex items-center justify-center gap-3 la-anim-in" key={`a-${idx}`}>
              <MatrixView mat={aNow} compact />
              {finished && <span className="rounded bg-teal-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-teal-700">= E ✓</span>}
            </div>
            <p className="mt-2 text-center text-[10px] text-slate-400">当前矩阵（逐步化为单位矩阵）</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-teal-700">下轨：E → A⁻¹</span>
              <span className="font-mono text-[10px] text-slate-400">A⁻¹ = Pₖ···P₁·E</span>
            </div>
            <div className="mt-3 flex items-center justify-center gap-3 la-anim-in" key={`e-${idx}`}>
              <MatrixView mat={eNow} compact />
              {finished && <span className="rounded bg-teal-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-teal-700">= A⁻¹ ✓</span>}
            </div>
            <p className="mt-2 text-center text-[10px] text-slate-400">初等矩阵的累积乘积 Pₖ···P₁</p>
          </div>
        </div>

        {/* 核心思想公式 */}
        <div className="rounded-lg bg-slate-50 px-4 py-3 text-center">
          <MathTex tex="P_k\cdots P_2P_1A=E\ \Longrightarrow\ A^{-1}=P_k\cdots P_2P_1=(P_k\cdots P_2P_1)E" block />
        </div>
      </>}

      {/* 200 字阐述 */}
      <InfoBox title="思想阐述：用初等矩阵求逆矩阵" tone="blue">
        初等矩阵是对单位矩阵 E 施行一次初等行变换所得矩阵，左乘它恰等价于对右方矩阵施行同一次行变换。若 n 阶方阵 A 可逆，则存在初等矩阵 P₁, P₂, …, Pₖ 使 Pₖ···P₂P₁A = E，即 A 经有限次初等行变换可化为单位矩阵。由此立刻得到 A⁻¹ = Pₖ···P₂P₁：把化 A 为 E 的同一串行变换依次施加于 E，结果正是 A 的逆。动画上轨演示 A → E，下轨同步演示 E → A⁻¹，每一步都对应左乘一个初等矩阵 Pᵢ，直观呈现「用初等矩阵求逆」的核心思想；这也是 Gauss–Jordan 分块求逆 (A|E) → (E|A⁻¹) 的理论依据，并给出分解 A = P₁⁻¹P₂⁻¹···Pₖ⁻¹。
      </InfoBox>
    </div>
  </Card>
}

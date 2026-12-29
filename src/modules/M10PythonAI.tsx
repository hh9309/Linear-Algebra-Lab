import React, { useEffect, useMemo, useState } from 'react'
import { Card, InfoBox, SectionHeader, SliceTabs, Tag } from '../components/UI'
import { PythonRunOutput } from '../components/PythonRunOutput'
import { useLLMStudio } from '../components/LLMStudio'
import { runPythonInBrowser, type PyRunResult } from '../lib/pyRunner'
import {
  analyzeQuadraticForm, determinantFrac, eigenAnalysis, fmtNum, rank, solveSystem,
  type Matrix,
} from '../lib/linalg'
import { MODULE_META, type CaseData } from '../data/labData'

const TABS = [
  { id: 'code', label: '01. Python 求解与绘图代码' },
  { id: 'chat', label: '02. 大模型回答问题' },
  { id: 'ai', label: '03. AI 智能解题诊断' },
]

const matRepr = (m: Matrix, indent = '    ') =>
  `sp.Matrix([\n${m.map(r => `${indent}    [${r.join(', ')}]`).join(',\n')}\n${indent}])`

export const M10PythonAI: React.FC<{ activeCase: CaseData }> = ({ activeCase }) => {
  const [tab, setTab] = useState('code')
  const [ran, setRan] = useState(false)
  const [running, setRunning] = useState(false)
  const [runStatus, setRunStatus] = useState('')
  const [pyResult, setPyResult] = useState<PyRunResult | null>(null)
  const [copied, setCopied] = useState(false)

  const det = determinantFrac(activeCase.A).value
  const rk = rank(activeCase.A)
  const sys = solveSystem(activeCase.A, activeCase.b)
  const eig = eigenAnalysis(activeCase.quad)
  const qf = analyzeQuadraticForm(activeCase.quad)
  const eigs = eig.pairs.map(p => p.value).sort((a, b) => b - a)

  // 完整可运行脚本：精确符号 + 数值 + matplotlib 三图（图标题/图例/坐标轴全英文）
  const code = useMemo(() => `# -*- coding: utf-8 -*-
# ${activeCase.code} | Linear Algebra Lab (Graduate Math III)
# Standalone script: pip install sympy numpy matplotlib
import numpy as np
import sympy as sp
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

A = ${matRepr(activeCase.A)}
b = sp.Matrix([${activeCase.b.join(', ')}])
Q = ${matRepr(activeCase.quad)}
An = np.array(A.tolist(), dtype=float)
Qn = np.array(Q.tolist(), dtype=float)

# ---- 1. Exact symbolic computation ----
print("=== Exact Symbolic Results (SymPy) ===")
print("det(A) =", A.det())
print("rank(A) =", A.rank())
print("RREF(A) =", A.rref()[0])
lam = sp.symbols("lambda")
print("charpoly(Q) =", sp.factor(Q.charpoly(lam).as_expr()))
print("eigenvalues(Q) =", Q.eigenvals())
print("leading principal minors =", [Q[:k, :k].det() for k in range(1, Q.rows + 1)])
print("solution(Ax=b) =", sp.linsolve((A, b)))

# ---- 2. Summary table ----
rows = [
    ["det(A)", str(A.det())],
    ["rank(A)", str(A.rank())],
    ["rank(A|b)", str(A.row_join(b).rank())],
    ["trace(Q)", str(Q.trace())],
    ["positive definite", str(Q.is_positive_definite)],
]
print("\\n=== Summary Table ===")
for k, v in rows:
    print(f"{k:<20} {v}")

# ---- 3. Figure 1: Matrix A Heatmap ----
fig, ax = plt.subplots(figsize=(5, 4))
im = ax.imshow(An, cmap="Blues")
ax.set_title("Matrix A Heatmap")
ax.set_xlabel("Column index")
ax.set_ylabel("Row index")
for i in range(An.shape[0]):
    for j in range(An.shape[1]):
        ax.text(j, i, f"{An[i, j]:.2f}", ha="center", va="center", color="black")
fig.colorbar(im, ax=ax, label="Entry value")
plt.tight_layout()
plt.savefig("matrix_heatmap.png", dpi=120)

# ---- 4. Figure 2: Eigenvalue Spectrum ----
vals = np.sort(np.linalg.eigvalsh(Qn))[::-1]
colors = ["#2563EB" if v > 0 else "#E11D48" for v in vals]
fig, ax = plt.subplots(figsize=(5, 4))
ax.bar(range(1, len(vals) + 1), vals, color=colors, label="Eigenvalue")
ax.axhline(0, color="gray", linewidth=1)
ax.set_title("Eigenvalue Spectrum of Q")
ax.set_xlabel("Eigenvalue index")
ax.set_ylabel("Eigenvalue")
ax.set_xticks(range(1, len(vals) + 1))
ax.legend()
plt.tight_layout()
plt.savefig("eigenvalue_spectrum.png", dpi=120)

# ---- 5. Figure 3: Quadratic Form Contours ----
x = np.linspace(-3, 3, 200)
X, Y = np.meshgrid(x, x)
Z = Qn[0, 0] * X**2 + (Qn[0, 1] + Qn[1, 0]) * X * Y + Qn[1, 1] * Y**2
fig, ax = plt.subplots(figsize=(5, 4))
cs = ax.contour(X, Y, Z, levels=[0.5, 1.5, 3, 5])
ax.clabel(cs, inline=True)
ax.set_title("Quadratic Form Contours")
ax.set_xlabel("x")
ax.set_ylabel("y")
ax.set_aspect("equal")
plt.tight_layout()
plt.savefig("quadratic_contours.png", dpi=120)
plt.show()
`, [activeCase])

  const consoleOut = `=== Exact Symbolic Results (SymPy) ===
det(A) = ${det.toString()}
rank(A) = ${rk}
RREF(A) = ${sys.rrefAug.map(r => '[' + r.map(x => x.toString()).join(' ') + ']').join(' ')}
eigenvalues(Q) = [${eigs.map(v => fmtNum(v, 4)).join(', ')}]
leading principal minors = [${qf.leadingMinors.map(m => fmtNum(m, 3)).join(', ')}]
solution(Ax=b) = ${sys.status === 'none' ? 'no solution' : sys.particular ? '(' + sys.particular.map(x => x.toString()).join(', ') + ')' : 'parametric'}

=== Summary Table ===
det(A)               ${det.toString()}
rank(A)              ${rk}
rank(A|b)            ${sys.rankAug}
trace(Q)             ${fmtNum(eig.trace, 2)}
positive definite    ${qf.positiveDefinite}
[done] 3 figures saved: matrix_heatmap.png, eigenvalue_spectrum.png, quadratic_contours.png`

  const table = [
    { metric: 'det(A)', value: det.toString() },
    { metric: 'rank(A) / rank(A|b)', value: `${rk} / ${sys.rankAug}` },
    { metric: 'trace(Q)', value: fmtNum(eig.trace, 2) },
    { metric: 'eigenvalues(Q)', value: eigs.map(v => fmtNum(v, 2)).join(', ') },
    { metric: 'leading minors', value: qf.leadingMinors.map(m => fmtNum(m, 2)).join(', ') },
    { metric: 'positive definite', value: qf.positiveDefinite ? 'True' : 'False' },
  ]

  // 切换案例时清空运行结果
  useEffect(() => { setRan(false); setPyResult(null); setRunStatus('') }, [activeCase.id])

  const runCode = async () => {
    setRunning(true)
    setRan(false)
    setPyResult(null)
    setRunStatus('正在启动浏览器内 Python 运行环境…')
    const res = await runPythonInBrowser(code, setRunStatus)
    setPyResult(res)
    setRunStatus('')
    setRan(true)
    setRunning(false)
  }

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = code; document.body.appendChild(ta); ta.select()
      document.execCommand('copy'); ta.remove()
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const downloadPy = () => {
    const blob = new Blob([code], { type: 'text/x-python;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = `${activeCase.code.toLowerCase()}_solve.py`; a.click()
    URL.revokeObjectURL(url)
  }

  const diagnosis = [
    {
      title: '一、代数性质诊断', tone: 'blue' as const,
      body: `矩阵 A 的行列式 |A| = ${det.toString()}，秩 r(A) = ${rk}。${det.isZero
        ? '行列式为 0 说明 A 奇异，列（行）向量线性相关，不存在逆矩阵；消元过程中必出现全零行。'
        : `A 非奇异且满秩，等价于一阶单位矩阵 E，可逆且 A⁻¹ = A*/|A|。`}`,
    },
    {
      title: '二、空间与特征值诊断', tone: 'teal' as const,
      body: `二次型矩阵 Q 的特征值为 ${eigs.map(v => fmtNum(v, 3)).join('、')}。正惯性指数 p = ${qf.positiveIndex}、负惯性指数 q = ${qf.negativeIndex}，判定为「${qf.typeLabel}」。${qf.positiveDefinite
        ? '全部顺序主子式为正，对应能量/协方差模型处于稳定正定状态，可安全使用 Cholesky 分解。'
        : '存在非正特征值，需关注退化方向或鞍点方向对系统稳定性的影响。'}`,
    },
    {
      title: '三、方程组解结构诊断', tone: 'amber' as const,
      body: sys.status === 'none'
        ? `r(A) = ${sys.rankA} < r(A|b) = ${sys.rankAug}，右端项 b 不在列空间内，方程组无解，实际建模中应检查约束一致性。`
        : sys.status === 'unique'
          ? `r(A) = r(A|b) = ${sys.rankA} = n，解唯一：x = (${sys.particular?.map(x => x.toString()).join(', ')})ᵀ。可直接代入 Ax 验算。`
          : `r(A) = r(A|b) = ${sys.rankA} < ${activeCase.A[0].length}，有 ${sys.nullBasis.length} 个自由变量，通解 = 特解 + 基础解系的线性组合，解空间为 ${sys.nullBasis.length} 维仿射子空间。`,
    },
    {
      title: '四、数学三备考提示', tone: 'slate' as const,
      body: `本案例对应考点：${activeCase.characteristics.slice(0, 2).join('、')}。建议重点练习「由 r(A) 与 r(A|b) 判断解的存在唯一性」以及「顺序主子式 ↔ 特征值 ↔ 正定性」三种判据的等价转化，避免混淆相似变换与合同变换。`,
    },
  ]

  const caseContext = [
    `案例：${activeCase.code} · ${activeCase.name}`,
    `系数矩阵 A = ${JSON.stringify(activeCase.A)}，右端项 b = ${JSON.stringify(activeCase.b)}`,
    `二次型矩阵 Q = ${JSON.stringify(activeCase.quad)}`,
    `|A| = ${det.toString()}，r(A) = ${rk}，r(A|b) = ${sys.rankAug}，解状态 = ${sys.status}`,
    `Q 特征值 = ${eigs.map(v => fmtNum(v, 3)).join('、')}，顺序主子式 = ${qf.leadingMinors.map(m => fmtNum(m, 2)).join('、')}`,
    `二次型判定 = ${qf.typeLabel}（正惯性指数 p=${qf.positiveIndex}，负惯性指数 q=${qf.negativeIndex}）`,
  ].join('\n')

  const studio = useLLMStudio({
    caseContext,
    headerExtra: <Tag color="blue">当前案例：{activeCase.code}</Tag>,
  })

  const meta = MODULE_META['10']
  return <div className="space-y-5">
    <SectionHeader {...meta} action={studio.gearButton} />
    <SliceTabs tabs={TABS} active={tab} onChange={setTab} />

    {tab === 'code' && <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Python 求解脚本" subtitle="SymPy + NumPy + matplotlib，可直接复制或下载到项目外运行">
        <div className="space-y-3 p-5">
          <pre className="max-h-[520px] overflow-auto rounded-lg bg-slate-900 p-4 font-mono text-[10.5px] leading-relaxed text-slate-100">
            {code}
          </pre>
          <div className="flex flex-wrap gap-2">
            <button onClick={runCode}
              className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700">
              {running ? '运行中…' : '▶ 运行代码'}
            </button>
            <button onClick={copyCode}
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
              {copied ? '✓ 已复制' : '⧉ 复制代码'}
            </button>
            <button onClick={downloadPy}
              className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
              ↓ 下载 .py
            </button>
          </div>
          <InfoBox tone="slate">项目内「运行代码」通过浏览器内 Pyodide 真实执行上方 Python 脚本（无需后端、无需 /api 接口）；若网络无法加载运行环境，将自动回退到前端精确引擎。复制或下载到项目外运行需安装 sympy、numpy、matplotlib，图标题 / 图例 / 坐标轴均为英文。</InfoBox>
        </div>
      </Card>
      <Card title="输出窗口" subtitle="真实 Python 执行日志 · 汇总表 · 图表">
        <div className="space-y-3 p-5">
          {running && <div className="rounded-lg border border-blue-100 bg-blue-50/70 px-4 py-3 text-xs text-blue-800">
            <span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-full bg-blue-600" />
            {runStatus || '正在执行…'}
          </div>}
          {pyResult && pyResult.runtime === 'fallback' && <InfoBox tone="amber" title="浏览器内 Python 环境暂不可用">
            未能从 CDN 加载 Pyodide（{pyResult.error}）。已自动回退到前端精确有理数引擎，结果同源可靠；联网后重试即可真实执行上方 Python 脚本。
          </InfoBox>}
          {pyResult && pyResult.runtime === 'pyodide' && !pyResult.ok && <InfoBox tone="rose" title="Python 脚本执行异常">
            {pyResult.error}
          </InfoBox>}
          {ran ? <PythonRunOutput A={activeCase.A} Q={activeCase.quad} eigs={eigs}
            table={table}
            console={pyResult?.runtime === 'pyodide' && pyResult.ok && pyResult.stdout.trim() ? pyResult.stdout : consoleOut}
            figure={pyResult?.runtime === 'pyodide' ? pyResult.figure : null}
            runtime={pyResult?.runtime ?? 'fallback'}
            durationMs={pyResult?.durationMs} />
            : !running && <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-slate-200 bg-slate-50/60 text-center">
              <span className="font-mono text-2xl text-slate-300">&gt;_</span>
              <p className="text-xs text-slate-500">点击左侧「▶ 运行代码」，在浏览器内真实执行 Python 脚本并输出日志、表格与图表</p>
            </div>}
        </div>
      </Card>
    </div>}

    {tab === 'chat' && studio.chatCard}

    {tab === 'ai' && <div className="grid gap-4 md:grid-cols-2">
      {diagnosis.map(d => <Card key={d.title} title={d.title} className="p-5">
        <div className="text-xs leading-relaxed text-slate-600">{d.body}</div>
      </Card>)}
    </div>}

    {studio.settingsModal}
  </div>
}

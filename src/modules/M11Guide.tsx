import React, { useMemo, useState } from 'react'
import { Card, InfoBox, MathTex, Metric, SectionHeader, SliceTabs, Tag } from '../components/UI'
import {
  analyzeQuadraticForm, determinantFrac, eigenAnalysis, fmtNum, rank, solveSystem,
} from '../lib/linalg'
import { MODULE_META, NAV_TIERS, type CaseData } from '../data/labData'

const TABS = [
  { id: 'path', label: '01. 章节学习路径' },
  { id: 'formula', label: '02. 核心公式速查' },
  { id: 'report', label: '03. 实验报告预览与导出' },
]

const PATH_TIERS = [
  { tier: '阶段一：代数基础与建模', modules: [
    { id: '01', title: '01 线性代数理论与代数模型', goal: '理解行列式、矩阵映射与五大子空间' },
    { id: '02', title: '02 六大实战案例库', goal: '掌握工程问题的矩阵化建模思路' },
  ]},
  { tier: '阶段二：行列式与矩阵运算', modules: [
    { id: '03', title: '03 行列式计算与性质', goal: '熟练高斯消元、余子式展开与七大性质' },
    { id: '04', title: '04 矩阵运算与逆矩阵', goal: '掌握乘法、伴随矩阵与 Gauss–Jordan 求逆' },
    { id: '05', title: '05 初等变换与矩阵秩', goal: '会化行阶梯形并用秩判定等价关系' },
  ]},
  { tier: '阶段三：向量与方程组', modules: [
    { id: '06', title: '06 向量组与线性相关性', goal: '求极大无关组、向量组的秩与线性表出' },
    { id: '07', title: '07 线性方程组求解', goal: '输出特解与基础解系，分析解的结构' },
  ]},
  { tier: '阶段四：特征系统与二次型', modules: [
    { id: '08', title: '08 特征值与特征向量', goal: '计算特征多项式并判别相似对角化' },
    { id: '09', title: '09 二次型与正定性', goal: '化标准形，用主子式与惯性指数判别正定' },
  ]},
  { tier: '阶段五：计算验证与综合输出', modules: [
    { id: '10', title: '10 Python求解与AI诊断', goal: '导出 SymPy/NumPy 脚本并解读诊断' },
    { id: '11', title: '11 知识导引与报告导出', goal: '串联知识框架，形成完整实验报告' },
  ]},
]

const FORMULAS: { group: string; items: { name: string; tex: string }[] }[] = [
  { group: '行列式', items: [
    { name: '按行展开', tex: '|A|=\\sum_{j=1}^{n}a_{ij}A_{ij}' },
    { name: '三角化', tex: '|A|=(-1)^s\\prod_{i=1}^{n}u_{ii}' },
    { name: '范德蒙德', tex: 'V_n=\\prod_{1\\le i<j\\le n}(x_j-x_i)' },
  ]},
  { group: '矩阵与秩', items: [
    { name: '伴随求逆', tex: 'A^{-1}=\\frac{1}{|A|}A^{*}' },
    { name: '秩不等式', tex: 'r(AB)\\le\\min\\{r(A),r(B)\\}' },
    { name: '转置与逆', tex: '(AB)^{\\mathsf{T}}=B^{\\mathsf{T}}A^{\\mathsf{T}},\\ (AB)^{-1}=B^{-1}A^{-1}' },
  ]},
  { group: '向量与方程组', items: [
    { name: '向量组秩', tex: 'r(\\alpha_1,\\ldots,\\alpha_m)=r(A)' },
    { name: '相容判定', tex: 'Ax=b\\ \\text{相容}\\iff r(A)=r(A\\,|\\,b)' },
    { name: '解的结构', tex: 'x=\\eta^{*}+k_1\\xi_1+\\cdots+k_{n-r}\\xi_{n-r}' },
  ]},
  { group: '特征与相似', items: [
    { name: '特征方程', tex: '|A-\\lambda E|=0' },
    { name: '迹与行列式', tex: '\\sum\\lambda_i=\\operatorname{tr}(A),\\ \\prod\\lambda_i=|A|' },
    { name: '对角化', tex: 'P^{-1}AP=\\Lambda,\\ A^{k}=P\\Lambda^{k}P^{-1}' },
  ]},
  { group: '二次型', items: [
    { name: '标准形', tex: 'q=x^{\\mathsf{T}}Ax\\xrightarrow{x=Qy}\\lambda_1y_1^2+\\cdots+\\lambda_ny_n^2' },
    { name: '正定判别', tex: '\\Delta_1>0,\\ldots,\\Delta_n>0\\iff A\\succ 0' },
    { name: '惯性定理', tex: 'r=p+q,\\quad \\text{合同变换保持 }p,q' },
  ]},
]

export const M11Guide: React.FC<{
  activeCase: CaseData
  completed: Set<string>
  onToggleComplete: (id: string) => void
  onJump: (id: string) => void
}> = ({ activeCase, completed, onToggleComplete, onJump }) => {
  const [tab, setTab] = useState('path')
  const meta = MODULE_META['11']
  const pct = Math.round((completed.size / 11) * 100)

  const det = determinantFrac(activeCase.A).value
  const rk = rank(activeCase.A)
  const sys = solveSystem(activeCase.A, activeCase.b)
  const eig = eigenAnalysis(activeCase.quad)
  const qf = analyzeQuadraticForm(activeCase.quad)
  const eigs = eig.pairs.map(p => p.value).sort((a, b) => b - a)

  const report = useMemo(() => `# 研究生数学三 · 线性代数 WebApp 实验报告

## 一、实验标的
- 案例编号：${activeCase.code} · ${activeCase.industry}
- 案例名称：${activeCase.name}
- 标的矩阵：${activeCase.subject}
- 模型说明：${activeCase.description}

## 二、行列式与秩
- 系数矩阵 A = ${JSON.stringify(activeCase.A)}
- 行列式 |A| = ${det.toString()}
- 矩阵秩 r(A) = ${rk}
- 可逆性：${det.isZero ? '不可逆（奇异）' : '可逆'}

## 三、线性方程组求解
- 右端向量 b = ${JSON.stringify(activeCase.b)}
- r(A) = ${sys.rankA}，r(A|b) = ${sys.rankAug}
- 解的状态：${sys.status === 'unique' ? '唯一解' : sys.status === 'infinite' ? '无穷多解' : '无解'}
- 特解：${sys.particular ? '(' + sys.particular.map(x => x.toString()).join(', ') + ')' : '无'}
- 基础解系维数：${sys.nullBasis.length}

## 四、特征值与二次型
- 特征值（对称矩阵 Q）：${eigs.map(v => fmtNum(v, 4)).join(', ')}
- 顺序主子式：${qf.leadingMinors.map(m => fmtNum(m, 3)).join(', ')}
- 正/负惯性指数：p = ${qf.positiveIndex}，q = ${qf.negativeIndex}
- 正定性判定：${qf.typeLabel}
- 标准形：${qf.canonical}

## 五、学习进度
已完成模块：${[...completed].sort().join('、') || '暂无'}（${completed.size}/11，${pct}%）

## 六、结论
${activeCase.note}
`, [activeCase, det, rk, sys, eigs, qf, completed, pct])

  const download = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = filename; a.click()
    URL.revokeObjectURL(url)
  }
  const exportHtml = () => {
    const body = report.split('\n').map(l => l.startsWith('#')
      ? `<h${Math.min(l.match(/^#+/)![0].length, 4)}>${l.replace(/^#+\s*/, '')}</h${Math.min(l.match(/^#+/)![0].length, 4)}>`
      : `<p>${l || '&nbsp;'}</p>`).join('')
    download(`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>线性代数实验报告 · ${activeCase.code}</title>
<style>body{font-family:"Noto Sans SC",sans-serif;max-width:820px;margin:40px auto;padding:0 24px;color:#1e293b;line-height:1.8}
h1{color:#1d4ed8}h2{margin-top:28px;border-bottom:1px solid #e2e8f0;padding-bottom:6px}p{margin:4px 0;font-size:14px}</style></head><body>${body}</body></html>`,
      `linear_algebra_report_${activeCase.code}.html`, 'text/html;charset=utf-8')
  }

  return <div className="space-y-5">
    <SectionHeader {...meta} />
    <SliceTabs tabs={TABS} active={tab} onChange={setTab} />

    {tab === 'path' && <div className="space-y-4">
      <Card title="学习进度总览" subtitle="勾选已完成模块，进度自动保存在本地">
        <div className="flex flex-wrap items-center gap-5 p-5">
          <div className="w-32"><Metric label="完成度" value={`${pct}%`} accent="blue" hint={`${completed.size} / 11 模块`} /></div>
          <div className="flex-1 min-w-[180px]">
            <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-2 text-[11px] text-slate-500">建议按「理论 → 计算 → 几何 → 应用」顺序推进，每个模块均支持案例联动。</p>
          </div>
        </div>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        {PATH_TIERS.map(t => <Card key={t.tier} title={t.tier}>
          <div className="divide-y divide-slate-100">
            {t.modules.map(m => {
              const done = completed.has(m.id)
              return <div key={m.id} className="flex items-start gap-3 px-5 py-3">
                <input type="checkbox" checked={done} onChange={() => onToggleComplete(m.id)}
                  className="mt-1 h-3.5 w-3.5 accent-blue-600 cursor-pointer" />
                <div className="min-w-0 flex-1">
                  <div className={`text-xs font-semibold ${done ? 'text-slate-400 line-through' : 'text-slate-900'}`}>{m.title}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">{m.goal}</div>
                </div>
                <button onClick={() => onJump(m.id)} className="shrink-0 text-[11px] font-medium text-blue-600 hover:underline">打开</button>
              </div>
            })}
          </div>
        </Card>)}
      </div>
    </div>}

    {tab === 'formula' && <Card title="数学三线性代数公式速查" subtitle="按章节归类，覆盖全部高频考点">
      <div className="grid gap-4 p-5 md:grid-cols-2">
        {FORMULAS.map(f => <div key={f.group} className="rounded-lg border border-slate-200 bg-slate-50/50 p-4">
          <div className="mb-3 flex items-center gap-2"><Tag color="blue">{f.group}</Tag></div>
          <div className="space-y-2.5">
            {f.items.map(it => <div key={it.name}>
              <div className="text-[11px] text-slate-500">{it.name}</div>
              <div className="mt-0.5 overflow-x-auto"><MathTex tex={it.tex} /></div>
            </div>)}
          </div>
        </div>)}
      </div>
    </Card>}

    {tab === 'report' && <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Card title="实验报告预览" subtitle={`基于当前案例 ${activeCase.code} 与实时计算结果生成`}>
        <div className="p-5">
          <pre className="max-h-[480px] overflow-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 font-mono text-[11px] leading-relaxed text-slate-700">
            {report}
          </pre>
        </div>
      </Card>
      <div className="space-y-4">
        <Card title="导出选项" className="p-5">
          <div className="space-y-2">
            <button onClick={() => download(report, `linear_algebra_report_${activeCase.code}.md`, 'text/markdown;charset=utf-8')}
              className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-medium text-white hover:bg-blue-700">下载 Markdown 报告</button>
            <button onClick={exportHtml}
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50">导出 HTML 报告</button>
            <button onClick={() => window.print()}
              className="w-full rounded-lg border border-slate-300 px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50">打印 / 存为 PDF</button>
          </div>
        </Card>
        <Card title="本报告涵盖" className="p-5">
          <div className="space-y-2 text-xs text-slate-600">
            {['案例背景与矩阵建模', '行列式与秩的精确结果', '方程组解的结构', '特征值与二次型正定性', '学习进度与结论'].map(s =>
              <div key={s} className="flex items-center gap-2"><Tag color="teal">✓</Tag>{s}</div>)}
          </div>
        </Card>
      </div>
    </div>}
  </div>
}

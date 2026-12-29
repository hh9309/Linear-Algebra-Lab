import React, { useEffect, useMemo, useState } from 'react'
import { CASES, MODULE_META, NAV_TIERS } from './data/labData'
import { M01Theory } from './modules/M01Theory'
import { M02Cases } from './modules/M02Cases'
import { M03Determinant } from './modules/M03Determinant'
import { M04MatrixOps } from './modules/M04MatrixOps'
import { M05RowRank } from './modules/M05RowRank'
import { M06Vectors } from './modules/M06Vectors'
import { M07System } from './modules/M07System'
import { M08Eigen } from './modules/M08Eigen'
import { M09QuadForm } from './modules/M09QuadForm'
import { M10PythonAI } from './modules/M10PythonAI'
import { M11Guide } from './modules/M11Guide'

const MenuIcon: React.FC = () => <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
  <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
</svg>
const CloseIcon: React.FC = () => <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
  <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
</svg>

export default function App() {
  const [active, setActive] = useState('02')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [caseId, setCaseId] = useState(() => localStorage.getItem('la_case_id') || CASES[0].id)
  const [completed, setCompleted] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem('la_completed') || '[]')) } catch { return new Set() }
  })

  const activeCase = useMemo(() => CASES.find(c => c.id === caseId) || CASES[0], [caseId])
  const navInfo = useMemo(() => {
    for (const t of NAV_TIERS) {
      const item = t.items.find(i => i.id === active)
      if (item) return { tierTitle: t.tierTitle, itemLabel: item.label }
    }
    return { tierTitle: '', itemLabel: '' }
  }, [active])

  const jump = (id: string) => {
    setActive(id)
    setMobileOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const selectCase = (id: string) => { setCaseId(id); localStorage.setItem('la_case_id', id) }
  const toggleComplete = (id: string) => {
    setCompleted(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      localStorage.setItem('la_completed', JSON.stringify([...next]))
      return next
    })
  }

  useEffect(() => {
    const onHash = () => {
      const id = location.hash.replace('#', '')
      if (/^\d{2}$/.test(id)) setActive(id)
    }
    window.addEventListener('hashchange', onHash)
    onHash()
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = (id: string) => { jump(id); location.hash = id }

  return <div className="flex min-h-screen bg-[#F7F9FB] text-slate-900">
    {mobileOpen && <div className="fixed inset-0 z-40 bg-slate-900/30 lg:hidden" onClick={() => setMobileOpen(false)} />}
    <aside className={`fixed inset-y-0 left-0 z-50 flex w-[264px] shrink-0 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 font-mono text-xs font-bold text-white">Λ</span>
            <h1 className="truncate text-sm font-bold tracking-tight text-slate-900">Linear Algebra Lab</h1>
          </div>
          <p className="mt-1 truncate text-[11px] text-slate-500">研究生数学三 · 线性代数 WebApp 实验室</p>
        </div>
        <button onClick={() => setMobileOpen(false)} className="rounded-md p-1 text-slate-500 hover:bg-slate-100 lg:hidden" aria-label="关闭导航">
          <CloseIcon />
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_TIERS.map(t => <div key={t.tierTitle}>
          <p className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">{t.tierTitle}</p>
          <div className="space-y-0.5">
            {t.items.map(it => {
              const on = active === it.id
              const done = completed.has(it.id)
              return <button key={it.id} onClick={() => go(it.id)}
                className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                  on ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}>
                <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded text-[9px] font-mono ${
                  done ? 'bg-teal-600 text-white' : on ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-400'
                }`}>{done ? '✓' : it.id}</span>
                <span className="truncate">{it.label}</span>
              </button>
            })}
          </div>
        </div>)}
      </nav>
      <div className="border-t border-slate-200 px-5 py-3">
        <div className="flex items-center justify-between text-[11px] text-slate-500">
          <span>学习进度</span>
          <span className="font-mono font-semibold text-blue-700">{completed.size}/11</span>
        </div>
        <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
          <div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${(completed.size / 11) * 100}%` }} />
        </div>
        <p className="mt-2 truncate text-[10px] text-slate-400">实验标的：{activeCase.code} · {activeCase.industry}</p>
      </div>
    </aside>

    <div className="flex min-w-0 flex-1 flex-col">
      <header className="sticky top-0 z-30 flex h-12 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:px-6">
        <button onClick={() => setMobileOpen(true)} className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden" aria-label="打开导航菜单">
          <MenuIcon />
        </button>
        <div className="min-w-0 text-xs text-slate-500">
          <span className="hidden sm:inline">{navInfo.tierTitle}</span>
          <span className="hidden sm:inline mx-1.5 text-slate-300">/</span>
          <span className="font-medium text-slate-800">{navInfo.itemLabel}</span>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[10px] text-slate-500 md:inline">
            模块 {active} / 11
          </span>
          <button onClick={() => go('11')}
            className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
              completed.has(active) ? 'bg-teal-50 text-teal-700 hover:bg-teal-100' : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}>
            {completed.has(active) ? '✓ 已完成' : '标记完成'}
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 lg:px-7 lg:py-7">
        {active === '01' && <M01Theory onJump={go} />}
        {active === '02' && <M02Cases activeCase={activeCase} onSelectCase={selectCase} onJump={go} />}
        {active === '03' && <M03Determinant activeCase={activeCase} />}
        {active === '04' && <M04MatrixOps activeCase={activeCase} />}
        {active === '05' && <M05RowRank activeCase={activeCase} />}
        {active === '06' && <M06Vectors activeCase={activeCase} />}
        {active === '07' && <M07System activeCase={activeCase} />}
        {active === '08' && <M08Eigen activeCase={activeCase} />}
        {active === '09' && <M09QuadForm activeCase={activeCase} />}
        {active === '10' && <M10PythonAI activeCase={activeCase} />}
        {active === '11' && <M11Guide activeCase={activeCase} completed={completed} onToggleComplete={toggleComplete} onJump={go} />}
      </main>

      <footer className="border-t border-slate-200 px-6 py-4 text-center text-[11px] text-slate-400">
        Linear Algebra Lab · 研究生数学三线性代数交互式实验平台 · Vite + React + TypeScript + Tailwind CSS
      </footer>
    </div>
  </div>
}

import React, { useState } from 'react'
import { Card, Tag } from './UI'

export interface LLMModel {
  id: string
  name: string
  modelId: string
  endpoint: string
  keyPlaceholder: string
}

export const LLM_MODELS: LLMModel[] = [
  { id: 'gemini-3-flash', name: 'Gemini 3 Flash', modelId: 'gemini-3-flash-preview',
    endpoint: 'generativelanguage.googleapis.com/v1beta', keyPlaceholder: '输入 Gemini API-Key（AIza...）' },
  { id: 'deepseek-v4-pro', name: 'DeepSeek-V4-Pro', modelId: 'deepseek-v4-pro',
    endpoint: 'api.deepseek.com/chat/completions', keyPlaceholder: '输入 DeepSeek API-Key（sk-...）' },
]

const KEY_PREFIX = 'la_api_key_'
const MODEL_KEY = 'la_llm_model'
const getModel = (id: string | null) => LLM_MODELS.find(m => m.id === id) ?? LLM_MODELS[0]
const readKey = (id: string) => { try { return sessionStorage.getItem(KEY_PREFIX + id) ?? '' } catch { return '' } }
const readActive = (): string | null => { try { const v = sessionStorage.getItem(MODEL_KEY); return LLM_MODELS.some(m => m.id === v) ? v : null } catch { return null } }

const settingsSystemPrompt = `你是「研究生数学三 · 线性代数 WebApp 实验室」的专属智能辅导老师。回答必须紧扣用户提供的真实矩阵、行列式、秩、特征值与二次型判定等计算结果，给出严谨、可落地的解题思路与易错点提示，全部使用简体中文，严禁编造未提供的数字。`

/** 安全解析 JSON：若接口返回 HTML（如网关/静态站点兜底页）则给出可读错误而非原始 SyntaxError */
async function safeJson(resp: Response, label: string): Promise<any> {
  const raw = await resp.text()
  try { return JSON.parse(raw) }
  catch {
    const isHtml = raw.trimStart().toLowerCase().startsWith('<!doctype') || raw.trimStart().startsWith('<')
    throw new Error(isHtml
      ? `${label} 返回了网页而非 JSON 数据（${resp.status}），请检查 API-Key、网络或接口是否允许浏览器跨域直连。`
      : `${label} 返回内容无法解析（${resp.status}）。`)
  }
}

async function callGemini(m: LLMModel, key: string, userPrompt: string): Promise<string> {
  const url = `https://${m.endpoint}/models/${encodeURIComponent(m.modelId)}:generateContent?key=${encodeURIComponent(key)}`
  const resp = await fetch(url, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: settingsSystemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: { temperature: 0.6 },
    }),
  })
  const data = await safeJson(resp, 'Gemini 接口')
  if (!resp.ok) throw new Error(data?.error?.message || `Gemini 接口返回错误 (${resp.status})`)
  const text = (data?.candidates?.[0]?.content?.parts ?? []).map((p: any) => p.text ?? '').join('').trim()
  if (!text) throw new Error('Gemini 模型未返回有效内容。')
  return text
}

async function callDeepSeek(m: LLMModel, key: string, userPrompt: string): Promise<string> {
  const resp = await fetch(`https://${m.endpoint}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: m.modelId, temperature: 0.6,
      messages: [{ role: 'system', content: settingsSystemPrompt }, { role: 'user', content: userPrompt }],
    }),
  })
  const data = await safeJson(resp, 'DeepSeek 接口')
  if (!resp.ok) throw new Error(data?.error?.message || `DeepSeek 接口返回错误 (${resp.status})`)
  const text = data?.choices?.[0]?.message?.content?.trim()
  if (!text) throw new Error('DeepSeek 模型未返回有效内容。')
  return text
}

const GearIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
)
const CloseIcon: React.FC = () => <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" /></svg>
const EyeIcon: React.FC<{ off?: boolean }> = ({ off }) => off
  ? <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 4.2A9 9 0 0 1 12 4c5 0 9 4 10 8a11 11 0 0 1-2.2 3.4M6.6 6.6A11 11 0 0 0 2 12c1 4 5 8 10 8a10 10 0 0 0 4.3-1" /></svg>
  : <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 12s4-8 10-8 10 8 10 8-4 8-10 8-10-8-10-8z" /><circle cx="12" cy="12" r="3" /></svg>
const CheckIcon: React.FC = () => <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M4 12l5 5L20 6" strokeLinecap="round" strokeLinejoin="round" /></svg>

export interface LLMStudioProps {
  caseContext: string
  headerExtra?: React.ReactNode
  placeholder?: string
}

export function useLLMStudio({
  caseContext, headerExtra, placeholder = '输入线性代数相关问题，例如：该案例矩阵为何可逆？特征值如何解释？',
}: LLMStudioProps) {
  const [activeModel, setActiveModel] = useState<string | null>(readActive)
  const [draftModel, setDraftModel] = useState<string>(readActive() || LLM_MODELS[0].id)
  const [draftKey, setDraftKey] = useState<string>(() => readKey(readActive() || LLM_MODELS[0].id))
  const [showKey, setShowKey] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant'; text: string }[]>([])
  const [question, setQuestion] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const current = getModel(activeModel)
  const activeKey = activeModel ? readKey(activeModel) : ''

  const openSettings = () => {
    const m = readActive() || LLM_MODELS[0].id
    setDraftModel(m)
    setDraftKey(readKey(m))
    setShowKey(false)
    setSettingsOpen(true)
  }
  const chooseDraftModel = (id: string) => {
    setDraftModel(id)
    setDraftKey(readKey(id))
  }
  const confirmModel = () => {
    if (!draftKey.trim()) return
    try {
      sessionStorage.setItem(KEY_PREFIX + draftModel, draftKey.trim())
      sessionStorage.setItem(MODEL_KEY, draftModel)
    } catch { /* ignore storage errors */ }
    setActiveModel(draftModel)
    setError('')
    setSettingsOpen(false)
  }

  const ensureConfigured = (): string | null => {
    if (!activeModel || !activeKey.trim()) {
      setError('尚未配置 API-Key，请点击标题右侧齿轮图标完成「1. 输入 API-Key → 2. 选择大模型 → 3. 确认大模型」后再调用。')
      openSettings()
      return null
    }
    return activeKey.trim()
  }

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    const q = question.trim()
    if (!q || busy) return
    const key = ensureConfigured()
    if (!key) return
    const model = getModel(activeModel)
    setQuestion(''); setError('')
    setMessages(prev => [...prev, { role: 'user', text: q }])
    setBusy(true)
    try {
      const prompt = `【当前实验上下文】\n${caseContext}\n\n【用户提问】\n${q}\n\n请结合上述真实计算数据，用简体中文给出严谨、简明的解答。`
      const answer = model.id === 'gemini-3-flash'
        ? await callGemini(model, key, prompt)
        : await callDeepSeek(model, key, prompt)
      setMessages(prev => [...prev, { role: 'assistant', text: answer }])
    } catch (err: any) {
      const msg = String(err?.message || '调用失败')
      const friendly = msg.includes('Failed to fetch') || err?.name === 'TypeError'
        ? `无法直连 ${model.endpoint}，请检查网络连接、API-Key 是否正确，或该接口是否允许浏览器跨域调用。`
        : msg
      setError(friendly)
    } finally { setBusy(false) }
  }

  const gearButton = <div className="flex items-center gap-2">
    {headerExtra}
    <button type="button" onClick={openSettings}
      title={activeModel ? `大模型设置 · 当前：${current.name}` : '大模型设置（需配置 API-Key）'}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors ${
        activeModel && activeKey.trim()
          ? 'border-teal-200 bg-teal-50 text-teal-700 hover:bg-teal-100'
          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
      }`}>
      <GearIcon />
      <span className="hidden sm:inline">{activeModel && activeKey.trim() ? current.name : '大模型设置'}</span>
    </button>
  </div>

  const chatCard = <Card title="大模型回答问题对话框" subtitle="围绕当前案例的行列式、秩、方程组解或二次型正定性直接提问，由已确认大模型在浏览器内直连作答">
      <div className="space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium text-slate-600">
              当前模型：<strong className="text-slate-900">{activeModel ? current.name : '未配置'}</strong>
            </span>
            {activeModel && activeKey.trim() && <Tag color="teal">已启用</Tag>}
          </div>
          {messages.length > 0 && <button type="button" onClick={() => { setMessages([]); setError('') }}
            className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-600 hover:bg-slate-100">清空对话</button>}
        </div>
        <div className="max-h-60 min-h-[112px] space-y-2.5 overflow-y-auto rounded-lg border border-slate-200 bg-white p-3.5 text-xs">
          {messages.length === 0
            ? <p className="text-slate-400">请在下方输入线性代数相关问题（例如：为什么本案例的系数矩阵可逆？二次型正定性在几何上意味着什么？）。首次提问前需点击右上角齿轮完成大模型配置。</p>
            : messages.map((m, i) => <div key={i}
                className={m.role === 'user' ? 'rounded-md bg-blue-50/70 px-3 py-2 font-medium text-blue-900' : 'rounded-md bg-slate-50 px-3 py-2 leading-relaxed text-slate-700 whitespace-pre-wrap'}>
                <span className="mr-1.5 font-semibold">{m.role === 'user' ? '提问:' : '模型回答:'}</span>{m.text}
              </div>)}
        </div>
        {error && <p className="text-xs text-rose-600">{error}</p>}
        <form onSubmit={send} className="flex gap-2">
          <input type="text" value={question} onChange={e => setQuestion(e.target.value)}
            placeholder={placeholder}
            className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none" />
          <button type="submit" disabled={busy}
            className="shrink-0 whitespace-nowrap rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-60">
            {busy ? '回答中...' : '发送提问'}
          </button>
        </form>
      </div>
  </Card>

  const settingsModal = settingsOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" onClick={() => setSettingsOpen(false)}>
      <div className="w-full max-w-xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <GearIcon className="h-4 w-4 text-slate-700" />
            <h3 className="text-sm font-bold text-slate-900">大模型设置（浏览器直连调用）</h3>
          </div>
          <button type="button" onClick={() => setSettingsOpen(false)} className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="关闭设置窗口"><CloseIcon /></button>
        </div>
        <div className="space-y-5 px-6 py-5">
          <div className="space-y-2.5">
            <p className="text-sm font-semibold text-slate-900">1. 手工输入 API-Key（必填，未配置前禁止调用）</p>
            <div className="relative">
              <input type={showKey ? 'text' : 'password'} value={draftKey} onChange={e => setDraftKey(e.target.value)}
                placeholder={getModel(draftModel).keyPlaceholder}
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 pr-11 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none" />
              <button type="button" onClick={() => setShowKey(v => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label={showKey ? '隐藏 API-Key' : '显示 API-Key'}><EyeIcon off={showKey} /></button>
            </div>
          </div>
          <div className="space-y-2.5">
            <p className="text-sm font-semibold text-slate-900">2. 选择大模型</p>
            <div className="space-y-2.5">
              {LLM_MODELS.map(m => {
                const on = draftModel === m.id
                return <button type="button" key={m.id} onClick={() => chooseDraftModel(m.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-colors ${
                    on ? 'border-teal-600 bg-teal-50/50' : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900">
                      {m.name}
                      {activeModel === m.id && <span className="ml-2 rounded bg-teal-600/10 px-1.5 py-0.5 align-middle text-[10px] font-medium text-teal-700">当前生效</span>}
                    </p>
                    <p className="mt-1 truncate font-mono text-[11px] text-slate-500">{m.modelId} · {m.endpoint}</p>
                  </div>
                  {on && <CheckIcon />}
                </button>
              })}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-[11px] leading-relaxed text-slate-500">安全提示：API-Key 仅保存于当前浏览器会话（sessionStorage），由浏览器直接向所选模型官方接口发起 HTTPS 请求，不会经过或存储于第三方服务器。</p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button type="button" onClick={() => setSettingsOpen(false)}
            className="rounded-lg border border-slate-200 bg-white px-5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100">取消</button>
          <button type="button" disabled={!draftKey.trim()} onClick={confirmModel}
            title={draftKey.trim() ? '确认并启用该大模型' : '请先填写 API-Key'}
            className="rounded-lg bg-teal-700 px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50">
            3. 确认大模型
          </button>
        </div>
      </div>
    </div>

  return { gearButton, chatCard, settingsModal }
}

// 浏览器内真实执行 Python 脚本（Pyodide / WebAssembly），无需后端接口
// 静态托管（GitHub Pages 等）下不依赖 /api/run-python，避免把 index.html 当 JSON 解析

const CDN = 'https://cdn.jsdelivr.net/pyodide/v0.28.0/full/'
let pyodidePromise: Promise<any> | null = null

function loadScript(src: string, timeoutMs = 20000): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof (window as any).loadPyodide === 'function') { resolve(); return }
    const s = document.createElement('script')
    s.src = src
    s.async = true
    let done = false
    const timer = setTimeout(() => {
      if (!done) { done = true; s.remove(); reject(new Error('Python 运行环境加载超时，请检查网络后重试')) }
    }, timeoutMs)
    s.onload = () => { if (!done) { done = true; clearTimeout(timer); resolve() } }
    s.onerror = () => { if (!done) { done = true; clearTimeout(timer); reject(new Error('无法从 CDN 加载 Python 运行环境')) } }
    document.head.appendChild(s)
  })
}

export interface PyRunResult {
  ok: boolean
  stdout: string
  stderr: string
  figure: string | null // base64 PNG data URL
  error: string | null
  durationMs: number
  runtime: 'pyodide' | 'fallback'
}

const BOOTSTRAP = `
import sys, io
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
sys.stdout = io.StringIO()
sys.stderr = io.StringIO()
def _la_show(*_a, **_k):
    plt.savefig("/tmp/la_figure.png", dpi=110)
    plt.close("all")
plt.show = _la_show
`

async function getPyodide(onStatus?: (msg: string) => void): Promise<any> {
  if (!pyodidePromise) {
    pyodidePromise = (async () => {
      onStatus?.('正在加载浏览器内 Python 运行环境（首次约需 20–60 秒）…')
      await loadScript(CDN + 'pyodide.js')
      const py = await (window as any).loadPyodide({ indexURL: CDN })
      onStatus?.('正在装载 sympy / numpy / matplotlib …')
      await py.loadPackage(['numpy', 'sympy', 'matplotlib'])
      await py.runPythonAsync(BOOTSTRAP)
      return py
    })().catch(e => { pyodidePromise = null; throw e })
  }
  return pyodidePromise
}

/** 在浏览器内真实执行 Python 代码；任何环境异常都安全返回，不抛给 UI */
export async function runPythonInBrowser(code: string, onStatus?: (msg: string) => void): Promise<PyRunResult> {
  const t0 = Date.now()
  try {
    const py = await getPyodide(onStatus)
    onStatus?.('正在执行 Python 脚本…')
    let error: string | null = null
    try {
      await py.runPythonAsync(code)
    } catch (e: any) {
      error = String(e?.message || e)
    }
    const stdout = String(py.runPython('sys.stdout.getvalue()') ?? '')
    const stderr = String(py.runPython('sys.stderr.getvalue()') ?? '')
    let figure: string | null = null
    try {
      const bytes = py.FS.readFile('/tmp/la_figure.png') as Uint8Array
      if (bytes && bytes.length) {
        let bin = ''
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
        figure = 'data:image/png;base64,' + btoa(bin)
      }
    } catch { figure = null }
    return { ok: !error, stdout, stderr, figure, error, durationMs: Date.now() - t0, runtime: 'pyodide' }
  } catch (e: any) {
    return {
      ok: false, stdout: '', stderr: '', figure: null,
      error: String(e?.message || e), durationMs: Date.now() - t0, runtime: 'fallback',
    }
  }
}

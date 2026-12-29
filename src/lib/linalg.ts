// ============================================================
// 线性代数精确计算引擎（有理数 + 数值特征分析）
// ============================================================

export type Matrix = number[][]
export type Vec = number[]

const gcd = (a: number, b: number): number => {
  a = Math.abs(Math.round(a))
  b = Math.abs(Math.round(b))
  while (b) { const t = a % b; a = b; b = t }
  return a || 1
}

export class Frac {
  n: number
  d: number
  constructor(n: number, d = 1) {
    if (d === 0) throw new Error('分母不能为 0')
    if (d < 0) { n = -n; d = -d }
    const g = gcd(n, d)
    this.n = Math.round(n / g)
    this.d = Math.round(d / g)
  }
  static from(x: number): Frac {
    if (Number.isInteger(x)) return new Frac(Math.round(x), 1)
    // 连分数逼近，容忍浮点误差
    const sign = x < 0 ? -1 : 1
    let v = Math.abs(x)
    let [p0, q0, p1, q1] = [0, 1, 1, 0]
    for (let i = 0; i < 40; i++) {
      const a = Math.floor(v)
      const [p2, q2] = [a * p1 + p0, a * q1 + q0]
      if (Math.abs(sign * p2 / q2 - x) < 1e-9) return new Frac(sign * p2, q2)
      ;[p0, q0, p1, q1] = [p1, q1, p2, q2]
      const r = v - a
      if (r < 1e-12) break
      v = 1 / r
    }
    return new Frac(Math.round(x * 1e6), 1e6)
  }
  static zero() { return new Frac(0, 1) }
  static one() { return new Frac(1, 1) }
  get isZero() { return this.n === 0 }
  add(o: Frac) { return new Frac(this.n * o.d + o.n * this.d, this.d * o.d) }
  sub(o: Frac) { return new Frac(this.n * o.d - o.n * this.d, this.d * o.d) }
  mul(o: Frac) { return new Frac(this.n * o.n, this.d * o.d) }
  div(o: Frac) { return new Frac(this.n * o.d, this.d * o.n) }
  neg() { return new Frac(-this.n, this.d) }
  equals(o: Frac) { return this.n === o.n && this.d === o.d }
  toNumber() { return this.n / this.d }
  toString() { return this.d === 1 ? `${this.n}` : `${this.n}/${this.d}` }
  toLatex() { return this.d === 1 ? `${this.n}` : `\\frac{${this.n}}{${this.d}}` }
}

export const fmat = (m: Matrix): Frac[][] => m.map(row => row.map(x => Frac.from(x)))
export const toNum = (m: Frac[][]): Matrix => m.map(row => row.map(x => x.toNumber()))
export const zeros = (r: number, c: number): Matrix => Array.from({ length: r }, () => Array(c).fill(0))
export const ident = (n: number): Matrix => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j ? 1 : 0))
export const clone = (m: Matrix): Matrix => m.map(r => [...r])

export const matAdd = (a: Matrix, b: Matrix): Matrix => a.map((r, i) => r.map((v, j) => v + b[i][j]))
export const matSub = (a: Matrix, b: Matrix): Matrix => a.map((r, i) => r.map((v, j) => v - b[i][j]))
export const matScale = (a: Matrix, k: number): Matrix => a.map(r => r.map(v => v * k))
export const matTranspose = (a: Matrix): Matrix => a[0].map((_, j) => a.map(r => r[j]))
export const matMul = (a: Matrix, b: Matrix): Matrix => {
  const m = a.length, k = a[0].length, n = b[0].length
  const out = zeros(m, n)
  for (let i = 0; i < m; i++)
    for (let t = 0; t < k; t++)
      for (let j = 0; j < n; j++)
        out[i][j] += a[i][t] * b[t][j]
  return out
}
export const matTrace = (a: Matrix): number => a.reduce((s, r, i) => s + r[i], 0)
export const dot = (a: Vec, b: Vec): number => a.reduce((s, v, i) => s + v * b[i], 0)
export const vecNorm = (a: Vec): number => Math.sqrt(dot(a, a))

// ============================================================
// 行变换与阶梯形
// ============================================================
export interface RowOp {
  type: 'swap' | 'scale' | 'add'
  desc: string
  i?: number
  j?: number
  k?: number
  mat: Frac[][]
}

export interface RrefResult {
  mat: Frac[][]
  pivots: number[]
  ops: RowOp[]
}

export function rrefFrac(input: Frac[][], record = true): RrefResult {
  const m = input.map(r => [...r])
  const rows = m.length, cols = m[0].length
  const ops: RowOp[] = []
  const pivots: number[] = []
  let r = 0
  for (let c = 0; c < cols && r < rows; c++) {
    let p = -1
    for (let i = r; i < rows; i++) if (!m[i][c].isZero) { p = i; break }
    if (p === -1) continue
    if (p !== r) {
      ;[m[r], m[p]] = [m[p], m[r]]
      if (record) ops.push({ type: 'swap', desc: `交换 r${r + 1} ↔ r${p + 1}`, i: r, j: p, mat: m.map(x => [...x]) })
    }
    const pv = m[r][c]
    if (pv.n !== 1) {
      for (let j = 0; j < cols; j++) m[r][j] = m[r][j].div(pv)
      if (record) ops.push({ type: 'scale', desc: `r${r + 1} ← (1/${pv.toString()})·r${r + 1}`, i: r, mat: m.map(x => [...x]) })
    }
    for (let i = 0; i < rows; i++) {
      if (i !== r && !m[i][c].isZero) {
        const k = m[i][c]
        for (let j = 0; j < cols; j++) m[i][j] = m[i][j].sub(k.mul(m[r][j]))
        if (record) ops.push({ type: 'add', desc: `r${i + 1} ← r${i + 1} - (${k.toString()})·r${r + 1}`, i, j: r, k: k.toNumber(), mat: m.map(x => [...x]) })
      }
    }
    pivots.push(c)
    r++
  }
  return { mat: m, pivots, ops }
}

export function refStepsFrac(input: Frac[][]): RrefResult {
  // 行阶梯形（只消下方，不回代）
  const m = input.map(r => [...r])
  const rows = m.length, cols = m[0].length
  const ops: RowOp[] = []
  const pivots: number[] = []
  let r = 0
  for (let c = 0; c < cols && r < rows; c++) {
    let p = -1
    for (let i = r; i < rows; i++) if (!m[i][c].isZero) { p = i; break }
    if (p === -1) continue
    if (p !== r) {
      ;[m[r], m[p]] = [m[p], m[r]]
      ops.push({ type: 'swap', desc: `交换 r${r + 1} ↔ r${p + 1}`, i: r, j: p, mat: m.map(x => [...x]) })
    }
    const pv = m[r][c]
    if (pv.n !== 1) {
      for (let j = c; j < cols; j++) m[r][j] = m[r][j].div(pv)
      ops.push({ type: 'scale', desc: `r${r + 1} ← (1/${pv.toString()})·r${r + 1}`, i: r, mat: m.map(x => [...x]) })
    }
    for (let i = r + 1; i < rows; i++) {
      if (!m[i][c].isZero) {
        const k = m[i][c]
        for (let j = c; j < cols; j++) m[i][j] = m[i][j].sub(k.mul(m[r][j]))
        ops.push({ type: 'add', desc: `r${i + 1} ← r${i + 1} - (${k.toString()})·r${r + 1}`, i, j: r, k: k.toNumber(), mat: m.map(x => [...x]) })
      }
    }
    pivots.push(c)
    r++
  }
  return { mat: m, pivots, ops }
}

export const rank = (a: Matrix): number => rrefFrac(fmat(a), false).pivots.length

// ============================================================
// 行列式
// ============================================================
export interface DetStep {
  desc: string
  mat: Frac[][]
  factor: Frac // 累计外部乘子
}

export function determinantFrac(input: Matrix): { value: Frac; steps: DetStep[] } {
  const n = input.length
  if (n === 0) return { value: Frac.one(), steps: [] }
  const m = fmat(input)
  const steps: DetStep[] = [{ desc: '原始行列式 |A|', mat: m.map(r => [...r]), factor: Frac.one() }]
  let factor = Frac.one()
  for (let c = 0; c < n; c++) {
    let p = -1
    for (let i = c; i < n; i++) if (!m[i][c].isZero) { p = i; break }
    if (p === -1) return { value: Frac.zero(), steps }
    if (p !== c) {
      ;[m[c], m[p]] = [m[p], m[c]]
      factor = factor.neg()
      steps.push({ desc: `交换 r${c + 1} ↔ r${p + 1}，行列式变号 (−1)`, mat: m.map(r => [...r]), factor })
    }
    const pv = m[c][c]
    if (pv.n !== 1) {
      factor = factor.mul(pv)
      steps.push({ desc: `提取主元 ${pv.toString()}（|A| = ${factor.toString()}·|U|）`, mat: m.map(r => [...r]), factor })
      for (let j = c; j < n; j++) m[c][j] = m[c][j].div(pv)
    }
    for (let i = c + 1; i < n; i++) {
      if (!m[i][c].isZero) {
        const k = m[i][c]
        for (let j = c; j < n; j++) m[i][j] = m[i][j].sub(k.mul(m[c][j]))
        steps.push({ desc: `r${i + 1} ← r${i + 1} − (${k.toString()})·r${c + 1}（倍加不变）`, mat: m.map(r => [...r]), factor })
      }
    }
  }
  // 上三角对角线乘积
  let diag = Frac.one()
  for (let i = 0; i < n; i++) diag = diag.mul(m[i][i])
  steps.push({ desc: `上三角对角线之积 = ${m.map((r, i) => r[i].toString()).join(' × ')}`, mat: m.map(r => [...r]), factor })
  return { value: factor.mul(diag), steps }
}

export const determinant = (a: Matrix): number => determinantFrac(a).value.toNumber()

// 代数余子式
export function cofactor(a: Matrix, row: number, col: number): number {
  const n = a.length
  const minor: Matrix = []
  for (let i = 0; i < n; i++) {
    if (i === row) continue
    const r: number[] = []
    for (let j = 0; j < n; j++) if (j !== col) r.push(a[i][j])
    minor.push(r)
  }
  return ((row + col) % 2 === 0 ? 1 : -1) * determinant(minor)
}

export function adjugate(a: Matrix): Matrix {
  const n = a.length
  return matTranspose(Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => cofactor(a, i, j))))
}

// ============================================================
// 逆矩阵
// ============================================================
export function inverseFrac(a: Matrix): { inv: Matrix | null; ops: RowOp[]; det: Frac } {
  const n = a.length
  const det = determinantFrac(a).value
  if (det.isZero) return { inv: null, ops: [], det }
  const aug: Frac[][] = a.map((row, i) => [...row.map(Frac.from), ...ident(n)[i].map(Frac.from)])
  const { mat, ops } = rrefFrac(aug)
  const inv = toNum(mat.map(r => r.slice(n)))
  return { inv, ops, det }
}

// ============================================================
// 向量组与线性相关性
// ============================================================
export interface VectorGroupResult {
  rank: number
  independent: boolean
  pivots: number[]
  maximalIndices: number[]
  relations: string[]
  dependentVectorIndex: number | null
}

export function analyzeVectorGroup(vectors: Vec[]): VectorGroupResult {
  if (!vectors.length) return { rank: 0, independent: true, pivots: [], maximalIndices: [], relations: [], dependentVectorIndex: null }
  const n = vectors[0].length
  // 列向量排成矩阵
  const mat = Array.from({ length: n }, (_, i) => vectors.map(v => v[i]))
  const { mat: rref, pivots } = rrefFrac(fmat(mat))
  const rank = pivots.length
  const maximalIndices = pivots
  const relations: string[] = []
  let dependentVectorIndex: number | null = null
  // 由 RREF 读出每个自由列对其他列的线性表出
  for (let c = 0; c < vectors.length; c++) {
    if (pivots.includes(c)) continue
    const pIdx = pivots.findIndex(p => p > c)
    if (dependentVectorIndex === null) dependentVectorIndex = c
    const terms: string[] = []
    for (let k = 0; k < pivots.length; k++) {
      const coef = rref[k][c]
      if (!coef.isZero) terms.push(`${coef.toString()}·α${pivots[k] + 1}`)
    }
    relations.push(`α${c + 1} = ${terms.length ? terms.join(' + ') : '0'}`)
  }
  return {
    rank,
    independent: rank === vectors.length,
    pivots,
    maximalIndices,
    relations,
    dependentVectorIndex,
  }
}

// ============================================================
// 线性方程组求解
// ============================================================
export interface LinearSystemResult {
  status: 'unique' | 'infinite' | 'none'
  rankA: number
  rankAug: number
  freeVars: number[]
  particular: Frac[] | null
  nullBasis: Frac[][]
  ops: RowOp[]
  rrefAug: Frac[][]
}

export function solveSystem(A: Matrix, b: Vec): LinearSystemResult {
  const m = A.length, n = A[0].length
  const aug: Frac[][] = A.map((row, i) => [...row.map(Frac.from), Frac.from(b[i])])
  const { mat, pivots, ops } = rrefFrac(aug)
  const rankAug = pivots.length
  const rankA = rrefFrac(mat.map(r => r.slice(0, n))).pivots.length
  // 矛盾行：前 n 列全 0，最后一列非 0
  const inconsistent = mat.some(r => r.slice(0, n).every(x => x.isZero) && !r[n].isZero)
  const freeVars = Array.from({ length: n }, (_, i) => i).filter(c => !pivots.includes(c))
  if (inconsistent) {
    return { status: 'none', rankA, rankAug, freeVars: [], particular: null, nullBasis: [], ops, rrefAug: mat }
  }
  const particular = Array.from({ length: n }, () => Frac.zero())
  pivots.forEach((p, i) => { particular[p] = mat[i][n] })
  const nullBasis: Frac[][] = freeVars.map(fv => {
    const v = Array.from({ length: n }, () => Frac.zero())
    v[fv] = Frac.one()
    pivots.forEach((p, i) => { v[p] = mat[i][fv].neg() })
    return v
  })
  return {
    status: rankAug === n ? 'unique' : 'infinite',
    rankA, rankAug, freeVars, particular, nullBasis, ops, rrefAug: mat,
  }
}

// ============================================================
// 特征值与特征向量（数值）
// ============================================================
export interface EigenPair {
  value: number
  vector: Vec
  algebraic: number
  geometric: number
  complex?: boolean
}

export interface EigenResult {
  pairs: EigenPair[]
  charPoly: number[] // 降幂排列系数 [1, ..., c]
  trace: number
  det: number
  diagonalizable: boolean
  P: Matrix | null
  D: Matrix | null
  symmetric: boolean
  positiveDefinite: boolean
}

// 2x2 / 3x3 / n x n 特征多项式（Faddeev–LeVerrier）
export function charPolyCoeffs(a: Matrix): number[] {
  const n = a.length
  let coeffs = [1]
  let M = ident(n)
  for (let k = 1; k <= n; k++) {
    const AM = matMul(a, M)
    const c = -matTrace(AM) / k
    coeffs = [...coeffs, c]
    M = AM.map((r, i) => r.map((v, j) => v + (i === j ? c : 0)))
  }
  return coeffs
}

export function evalPoly(coeffs: number[], x: number): number {
  return coeffs.reduce((s, c) => s * x + c, 0)
}

// 求多项式全部实根（含复根时仅返回实部标记）
function polyRoots(coeffs: number[]): { real: number; complex: boolean }[] {
  const n = coeffs.length - 1
  if (n === 1) return [{ real: -coeffs[1] / coeffs[0], complex: false }]
  if (n === 2) {
    const [a, b, c] = coeffs
    const disc = b * b - 4 * a * c
    if (disc < -1e-9) return [{ real: -b / (2 * a), complex: true }, { real: -b / (2 * a), complex: true }]
    const s = Math.sqrt(Math.max(0, disc))
    return [{ real: (-b + s) / (2 * a), complex: false }, { real: (-b - s) / (2 * a), complex: false }]
  }
  // 数值求根：Durand–Kerner
  const roots: { re: number; im: number }[] = []
  const R = 1 + Math.max(...coeffs.slice(1).map(c => Math.abs(c / coeffs[0])))
  for (let k = 0; k < n; k++) {
    const ang = (2 * Math.PI * k) / n + 0.31
    roots.push({ re: R * Math.cos(ang), im: R * Math.sin(ang) })
  }
  const a0 = coeffs[0]
  for (let iter = 0; iter < 300; iter++) {
    let maxDelta = 0
    for (let i = 0; i < n; i++) {
      // 综合除法 Horner 复数求值
      let pr = a0, pi = 0
      for (let j = 1; j <= n; j++) {
        const c = coeffs[j]
        const nr = pr * roots[i].re - pi * roots[i].im + c
        const ni = pr * roots[i].im + pi * roots[i].re
        pr = nr; pi = ni
      }
      let dr = 1, di = 0
      for (let j = 0; j < n; j++) {
        if (j === i) continue
        const xr = roots[i].re - roots[j].re, xi = roots[i].im - roots[j].im
        const den = xr * xr + xi * xi || 1e-12
        const qr = (dr * xr + di * xi) / den
        const qi = (di * xr - dr * xi) / den
        dr = qr; di = qi
      }
      // dr + i·di = 1 / ∏(z_i − z_j)，故 p(z_i) / ∏(z_i − z_j) = p(z_i) · (dr + i·di)
      const qr = pr * dr - pi * di
      const qi = pr * di + pi * dr
      const step = Math.hypot(qr, qi)
      maxDelta = Math.max(maxDelta, step)
      roots[i].re -= qr; roots[i].im -= qi
      if (step > 1e6) { roots[i].re = R * Math.cos(iter); roots[i].im = R * Math.sin(iter) }
    }
    if (maxDelta < 1e-11) break
  }
  return roots.map(r => ({ real: Math.abs(r.im) < 1e-6 ? r.re : r.re, complex: Math.abs(r.im) >= 1e-6 }))
}

function nullSpaceNumeric(a: Matrix, lambda: number, tol = 1e-6): Vec[] {
  const n = a.length
  const m = a.map((r, i) => r.map((v, j) => v - (i === j ? lambda : 0)))
  const pivots: number[] = []
  let row = 0
  for (let col = 0; col < n && row < n; col++) {
    let p = row
    for (let i = row + 1; i < n; i++) if (Math.abs(m[i][col]) > Math.abs(m[p][col])) p = i
    if (Math.abs(m[p][col]) < tol) continue
    ;[m[row], m[p]] = [m[p], m[row]]
    const pv = m[row][col]
    for (let j = col; j < n; j++) m[row][j] /= pv
    for (let i = 0; i < n; i++) {
      if (i === row) continue
      const k = m[i][col]
      if (Math.abs(k) < tol) continue
      for (let j = col; j < n; j++) m[i][j] -= k * m[row][j]
    }
    pivots.push(col)
    row++
  }
  const free = Array.from({ length: n }, (_, i) => i).filter(c => !pivots.includes(c))
  return free.map(fv => {
    const v = Array(n).fill(0)
    v[fv] = 1
    pivots.forEach((p, i) => { v[p] = -m[i][fv] })
    const norm = vecNorm(v) || 1
    return v.map(x => x / norm)
  })
}

export function eigenAnalysis(input: Matrix): EigenResult {
  const n = input.length
  const a = clone(input)
  const charPoly = charPolyCoeffs(a)
  const rawRoots = polyRoots(charPoly)
  // 聚合重根
  const groups: { value: number; complex: boolean; count: number }[] = []
  for (const r of rawRoots) {
    const found = groups.find(g => Math.abs(g.value - r.real) < 1e-5)
    if (found) found.count++
    else groups.push({ value: r.real, complex: r.complex, count: 1 })
  }
  const pairs: EigenPair[] = []
  for (const g of groups) {
    const basis = nullSpaceNumeric(a, g.value)
    const geo = basis.length
    const vec = basis[0] || unitEigenApprox(a, g.value)
    pairs.push({ value: g.value, vector: vec, algebraic: g.count, geometric: geo, complex: g.complex })
  }
  const symmetric = a.every((r, i) => r.every((v, j) => Math.abs(v - a[j][i]) < 1e-9))
  const diagonalizable = !pairs.some(p => p.complex) && pairs.every(p => p.geometric === p.algebraic)
  let P: Matrix | null = null, D: Matrix | null = null
  if (diagonalizable) {
    const cols: Vec[] = []
    for (const p of pairs) for (let k = 0; k < p.algebraic; k++) cols.push(normalizeVec(p.vector))
    P = matTranspose(cols)
    D = zeros(n, n)
    let idx = 0
    for (const p of pairs) for (let k = 0; k < p.algebraic; k++) D[idx++][idx - 1] = p.value
  }
  const detVal = determinant(a)
  return {
    pairs, charPoly, trace: matTrace(a), det: detVal,
    diagonalizable, P, D, symmetric,
    positiveDefinite: symmetric && pairs.every(p => p.value > 1e-8),
  }
}

function normalizeVec(v: Vec): Vec { const nm = vecNorm(v) || 1; return v.map(x => x / nm) }
function unitEigenApprox(a: Matrix, lambda: number): Vec {
  const n = a.length
  let v = Array.from({ length: n }, (_, i) => Math.cos(i * 1.3 + 0.2))
  for (let k = 0; k < 80; k++) {
    const w = a.map(row => dot(row, v))
    const nm = vecNorm(w)
    if (nm < 1e-12) break
    v = w.map(x => x / nm)
  }
  return v
}

// ============================================================
// 二次型与正定性
// ============================================================
export interface QuadFormResult {
  symmetric: boolean
  eigenvalues: number[]
  leadingMinors: number[]
  rank: number
  positiveIndex: number
  negativeIndex: number
  positiveDefinite: boolean
  positiveSemidefinite: boolean
  negativeDefinite: boolean
  negativeSemidefinite: boolean
  indefinite: boolean
  typeLabel: string
  canonical: string
}

export function analyzeQuadraticForm(a: Matrix): QuadFormResult {
  const n = a.length
  const sym = a.every((r, i) => r.every((v, j) => Math.abs(v - a[j][i]) < 1e-9))
  const eig = eigenAnalysis(a)
  const values = eig.pairs.flatMap(p => Array(p.algebraic).fill(p.value)).sort((x, y) => y - x)
  const leadingMinors = Array.from({ length: n }, (_, k) => determinant(a.slice(0, k + 1).map(r => r.slice(0, k + 1))))
  const positiveIndex = values.filter(v => v > 1e-8).length
  const negativeIndex = values.filter(v => v < -1e-8).length
  const rk = rank(a)
  const positiveDefinite = sym && leadingMinors.every(m => m > 1e-8)
  const positiveSemidefinite = sym && leadingMinors.every(m => m >= -1e-8) && negativeIndex === 0
  const negativeDefinite = sym && leadingMinors.every((m, i) => (i % 2 === 0 ? m < -1e-8 : m > 1e-8))
  const negativeSemidefinite = sym && positiveIndex === 0 && negativeIndex <= n - 1
  const indefinite = positiveIndex > 0 && negativeIndex > 0
  let typeLabel = '不定'
  if (positiveDefinite) typeLabel = '正定'
  else if (negativeDefinite) typeLabel = '负定'
  else if (positiveSemidefinite) typeLabel = '半正定'
  else if (negativeSemidefinite) typeLabel = '半负定'
  else if (indefinite) typeLabel = '不定'
  else typeLabel = '退化（既不正也不负）'
  const terms = values.map((v, i) => `${fmtNum(v, 2)}y${sub(i + 1)}²`).join(' + ')
  return {
    symmetric: sym, eigenvalues: values, leadingMinors, rank: rk,
    positiveIndex, negativeIndex,
    positiveDefinite, positiveSemidefinite, negativeDefinite, negativeSemidefinite, indefinite, typeLabel,
    canonical: terms,
  }
}

// ============================================================
// 格式化工具
// ============================================================
export const sub = (n: number): string => {
  const map: Record<string, string> = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' }
  return String(n).split('').map(c => map[c] || c).join('')
}
export const fmtNum = (x: number, digits = 2): string => {
  if (Math.abs(x) < 1e-8) return '0'
  if (Number.isInteger(x)) return `${x}`
  const s = x.toFixed(digits)
  return s.replace(/\.?0+$/, '')
}
export const fmtVec = (v: (Frac | number)[], sep = ', '): string =>
  '(' + v.map(x => typeof x === 'number' ? fmtNum(x) : x.toString()).join(sep) + ')'
export const fmtMatLatex = (m: (Frac | number)[][]): string => {
  const rows = m.map(r => r.map(x => typeof x === 'number' ? fmtNum(x) : x.toLatex()).join(' & ')).join(' \\\\ ')
  return `\\begin{bmatrix} ${rows} \\end{bmatrix}`
}
export const parseMatrix = (text: string): Matrix | null => {
  try {
    const rows = text.trim().split(/[\n;]+/).filter(Boolean).map(line =>
      line.trim().split(/[\s,]+/).map(s => Number(s.replace(/[\[\]]/g, '')))
    )
    if (!rows.length || rows.some(r => !r.length || r.some(x => !Number.isFinite(x)))) return null
    const w = rows[0].length
    if (rows.some(r => r.length !== w)) return null
    return rows
  } catch { return null }
}

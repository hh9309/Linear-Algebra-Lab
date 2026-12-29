import type { Matrix, Vec } from '../lib/linalg'
import { determinant, rank, eigenAnalysis } from '../lib/linalg'

export interface NavItem { id: string; label: string; short: string }
export interface NavTier { tierTitle: string; items: NavItem[] }

export const NAV_TIERS: NavTier[] = [
  { tierTitle: '第一层 · 理论与案例', items: [
    { id: '01', label: '01 线性代数理论与代数模型', short: '理论与代数模型' },
    { id: '02', label: '02 六大实战案例库', short: '六大实战案例' },
  ]},
  { tierTitle: '第二层 · 行列式与矩阵', items: [
    { id: '03', label: '03 行列式计算与性质', short: '行列式计算与性质' },
    { id: '04', label: '04 矩阵运算与逆矩阵', short: '矩阵运算与逆矩阵' },
    { id: '05', label: '05 初等变换与矩阵秩', short: '初等变换与矩阵秩' },
  ]},
  { tierTitle: '第三层 · 向量与方程组', items: [
    { id: '06', label: '06 向量组与线性相关性', short: '向量组与线性相关' },
    { id: '07', label: '07 线性方程组求解', short: '线性方程组求解' },
  ]},
  { tierTitle: '第四层 · 特征与二次型', items: [
    { id: '08', label: '08 特征值与特征向量', short: '特征值与特征向量' },
    { id: '09', label: '09 二次型与正定性', short: '二次型与正定性' },
  ]},
  { tierTitle: '第五层 · 计算与导引', items: [
    { id: '10', label: '10 Python矩阵求解与AI诊断', short: 'Python求解与AI诊断' },
    { id: '11', label: '11 知识导引与报告导出', short: '知识导引与报告导出' },
  ]},
]

export const MODULE_META: Record<string, { tier: string; title: string; desc: string }> = {
  '01': { tier: '第一层：理论与代数模型 · 模块 01', title: '线性代数理论与代数模型', desc: '建立行列式、矩阵、向量空间及线性方程组的基础数学模型，通过二维线性变换沙盘直观理解矩阵作为“空间变换”的本质。' },
  '02': { tier: '第一层：理论与案例 · 模块 02', title: '六大实战案例库', desc: '从电路网络、结构力学、投入产出、最小二乘、主成分分析到马尔可夫链，一键载入真实工程矩阵，后续所有计算模块将自动围绕所选案例展开。' },
  '03': { tier: '第二层：行列式与矩阵 · 模块 03', title: '行列式计算与性质', desc: '实现行列式的几何面积/体积解释、拉普拉斯展开与高斯消元过程演示，交互式验证七大核心性质。' },
  '04': { tier: '第二层：行列式与矩阵 · 模块 04', title: '矩阵运算与逆矩阵', desc: '支持矩阵加减、数乘、乘法、转置、伴随矩阵与求逆，逐行追踪乘法与 Gauss–Jordan 求逆过程。' },
  '05': { tier: '第二层：行列式与矩阵 · 模块 05', title: '矩阵初等变换与矩阵秩', desc: '以切片方式回放每一次初等行变换，生成行阶梯形与行最简形，直观揭示矩阵秩、自由变量与解空间维数。' },
  '06': { tier: '第三层：向量与方程组 · 模块 06', title: '向量组与线性相关性', desc: '在二维/三维坐标系中观察向量张成的空间，判定线性相关与线性无关，求解极大线性无关组与线性表出关系。' },
  '07': { tier: '第三层：向量与方程组 · 模块 07', title: '线性方程组求解', desc: '实现齐次与非齐次线性方程组的完整求解，基于方程组解的结构定理输出特解与基础解系，并作几何交点可视化。' },
  '08': { tier: '第四层：特征与二次型 · 模块 08', title: '特征值与特征向量', desc: '计算特征多项式、特征值、特征向量与代数/几何重数，动态演示特征向量在变换下的不变方向，并判别相似对角化。' },
  '09': { tier: '第四层：特征与二次型 · 模块 09', title: '二次型与正定性', desc: '研究二次型矩阵化、正交变换标准化、惯性指数与正定性判别，绘制等值线直观呈现椭圆型与双曲型曲面。' },
  '10': { tier: '第五层：计算与导引 · 模块 10', title: 'Python矩阵求解与AI诊断', desc: '根据当前案例自动生成可复现的 SymPy / NumPy 脚本，执行符号与数值验证，输出结构化智能解题诊断。' },
  '11': { tier: '第五层：计算与导引 · 模块 11', title: '知识导引与报告导出', desc: '按章节梳理知识框架、核心公式速查与学习路径，支持一键预览与导出完整实验报告。' },
}

export interface CaseData {
  id: string
  code: string
  name: string
  industry: string
  subject: string
  unit: string
  description: string
  characteristics: string[]
  challenge: string
  detMat: Matrix
  A: Matrix
  b: Vec
  quad: Matrix
  vectors: Vec[] // 行向量数组，每行为一个向量
  note: string
}

export const CASES: CaseData[] = [
  {
    id: 'circuit', code: 'CASE-01', industry: '电路网络', name: '三节点直流电阻网络 · 节点电压分析',
    subject: '节点导纳矩阵 G（单位：S）', unit: 'V',
    description: '依据基尔霍夫电流定律建立三节点线性方程组 G·u = i，导纳矩阵对称正定，对角线为节点自导纳，非对角线为互导纳的负值。',
    characteristics: ['对称正定矩阵', '基尔霍夫电流定律', '唯一解结构', 'Cholesky 可分解'],
    challenge: '节点注入电流微调时，如何快速判断各节点电压灵敏度与网络可逆性。',
    detMat: [[5, -2, -1], [-2, 6, -3], [-1, -3, 7]],
    A: [[5, -2, -1], [-2, 6, -3], [-1, -3, 7]],
    b: [10, 0, 5],
    quad: [[5, -2, -1], [-2, 6, -3], [-1, -3, 7]],
    vectors: [[5, -2, -1], [-2, 6, -3], [-1, -3, 7]],
    note: '电网络导纳矩阵必为对称半正定；接地后严格正定，故 |G| > 0。',
  },
  {
    id: 'truss', code: 'CASE-02', industry: '结构力学', name: '平面三自由度桁架 · 刚度矩阵求解',
    subject: '结构总刚度矩阵 K（单位：kN/m）', unit: 'mm',
    description: '由单元刚度矩阵按自由度集成得到整体刚度方程 K·δ = F，矩阵稀疏、对称且正定，特征值反映结构各阶模态刚度。',
    characteristics: ['对称正定', '主对角占优', '刚度模态分解', '对称结构'],
    challenge: '判断结构是否存在刚体位移（零刚度模态），并评估最小特征值对应的薄弱方向。',
    detMat: [[8, -3, 0], [-3, 7, -4], [0, -4, 6]],
    A: [[8, -3, 0], [-3, 7, -4], [0, -4, 6]],
    b: [12, -6, 9],
    quad: [[8, -3, 0], [-3, 7, -4], [0, -4, 6]],
    vectors: [[8, -3, 0], [-3, 7, -4], [0, -4, 6]],
    note: '刚度矩阵正定 ⇔ 结构无刚体位移，最小特征值是结构最柔方向的刚度。',
  },
  {
    id: 'leontief', code: 'CASE-03', industry: '投入产出', name: '三部门 Leontief 投入产出模型',
    subject: '里昂惕夫系数矩阵 (I − A)', unit: '亿元',
    description: '国民经济三部门直接消耗系数矩阵 A，总产出 x 满足 (I − A)x = y。矩阵是否可逆决定最终需求 y 是否存在唯一可行的产出计划。',
    characteristics: ['非对称 M 矩阵', '对角占优', '列和小于 1', '非负逆矩阵'],
    challenge: '若某部门最终需求扩张，如何将需求向量分解为各部门产出的线性组合。',
    detMat: [[0.8, -0.2, -0.1], [-0.3, 0.7, -0.2], [-0.1, -0.2, 0.9]],
    A: [[0.8, -0.2, -0.1], [-0.3, 0.7, -0.2], [-0.1, -0.2, 0.9]],
    b: [100, 80, 120],
    quad: [[0.8, -0.15, -0.05], [-0.15, 0.7, -0.1], [-0.05, -0.1, 0.9]],
    vectors: [[0.8, -0.3, -0.1], [-0.2, 0.7, -0.2], [-0.1, -0.2, 0.9]],
    note: '当 A 的谱半径 ρ(A) < 1 时，(I−A)⁻¹ = I + A + A² + … 非负且存在。',
  },
  {
    id: 'leastsq', code: 'CASE-04', industry: '最小二乘', name: '多元线性回归 · 正规方程求解',
    subject: '正规方程矩阵 XᵀX（单位：—）', unit: '—',
    description: '对 4 组样本拟合 y = β₀ + β₁t + β₂t²，最小二乘解满足正规方程 (XᵀX)β = Xᵀy。矩阵对称半正定，列满秩时正定可逆。',
    characteristics: ['Gram 矩阵', '对称半正定', '正规方程', '投影几何'],
    challenge: '设计矩阵列向量是否线性无关？若相关则最小二乘解不唯一，需引入极小范数解。',
    detMat: [[4, 6, 14], [6, 14, 36], [14, 36, 98]],
    A: [[4, 6, 14], [6, 14, 36], [14, 36, 98]],
    b: [22, 48, 128],
    quad: [[4, 6, 14], [6, 14, 36], [14, 36, 98]],
    vectors: [[1, 1, 1, 1], [0, 1, 2, 3], [0, 1, 4, 9]],
    note: 'XᵀX 正定 ⇔ X 列满秩；此时 β̂ = (XᵀX)⁻¹Xᵀy 唯一。',
  },
  {
    id: 'pca', code: 'CASE-05', industry: '主成分分析', name: '三维特征协方差 · PCA 主成分提取',
    subject: '协方差矩阵 Σ（单位：—）', unit: '—',
    description: '对标准化后的三维指标求协方差矩阵 Σ，通过正交对角化 Σ = QΛQᵀ 提取主成分方向，按特征值占比实现降维与信息压缩。',
    characteristics: ['对称半正定', '正交对角化', '方差贡献率', '降维投影'],
    challenge: '保留前两个主成分时信息损失有多大？最大特征值对应哪个综合指标方向？',
    detMat: [[4, 2.4, 0], [2.4, 4, 0], [0, 0, 1]],
    A: [[4, 2.4, 0], [2.4, 4, 0], [0, 0, 1]],
    b: [6.4, 6.4, 2],
    quad: [[4, 2.4, 0], [2.4, 4, 0], [0, 0, 1]],
    vectors: [[1, 0.8, 0], [0.8, 1, 0], [0, 0, 1]],
    note: '协方差矩阵特征值 6.4、1.6、1.0，第一主成分贡献率 71.1%。',
  },
  {
    id: 'markov', code: 'CASE-06', industry: '马尔可夫链', name: '三状态转移矩阵 · 稳态分布分析',
    subject: '随机转移矩阵 P（行随机）', unit: '概率',
    description: '描述客户在「留存 / 流失风险 / 唤醒」三状态间的月度转移。P 为行随机矩阵，必存在特征值 1，稳态分布 π 满足 πP = π 且 ∑πᵢ = 1。',
    characteristics: ['行随机矩阵', '必有特征值 1', '奇异矩阵', '稳态分布'],
    challenge: '转移矩阵不可逆（|P| = 0），齐次方程组 (Pᵀ−I)πᵀ = 0 的基础解系维数为 1。',
    detMat: [[0.7, 0.2, 0.1], [0.1, 0.6, 0.3], [0.2, 0.2, 0.6]],
    A: [[-0.3, 0.1, 0.2], [0.2, -0.4, 0.2], [0.1, 0.3, -0.4]],
    b: [0, 0, 0],
    quad: [[0.7, 0.15, 0.15], [0.15, 0.6, 0.25], [0.15, 0.25, 0.6]],
    vectors: [[0.7, 0.2, 0.1], [0.1, 0.6, 0.3], [0.2, 0.2, 0.6]],
    note: 'P 行和为 1 ⇒ (1,1,1)ᵀ 是 Pᵀ 属于特征值 1 的特征向量，故 |Pᵀ−I| = 0。',
  },
]

export function caseMetrics(c: CaseData) {
  const det = determinant(c.detMat)
  const rk = rank(c.detMat)
  const eig = eigenAnalysis(c.quad)
  const eigs = eig.pairs.map(p => p.value).sort((a, b) => b - a)
  return { det, rank: rk, eigMin: eigs[0], eigMax: eigs[eigs.length - 1] }
}

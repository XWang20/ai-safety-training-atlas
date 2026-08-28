// 文献间的概念关联。kind 见 sources.js 的 EDGE_KIND。
// 每条边都对应报告注释书目中「关联」字段的明确表述，非臆测。

export const EDGES = [
  // —— T1 内部：方法演进主干 ——
  { s: 'T1-1', t: 'T1-2', kind: 'extends', note: '从控制任务搬进语言任务' },
  { s: 'T1-2', t: 'T1-3', kind: 'extends', note: '确立 SFT→RM→PPO 标准配方' },
  { s: 'T1-3', t: 'T1-4', kind: 'tension', note: '两家实验室的路线分叉起点' },
  { s: 'T1-1', t: 'T1-4', kind: 'extends', note: 'RLHF 的 Anthropic 侧起点' },
  { s: 'T1-4', t: 'T1-5', kind: 'extends', note: '有用/无害张力的解法' },
  { s: 'T1-5', t: 'T1-6', kind: 'extends', note: '方法学落到可审计的规范文本' },
  { s: 'T1-5', t: 'T1-9', kind: 'tension', note: '用 AI 反馈替代人类标注的两种工程解法' },
  { s: 'T1-6', t: 'T1-7', kind: 'extends', note: '宪法文档是合成文档微调的直接对象' },
  { s: 'T1-9', t: 'T1-10', kind: 'extends', note: '从规则化奖励到教模型依规范推理' },
  { s: 'T1-10', t: 'T1-7', kind: 'extends', note: '「教原则优于教示范」的跨实验室收敛结论' },
  { s: 'T1-8', t: 'T1-1', kind: 'explains', note: '三支柱纲领的第一支柱' },

  // —— T2 内部：失调的证据梯度 ——
  { s: 'T2-1', t: 'T2-2', kind: 'extends', note: '从「移除不掉」到「模型有动机主动保护偏好」' },
  { s: 'T2-2', t: 'T2-3', kind: 'extends', note: '从人为构造升级为真实训练流程可意外制造' },
  { s: 'T2-3', t: 'T2-4', kind: 'extends', note: '失调在代理场景中的具体表现' },
  { s: 'T2-4', t: 'T1-7', kind: 'mitigates', note: 'agentic misalignment 是修复工作的直接对象' },
  { s: 'T2-3', t: 'T1-11', kind: 'tension', note: '同一泛化机制的两面：既传播失调，也传播对齐' },
  { s: 'T2-6', t: 'T2-3', kind: 'explains', note: 'PSM 解释了 emergent misalignment 与接种提示' },
  { s: 'T2-6', t: 'T2-5', kind: 'explains', note: 'PSM 解释特质传递的机制' },
  { s: 'T2-6', t: 'T1-7', kind: 'explains', note: 'PSM 解释合成文档微调为何有效' },
  { s: 'T2-7', t: 'T1-10', kind: 'tension', note: '把审慎对齐从「有效」修正为「有效但归因不明」' },
  { s: 'T2-8', t: 'T1-7', kind: 'conflict', note: '对齐先验能否穿过 RL 后训练存活——两家给出相反答案' },
  { s: 'T2-5', t: 'T1-5', kind: 'tension', note: '数据过滤过滤不掉非语义信号' },

  // —— T3 内部：可监控性 ——
  { s: 'T3-1', t: 'T3-2', kind: 'mitigates', note: '唯一主动提升忠实性的方法论工作' },
  { s: 'T3-1', t: 'T3-3', kind: 'extends', note: '把规模趋势推进到推理模型时代' },
  { s: 'T3-3', t: 'T2-3', kind: 'explains', note: '把思维链监控失效与奖励作弊连起来' },
  { s: 'T3-4', t: 'T2-1', kind: 'mitigates', note: 'Sleeper Agents 的解药候选' },
  { s: 'T3-5', t: 'T3-4', kind: 'extends', note: '从探针到系统化的审计实践' },
  { s: 'T3-5', t: 'T2-3', kind: 'mitigates', note: '审计方法尚未用于自然涌现的失调模型' },
  { s: 'T3-7', t: 'T3-1', kind: 'extends', note: '把学术概念转化为可追踪的工业指标' },
  { s: 'T3-7', t: 'T3-3', kind: 'extends', note: '定义从忠实性放宽到可监控性' },
  { s: 'T3-8', t: 'T3-7', kind: 'extends', note: '把「不给思维链打分」从主张变成可审计的工程约束' },
  { s: 'T3-6', t: 'T2-7', kind: 'mitigates', note: '对评测觉知污染结论的工程解法' },

  // —— T4 内部：可扩展监督 ——
  { s: 'T4-1', t: 'T1-5', kind: 'extends', note: '可扩展监督的两条路径' },
  { s: 'T4-2', t: 'T4-3', kind: 'extends', note: '过程监督与可验证性训练' },
  { s: 'T4-2', t: 'T3-1', kind: 'mitigates', note: '过程监督奖励可被检查的推理' },
  { s: 'T4-3', t: 'T3-1', kind: 'explains', note: '性能优化侵蚀可读性的直接因果证据' },
  { s: 'T4-4', t: 'T1-3', kind: 'explains', note: '打开 RLHF 中最不透明的一环' },
  { s: 'T4-4', t: 'T3-5', kind: 'extends', note: '把审计对象从模型扩展到奖励模型' },
  { s: 'T4-5', t: 'T4-6', kind: 'extends', note: '同属「利用生成/验证非对称性」的思路家族' },
  { s: 'T4-6', t: 'T3-3', kind: 'mitigates', note: '在思维链监控之外增加一条独立信号' },
  { s: 'T4-5', t: 'T4-3', kind: 'tension', note: '都依赖「验证比生成容易」这一未界定边界的假设' },

  // —— T5 内部：自动化研究 ——
  { s: 'T5-1', t: 'T5-2', kind: 'same', note: '同一研究的科普版与技术版' },
  { s: 'T4-1', t: 'T5-1', kind: 'extends', note: '弱到强泛化是自动化研究员的问题设定来源' },
  { s: 'T1-8', t: 'T5-1', kind: 'extends', note: '2022 年纲领第三支柱的首个大规模实证' },
  { s: 'T5-2', t: 'T2-3', kind: 'tension', note: '奖励作弊的因果链条接到了对齐研究的生产工具上' },
  { s: 'T5-3', t: 'T5-1', kind: 'tension', note: '能超越人类 vs 能不被发现地拖后腿' },
  { s: 'T5-4', t: 'T5-5', kind: 'tension', note: '自动化评测的两种互补范式' },
  { s: 'T5-4', t: 'T2-4', kind: 'extends', note: '把审计自动化以覆盖更广的行为' },
  { s: 'T5-6', t: 'T2-7', kind: 'explains', note: '解释情境觉知为何混淆反图谋干预的归因' },
  { s: 'T5-6', t: 'T2-4', kind: 'explains', note: '解释「模型说自己在测试时表现更好」' },
  { s: 'T5-6', t: 'T3-6', kind: 'tension', note: '同一问题的三个侧面：元游戏、评测觉知、生产评测' },
  { s: 'T5-6', t: 'T3-7', kind: 'tension', note: '缓解元游戏会重蹈压制思维链的覆辙' },
];

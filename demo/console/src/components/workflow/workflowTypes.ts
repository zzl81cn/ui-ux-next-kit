import { MarkerType, type Edge, type Node } from "@xyflow/react";

export type WorkflowNodeKind = "trigger" | "validate" | "action" | "ai" | "identify" | "pill" | "add";
export type DebugNodeState = "idle" | "running" | "passed" | "skipped";

export type ValidationRule = {
  id: string;
  label: string;
  field: string;
};

export type BranchRoute = {
  id: string;
  condition: "true" | "false";
  expr: string;
  targetLabel: string;
};

export type WorkflowNodeData = {
  kind: WorkflowNodeKind;
  badge: string;
  title: string;
  tags?: string[];
  pillTone?: "danger" | "neutral" | "success";
  logicType?: "If / Else" | "Switch" | "Parallel";
  branches?: BranchRoute[];
  rules?: ValidationRule[];
  debugState?: DebugNodeState;
  onAddAfter?: (nodeId: string) => void;
  onDuplicate?: (nodeId: string) => void;
  onDelete?: (nodeId: string) => void;
};

export type WorkflowNode = Node<WorkflowNodeData>;

export type WorkflowTemplate = {
  key: string;
  name: string;
  category: string;
  desc: string;
  defaultSelectedId: string;
  nodes: WorkflowNode[];
  edges: Edge[];
  debugSequence: string[][];
  debugSkippedIds: string[];
};

export function makeEdge(
  id: string,
  source: string,
  target: string,
  opts?: { label?: string; sourceHandle?: string; targetHandle?: string },
): Edge {
  return {
    id,
    source,
    target,
    sourceHandle: opts?.sourceHandle,
    targetHandle: opts?.targetHandle,
    type: "smoothstep",
    label: opts?.label,
    labelStyle: { fontSize: 11, fontWeight: 500, fill: "#64748b" },
    labelBgStyle: { fill: "#ffffff", fillOpacity: 0.94, stroke: "rgba(15, 23, 42, 0.08)", strokeWidth: 1 },
    labelBgPadding: [6, 3],
    labelBgBorderRadius: 6,
    markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: "#cbd5e1" },
    style: { stroke: "#cbd5e1", strokeWidth: 1.5 },
  };
}

export const WORKFLOW_TEMPLATES: WorkflowTemplate[] = [
  /* 1. 组织管理：员工入职审批流 */
  {
    key: "onboarding",
    name: "员工入职审批流",
    category: "组织管理",
    desc: "新员工入职资料校验、用工类型分流、档案去重匹配与 AI 职级标准化",
    defaultSelectedId: "n-validate",
    nodes: [
      {
        id: "n-trigger",
        type: "cardNode",
        position: { x: 80, y: 40 },
        data: {
          kind: "trigger",
          badge: "触发器",
          title: "新员工入职记录创建",
          rules: [{ id: "r-t1", label: "事件来源", field: "hr.employee.created" }],
        },
      },
      {
        id: "n-validate",
        type: "cardNode",
        position: { x: 80, y: 185 },
        selected: true,
        data: {
          kind: "validate",
          badge: "数据校验",
          title: "校验员工基础资料",
          tags: ["name", "email", "type", "date"],
          logicType: "If / Else",
          branches: [
            { id: "b-1", condition: "true", expr: "if valid", targetLabel: "分发用工类型动作" },
            { id: "b-2", condition: "false", expr: "else", targetLabel: "终止并通知 HR" },
          ],
          rules: [
            { id: "r-1", label: "员工姓名", field: "employee.name" },
            { id: "r-2", label: "企业邮箱", field: "employee.email" },
            { id: "r-3", label: "用工类型", field: "employee.employment_type" },
          ],
        },
      },
      {
        id: "n-stop",
        type: "pillNode",
        position: { x: 400, y: 115 },
        data: { kind: "pill", badge: "终止", title: "终止并通知 HR", pillTone: "danger" },
      },
      {
        id: "n-act-ft",
        type: "cardNode",
        position: { x: 400, y: 210 },
        data: {
          kind: "action",
          badge: "执行动作",
          title: "全职员工入职流程",
          rules: [{ id: "r-ft1", label: "合同模板", field: "contract.full_time" }],
        },
      },
      {
        id: "n-act-ct",
        type: "cardNode",
        position: { x: 400, y: 330 },
        data: {
          kind: "action",
          badge: "执行动作",
          title: "外包顾问权限开通",
          rules: [{ id: "r-ct1", label: "权限组", field: "role.contractor" }],
        },
      },
      {
        id: "n-act-in",
        type: "cardNode",
        position: { x: 400, y: 450 },
        data: {
          kind: "action",
          badge: "执行动作",
          title: "实习生导师分配",
          rules: [{ id: "r-in1", label: "导师映射", field: "mentor.auto_assign" }],
        },
      },
      {
        id: "n-create",
        type: "pillNode",
        position: { x: 700, y: 200 },
        data: { kind: "pill", badge: "新建", title: "新建员工档案", pillTone: "neutral" },
      },
      {
        id: "n-identify",
        type: "cardNode",
        position: { x: 680, y: 330 },
        data: {
          kind: "identify",
          badge: "身份识别",
          title: "匹配已有员工档案",
          logicType: "If / Else",
          branches: [
            { id: "b-id1", condition: "true", expr: "if match found", targetLabel: "更新已有档案" },
            { id: "b-id2", condition: "false", expr: "else", targetLabel: "新建员工档案" },
          ],
          rules: [{ id: "r-id1", label: "匹配键", field: "employee.id_card_hash" }],
        },
      },
      {
        id: "n-update",
        type: "pillNode",
        position: { x: 700, y: 485 },
        data: { kind: "pill", badge: "更新", title: "更新已有档案", pillTone: "success" },
      },
      {
        id: "n-ai-proc",
        type: "cardNode",
        position: { x: 80, y: 445 },
        data: {
          kind: "ai",
          badge: "AI 处理",
          title: "提取岗位与归属部门",
          rules: [{ id: "r-ai0", label: "模型", field: "llm.structured_extract" }],
        },
      },
      {
        id: "n-ai-1",
        type: "cardNode",
        position: { x: 110, y: 605 },
        data: { kind: "ai", badge: "AI 任务", title: "标准化职位名称" },
      },
      {
        id: "n-ai-2",
        type: "cardNode",
        position: { x: 340, y: 605 },
        data: { kind: "ai", badge: "AI 任务", title: "识别所属部门" },
      },
      {
        id: "n-ai-3",
        type: "cardNode",
        position: { x: 570, y: 605 },
        data: { kind: "ai", badge: "AI 任务", title: "推断职级序列" },
      },
      {
        id: "n-add",
        type: "addNode",
        position: { x: 815, y: 627 },
        data: { kind: "add", badge: "追加", title: "添加节点" },
      },
    ],
    edges: [
      makeEdge("e-trig-val", "n-trigger", "n-validate", { sourceHandle: "bottom", targetHandle: "top" }),
      makeEdge("e-val-stop", "n-validate", "n-stop", { label: "else", sourceHandle: "right", targetHandle: "left" }),
      makeEdge("e-val-ft", "n-validate", "n-act-ft", { label: "if valid", sourceHandle: "right", targetHandle: "left" }),
      makeEdge("e-val-ct", "n-validate", "n-act-ct", { sourceHandle: "right", targetHandle: "left" }),
      makeEdge("e-val-in", "n-validate", "n-act-in", { sourceHandle: "right", targetHandle: "left" }),
      makeEdge("e-ft-id", "n-act-ft", "n-identify", { sourceHandle: "right", targetHandle: "left" }),
      makeEdge("e-ct-id", "n-act-ct", "n-identify", { sourceHandle: "right", targetHandle: "left" }),
      makeEdge("e-in-id", "n-act-in", "n-identify", { sourceHandle: "right", targetHandle: "left" }),
      makeEdge("e-id-create", "n-identify", "n-create", { label: "else", sourceHandle: "top", targetHandle: "bottom" }),
      makeEdge("e-id-update", "n-identify", "n-update", { label: "if match found", sourceHandle: "bottom", targetHandle: "top" }),
      makeEdge("e-val-aiproc", "n-validate", "n-ai-proc", { sourceHandle: "bottom", targetHandle: "top" }),
      makeEdge("e-aiproc-1", "n-ai-proc", "n-ai-1", { sourceHandle: "bottom", targetHandle: "top" }),
      makeEdge("e-aiproc-2", "n-ai-proc", "n-ai-2", { sourceHandle: "bottom", targetHandle: "top" }),
      makeEdge("e-aiproc-3", "n-ai-proc", "n-ai-3", { sourceHandle: "bottom", targetHandle: "top" }),
      makeEdge("e-ai3-add", "n-ai-3", "n-add", { sourceHandle: "right", targetHandle: "left" }),
    ],
    debugSequence: [
      ["n-trigger"],
      ["n-validate"],
      ["n-act-ft", "n-ai-proc"],
      ["n-identify", "n-ai-1", "n-ai-2", "n-ai-3"],
      ["n-update"],
    ],
    debugSkippedIds: ["n-stop", "n-create", "n-act-ct", "n-act-in"],
  },

  /* 2. 财务管理：费用报销与财务对账流 */
  {
    key: "finance",
    name: "费用报销与财务对账流",
    category: "财务管理",
    desc: "发票 OCR 验真、预算占用校验、金额分级审批、银企直连打款与凭证自动入账",
    defaultSelectedId: "f-ocr",
    nodes: [
      {
        id: "f-trigger",
        type: "cardNode",
        position: { x: 60, y: 180 },
        data: {
          kind: "trigger",
          badge: "触发器",
          title: "员工提交费用报销单",
          tags: ["cost_center", "amount", "invoice"],
          rules: [{ id: "fr-1", label: "单据来源", field: "oa.expense.submitted" }],
        },
      },
      {
        id: "f-ocr",
        type: "cardNode",
        position: { x: 330, y: 180 },
        selected: true,
        data: {
          kind: "ai",
          badge: "AI 验真",
          title: "发票 OCR 识别与税务查重",
          tags: ["tax_code", "invoice_no", "total"],
          logicType: "If / Else",
          branches: [
            { id: "fb-1", condition: "true", expr: "发票真伪通过", targetLabel: "金额分级路由" },
            { id: "fb-2", condition: "false", expr: "重复/异常发票", targetLabel: "驳回并标记风控" },
          ],
          rules: [
            { id: "fr-2", label: "发票代码", field: "invoice.code" },
            { id: "fr-3", label: "税号一致性", field: "invoice.buyer_tax_id" },
            { id: "fr-4", label: "报销金额", field: "expense.amount_cny" },
          ],
        },
      },
      {
        id: "f-reject",
        type: "pillNode",
        position: { x: 350, y: 55 },
        data: { kind: "pill", badge: "风控", title: "驳回并标记异常发票", pillTone: "danger" },
      },
      {
        id: "f-route",
        type: "cardNode",
        position: { x: 620, y: 180 },
        data: {
          kind: "validate",
          badge: "金额分级",
          title: "校验部门预算与审批级别",
          tags: ["budget_left", "tier"],
          logicType: "If / Else",
          branches: [
            { id: "fb-3", condition: "true", expr: "amount < 5000", targetLabel: "部门主管审批" },
            { id: "fb-4", condition: "false", expr: "amount >= 5000", targetLabel: "财务总监 + VP 会签" },
          ],
          rules: [{ id: "fr-5", label: "预算余额", field: "budget.dept_remaining" }],
        },
      },
      {
        id: "f-mgr",
        type: "cardNode",
        position: { x: 910, y: 95 },
        data: { kind: "action", badge: "审批节点", title: "部门主管审批" },
      },
      {
        id: "f-cfo",
        type: "cardNode",
        position: { x: 910, y: 265 },
        data: { kind: "action", badge: "审批节点", title: "财务总监 + VP 会签" },
      },
      {
        id: "f-pay",
        type: "cardNode",
        position: { x: 1180, y: 180 },
        data: {
          kind: "identify",
          badge: "资金结算",
          title: "银企直连打款 & 生成记账凭证",
          rules: [
            { id: "fr-6", label: "收款账户", field: "employee.bank_account" },
            { id: "fr-7", label: "会计科目", field: "ledger.subject_code" },
          ],
        },
      },
      {
        id: "f-done",
        type: "pillNode",
        position: { x: 1200, y: 335 },
        data: { kind: "pill", badge: "入账", title: "凭证回写 ERP 总账", pillTone: "success" },
      },
    ],
    edges: [
      makeEdge("fe-1", "f-trigger", "f-ocr", { sourceHandle: "right", targetHandle: "left" }),
      makeEdge("fe-2", "f-ocr", "f-reject", { label: "异常发票", sourceHandle: "top", targetHandle: "bottom" }),
      makeEdge("fe-3", "f-ocr", "f-route", { label: "验真通过", sourceHandle: "right", targetHandle: "left" }),
      makeEdge("fe-4", "f-route", "f-mgr", { label: "< ¥5,000", sourceHandle: "right", targetHandle: "left" }),
      makeEdge("fe-5", "f-route", "f-cfo", { label: "≥ ¥5,000", sourceHandle: "right", targetHandle: "left" }),
      makeEdge("fe-6", "f-mgr", "f-pay", { sourceHandle: "right", targetHandle: "left" }),
      makeEdge("fe-7", "f-cfo", "f-pay", { sourceHandle: "right", targetHandle: "left" }),
      makeEdge("fe-8", "f-pay", "f-done", { sourceHandle: "bottom", targetHandle: "top" }),
    ],
    debugSequence: [["f-trigger"], ["f-ocr"], ["f-route"], ["f-mgr"], ["f-pay"], ["f-done"]],
    debugSkippedIds: ["f-reject", "f-cfo"],
  },

  /* 3. 营销增长：营销线索孵化与分配流 */
  {
    key: "marketing",
    name: "营销线索孵化与分配流",
    category: "营销增长",
    desc: "全渠道线索去重清洗、AI 购买意向评分、大客户直派企微提醒与 EDM 自动化培育",
    defaultSelectedId: "m-score",
    nodes: [
      {
        id: "m-trigger",
        type: "cardNode",
        position: { x: 60, y: 190 },
        data: {
          kind: "trigger",
          badge: "线索接入",
          title: "官网留资 / 企微扫码线索",
          tags: ["utm_source", "phone", "company"],
          rules: [{ id: "mr-1", label: "渠道来源", field: "lead.utm_campaign" }],
        },
      },
      {
        id: "m-dedup",
        type: "cardNode",
        position: { x: 330, y: 190 },
        data: {
          kind: "validate",
          badge: "去重清洗",
          title: "手机号校验与 CRM 查重",
          tags: ["mobile", "crm_id"],
          rules: [{ id: "mr-2", label: "手机号", field: "lead.mobile_e164" }],
        },
      },
      {
        id: "m-score",
        type: "cardNode",
        position: { x: 600, y: 190 },
        selected: true,
        data: {
          kind: "ai",
          badge: "AI 评分",
          title: "企业画像补全 & 意向度打分",
          tags: ["score", "industry", "seat_est"],
          logicType: "If / Else",
          branches: [
            { id: "mb-1", condition: "true", expr: "score >= 80", targetLabel: "直派大客户销售" },
            { id: "mb-2", condition: "false", expr: "score < 80", targetLabel: "进入 EDM 培育序列" },
          ],
          rules: [
            { id: "mr-3", label: "意向分值", field: "ai.intent_score" },
            { id: "mr-4", label: "企业规模", field: "company.headcount_tier" },
          ],
        },
      },
      {
        id: "m-ka",
        type: "cardNode",
        position: { x: 900, y: 95 },
        data: { kind: "action", badge: "销售派单", title: "分配区域大客户销售（5分钟 SLA）" },
      },
      {
        id: "m-edm",
        type: "cardNode",
        position: { x: 900, y: 280 },
        data: { kind: "action", badge: "自动培育", title: "触发 7 日案例邮件 + 企微回访" },
      },
      {
        id: "m-notify",
        type: "pillNode",
        position: { x: 1180, y: 112 },
        data: { kind: "pill", badge: "提醒", title: "企微机器人实时推单", pillTone: "success" },
      },
      {
        id: "m-crm",
        type: "pillNode",
        position: { x: 1180, y: 295 },
        data: { kind: "pill", badge: "归因", title: "回写 CRM 投放 ROI 归因", pillTone: "neutral" },
      },
    ],
    edges: [
      makeEdge("me-1", "m-trigger", "m-dedup", { sourceHandle: "right", targetHandle: "left" }),
      makeEdge("me-2", "m-dedup", "m-score", { sourceHandle: "right", targetHandle: "left" }),
      makeEdge("me-3", "m-score", "m-ka", { label: "高意向 ≥80", sourceHandle: "right", targetHandle: "left" }),
      makeEdge("me-4", "m-score", "m-edm", { label: "中低意向", sourceHandle: "right", targetHandle: "left" }),
      makeEdge("me-5", "m-ka", "m-notify", { sourceHandle: "right", targetHandle: "left" }),
      makeEdge("me-6", "m-edm", "m-crm", { sourceHandle: "right", targetHandle: "left" }),
    ],
    debugSequence: [["m-trigger"], ["m-dedup"], ["m-score"], ["m-ka"], ["m-notify"]],
    debugSkippedIds: ["m-edm", "m-crm"],
  },

  /* 4. 数据配置：主数据同步与指标加工流 */
  {
    key: "data_sync",
    name: "主数据同步与指标加工流",
    category: "数据配置",
    desc: "ERP 订单增量采集、字段映射与空值清洗、异常死信分流、数仓宽表写入与 BI 缓存刷新",
    defaultSelectedId: "d-clean",
    nodes: [
      {
        id: "d-trigger",
        type: "cardNode",
        position: { x: 60, y: 190 },
        data: {
          kind: "trigger",
          badge: "增量采集",
          title: "ERP 订单表 CDC 增量触发",
          tags: ["binlog", "batch_500"],
          rules: [{ id: "dr-1", label: "源表", field: "erp_prod.t_sales_order" }],
        },
      },
      {
        id: "d-clean",
        type: "cardNode",
        position: { x: 340, y: 190 },
        selected: true,
        data: {
          kind: "validate",
          badge: "清洗校验",
          title: "字段映射、汇率换算与空值检查",
          tags: ["sku_id", "currency", "order_amt"],
          logicType: "If / Else",
          branches: [
            { id: "db-1", condition: "true", expr: "quality == PASS", targetLabel: "关联 SKU 与渠道维度" },
            { id: "db-2", condition: "false", expr: "quality == FAIL", targetLabel: "写入死信队列并告警" },
          ],
          rules: [
            { id: "dr-2", label: "主键非空", field: "order.order_no != null" },
            { id: "dr-3", label: "金额合法", field: "order.amount_cny >= 0" },
          ],
        },
      },
      {
        id: "d-dlq",
        type: "pillNode",
        position: { x: 360, y: 55 },
        data: { kind: "pill", badge: "告警", title: "写入异常死信队列 & 飞书告警", pillTone: "danger" },
      },
      {
        id: "d-join",
        type: "cardNode",
        position: { x: 640, y: 190 },
        data: {
          kind: "identify",
          badge: "维度关联",
          title: "关联 SKU 主数据 / 渠道 / 区域维表",
          tags: ["dim_sku", "dim_channel", "dim_region"],
        },
      },
      {
        id: "d-dws",
        type: "cardNode",
        position: { x: 930, y: 190 },
        data: {
          kind: "action",
          badge: "数仓写入",
          title: "Upsert 写入 DWS 经营指标宽表",
          rules: [{ id: "dr-4", label: "目标表", field: "dws_biz.order_metrics_di" }],
        },
      },
      {
        id: "d-bi",
        type: "pillNode",
        position: { x: 1210, y: 205 },
        data: { kind: "pill", badge: "缓存", title: "刷新经营看板 BI 缓存", pillTone: "success" },
      },
    ],
    edges: [
      makeEdge("de-1", "d-trigger", "d-clean", { sourceHandle: "right", targetHandle: "left" }),
      makeEdge("de-2", "d-clean", "d-dlq", { label: "脏数据", sourceHandle: "top", targetHandle: "bottom" }),
      makeEdge("de-3", "d-clean", "d-join", { label: "校验通过", sourceHandle: "right", targetHandle: "left" }),
      makeEdge("de-4", "d-join", "d-dws", { sourceHandle: "right", targetHandle: "left" }),
      makeEdge("de-5", "d-dws", "d-bi", { sourceHandle: "right", targetHandle: "left" }),
    ],
    debugSequence: [["d-trigger"], ["d-clean"], ["d-join"], ["d-dws"], ["d-bi"]],
    debugSkippedIds: ["d-dlq"],
  },
];

export const INITIAL_WORKFLOW_NODES = WORKFLOW_TEMPLATES[0].nodes;
export const INITIAL_WORKFLOW_EDGES = WORKFLOW_TEMPLATES[0].edges;
export const DEBUG_RUN_SEQUENCE = WORKFLOW_TEMPLATES[0].debugSequence;

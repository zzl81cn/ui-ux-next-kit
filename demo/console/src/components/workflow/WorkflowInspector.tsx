import {
  CheckCircleFilled,
  CloseCircleFilled,
  CloseOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  RobotOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  ThunderboltOutlined,
  UserSwitchOutlined,
} from "@ant-design/icons";
import { Button, Collapse, Input, Select, Tag, Typography } from "antd";
import { useState, type ReactNode } from "react";
import type { BranchRoute, ValidationRule, WorkflowNode, WorkflowNodeData, WorkflowNodeKind } from "./workflowTypes";

const KIND_ICON: Record<WorkflowNodeKind, ReactNode> = {
  trigger: <ThunderboltOutlined />,
  validate: <SafetyCertificateOutlined />,
  action: <SettingOutlined />,
  ai: <RobotOutlined />,
  identify: <UserSwitchOutlined />,
  pill: <CheckCircleFilled />,
  add: <PlusOutlined />,
};

export function WorkflowInspector({
  node,
  onClose,
  onPatch,
  onAddStep,
}: {
  node: WorkflowNode;
  onClose: () => void;
  onPatch: (nodeId: string, patch: Partial<WorkflowNodeData>) => void;
  onAddStep: (sourceNodeId: string) => void;
}) {
  const [newRuleLabel, setNewRuleLabel] = useState("");
  const [newRuleField, setNewRuleField] = useState("");
  const [addingRule, setAddingRule] = useState(false);

  const data = node.data;
  const branches: BranchRoute[] = data.branches ?? [];
  const rules: ValidationRule[] = data.rules ?? [];

  function updateBranch(branchId: string, expr: string) {
    const next = branches.map((b) => (b.id === branchId ? { ...b, expr } : b));
    onPatch(node.id, { branches: next });
  }

  function addRule() {
    const label = newRuleLabel.trim();
    const field = newRuleField.trim();
    if (!label || !field) return;
    const nextRules = [...rules, { id: `r-${Date.now()}`, label, field }];
    const nextTags = data.kind === "validate" ? [...(data.tags ?? []), field.split(".").pop() ?? field] : data.tags;
    onPatch(node.id, { rules: nextRules, tags: nextTags });
    setNewRuleLabel("");
    setNewRuleField("");
    setAddingRule(false);
  }

  function removeRule(ruleId: string) {
    onPatch(node.id, { rules: rules.filter((r) => r.id !== ruleId) });
  }

  return (
    <aside className="wf-inspector" aria-label="节点属性配置">
      <div className="wf-inspector__head">
        <div className="wf-inspector__head-title">
          <span className={`wf-inspector__icon wf-inspector__icon--${data.kind}`}>{KIND_ICON[data.kind]}</span>
          <Typography.Text strong ellipsis>
            {data.badge}
          </Typography.Text>
        </div>
        <Button type="text" size="small" icon={<CloseOutlined />} onClick={onClose} aria-label="关闭属性面板" />
      </div>

      <div className="wf-inspector__body">
        <div className="wf-inspector__title-edit">
          <Input
            value={data.title}
            suffix={<EditOutlined style={{ color: "var(--ant-color-text-tertiary)" }} />}
            onChange={(e) => onPatch(node.id, { title: e.target.value })}
            placeholder="节点名称"
          />
        </div>

        <Collapse
          ghost
          defaultActiveKey={["next", "rules"]}
          expandIconPlacement="end"
          items={[
            {
              key: "next",
              label: (
                <div>
                  <div className="wf-inspector__sec-title">下一步 / 分支路由</div>
                  <div className="wf-inspector__sec-sub">配置当前节点的执行流向</div>
                </div>
              ),
              children: (
                <div className="wf-inspector__sec-body">
                  <Select
                    style={{ width: "100%", marginBottom: 10 }}
                    value={data.logicType ?? "If / Else"}
                    onChange={(v) => onPatch(node.id, { logicType: v })}
                    options={[
                      { value: "If / Else", label: "If / Else 条件分支" },
                      { value: "Switch", label: "Switch 多路匹配" },
                      { value: "Parallel", label: "Parallel 并行执行" },
                    ]}
                  />

                  {branches.length > 0 ? (
                    <div className="wf-branch-list">
                      {branches.map((b) => (
                        <div key={b.id} className="wf-branch-card">
                          <div className="wf-branch-card__cond">
                            {b.condition === "true" ? (
                              <span className="wf-branch-tag is-true">
                                True <CheckCircleFilled />
                              </span>
                            ) : (
                              <span className="wf-branch-tag is-false">
                                False <CloseCircleFilled />
                              </span>
                            )}
                            <Input
                              size="small"
                              variant="filled"
                              value={b.expr}
                              onChange={(e) => updateBranch(b.id, e.target.value)}
                            />
                          </div>
                          <div className="wf-branch-card__target">→ {b.targetLabel}</div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="wf-inspector__empty">顺序流向下一节点，可点击下方按钮追加下游步骤。</div>
                  )}

                  <Button
                    block
                    icon={<PlusOutlined />}
                    style={{ marginTop: 10, borderRadius: 999 }}
                    onClick={() => onAddStep(node.id)}
                  >
                    添加下游步骤
                  </Button>
                </div>
              ),
            },
            {
              key: "rules",
              label: (
                <div>
                  <div className="wf-inspector__sec-title">
                    校验规则 / 参数
                    <Tag color="magenta" style={{ marginLeft: 8, fontSize: 10, lineHeight: "16px", border: "none" }}>
                      必填
                    </Tag>
                  </div>
                  <div className="wf-inspector__sec-sub">每次执行必须包含以下字段映射</div>
                </div>
              ),
              children: (
                <div className="wf-inspector__sec-body">
                  <div className="wf-rule-list">
                    {rules.map((r) => (
                      <div key={r.id} className="wf-rule-card">
                        <div className="wf-rule-card__top">
                          <span className="wf-rule-card__label">{r.label}</span>
                          <Button
                            type="text"
                            size="small"
                            danger
                            icon={<DeleteOutlined />}
                            onClick={() => removeRule(r.id)}
                            aria-label="删除规则"
                          />
                        </div>
                        <code className="wf-rule-card__field">{r.field}</code>
                      </div>
                    ))}
                  </div>

                  {addingRule ? (
                    <div className="wf-rule-adder">
                      <Input
                        size="small"
                        placeholder="字段名称（如：入职日期）"
                        value={newRuleLabel}
                        onChange={(e) => setNewRuleLabel(e.target.value)}
                      />
                      <Input
                        size="small"
                        placeholder="字段路径（如：employee.start_date）"
                        value={newRuleField}
                        onChange={(e) => setNewRuleField(e.target.value)}
                        onPressEnter={addRule}
                      />
                      <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                        <Button size="small" onClick={() => setAddingRule(false)}>
                          取消
                        </Button>
                        <Button size="small" type="primary" onClick={addRule}>
                          确定
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <Button
                      block
                      type="dashed"
                      size="small"
                      icon={<PlusOutlined />}
                      style={{ marginTop: 8 }}
                      onClick={() => setAddingRule(true)}
                    >
                      添加规则
                    </Button>
                  )}
                </div>
              ),
            },
          ]}
        />
      </div>
    </aside>
  );
}

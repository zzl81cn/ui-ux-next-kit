import { CopyOutlined, ThunderboltOutlined } from "@ant-design/icons";
import { Button, Empty, Input, Space, Tag, Typography, message, type InputRef } from "antd";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { PmContextBar } from "../../components/PmContextBar";
import { PmWeeklyHighlightHelp } from "../../components/PmWeeklyHighlightHelp";
import {
  getProject,
  getPmRevision,
  getProjects,
  getWeekly,
  polishWeeklyTexts,
  subscribePm,
  upsertWeekly,
  type PmWeekly,
} from "../../mock/pm";

const { TextArea } = Input;

export function PmWeeklyPage() {
  const [params, setParams] = useSearchParams();
  const projectId = params.get("id");
  const revision = useSyncExternalStore(subscribePm, getPmRevision);
  void revision;

  const project = getProject(projectId);
  const weeklySeed = projectId ? getWeekly(projectId) : null;
  const progressRef = useRef<InputRef>(null);

  const [progressText, setProgressText] = useState("");
  const [planText, setPlanText] = useState("");

  useEffect(() => {
    const row = projectId ? getWeekly(projectId) : null;
    setProgressText(row?.progressText ?? "");
    setPlanText(row?.planText ?? "");
  }, [projectId, revision]);

  /** 切换项目后把焦点放到「本周工作进展」 */
  useEffect(() => {
    if (!projectId || !project) return;
    const id = window.requestAnimationFrame(() => {
      progressRef.current?.focus({ cursor: "end", preventScroll: false });
    });
    return () => window.cancelAnimationFrame(id);
  }, [projectId, project]);

  const sideList = useMemo(() => {
    return getProjects()
      .filter((p) => p.status === "active" || getWeekly(p.id))
      .map((p) => ({
        project: p,
        weekly: getWeekly(p.id),
      }));
  }, [revision]);

  /** 侧栏进入（无 id）时默认高亮并选中列表第一项 */
  useEffect(() => {
    if (projectId) return;
    const first = sideList[0]?.project.id;
    if (!first) return;
    setParams({ id: first }, { replace: true });
  }, [projectId, sideList, setParams]);

  function selectProject(id: string) {
    setParams({ id });
  }

  function save() {
    if (!project) return;
    const base: PmWeekly = weeklySeed ?? {
      projectId: project.id,
      week: 35,
      rangeLabel: "11.30 - 12.6",
      progressText: "",
      planText: "",
      filled: false,
      changeNew: 0,
      changeEdit: 0,
      changeDelete: 0,
    };
    upsertWeekly({
      ...base,
      progressText,
      planText,
      filled: Boolean(progressText.trim() || planText.trim()),
    });
    message.success("已更新周报");
  }

  function polish() {
    if (!project) return;
    const next = polishWeeklyTexts({
      progressText,
      planText,
      projectId: project.id,
      projectName: project.name,
    });
    setProgressText(next.progressText);
    setPlanText(next.planText);
    message.success("已润色（示范，未调用外部模型）");
  }

  async function copyAll() {
    const text = `【${project?.id} ${project?.name}】第 ${weeklySeed?.week ?? 35} 周（${weeklySeed?.rangeLabel ?? "11.30 - 12.6"}）\n\n一、本周工作进展\n${progressText || "暂无"}\n\n二、下周工作规划\n${planText || "暂无"}\n`;
    try {
      await navigator.clipboard.writeText(text);
      message.success("已复制");
    } catch {
      message.error("复制失败");
    }
  }

  const weekLabel = `第 ${weeklySeed?.week ?? 35} 周（${weeklySeed?.rangeLabel ?? "11.30 - 12.6"}）`;

  return (
    <div className="console-page pm-page pm-weekly-page">
      {project ? <PmContextBar project={project} /> : null}

      <div className="pm-weekly-layout">
        <aside className="pm-weekly-side" aria-label="本周项目">
          <div className="pm-weekly-side__title">
            <span>项目周报提交情况</span>
            <PmWeeklyHighlightHelp />
          </div>
          <div className="pm-weekly-side__list">
            {sideList.map(({ project: p, weekly }) => {
              const active = p.id === projectId;
              return (
                <button
                  key={p.id}
                  type="button"
                  className={["pm-weekly-side__card", active ? "is-active" : ""].filter(Boolean).join(" ")}
                  onClick={() => selectProject(p.id)}
                >
                  <div className="pm-weekly-side__id">{p.id}</div>
                  <div className="pm-weekly-side__name">{p.name}</div>
                  <div className="pm-weekly-side__meta">
                    <span>负责人：{p.owner}</span>
                    <Tag color={weekly?.filled ? "success" : "default"}>{weekly?.filled ? "已填写" : "未填写"}</Tag>
                  </div>
                  <div className="pm-weekly-side__week">第 {weekly?.week ?? 35} 周</div>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="pm-weekly-editor" aria-label={project ? weekLabel : "周报编辑"}>
          {!project ? (
            <Empty description="请选择左侧项目，或从列表进入" image={Empty.PRESENTED_IMAGE_SIMPLE}>
              <Link to="/pm/projects">
                <Button type="primary">去项目列表</Button>
              </Link>
            </Empty>
          ) : (
            <>
              <div className="pm-weekly-editor__head">
                <Typography.Title level={5} className="pm-weekly-editor__week">
                  {weekLabel}
                </Typography.Title>
                <Space wrap>
                  <Button icon={<ThunderboltOutlined />} onClick={polish}>
                    AI 润色
                  </Button>
                  <Button icon={<CopyOutlined />} onClick={() => void copyAll()}>
                    复制周报
                  </Button>
                  <Button type="primary" onClick={save}>
                    更新周报
                  </Button>
                </Space>
              </div>

              <div className="pm-weekly-change">
                本周变更（{weeklySeed?.changeNew ?? 0} 新建 / {weeklySeed?.changeEdit ?? 0} 变更 /{" "}
                {weeklySeed?.changeDelete ?? 0} 删除）
                <Link className="pm-weekly-change__link" to={`/pm/board-jira?id=${encodeURIComponent(project.id)}`}>
                  查看看板
                </Link>
              </div>

              <label className="pm-weekly-label" htmlFor="pm-weekly-progress">
                一、本周工作进展
              </label>
              <TextArea
                id="pm-weekly-progress"
                ref={progressRef}
                className="pm-weekly-textarea"
                value={progressText}
                onChange={(e) => setProgressText(e.target.value)}
                autoSize={{ minRows: 6, maxRows: 14 }}
                placeholder="描述本周结果导向进展…"
              />

              <label className="pm-weekly-label">二、下周工作规划</label>
              <TextArea
                className="pm-weekly-textarea"
                value={planText}
                onChange={(e) => setPlanText(e.target.value)}
                autoSize={{ minRows: 5, maxRows: 12 }}
                placeholder="可执行的下周计划；勿留空——可用 AI 润色补全"
              />
              <Typography.Paragraph type="secondary" className="pm-weekly-hint">
                AI 润色为前端示范：改写进展条目；下周为空时自动补规划。完整话术也可配合独立包 pm-ai-next-kit。
              </Typography.Paragraph>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

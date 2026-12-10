import { ArrowLeftOutlined } from "@ant-design/icons";
import { Tag } from "antd";
import { Link, useLocation } from "react-router-dom";
import { getProject, PM_STATUS_LABEL, type PmProject } from "../mock/pm";

type Active = "overview" | "board" | "weekly";

function activeFromPath(pathname: string): Active | null {
  if (pathname.includes("/pm/weekly")) return "weekly";
  // /pm/board*（含 jira / dndkit）同属看板情境
  if (pathname.includes("/pm/board")) return "board";
  if (pathname.includes("/pm/overview")) return "overview";
  return null;
}

export function PmContextBar({
  projectId,
  project: projectProp,
}: {
  projectId?: string | null;
  project?: PmProject | null;
}) {
  const { pathname } = useLocation();
  const active = activeFromPath(pathname);
  const project = projectProp ?? getProject(projectId);
  if (!project) return null;

  const q = `?id=${encodeURIComponent(project.id)}`;
  const items: { key: Active; label: string; to: string }[] = [
    { key: "overview", label: "概览", to: `/pm/overview${q}` },
    { key: "board", label: "看板", to: `/pm/board-jira${q}` },
    { key: "weekly", label: "周报", to: `/pm/weekly${q}` },
  ];

  return (
    <div className="pm-context-bar" role="navigation" aria-label="项目情境">
      <div className="pm-context-bar__left">
        <Link to="/pm/projects" className="pm-context-bar__back">
          <ArrowLeftOutlined aria-hidden />
          返回列表
        </Link>
        <div className="pm-context-bar__meta">
          <span className="pm-context-bar__id">{project.id}</span>
          <strong className="pm-context-bar__name">{project.name}</strong>
          <Tag color={project.status === "active" ? "processing" : project.status === "done" ? "success" : "default"}>
            {PM_STATUS_LABEL[project.status]}
          </Tag>
        </div>
      </div>
      <div className="pm-context-bar__tabs">
        {items.map((item) => (
          <Link
            key={item.key}
            to={item.to}
            className={["pm-context-bar__tab", active === item.key ? "is-active" : ""].filter(Boolean).join(" ")}
          >
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

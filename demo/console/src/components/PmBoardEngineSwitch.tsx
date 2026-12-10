import { Link } from "react-router-dom";

export type PmBoardEngine = "pangea" | "dndkit" | "jira";

/** showcase：两套拖拽引擎并联对比入口 */
export function PmBoardEngineSwitch({
  engine,
  projectId,
}: {
  engine: PmBoardEngine;
  projectId: string;
}) {
  const q = `?id=${encodeURIComponent(projectId)}`;
  return (
    <div className="pm-board-engine-switch" role="tablist" aria-label="看板拖拽方案">
      <Link
        role="tab"
        aria-selected={engine === "jira"}
        to={`/pm/board-jira${q}`}
        className={["pm-board-engine-switch__item", engine === "jira" && "is-active"]
          .filter(Boolean)
          .join(" ")}
      >
        Jira theme
      </Link>
      <Link
        role="tab"
        aria-selected={engine === "pangea"}
        to={`/pm/board${q}`}
        className={["pm-board-engine-switch__item", engine === "pangea" && "is-active"]
          .filter(Boolean)
          .join(" ")}
      >
        hello-pangea
      </Link>
      <Link
        role="tab"
        aria-selected={engine === "dndkit"}
        to={`/pm/board-dndkit${q}`}
        className={["pm-board-engine-switch__item", engine === "dndkit" && "is-active"]
          .filter(Boolean)
          .join(" ")}
      >
        @dnd-kit
      </Link>
    </div>
  );
}

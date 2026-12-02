import {
  AimOutlined,
  ApartmentOutlined,
  ArrowLeftOutlined,
  BugOutlined,
  CheckCircleOutlined,
  CloudUploadOutlined,
  CompassOutlined,
  DownloadOutlined,
  DragOutlined,
  EllipsisOutlined,
  MinusOutlined,
  PlayCircleOutlined,
  PlusOutlined,
  RedoOutlined,
  ReloadOutlined,
  RobotOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  UndoOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import {
  addEdge,
  Background,
  BackgroundVariant,
  MarkerType,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Avatar, Button, Dropdown, Input, Segmented, Select, Tag, Tooltip, message } from "antd";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { WorkflowInspector } from "../components/workflow/WorkflowInspector";
import { WORKFLOW_NODE_TYPES } from "../components/workflow/WorkflowNodes";
import {
  WORKFLOW_TEMPLATES,
  type DebugNodeState,
  type WorkflowNode,
  type WorkflowNodeData,
  type WorkflowNodeKind,
  type WorkflowTemplate,
} from "../components/workflow/workflowTypes";
import { useThemeMode } from "../theme/ThemeRoot";

type Snapshot = { nodes: WorkflowNode[]; edges: Edge[] };

/** 简易拓扑分层自动排版（左→右） */
function autoLayoutNodes(nodes: WorkflowNode[], edges: Edge[]): WorkflowNode[] {
  const inDeg = new Map<string, number>();
  const adj = new Map<string, string[]>();
  nodes.forEach((n) => {
    inDeg.set(n.id, 0);
    adj.set(n.id, []);
  });
  edges.forEach((e) => {
    if (adj.has(e.source) && inDeg.has(e.target)) {
      adj.get(e.source)!.push(e.target);
      inDeg.set(e.target, (inDeg.get(e.target) ?? 0) + 1);
    }
  });

  const level = new Map<string, number>();
  const queue: string[] = [];
  inDeg.forEach((deg, id) => {
    if (deg === 0) {
      level.set(id, 0);
      queue.push(id);
    }
  });
  while (queue.length > 0) {
    const u = queue.shift()!;
    const lv = level.get(u) ?? 0;
    for (const v of adj.get(u) ?? []) {
      const nextLv = Math.max(level.get(v) ?? 0, lv + 1);
      level.set(v, nextLv);
      inDeg.set(v, (inDeg.get(v) ?? 1) - 1);
      if (inDeg.get(v) === 0) queue.push(v);
    }
  }

  const buckets = new Map<number, WorkflowNode[]>();
  nodes.forEach((n) => {
    const lv = level.get(n.id) ?? 0;
    const arr = buckets.get(lv) ?? [];
    arr.push(n);
    buckets.set(lv, arr);
  });

  const posMap = new Map<string, { x: number; y: number }>();
  buckets.forEach((list, lv) => {
    const totalH = (list.length - 1) * 140;
    const startY = Math.max(40, 240 - totalH / 2);
    list.forEach((n, idx) => {
      posMap.set(n.id, { x: 60 + lv * 280, y: Math.round(startY + idx * 140) });
    });
  });

  return nodes.map((n) => ({ ...n, position: posMap.get(n.id) ?? n.position }));
}

function WorkflowCanvasInner() {
  const navigate = useNavigate();
  const { dark } = useThemeMode();
  const { zoomIn, zoomOut, fitView, getZoom } = useReactFlow();

  const [tplKey, setTplKey] = useState<string>(WORKFLOW_TEMPLATES[0].key);
  const currentTpl: WorkflowTemplate = useMemo(
    () => WORKFLOW_TEMPLATES.find((t) => t.key === tplKey) ?? WORKFLOW_TEMPLATES[0],
    [tplKey],
  );

  const [workflowName, setWorkflowName] = useState(currentTpl.name);
  const [editingName, setEditingName] = useState(false);
  const [published, setPublished] = useState(false);
  const [savedText, setSavedText] = useState("刚刚已保存");
  const [mode, setMode] = useState<"builder" | "debug">("builder");
  const [panMode, setPanMode] = useState(true);
  const [showMiniMap, setShowMiniMap] = useState(false);
  const [zoomPct, setZoomPct] = useState(85);
  const [selectedId, setSelectedId] = useState<string | null>(currentTpl.defaultSelectedId);
  const [debugRunning, setDebugRunning] = useState(false);

  const [nodes, setNodes, onNodesChange] = useNodesState<WorkflowNode>(currentTpl.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(currentTpl.edges);

  const [past, setPast] = useState<Snapshot[]>([]);
  const [future, setFuture] = useState<Snapshot[]>([]);
  const debugTimers = useRef<number[]>([]);
  const importInputRef = useRef<HTMLInputElement>(null);

  const pushHistory = useCallback((curNodes: WorkflowNode[], curEdges: Edge[]) => {
    setPast((p) => [...p.slice(-19), { nodes: curNodes, edges: curEdges }]);
    setFuture([]);
  }, []);

  const clearDebugTimers = useCallback(() => {
    debugTimers.current.forEach((t) => window.clearTimeout(t));
    debugTimers.current = [];
  }, []);

  useEffect(() => () => clearDebugTimers(), [clearDebugTimers]);

  const setAllDebugState = useCallback(
    (map: Record<string, DebugNodeState>) => {
      setNodes((nds) =>
        nds.map((n) => ({
          ...n,
          data: { ...n.data, debugState: map[n.id] ?? "idle" },
        })),
      );
    },
    [setNodes],
  );

  const applyTemplate = useCallback(
    (tpl: WorkflowTemplate) => {
      clearDebugTimers();
      setTplKey(tpl.key);
      setWorkflowName(tpl.name);
      setMode("builder");
      setDebugRunning(false);
      setNodes(tpl.nodes);
      setEdges(tpl.edges);
      setSelectedId(tpl.defaultSelectedId);
      setPast([]);
      setFuture([]);
      setSavedText("已加载场景模板");
      window.setTimeout(() => {
        fitView({ padding: 0.16, duration: 240 });
        window.setTimeout(() => setZoomPct(Math.round(getZoom() * 100)), 260);
      }, 40);
    },
    [clearDebugTimers, fitView, getZoom, setEdges, setNodes],
  );

  const runDebugSimulation = useCallback(() => {
    clearDebugTimers();
    setDebugRunning(true);
    const stateMap: Record<string, DebugNodeState> = {};
    setAllDebugState({});
    const seq = currentTpl.debugSequence;

    seq.forEach((group, stepIdx) => {
      const tStart = window.setTimeout(() => {
        group.forEach((id) => {
          stateMap[id] = "running";
        });
        setAllDebugState({ ...stateMap });
      }, stepIdx * 620);

      const tDone = window.setTimeout(() => {
        group.forEach((id) => {
          stateMap[id] = "passed";
        });
        if (stepIdx === seq.length - 1) {
          currentTpl.debugSkippedIds.forEach((id) => {
            stateMap[id] = "skipped";
          });
          setDebugRunning(false);
          const passedCount = seq.reduce((sum, g) => sum + g.length, 0);
          message.success(`调试运行完成：${passedCount} 个节点通过，${currentTpl.debugSkippedIds.length} 个分支跳过`);
        }
        setAllDebugState({ ...stateMap });
      }, stepIdx * 620 + 460);

      debugTimers.current.push(tStart, tDone);
    });
  }, [clearDebugTimers, currentTpl, setAllDebugState]);

  const handleModeChange = (next: "builder" | "debug") => {
    setMode(next);
    if (next === "debug") {
      runDebugSimulation();
    } else {
      clearDebugTimers();
      setDebugRunning(false);
      setAllDebugState({});
    }
  };

  const handleUndo = useCallback(() => {
    if (past.length === 0) return;
    const prev = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [{ nodes, edges }, ...f]);
    setNodes(prev.nodes);
    setEdges(prev.edges);
  }, [edges, nodes, past, setEdges, setNodes]);

  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p, { nodes, edges }]);
    setNodes(next.nodes);
    setEdges(next.edges);
  }, [edges, future, nodes, setEdges, setNodes]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA"].includes(target.tagName)) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleRedo, handleUndo]);

  const handleAutoLayout = () => {
    pushHistory(nodes, edges);
    setNodes((nds) => autoLayoutNodes(nds, edges));
    window.setTimeout(() => {
      fitView({ padding: 0.16, duration: 240 });
      window.setTimeout(() => setZoomPct(Math.round(getZoom() * 100)), 260);
    }, 30);
    message.success("已按拓扑层级自动排版");
  };

  const handleConnect = useCallback(
    (connection: Connection) => {
      pushHistory(nodes, edges);
      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            type: "smoothstep",
            markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: "#cbd5e1" },
            style: { stroke: "#cbd5e1", strokeWidth: 1.5 },
          },
          eds,
        ),
      );
      setSavedText("刚刚已自动保存");
    },
    [edges, nodes, pushHistory, setEdges],
  );

  const handlePatchNode = useCallback(
    (nodeId: string, patch: Partial<WorkflowNodeData>) => {
      setNodes((nds) => nds.map((n) => (n.id === nodeId ? { ...n, data: { ...n.data, ...patch } } : n)));
      setSavedText("刚刚已自动保存");
    },
    [setNodes],
  );

  const handleAddNode = useCallback(
    (kind: WorkflowNodeKind, sourceId?: string) => {
      pushHistory(nodes, edges);
      const id = `n-${Date.now()}`;
      const src = sourceId ? nodes.find((n) => n.id === sourceId) : undefined;
      const meta: Record<string, { badge: string; title: string }> = {
        action: { badge: "执行动作", title: "新执行动作" },
        validate: { badge: "数据校验", title: "新条件校验" },
        ai: { badge: "AI 任务", title: "新 AI 处理任务" },
      };
      const picked = meta[kind] ?? meta.action;
      const pos = src
        ? { x: src.position.x + 250, y: src.position.y + 10 }
        : { x: 360 + Math.round(Math.random() * 80), y: 240 + Math.round(Math.random() * 80) };

      const newNode: WorkflowNode = {
        id,
        type: "cardNode",
        position: pos,
        selected: true,
        data: { kind, badge: picked.badge, title: picked.title, rules: [] },
      };

      setNodes((nds) => [...nds.map((n) => ({ ...n, selected: false })), newNode]);
      if (src) {
        setEdges((eds) => [
          ...eds,
          {
            id: `e-${src.id}-${id}`,
            source: src.id,
            target: id,
            sourceHandle: "right",
            targetHandle: "left",
            type: "smoothstep",
            markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: "#cbd5e1" },
            style: { stroke: "#cbd5e1", strokeWidth: 1.5 },
          },
        ]);
      }
      setSelectedId(id);
      setSavedText("刚刚已自动保存");
      message.success(`已添加「${picked.title}」`);
    },
    [edges, nodes, pushHistory, setEdges, setNodes],
  );

  const handleDuplicateNode = useCallback(
    (nodeId: string) => {
      const target = nodes.find((n) => n.id === nodeId);
      if (!target) return;
      pushHistory(nodes, edges);
      const id = `n-${Date.now()}`;
      const copy: WorkflowNode = {
        ...target,
        id,
        position: { x: target.position.x + 36, y: target.position.y + 36 },
        selected: true,
        data: { ...target.data, title: `${target.data.title}（副本）` },
      };
      setNodes((nds) => [...nds.map((n) => ({ ...n, selected: false })), copy]);
      setSelectedId(id);
    },
    [edges, nodes, pushHistory, setNodes],
  );

  const handleDeleteNode = useCallback(
    (nodeId: string) => {
      pushHistory(nodes, edges);
      setNodes((nds) => nds.filter((n) => n.id !== nodeId));
      setEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId));
      setSelectedId((cur) => (cur === nodeId ? null : cur));
      message.info("已删除节点");
    },
    [edges, nodes, pushHistory, setEdges, setNodes],
  );

  const hydratedNodes = useMemo(
    () =>
      nodes.map((n) => ({
        ...n,
        data: {
          ...n.data,
          onAddAfter: (id: string) => handleAddNode("action", id),
          onDuplicate: handleDuplicateNode,
          onDelete: handleDeleteNode,
        },
      })),
    [nodes, handleAddNode, handleDuplicateNode, handleDeleteNode],
  );

  const styledEdges = useMemo(
    () =>
      edges.map((e) => {
        const active = selectedId && (e.source === selectedId || e.target === selectedId);
        const debugHit =
          mode === "debug" &&
          nodes.find((n) => n.id === e.source)?.data.debugState === "passed" &&
          ["running", "passed"].includes(nodes.find((n) => n.id === e.target)?.data.debugState ?? "");
        const baseStroke = dark ? "#475569" : "#cbd5e1";
        const stroke = debugHit ? "#16a34a" : active ? "var(--ant-color-primary, #1677ff)" : baseStroke;
        return {
          ...e,
          animated: Boolean(debugHit),
          labelBgStyle: dark
            ? { fill: "#1f242d", fillOpacity: 0.94, stroke: "rgba(255,255,255,0.12)", strokeWidth: 1 }
            : { fill: "#ffffff", fillOpacity: 0.94, stroke: "rgba(15, 23, 42, 0.08)", strokeWidth: 1 },
          labelStyle: { fontSize: 11, fontWeight: 500, fill: dark ? "#cbd5e1" : "#64748b" },
          style: { ...e.style, stroke, strokeWidth: active || debugHit ? 2 : 1.5 },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            width: 14,
            height: 14,
            color: debugHit ? "#16a34a" : active ? "#1677ff" : baseStroke,
          },
        };
      }),
    [dark, edges, mode, nodes, selectedId],
  );

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedId && n.data.kind !== "add") ?? null,
    [nodes, selectedId],
  );

  const handleExportJson = () => {
    const payload = JSON.stringify({ name: workflowName, nodes, edges }, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${workflowName}.json`;
    a.click();
    URL.revokeObjectURL(url);
    message.success("已导出工作流 JSON");
  };

  const handleImportFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result ?? "{}"));
        if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
          message.error("JSON 格式不正确，缺少 nodes 或 edges");
          return;
        }
        pushHistory(nodes, edges);
        if (typeof parsed.name === "string" && parsed.name.trim()) setWorkflowName(parsed.name.trim());
        setNodes(parsed.nodes);
        setEdges(parsed.edges);
        setSelectedId(null);
        window.setTimeout(() => fitView({ padding: 0.16, duration: 240 }), 40);
        message.success("已导入工作流 JSON");
      } catch {
        message.error("解析 JSON 失败");
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className={`wf-page ${dark ? "is-dark" : "is-light"}`}>
      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          handleImportFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <header className="wf-topbar">
        <div className="wf-topbar__left">
          <Button type="text" size="small" icon={<ArrowLeftOutlined />} onClick={() => navigate("/jobs")} aria-label="返回" />
          <Select
            size="small"
            value={tplKey}
            style={{ width: 220 }}
            onChange={(key) => {
              const found = WORKFLOW_TEMPLATES.find((t) => t.key === key);
              if (found) applyTemplate(found);
            }}
            options={WORKFLOW_TEMPLATES.map((t) => ({
              value: t.key,
              label: `${t.category} · ${t.name}`,
            }))}
          />
          {editingName ? (
            <Input
              size="small"
              value={workflowName}
              autoFocus
              style={{ width: 180 }}
              onChange={(e) => setWorkflowName(e.target.value)}
              onBlur={() => setEditingName(false)}
              onPressEnter={() => setEditingName(false)}
            />
          ) : (
            <button type="button" className="wf-topbar__name" onClick={() => setEditingName(true)} title="点击重命名">
              {workflowName}
            </button>
          )}
          <Tag color={published ? "success" : "default"} style={{ margin: 0 }}>
            {published ? "已发布" : "草稿"}
          </Tag>
        </div>

        <div className="wf-topbar__right">
          <span className="wf-topbar__saved">
            <CheckCircleOutlined /> {savedText}
          </span>
          <Avatar.Group size={26} max={{ count: 3 }}>
            <Avatar style={{ backgroundColor: "#1677ff" }}>林</Avatar>
            <Avatar style={{ backgroundColor: "#52c41a" }}>周</Avatar>
            <Avatar style={{ backgroundColor: "#fa8c16" }}>陈</Avatar>
          </Avatar.Group>
          <Button
            onClick={() => {
              setPublished(false);
              setSavedText("草稿已保存");
              message.success("已保存草稿");
            }}
          >
            保存草稿
          </Button>
          <Button
            type="primary"
            icon={<CloudUploadOutlined />}
            onClick={() => {
              setPublished(true);
              setSavedText("已发布线上版本");
              message.success("工作流已发布");
            }}
          >
            发布
          </Button>
          <Dropdown
            trigger={["click"]}
            menu={{
              items: [
                { key: "import", icon: <UploadOutlined />, label: "导入 JSON", onClick: () => importInputRef.current?.click() },
                { key: "export", icon: <DownloadOutlined />, label: "导出 JSON", onClick: handleExportJson },
                { type: "divider" },
                { key: "reset", icon: <ReloadOutlined />, label: "重置当前模板", onClick: () => applyTemplate(currentTpl) },
              ],
            }}
          >
            <Button icon={<EllipsisOutlined />} aria-label="更多操作" />
          </Dropdown>
        </div>
      </header>

      <div className="wf-workspace">
        <div className="wf-canvas-wrap">
          <ReactFlow
            className={dark ? "dark" : "light"}
            nodes={hydratedNodes}
            edges={styledEdges}
            nodeTypes={WORKFLOW_NODE_TYPES}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={handleConnect}
            onNodeClick={(_, n) => {
              if (n.data.kind !== "add") setSelectedId(n.id);
            }}
            onPaneClick={() => setSelectedId(null)}
            onMoveEnd={() => setZoomPct(Math.round(getZoom() * 100))}
            panOnDrag={panMode}
            selectionOnDrag={!panMode}
            fitView
            fitViewOptions={{ padding: 0.16 }}
            minZoom={0.35}
            maxZoom={1.6}
            proOptions={{ hideAttribution: true }}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={18}
              size={1.2}
              bgColor={dark ? "#0f1115" : "#f8fafc"}
              color={dark ? "rgba(148, 163, 184, 0.22)" : "rgba(100, 116, 139, 0.28)"}
            />
            {showMiniMap ? (
              <MiniMap
                pannable
                zoomable
                nodeColor={dark ? "#334155" : "#cbd5e1"}
                maskColor={dark ? "rgba(15, 17, 21, 0.65)" : "rgba(248, 250, 252, 0.65)"}
                style={{
                  borderRadius: 10,
                  border: dark ? "1px solid rgba(255,255,255,0.1)" : "1px solid rgba(15,23,42,0.08)",
                  bottom: 64,
                  right: 12,
                }}
              />
            ) : null}
          </ReactFlow>

          {/* 左上：撤销 / 重做 */}
          <div className="wf-float wf-float--tl">
            <Tooltip title="撤销 (⌘Z)">
              <Button type="text" size="small" icon={<UndoOutlined />} disabled={past.length === 0} onClick={handleUndo} />
            </Tooltip>
            <Tooltip title="重做 (⇧⌘Z)">
              <Button type="text" size="small" icon={<RedoOutlined />} disabled={future.length === 0} onClick={handleRedo} />
            </Tooltip>
          </div>

          {/* 右上：缩放控制 */}
          <div className="wf-float wf-float--tr">
            <Button
              type="text"
              size="small"
              icon={<MinusOutlined />}
              onClick={() => {
                zoomOut({ duration: 150 });
                window.setTimeout(() => setZoomPct(Math.round(getZoom() * 100)), 160);
              }}
            />
            <span className="wf-zoom-label">{zoomPct}%</span>
            <Button
              type="text"
              size="small"
              icon={<PlusOutlined />}
              onClick={() => {
                zoomIn({ duration: 150 });
                window.setTimeout(() => setZoomPct(Math.round(getZoom() * 100)), 160);
              }}
            />
            <Tooltip title="自适应画布">
              <Button
                type="text"
                size="small"
                icon={<AimOutlined />}
                onClick={() => {
                  fitView({ padding: 0.16, duration: 220 });
                  window.setTimeout(() => setZoomPct(Math.round(getZoom() * 100)), 240);
                }}
              />
            </Tooltip>
          </div>

          {/* 底部居中 Dock */}
          <div className="wf-dock">
            <Button
              type={panMode ? "primary" : "text"}
              size="small"
              icon={<DragOutlined />}
              style={{ borderRadius: 999 }}
              onClick={() => setPanMode((v) => !v)}
            >
              {panMode ? "移动" : "框选"}
            </Button>

            <Dropdown
              trigger={["click"]}
              placement="top"
              menu={{
                items: [
                  { key: "action", icon: <SettingOutlined />, label: "添加执行动作节点", onClick: () => handleAddNode("action") },
                  { key: "validate", icon: <SafetyCertificateOutlined />, label: "添加条件校验节点", onClick: () => handleAddNode("validate") },
                  { key: "ai", icon: <RobotOutlined />, label: "添加 AI 任务节点", onClick: () => handleAddNode("ai") },
                ],
              }}
            >
              <Button type="text" size="small" icon={<PlusOutlined />}>
                添加节点
              </Button>
            </Dropdown>

            <Tooltip title="按拓扑层级自动排版">
              <Button type="text" size="small" icon={<ApartmentOutlined />} onClick={handleAutoLayout}>
                自动排版
              </Button>
            </Tooltip>

            <Tooltip title={showMiniMap ? "隐藏小地图" : "显示小地图"}>
              <Button
                type={showMiniMap ? "primary" : "text"}
                ghost={showMiniMap}
                size="small"
                icon={<CompassOutlined />}
                onClick={() => setShowMiniMap((v) => !v)}
              />
            </Tooltip>

            {mode === "debug" ? (
              <Button
                type="text"
                size="small"
                icon={<PlayCircleOutlined />}
                loading={debugRunning}
                onClick={runDebugSimulation}
              >
                重新运行
              </Button>
            ) : null}

            <span className="wf-dock__sep" />

            <Segmented
              size="small"
              value={mode}
              onChange={(v) => handleModeChange(v as "builder" | "debug")}
              options={[
                { value: "builder", label: "编排" },
                {
                  value: "debug",
                  label: (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <BugOutlined /> 调试
                    </span>
                  ),
                },
              ]}
            />
          </div>
        </div>

        {selectedNode ? (
          <WorkflowInspector
            node={selectedNode}
            onClose={() => setSelectedId(null)}
            onPatch={handlePatchNode}
            onAddStep={(srcId) => handleAddNode("action", srcId)}
          />
        ) : null}
      </div>
    </div>
  );
}

export function WorkflowBuilderPage() {
  return (
    <ReactFlowProvider>
      <WorkflowCanvasInner />
    </ReactFlowProvider>
  );
}

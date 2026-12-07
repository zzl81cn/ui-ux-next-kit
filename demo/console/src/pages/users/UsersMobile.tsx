import { ClockCircleOutlined, DownOutlined, PlusOutlined } from "@ant-design/icons";
import { App, Button, Form, Input, Select, Switch, Tag, type FormInstance } from "antd";
import { ActionSheet, PullToRefresh, Selector, Switch as MSwitch } from "antd-mobile";
import dayjs from "dayjs";
import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { MobileDateRange, type OptionalDateRange } from "../../components/MobileDateRange";
import { MobileBottomBar } from "../../components/mobile/MobileBottomBar";
import { MobileFilterSheet, MobileFilterTrigger } from "../../components/mobile/MobileFilterSheet";
import { MobileListLayoutToggle } from "../../components/mobile/MobileListLayoutToggle";
import { MobileSheet } from "../../components/mobile/MobileSheet";
import { useStickyHero } from "../../hooks/useStickyHero";
import { useMobileListLayout } from "../../lib/mobileListLayout";

type RoleId = "viewer" | "operator" | "developer" | "admin";

const ROLES: { id: RoleId; label: string; description: string }[] = [
  { id: "viewer", label: "查看者", description: "只看列表和看板" },
  { id: "operator", label: "运维", description: "能跑任务、看日志" },
  { id: "developer", label: "开发者", description: "能改应用和凭证" },
  { id: "admin", label: "管理员", description: "能改用户、菜单和系统配置" },
];
const ROLE_LABEL = Object.fromEntries(ROLES.map((role) => [role.id, role.label])) as Record<RoleId, string>;

type UserRow = {
  id: string;
  username: string;
  display_name: string;
  email: string;
  role: RoleId;
  is_active: boolean;
  must_change_password?: boolean;
  temp_password_locked?: boolean;
  temp_password_expires_at?: string | null;
  created_at: string;
  updated_at: string;
};

const SELF = "demo";

const INITIAL_ROWS: UserRow[] = [
  { id: "u-01", username: "demo", display_name: "demo", email: "demo@example.com", role: "admin", is_active: true, created_at: "2026-10-12T02:10:00Z", updated_at: "2026-11-20T08:30:00Z" },
  { id: "u-02", username: "ops", display_name: "运维甲", email: "ops@example.com", role: "operator", is_active: true, created_at: "2026-10-15T03:00:00Z", updated_at: "2026-11-18T06:00:00Z" },
  { id: "u-03", username: "dev", display_name: "开发乙", email: "dev@example.com", role: "developer", is_active: true, created_at: "2026-10-20T05:20:00Z", updated_at: "2026-11-22T09:10:00Z" },
  {
    id: "u-04",
    username: "view",
    display_name: "查看丙",
    email: "view@example.com",
    role: "viewer",
    is_active: false,
    created_at: "2026-11-01T01:00:00Z",
    updated_at: "2026-11-23T01:00:00Z",
  },
  {
    id: "u-05",
    username: "newbie",
    display_name: "新人丁",
    email: "newbie@example.com",
    role: "viewer",
    is_active: true,
    must_change_password: true,
    temp_password_expires_at: "2026-11-27T10:00:00Z",
    created_at: "2026-11-26T02:00:00Z",
    updated_at: "2026-11-26T02:00:00Z",
  },
  {
    id: "u-06",
    username: "late",
    display_name: "超时戊",
    email: "late@example.com",
    role: "operator",
    is_active: true,
    must_change_password: true,
    temp_password_locked: true,
    temp_password_expires_at: "2026-11-24T10:00:00Z",
    created_at: "2026-11-23T02:00:00Z",
    updated_at: "2026-11-23T02:00:00Z",
  },
];

type Filters = {
  username: string;
  display_name: string;
  email: string;
  role: string;
  is_active: boolean | undefined;
  created_range: OptionalDateRange;
  updated_range: OptionalDateRange;
};
const EMPTY: Filters = {
  username: "",
  display_name: "",
  email: "",
  role: "",
  is_active: undefined,
  created_range: null,
  updated_range: null,
};

type Mode = "create" | "edit" | "view";
type Session = { mode: Mode; row: UserRow | null };
type FormValues = {
  username: string;
  email: string;
  display_name: string;
  password?: string;
  role: RoleId;
  is_active: boolean;
};

const MODE_TITLE: Record<Mode, string> = { create: "新建用户", edit: "编辑用户", view: "用户详情" };

const USERNAME_RULES = [
  { required: true, whitespace: true, message: "请填写用户名" },
  { min: 2, max: 32, message: "用户名为 2–32 个字符" },
  { pattern: /^[A-Za-z0-9][A-Za-z0-9._-]*$/, message: "只能包含字母、数字、点、下划线和短横线，且以字母或数字开头" },
];

const EMAIL_RULES = [
  { required: true, whitespace: true, message: "请填写电子邮箱" },
  { type: "email" as const, message: "电子邮箱格式不正确" },
  { max: 254, message: "电子邮箱最长 254 个字符" },
];

const DISPLAY_NAME_RULES = [
  { required: true, whitespace: true, message: "请填写显示名" },
  { max: 64, message: "显示名最长 64 个字符" },
];

function passwordRules(required: boolean) {
  return [
    ...(required ? [{ required: true, message: "请填写初始密码" }] : []),
    {
      validator: async (_: unknown, value: string | undefined) => {
        const password = value ?? "";
        if (!password) return;
        if (!password.trim()) throw new Error("密码不能全是空格");
        if (new TextEncoder().encode(password).length > 72) throw new Error("密码最长 72 字节");
      },
    },
  ];
}

const fmtTime = (iso?: string | null) => (iso ? dayjs(iso).format("YYYY-MM-DD HH:mm:ss") : "—");

function formatCardTime(iso?: string) {
  if (!iso) return "—";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "—";
  const now = new Date();
  const sameDay = parsed.toDateString() === now.toDateString();
  const yday = new Date(now);
  yday.setDate(now.getDate() - 1);
  const pad = (n: number) => String(n).padStart(2, "0");
  const hm = `${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`;
  if (sameDay) return hm;
  if (parsed.toDateString() === yday.toDateString()) return `昨天 ${hm}`;
  if (parsed.getFullYear() === now.getFullYear()) return `${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())} ${hm}`;
  return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`;
}

function matches(value: string, query: string) {
  const needle = query.trim().toLowerCase();
  return !needle || value.toLowerCase().includes(needle);
}

function inDayRange(iso: string, range: OptionalDateRange) {
  if (!range) return true;
  const when = dayjs(iso);
  return !when.isBefore(range[0].startOf("day")) && !when.isAfter(range[1].endOf("day"));
}

function draftOf(session: Session): FormValues {
  if (session.mode === "create" || !session.row) {
    return { username: "", email: "", display_name: "", password: "", role: "viewer", is_active: true };
  }
  const { row } = session;
  return { username: row.username, email: row.email, display_name: row.display_name, role: row.role, is_active: row.is_active, password: "" };
}

function filterActiveCount(applied: Filters) {
  let n = 0;
  if (applied.username.trim()) n += 1;
  if (applied.display_name.trim()) n += 1;
  if (applied.email.trim()) n += 1;
  if (applied.role) n += 1;
  if (applied.is_active !== undefined) n += 1;
  if (applied.created_range) n += 1;
  if (applied.updated_range) n += 1;
  return n;
}

/** 用户管理（手机）：灰底 + 大白卡 + 吸顶筛选 + 贴底新建。对齐 lecoo-next-web users 深度适配。 */
export function UsersMobile() {
  const { message, modal } = App.useApp();
  const [rows, setRows] = useState<UserRow[]>(INITIAL_ROWS);
  const [draft, setDraft] = useState<Filters>(EMPTY);
  const [applied, setApplied] = useState<Filters>(EMPTY);
  const [filterOpen, setFilterOpen] = useState(false);
  const [actionUser, setActionUser] = useState<UserRow | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [saving, setSaving] = useState(false);
  const shown = useRef<Session | null>(null);
  const [form] = Form.useForm<FormValues>();
  const listHeadStickyRef = useRef<HTMLDivElement>(null);
  const listHeadCardRef = useRef<HTMLDivElement>(null);
  const { layout, setLayout } = useMobileListLayout();

  if (session) shown.current = session;
  const view = session ?? shown.current;

  useStickyHero(listHeadStickyRef, listHeadCardRef, { minWidth: 0, collapsedHeight: 52, enabled: true });

  const filtered = useMemo(
    () =>
      rows.filter((row) => {
        if (!matches(row.username, applied.username)) return false;
        if (!matches(row.display_name, applied.display_name)) return false;
        if (!matches(row.email, applied.email)) return false;
        if (applied.role && row.role !== applied.role) return false;
        if (applied.is_active !== undefined && row.is_active !== applied.is_active) return false;
        if (!inDayRange(row.created_at, applied.created_range)) return false;
        if (!inDayRange(row.updated_at, applied.updated_range)) return false;
        return true;
      }),
    [rows, applied],
  );

  const open = (mode: Mode, row?: UserRow) => setSession({ mode, row: row ?? null });
  const close = () => setSession(null);

  const toggleActive = (row: UserRow, active: boolean) => {
    setRows((current) => current.map((item) => (item.id === row.id ? { ...item, is_active: active } : item)));
    message.success(active ? "已启用" : "已禁用");
  };

  const confirmDelete = (row: UserRow) => {
    modal.confirm({
      title: "删除用户",
      content: `删除「${row.display_name}（${row.username}）」？删除后该账号无法再登录。`,
      okText: "删除",
      cancelText: "取消",
      okButtonProps: { danger: true },
      onOk: () => {
        setRows((current) => current.filter((item) => item.id !== row.id));
        setSession((current) => (current?.row?.id === row.id ? null : current));
        message.success("已删除");
      },
    });
  };

  const submit = async () => {
    if (!session || session.mode === "view") return;
    let values: FormValues;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }
    setSaving(true);
    await new Promise((resolve) => window.setTimeout(resolve, 300));
    const now = new Date().toISOString();
    const hasPassword = Boolean(values.password?.trim());
    const tempExpires = new Date(Date.now() + 8 * 3600_000).toISOString();
    if (session.mode === "create") {
      if (rows.some((item) => item.username.toLowerCase() === values.username.trim().toLowerCase())) {
        setSaving(false);
        form.setFields([{ name: "username", errors: ["用户名已存在"] }]);
        return;
      }
      setRows((current) => [
        {
          id: `u-${Date.now()}`,
          username: values.username.trim(),
          display_name: values.display_name.trim(),
          email: values.email.trim(),
          role: values.role,
          is_active: true,
          must_change_password: true,
          temp_password_expires_at: tempExpires,
          created_at: now,
          updated_at: now,
        },
        ...current,
      ]);
      message.success("用户已创建");
    } else if (session.row) {
      const id = session.row.id;
      setRows((current) =>
        current.map((item) =>
          item.id === id
            ? {
                ...item,
                display_name: values.display_name.trim(),
                email: values.email.trim(),
                role: values.role,
                is_active: values.is_active,
                ...(hasPassword ? { must_change_password: true, temp_password_locked: false, temp_password_expires_at: tempExpires } : null),
                updated_at: now,
              }
            : item,
        ),
      );
      message.success("已保存");
    }
    setSaving(false);
    close();
  };

  const onMobileSearch = () => {
    setApplied(draft);
    setFilterOpen(false);
  };

  const onMobileReset = () => {
    setDraft(EMPTY);
    setApplied(EMPTY);
    setFilterOpen(false);
  };

  const mode = view?.mode;
  const filtering = filterActiveCount(applied) > 0;

  return (
    <div className="m-list-screen m-list-screen--create">
      <div className="m-list-head-sticky" ref={listHeadStickyRef}>
        <div className="m-list-head" ref={listHeadCardRef}>
          <div className="m-list-title">
            <strong>用户管理</strong>
            <span>共 {filtered.length} 人</span>
          </div>
          <div className="m-list-head-action">
            <MobileListLayoutToggle value={layout} onChange={setLayout} />
            <MobileFilterTrigger activeCount={filterActiveCount(applied)} onClick={() => setFilterOpen(true)} />
          </div>
        </div>
      </div>

      <PullToRefresh
        onRefresh={async () => {
          setApplied((prev) => ({ ...prev }));
        }}
      >
        {filtered.length === 0 ? (
          <div className="m-list-empty">
            {filtering ? "没有符合条件的用户。清空筛选或换条件再试。" : "还没有控制台用户。点「新建用户」添加账号。"}
          </div>
        ) : (
          <div className={`m-list-cards${layout === "list" ? " is-layout-list" : ""}`}>
            {filtered.map((row) => {
              const self = row.username === SELF;
              const name = row.display_name || row.username;
              const openActions = () => setActionUser(row);
              const onKey = (e: KeyboardEvent) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  openActions();
                }
              };
              const switchNode = (
                <span
                  className="m-user-switch"
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                >
                  <MSwitch
                    checked={row.is_active}
                    disabled={self}
                    onChange={(checked) => toggleActive(row, checked)}
                  />
                </span>
              );

              if (layout === "list") {
                const sub = [ROLE_LABEL[row.role], self ? "我" : null, row.email || null]
                  .filter(Boolean)
                  .join(" · ");
                return (
                  <article
                    key={row.id}
                    className={`m-list-row${!row.is_active ? " is-offline" : ""}`}
                    role="button"
                    tabIndex={0}
                    onClick={openActions}
                    onKeyDown={onKey}
                  >
                    <span className="m-list-row__avatar" aria-hidden>
                      {String(name).trim().slice(0, 1)}
                    </span>
                    <div className="m-list-row__main">
                      <div className="m-list-row__title">{name}</div>
                      <div className="m-list-row__sub">{sub || "—"}</div>
                    </div>
                    <div className="m-list-row__trail">{switchNode}</div>
                  </article>
                );
              }

              return (
                <article
                  key={row.id}
                  className={`m-list-card m-user-card${!row.is_active ? " is-offline" : ""}`}
                  role="button"
                  tabIndex={0}
                  onClick={openActions}
                  onKeyDown={onKey}
                >
                  <div className="m-list-card-head">
                    <div className="m-list-who">
                      <span className="m-list-avatar m-list-avatar--lg" aria-hidden>
                        {String(name).trim().slice(0, 1)}
                      </span>
                      <span className="m-list-who-text">
                        <span className="m-list-who-name">{name}</span>
                        <span className="m-list-who-meta">
                          {ROLE_LABEL[row.role]}
                          {self ? " · 我" : ""}
                        </span>
                      </span>
                    </div>
                    {switchNode}
                  </div>

                  <div className="m-list-card-body">
                    <p className="m-user-email">{row.email || "—"}</p>
                    <div className="m-list-tags">
                      <Tag>{ROLE_LABEL[row.role]}</Tag>
                      {row.temp_password_locked ? <Tag color="red">已锁定</Tag> : null}
                      {!row.temp_password_locked && row.must_change_password ? <Tag color="orange">待改密</Tag> : null}
                      {!row.is_active ? <Tag color="default">已停用</Tag> : null}
                    </div>
                    <div className="m-list-time-row">
                      <span>
                        <ClockCircleOutlined /> 创建 {formatCardTime(row.created_at)}
                      </span>
                      <span>
                        <ClockCircleOutlined /> 修改 {formatCardTime(row.updated_at)}
                      </span>
                    </div>
                  </div>

                  <div className="m-list-card-foot m-list-card-foot--muted">
                    更多操作
                    <DownOutlined style={{ fontSize: 11 }} />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </PullToRefresh>

      <MobileFilterSheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        hint="按用户名、显示名、邮箱、角色、状态、创建/修改时间查询"
        onReset={onMobileReset}
        onSearch={onMobileSearch}
      >
        <div className="m-filter-field">
          <div className="m-filter-label">用户名</div>
          <Input
            allowClear
            placeholder="模糊匹配"
            value={draft.username}
            onChange={(e) => setDraft((d) => ({ ...d, username: e.target.value }))}
            onPressEnter={onMobileSearch}
          />
        </div>
        <div className="m-filter-field">
          <div className="m-filter-label">显示名</div>
          <Input
            allowClear
            placeholder="模糊匹配"
            value={draft.display_name}
            onChange={(e) => setDraft((d) => ({ ...d, display_name: e.target.value }))}
            onPressEnter={onMobileSearch}
          />
        </div>
        <div className="m-filter-field">
          <div className="m-filter-label">电子邮箱</div>
          <Input
            allowClear
            placeholder="模糊匹配"
            value={draft.email}
            onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))}
            onPressEnter={onMobileSearch}
          />
        </div>
        <div className="m-filter-field">
          <div className="m-filter-label">角色</div>
          <Selector
            className="m-list-selector"
            options={[{ label: "全部", value: "" }, ...ROLES.map((r) => ({ label: r.label, value: r.id }))]}
            value={[draft.role]}
            onChange={(arr) => setDraft((d) => ({ ...d, role: String(arr[0] ?? "") }))}
          />
        </div>
        <div className="m-filter-field">
          <div className="m-filter-label">状态</div>
          <Selector
            className="m-list-selector"
            options={[
              { label: "全部", value: "" },
              { label: "启用", value: "1" },
              { label: "禁用", value: "0" },
            ]}
            value={[draft.is_active === undefined ? "" : draft.is_active ? "1" : "0"]}
            onChange={(arr) => {
              const next = arr[0];
              setDraft((d) => ({
                ...d,
                is_active: next === undefined || next === "" ? undefined : next === "1",
              }));
            }}
          />
        </div>
        <MobileDateRange
          label="创建时间"
          value={draft.created_range}
          onChange={(created_range) => setDraft((d) => ({ ...d, created_range }))}
        />
        <MobileDateRange
          label="修改时间"
          value={draft.updated_range}
          onChange={(updated_range) => setDraft((d) => ({ ...d, updated_range }))}
        />
      </MobileFilterSheet>

      <ActionSheet
        visible={actionUser != null}
        cancelText="取消"
        onClose={() => setActionUser(null)}
        actions={[
          { text: "查看", key: "view" },
          { text: "编辑", key: "edit" },
          {
            text: "删除",
            key: "delete",
            danger: true,
            disabled: actionUser?.username === SELF,
          },
        ]}
        onAction={(action) => {
          const row = actionUser;
          setActionUser(null);
          if (!row) return;
          if (action.key === "view") open("view", row);
          if (action.key === "edit") open("edit", row);
          if (action.key === "delete") confirmDelete(row);
        }}
      />

      <MobileBottomBar>
        <Button type="primary" size="large" block icon={<PlusOutlined />} onClick={() => open("create")}>
          新建用户
        </Button>
      </MobileBottomBar>

      <MobileSheet
        open={session !== null}
        title={mode ? MODE_TITLE[mode] : "用户"}
        onClose={close}
        height="min(88dvh, 720px)"
        footer={
          mode === "view" ? (
            <>
              <Button onClick={close}>关闭</Button>
              <Button type="primary" onClick={() => view?.row && open("edit", view.row)}>
                编辑
              </Button>
            </>
          ) : (
            <>
              <Button onClick={close}>取消</Button>
              <Button type="primary" loading={saving} onClick={() => void submit()}>
                {mode === "create" ? "创建" : "保存"}
              </Button>
            </>
          )
        }
      >
        {view ? <UserAccountForm key={`${view.mode}-${view.row?.id ?? "new"}`} form={form} session={view} /> : null}
      </MobileSheet>
    </div>
  );
}

function UserAccountForm({ form, session }: { form: FormInstance<FormValues>; session: Session }) {
  const { mode, row } = session;
  const readOnly = mode === "view";
  useLayoutEffect(() => {
    form.resetFields();
    form.setFieldsValue(draftOf(session));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form]);
  return (
    <Form form={form} layout="vertical" disabled={readOnly} initialValues={draftOf(session)}>
      <Form.Item name="username" label="用户名" rules={mode === "create" ? USERNAME_RULES : undefined}>
        <Input autoComplete="off" disabled={mode !== "create"} placeholder="字母或数字开头，2–32 位" />
      </Form.Item>
      <Form.Item name="email" label="电子邮箱" rules={readOnly ? undefined : EMAIL_RULES}>
        <Input autoComplete="email" placeholder="name@example.com" maxLength={254} />
      </Form.Item>
      <Form.Item name="display_name" label="显示名" rules={readOnly ? undefined : DISPLAY_NAME_RULES}>
        <Input maxLength={64} />
      </Form.Item>
      <Form.Item name="role" label="角色" rules={readOnly ? undefined : [{ required: true, message: "请选择角色" }]}>
        <Select options={ROLES.map((role) => ({ value: role.id, label: `${role.label} — ${role.description}` }))} />
      </Form.Item>
      {mode !== "create" ? (
        <Form.Item name="is_active" label="启用" valuePropName="checked">
          <Switch />
        </Form.Item>
      ) : null}
      {mode === "create" ? (
        <Form.Item
          name="password"
          label="初始密码"
          extra="临时密码，可设简单密码。用户须在「登录安全」设定的时限内（默认 8 小时）登录并改密，超时账号锁定，需管理员再次重置"
          rules={passwordRules(true)}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
      ) : null}
      {mode === "edit" ? (
        <Form.Item
          name="password"
          label="重置密码（留空不改）"
          extra="可设简单密码。重置后用户须在时限内（默认 8 小时）登录并改密，超时账号锁定，需再次重置"
          rules={passwordRules(false)}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
      ) : null}
      {mode === "view" && row ? (
        <>
          <Form.Item label="创建时间">
            <Input value={fmtTime(row.created_at)} />
          </Form.Item>
          <Form.Item label="修改时间">
            <Input value={fmtTime(row.updated_at)} />
          </Form.Item>
        </>
      ) : null}
    </Form>
  );
}

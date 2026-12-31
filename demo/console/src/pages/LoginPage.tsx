import { Button, Form, Input, Space, Tag, Typography, message, type InputRef } from "antd";
import { CheckCircleFilled, LoadingOutlined } from "@ant-design/icons";
import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import feishuMark from "../assets/feishu-logo.svg";
import { PRODUCT_LOGO, PRODUCT_LOGO_INK, PRODUCT_NAME } from "../brand";
import { BootSplash } from "../components/BootSplash";
import { loadCaptchaSettings } from "../lib/consolePrefs";
import { prefersReducedMotion } from "../lib/motion";
import { DEFAULT_LOGIN_HERO_KICKER, loginHeroLines, loginHeroMark, useSiteBrand } from "../lib/siteBrand";
import { issueCaptcha, login } from "../mock/data";
import { hasSession, saveSession } from "../lib/session";

/** 演示里不发明公钥。提交体只放密文，内存校验不读明文密码。 */
function seal(value: string) {
  return btoa(unescape(encodeURIComponent(value)));
}

/** 登录成功后的分步补间时长（与 styles.css 各动画时长配套）：
 *  0ms 登录框内元素集体退场（右侧 Logo+标题+表单 0.1s 退干净，左侧 hero 0.18s 退完）
 *  → 140ms check-circle 结果卡进场（右侧退干净后，约 0.6s 播完）→ 停留 2.6s → 整壳淡出（0.3s）→ 跳转 */
const LOGIN_SUCCESS_HOLD_MS = 2600;

/** 结果卡进场时机：右侧批 0.1s 完全退干净后再进场，避免与表单淡出重叠产生残影 */
const LOGIN_REVERSE_OUT_MS = 140;

/** 整壳退场时长：结果卡停留结束后外壳淡出，淡完再跳转 */
const LOGIN_LEAVE_MS = 300;

/** 补间动画期间冻结按钮上的 loading 图标：成功后不再走 submitting，避免图标被重置 */
function LoginButton({ loading }: { loading: boolean }) {
  const [frozen, setFrozen] = useState(false);
  const prev = useRef(false);
  useEffect(() => {
    if (prev.current && !loading) {
      setFrozen(true);
      return;
    }
    prev.current = loading;
    if (loading) setFrozen(false);
  }, [loading]);
  return (
    <Button type="primary" htmlType="submit" size="large" block loading={loading || frozen}>
      登录
    </Button>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form] = Form.useForm<{ username: string; password: string; captcha_code: string }>();
  const [captcha, setCaptcha] = useState<{ captcha_id: string; image: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  /** 登录成功的分步补间态：hero → " → " → 表单退场 → 结果卡进场 */
  const [loginSucceeded, setLoginSucceeded] = useState(false);
  const [loginHeroOut, setLoginHeroOut] = useState(false);
  const [loginFormOut, setLoginFormOut] = useState(false);
  /** 结果卡进场态：逆序退场播完后挂上，check-circle 结果卡出现并停留 */
  const [loginSuccess, setLoginSuccess] = useState(false);
  /** 整壳退场态：结果卡停留结束后外壳淡出，淡完再跳转 */
  const [loginLeaving, setLoginLeaving] = useState(false);
  const successTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const successTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  /** 已有会话时先 splash 再跳转，避免登录卡闪一下 */
  const [gate, setGate] = useState<"checking" | "login" | "in">(hasSession() ? "checking" : "login");
  /** 极光画布延后挂载：先让登录卡可点，再在空闲时挂特效，避免移动端开页假死 */
  const [fxReady, setFxReady] = useState(false);
  const captchaInputRef = useRef<InputRef>(null);
  /** 光晕坐标写在外壳上，窄屏单卡靠继承拿到同一对坐标 */
  const shellRef = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const glowTarget = useRef({ x: 0, y: 0 });
  const glowShown = useRef({ x: 0, y: 0 });
  const glowArmed = useRef(false);
  const brand = useSiteBrand();
  const heroMarkSrc = loginHeroMark(brand);
  /** 反白标解码完才挂 img：地址没回来、加载中、失败都留空，不先闪导航 Logo */
  const [heroMarkReady, setHeroMarkReady] = useState("");
  const heroMarkShown = heroMarkSrc && heroMarkReady === heroMarkSrc ? heroMarkSrc : "";
  const captchaOn = loadCaptchaSettings().enabled;
  const redirect = params.get("redirect") || "/stats";

  useEffect(() => {
    if (!heroMarkSrc) return;
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (!cancelled) setHeroMarkReady(heroMarkSrc);
    };
    img.onerror = () => {
      if (!cancelled) setHeroMarkReady("");
    };
    img.src = heroMarkSrc;
    return () => {
      cancelled = true;
    };
  }, [heroMarkSrc]);

  const reloadCaptcha = useCallback(() => {
    if (!loadCaptchaSettings().enabled) {
      setCaptcha(null);
      return null;
    }
    const next = issueCaptcha();
    setCaptcha(next);
    form.setFieldValue("captcha_code", "");
    return next;
  }, [form]);

  useEffect(() => {
    if (gate !== "checking") return;
    let cancelled = false;
    const paint = new Promise<void>((resolve) => {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => resolve());
      });
    });
    const floor = new Promise<void>((resolve) => {
      window.setTimeout(resolve, 280);
    });
    void Promise.all([paint, floor]).then(() => {
      if (cancelled) return;
      setGate(hasSession() ? "in" : "login");
    });
    return () => {
      cancelled = true;
    };
  }, [gate]);

  useEffect(() => {
    if (gate !== "login") return;
    reloadCaptcha();
    if (loadCaptchaSettings().enabled) captchaInputRef.current?.focus();
  }, [gate, reloadCaptcha]);

  useEffect(() => {
    if (gate !== "login") return;
    let cancelled = false;
    let idleId: number | undefined;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let raf2 = 0;
    const arm = () => {
      if (!cancelled) setFxReady(true);
    };
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        if (typeof window.requestIdleCallback === "function") {
          idleId = window.requestIdleCallback(arm, { timeout: 280 });
        } else {
          timeoutId = window.setTimeout(arm, 48);
        }
      });
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      if (idleId != null && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
      }
      if (timeoutId != null) window.clearTimeout(timeoutId);
    };
  }, [gate]);

  useEffect(
    () => () => {
      window.cancelAnimationFrame(frame.current);
      frame.current = 0;
      if (successTimer.current != null) {
        window.clearTimeout(successTimer.current);
        successTimer.current = null;
      }
      for (const id of successTimers.current) window.clearTimeout(id);
      successTimers.current = [];
    },
    [],
  );

  /** 指针光晕：目标点跟鼠标，显示点每帧向目标插值（阻尼约 0.16），只写 CSS 变量，不 setState */
  function paintGlow() {
    frame.current = 0;
    const shell = shellRef.current;
    if (!shell) return;
    const shown = glowShown.current;
    const target = glowTarget.current;
    shown.x += (target.x - shown.x) * 0.16;
    shown.y += (target.y - shown.y) * 0.16;
    shell.style.setProperty("--mouse-x", `${shown.x.toFixed(1)}px`);
    shell.style.setProperty("--mouse-y", `${shown.y.toFixed(1)}px`);
    const dx = target.x - shown.x;
    const dy = target.y - shown.y;
    if (glowArmed.current && dx * dx + dy * dy > 0.25) {
      frame.current = window.requestAnimationFrame(paintGlow);
    }
  }

  function trackPointer(event: MouseEvent<HTMLDivElement>) {
    const shell = shellRef.current;
    if (!shell) return;
    const box = shell.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    glowTarget.current = { x, y };
    if (!glowArmed.current) {
      glowArmed.current = true;
      glowShown.current = { x, y };
      shell.style.setProperty("--mouse-x", `${x.toFixed(1)}px`);
      shell.style.setProperty("--mouse-y", `${y.toFixed(1)}px`);
      return;
    }
    if (!frame.current) frame.current = window.requestAnimationFrame(paintGlow);
  }

  function leavePointer() {
    glowArmed.current = false;
    window.cancelAnimationFrame(frame.current);
    frame.current = 0;
  }

  if (gate === "checking") {
    return <BootSplash hint="校验登录状态…" />;
  }

  if (gate === "in") {
    return <Navigate to={redirect.startsWith("/") ? redirect : "/stats"} replace />;
  }

  async function onFinish(values: { username: string; password: string; captcha_code?: string }) {
    if (loadCaptchaSettings().enabled && !captcha?.captcha_id) {
      message.error("请刷新验证码");
      reloadCaptcha();
      captchaInputRef.current?.focus();
      return;
    }
    setSubmitting(true);
    try {
      const result = login({
        username: seal(values.username),
        password: seal(values.password),
        captchaId: captcha?.captcha_id ?? "",
        captchaCode: values.captcha_code ?? "",
      });
      if (!result.ok) {
        message.error(result.message || "登录失败");
        reloadCaptcha();
        captchaInputRef.current?.focus();
        return;
      }
      saveSession();
      // 逆序退场：登录框内元素按进场逆序退场（表单 → Logo+标题 → hero 各元素），退完再 check-circle 进场，停留后整壳淡出跳转。
      // 减弱动效时不播动画，直接跳转。
      if (prefersReducedMotion()) {
        navigate(redirect.startsWith("/") ? redirect : "/stats", { replace: true });
        return;
      }
      setLoginSucceeded(true);
      // 逆序退场：hero 与表单同时挂 is-out，各自按 CSS 错峰逆序退场；退完后结果卡进场
      successTimers.current.push(
        window.setTimeout(() => setLoginHeroOut(true), 0),
        window.setTimeout(() => setLoginFormOut(true), 0),
        // 逆序退场播完，结果卡进场并停留
        window.setTimeout(() => setLoginSuccess(true), LOGIN_REVERSE_OUT_MS),
      );
      successTimer.current = window.setTimeout(() => {
        successTimer.current = null;
        // 整壳退场：淡出后再跳转，避免成功态硬切到目标页
        setLoginLeaving(true);
        successTimer.current = window.setTimeout(() => {
          successTimer.current = null;
          navigate(redirect.startsWith("/") ? redirect : "/stats", { replace: true });
        }, LOGIN_LEAVE_MS);
      }, LOGIN_REVERSE_OUT_MS + LOGIN_SUCCESS_HOLD_MS);
    } finally {
      setSubmitting(false);
    }
  }

  // 试用墨底白栅：默认导航标或未配置时用 ink；自传 Logo 仍跟品牌配置
  const loginLogo =
    brand.logo_url && brand.logo_url !== PRODUCT_LOGO ? brand.logo_url : PRODUCT_LOGO_INK;

  return (
    <div className={fxReady ? "console-login is-fx-ready" : "console-login"}>
      {fxReady ? (
        <div className="console-login__canvas" aria-hidden="true">
          {/* 三团大晕：位置固定，青 / 紫 / 蓝三色在三个位置上轮转互换 */}
          <span className="console-login__wash console-login__wash--bl">
            <i className="console-login__tone console-login__tone--teal" />
            <i className="console-login__tone console-login__tone--violet" />
            <i className="console-login__tone console-login__tone--blue" />
          </span>
          <span className="console-login__wash console-login__wash--right">
            <i className="console-login__tone console-login__tone--teal" />
            <i className="console-login__tone console-login__tone--violet" />
            <i className="console-login__tone console-login__tone--blue" />
          </span>
          <span className="console-login__wash console-login__wash--top">
            <i className="console-login__tone console-login__tone--teal" />
            <i className="console-login__tone console-login__tone--violet" />
            <i className="console-login__tone console-login__tone--blue" />
          </span>
          <span className="console-login__orb console-login__orb--a" />
          <span className="console-login__orb console-login__orb--b" />
        </div>
      ) : null}
      <div
        className={
          loginSucceeded
            ? `console-login-shell${loginLeaving ? " is-success is-leaving" : ""}`
            : "console-login-shell"
        }
        ref={shellRef}
        onMouseMove={trackPointer}
        onMouseLeave={leavePointer}
      >
        <aside className={loginHeroOut ? "console-login-hero is-out" : "console-login-hero"} aria-hidden="true">
          <span className="console-login-hero__drift" />
          {heroMarkShown ? <img className="console-login-hero__mark" src={heroMarkShown} alt="" draggable={false} /> : null}
          <div className="console-login-hero__copy">
            <p className="console-login-hero__kicker">{brand.login_hero_kicker || DEFAULT_LOGIN_HERO_KICKER}</p>
            <p className="console-login-hero__headline">
              {loginHeroLines(brand).map((line, index) => (
                <span key={`${index}-${line}`}>{line}</span>
              ))}
            </p>
          </div>
        </aside>
        <div className={`console-login-card${loginFormOut ? " is-out" : ""}${loginSuccess ? " is-success" : ""}`}>
          <img
            src={loginLogo}
            alt={brand.site_name || PRODUCT_NAME}
            style={{ height: 40, width: "auto", display: "block", borderRadius: 8 }}
          />
          <Typography.Title level={3} className="console-login-title">
            <span className="console-login-title__text">{brand.site_name || PRODUCT_NAME}</span>
            {brand.site_tag ? <span className="console-brand-tag">{brand.site_tag}</span> : null}
          </Typography.Title>
          <Form
            form={form}
            className="console-login-form"
            layout="vertical"
            requiredMark={false}
            initialValues={{ username: "demo", password: "demo" }}
            onFinish={onFinish}
          >
            <Form.Item name="username" label="账号" rules={[{ required: true, message: "请输入账号" }]}>
              <Input size="large" autoComplete="username" />
            </Form.Item>
            <Form.Item name="password" label="密码" rules={[{ required: true, message: "请输入密码" }]}>
              <Input.Password size="large" autoComplete="current-password" />
            </Form.Item>
            {captchaOn ? (
              <Form.Item label="验证码" required>
                <Space.Compact style={{ width: "100%" }}>
                  <Form.Item name="captcha_code" noStyle rules={[{ required: true, message: "请输入验证码" }]}>
                    <Input ref={captchaInputRef} size="large" autoComplete="off" maxLength={6} />
                  </Form.Item>
                  <button
                    type="button"
                    className="console-login-captcha"
                    onClick={() => {
                      reloadCaptcha();
                      captchaInputRef.current?.focus();
                    }}
                  >
                    {captcha?.image ? <img src={captcha.image} alt="验证码，点击刷新" /> : <span>刷新</span>}
                  </button>
                </Space.Compact>
              </Form.Item>
            ) : null}
            <LoginButton loading={submitting} />
            {/* 未接通前禁用；接通后改回可点并整页跳转 */}
            <Button className="console-login-feishu" disabled>
              <img src={feishuMark} alt="" width={18} height={18} />
              飞书登录
            </Button>
          </Form>
        </div>
        {/* 登录成功的补间终态：与「执行详情」抽屉顶部结果区同一套 check-circle 结果卡，
            图标 → 标题 → 副标题 → 标签按抽屉的错峰顺序进场。
            挂在 shell 下、盖住整个外壳（原 hero + 表单的位置），而不是只在表单卡里 */}
        {loginSuccess ? (
          <div className="console-login-success" role="status">
            <span className="console-login-success__icon">
              <CheckCircleFilled />
            </span>
            <div className="console-login-success__title">登录成功</div>
            <div className="console-login-success__sub">
              正在进入 {brand.site_name || PRODUCT_NAME}，即将跳转…
            </div>
            <div className="console-login-success__tags">
              <Tag color="success">成功</Tag>
              <Tag icon={<LoadingOutlined />}>进入工作台</Tag>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

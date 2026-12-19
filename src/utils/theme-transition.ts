const DURATION = 900;
const SNAPPY_DURATION = 250;

type AnimStyle = "fade" | "circle" | "none";

function getStyle(): AnimStyle {
  const style = document.documentElement.dataset.themeAnimStyle;
  return style === "fade" || style === "circle" || style === "none"
    ? style
    : "fade";
}

function keyframes(style: "fade" | "circle", x: number, y: number): string {
  if (style === "fade") {
    return `
@keyframes theme-fade-out { to { opacity: 0 } }
@keyframes theme-fade-in { from { opacity: 0 } }
`;
  }
  const r = Math.ceil(
    Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    ) * 1.25,
  );
  return `
@keyframes theme-circle-in {
  from { clip-path: circle(0 at ${x}px ${y}px); }
  to   { clip-path: circle(${r}px at ${x}px ${y}px); }
}
`;
}

let currentVT: ViewTransition | null = null;

export function runThemeTransition(
  apply: () => void,
  origin?: { x: number; y: number },
): void {
  const style = getStyle();
  if (
    style === "none" ||
    typeof document.startViewTransition !== "function" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    apply();
    return;
  }

  const root = document.documentElement;
  const animClass = `theme-anim-${style}`;
  root.classList.add(animClass);
  root.style.setProperty(
    "--theme-anim-duration",
    `${root.dataset.speed === "snappy" ? SNAPPY_DURATION : DURATION}ms`,
  );

  let found = document.getElementById(
    "theme-anim-keyframes",
  ) as HTMLStyleElement | null;
  if (!found) {
    found = document.createElement("style");
    found.id = "theme-anim-keyframes";
    document.head.appendChild(found);
  }
  const styleEl = found;
  styleEl.textContent = keyframes(
    style,
    Math.round(origin?.x ?? window.innerWidth - 32),
    Math.round(origin?.y ?? 32),
  );

  // WebIDL 方法必须以 document 作为 this 调用（裸调用抛 Illegal invocation）
  const vt = document.startViewTransition(() => apply());
  currentVT = vt;
  // finished 在过渡被跳过时会 reject，必须双回调兜底（单用 finally 只转发 rejection，
  // 会漏成 unhandled rejection）；连点时旧 VT 的收尾不得清掉新 VT 的 class 与变量
  const finish = () => {
    if (currentVT !== vt) return;
    currentVT = null;
    root.classList.remove(animClass);
    root.style.removeProperty("--theme-anim-duration");
    styleEl.textContent = "";
  };
  vt.finished.then(finish, finish);
}

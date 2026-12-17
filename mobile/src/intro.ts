import { FLOWER, WORD } from "./intro-art";
import { hideSplash } from "./native";

/*
 * The opening of the app: a snowflake falls to the middle of the screen, turns round its axis and
 * becomes the logo; the logo moves to the left and draws the name out from behind itself; then all
 * of it flies up and the first screen rises from below. It lives outside React, so it starts at
 * once while the session is being checked underneath, and waits with the name on if that takes long.
 */

/** Milliseconds from the start. */
const FALL = 1250;
const TURN = { at: 1150, for: 1000 };
/** The part of the turn after which the snowflake, then seen edge-on, is the logo. */
const CHANGE = 0.45;
const NAME = { at: 2120, for: 680 };
const LEAVE = { at: 3150, for: 820 };

/** Sizes in units of --u: about a pixel, smaller on a narrow phone and larger on a tablet. */
const BIG = 112;
const MARK = 60;
const GAP = 10;
const WORD_WIDTH = 168;
const BADGE = 54;

const arm = `<path d="M0 0V-45M0-17l-8-7M0-17l8-7M0-28l-10-8.5M0-28l10-8.5M0-39l-5-4.5M0-39l5-4.5"/>`;
const snowflake = `<svg viewBox="-50 -50 100 100" aria-hidden="true">
  <defs><linearGradient id="intro-ice" gradientUnits="userSpaceOnUse" x1="-40" y1="-40" x2="40" y2="40"><stop stop-color="#a9d2ee"/><stop offset="1" stop-color="#5f9fce"/></linearGradient></defs>
  <g fill="none" stroke="url(#intro-ice)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
    ${[0, 60, 120, 180, 240, 300].map((turn) => `<g transform="rotate(${turn})">${arm}</g>`).join("")}
    <path d="M0-10 8.66-5V5L0 10-8.66 5V-5Z"/>
  </g>
</svg>`;

const css = `
#intro{--u:clamp(.82px,calc(100vw / 342),1.5px);position:fixed;inset:0;z-index:1000;overflow:hidden;background:#fffdfb;contain:strict;will-change:transform}
#intro div{position:absolute;box-sizing:border-box}
#intro svg{display:block;width:100%;height:100%;overflow:visible}
#intro .i-centre{left:50%;top:50%;width:0;height:0}
#intro .i-scene{perspective:900px;width:0;height:0}
#intro .i-turn{width:0;height:0;transform-style:preserve-3d}
#intro .i-face{width:calc(${BIG} * var(--u));height:calc(${BIG} * var(--u));left:calc(${-BIG / 2} * var(--u));top:calc(${-BIG / 2} * var(--u))}
#intro .i-logo{transform:rotateY(180deg)}
#intro .i-name{display:flex;align-items:center;gap:calc(8 * var(--u));height:calc(30 * var(--u));top:calc(-15 * var(--u));white-space:nowrap}
#intro .i-word{flex:none;width:calc(${WORD_WIDTH} * var(--u));height:calc(19 * var(--u))}
#intro .i-badge{flex:none;border-radius:calc(7 * var(--u));background:#1c1614;color:#fff;padding:0 calc(8 * var(--u));font:700 calc(14 * var(--u))/calc(24 * var(--u)) "Manrope Variable",sans-serif;letter-spacing:.02em}
#intro .i-dot{border-radius:50%}
html.intro-on{overflow:hidden}
html.intro-on #root{position:fixed;inset:0;overflow:hidden;transform:translateY(100%);will-change:transform}
`;

let appReady: () => void = () => undefined;
const ready = new Promise<void>((resolve) => (appReady = resolve));
let finish: () => void = () => undefined;

/** Settles when the opening is over and the first screen is in its place. */
export const introOver = new Promise<void>((resolve) => (finish = resolve));

/** The first screen is there and may be shown. */
export const introMayEnd = () => appReady();

export function startIntro() {
  const page = document.documentElement;
  const style = document.createElement("style");
  style.textContent = css;
  const intro = document.createElement("div");
  intro.id = "intro";
  intro.setAttribute("aria-hidden", "true");
  intro.innerHTML = `
    <div class="i-centre i-dots"></div>
    <div class="i-centre"><div class="i-name"><span class="i-word"><svg viewBox="349 85 829 91"><path d="${WORD}" fill="#1c1614"/></svg></span><span class="i-badge">CRM</span></div></div>
    <div class="i-centre"><div class="i-mark"><div class="i-fall"><div class="i-sway"><div class="i-scene"><div class="i-turn">
      <div class="i-face i-snow">${snowflake}</div>
      <div class="i-face i-logo"><svg viewBox="0 0 302 294"><path fill="#b08a4a" fill-rule="evenodd" clip-rule="evenodd" d="${FLOWER}"/></svg></div>
    </div></div></div></div></div></div>`;
  const end = () => {
    page.classList.remove("intro-on");
    intro.remove();
    style.remove();
    finish();
  };

  try {
    document.head.append(style);
    document.body.append(intro);
    page.classList.add("intro-on");
    void play(intro).then(end, end);
  } catch {
    end();
  }
  // Two frames: the opening must be on the screen before the phone's own splash lets go.
  requestAnimationFrame(() => requestAnimationFrame(hideSplash));
}

async function play(intro: HTMLElement) {
  const part = (name: string) => intro.querySelector<HTMLElement>(`.i-${name}`)!;
  const unit = part("snow").offsetWidth / BIG;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const running: Animation[] = [];
  const run = (element: Element, frames: Keyframe[], at: number, duration: number, easing = "linear") => {
    const animation = element.animate(frames, { delay: at, duration, easing, fill: "both" });
    running.push(animation);
    return animation;
  };

  const badge = part("badge").offsetWidth / unit || BADGE;
  const total = MARK + GAP + WORD_WIDTH + 8 + badge;
  const shift = ((total - MARK) / 2) * unit;
  const name = part("name");
  name.style.left = `${(MARK + GAP - total / 2) * unit}px`;
  const small = `translateX(${-shift}px) scale(${MARK / BIG})`;
  let leaveAt = LEAVE.at;

  if (still) {
    // The phone asks for less motion: the finished logo simply appears.
    part("turn").style.transform = "rotateY(180deg)";
    part("snow").style.opacity = "0";
    part("mark").style.transform = small;
    leaveAt = 900;
    run(intro.lastElementChild!, [{ opacity: 0 }, { opacity: 1 }], 0, 300);
    run(name, [{ opacity: 0 }, { opacity: 1 }], 0, 300);
  } else {
    const top = -(window.innerHeight / 2 + BIG * unit);
    run(part("fall"), [{ transform: `translateY(${top}px)` }, { transform: "translateY(0)" }], 0, FALL, "cubic-bezier(.3,.1,.3,1)");
    run(
      part("sway"),
      [0, 26, -20, 9, 0].map((x) => ({ transform: `translateX(${x * unit}px)`, easing: "ease-in-out" })),
      0,
      FALL,
    );
    run(part("snow").firstElementChild!, [{ transform: "rotate(-200deg)" }, { transform: "rotate(0)" }], 0, FALL + 150, "cubic-bezier(.3,.2,.4,1)");
    // One and a half turns. Half-way it is edge-on, a thin line: there one shape gives way to the other.
    run(
      part("turn"),
      [
        { transform: "rotateY(0)", easing: "cubic-bezier(.5,0,.8,.7)" },
        { transform: "rotateY(270deg)", offset: CHANGE, easing: "cubic-bezier(.2,.37,.4,1)" },
        { transform: "rotateY(540deg)" },
      ],
      TURN.at,
      TURN.for,
    );
    const change = TURN.at + TURN.for * CHANGE;
    run(part("snow"), [{ opacity: 1 }, { opacity: 0 }], change, 1);
    run(part("logo"), [{ opacity: 0 }, { opacity: 1 }], change, 1);
    run(
      part("mark"),
      [{ transform: "none" }, { transform: "scale(1.16)", offset: 0.5 }, { transform: "none" }],
      TURN.at,
      TURN.for,
      "ease-in-out",
    ).effect?.updateTiming({ fill: "none" });
    run(part("mark"), [{ transform: "none" }, { transform: small }], NAME.at, NAME.for, "cubic-bezier(.5,0,.15,1)").effect?.updateTiming({ fill: "forwards" });
    run(
      name,
      [
        { transform: `translateX(${shift}px)`, clipPath: "inset(-20% 100% -20% 0)" },
        { transform: "translateX(0)", clipPath: "inset(-20% 0% -20% 0)" },
      ],
      NAME.at,
      NAME.for,
      "cubic-bezier(.5,0,.15,1)",
    );
    specks(part("dots"), unit, top, run);
  }

  // A touch hurries it up.
  intro.addEventListener("pointerdown", () => {
    running.forEach((animation) => animation.updatePlaybackRate(2.5));
    clock.updatePlaybackRate(2.5);
  });
  const clock = run(intro, [{ opacity: 1 }, { opacity: 1 }], 0, leaveAt);
  await clock.finished;

  // A slow connection: the logo breathes until the first screen is ready.
  const waiting = setTimeout(() => {
    part("scene").animate([{ transform: "none" }, { transform: "scale(1.1)" }, { transform: "none" }], { duration: 1500, iterations: Infinity, easing: "ease-in-out" });
  }, 500);
  await Promise.race([ready, new Promise((resolve) => setTimeout(resolve, 35_000))]);
  clearTimeout(waiting);

  const leave: KeyframeAnimationOptions = { duration: still ? 250 : LEAVE.for, easing: "cubic-bezier(.65,0,.2,1)", fill: "both" };
  const screen = document.getElementById("root")!;
  if (still) {
    screen.style.transform = "none";
    await intro.animate([{ opacity: 1 }, { opacity: 0 }], leave).finished;
    screen.style.transform = "";
    return;
  }
  const rise = screen.animate([{ transform: "translateY(100%)" }, { transform: "translateY(0)" }], leave);
  await intro.animate([{ transform: "translateY(0)" }, { transform: "translateY(-100%)" }], leave).finished;
  // A transform left on the page would hold its fixed menu to the page instead of the screen.
  document.documentElement.classList.remove("intro-on");
  rise.cancel();
}

/** A little snow after the snowflake and golden sparks when it becomes the logo. */
function specks(box: HTMLElement, unit: number, top: number, run: (element: Element, frames: Keyframe[], at: number, duration: number, easing?: string) => Animation) {
  const dot = (size: number, color: string) => {
    const element = document.createElement("div");
    element.className = "i-dot";
    element.style.cssText = `width:${size * unit}px;height:${size * unit}px;background:${color}`;
    box.append(element);
    return element;
  };
  [-64, 38, -22, 70, 12, -44, 52, -8].forEach((x, i) => {
    const land = (i % 3) * 34 - 70;
    run(
      dot(3 + (i % 3) * 1.5, "#a9d2ee"),
      [
        { transform: `translate(${x * unit}px, ${top}px)`, opacity: 0.9 },
        { transform: `translate(${(x + (i % 2 ? 14 : -14)) * unit}px, ${land * unit}px)`, opacity: 0.8, offset: 0.75 },
        { transform: `translate(${x * unit}px, ${(land + 40) * unit}px)`, opacity: 0 },
      ],
      120 + i * 70,
      1150,
      "ease-out",
    );
  });
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * Math.PI * 2 + 0.2;
    const far = (84 + (i % 3) * 16) * unit;
    const at = (radius: number) => `translate(${Math.cos(angle) * radius}px, ${Math.sin(angle) * radius}px)`;
    run(
      dot(3 + (i % 2) * 2, i % 3 ? "#c9a25e" : "#e6cf9f"),
      [
        { transform: `${at(30 * unit)} scale(.4)`, opacity: 0 },
        { transform: `${at(far * 0.75)} scale(1)`, opacity: 1, offset: 0.35 },
        { transform: `${at(far)} scale(.2)`, opacity: 0 },
      ],
      TURN.at + TURN.for * CHANGE,
      780,
      "cubic-bezier(.1,.7,.3,1)",
    );
  }
}
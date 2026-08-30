import "./style.css";
import { generateChart, type Chart } from "./beatmap/chart";
import { BPM, TIME_SIGNATURES, ALL_SIGNATURE_IDS } from "./beatmap/timeSignature";
import { RhythmGame, type EngineStats, type Judgement } from "./game/engine";

const app = document.querySelector<HTMLDivElement>("#app");
if (!app) throw new Error("#app not found");

app.innerHTML = `
  <section id="screen-start" class="screen">
    <h1 class="title">Beat Sync</h1>
    <p class="subtitle">BPM ${BPM} ・ 拍子が曲中でランダムに切り替わるosu!風リズムゲーム</p>
    <div class="legend">
      ${ALL_SIGNATURE_IDS.map(
        (id) => `
        <div class="legend-item">
          <span class="legend-dot" style="background:${TIME_SIGNATURES[id].color}"></span>
          ${TIME_SIGNATURES[id].label}
        </div>`,
      ).join("")}
    </div>
    <p class="subtitle" style="max-width:520px">
      円が縮みながら光る位置に合わせてクリック/タップ。最初の3小節は同じ拍子で始まり、
      4小節目以降は毎小節40%の確率で拍子が切り替わります（切り替わったら3小節はロック）。
    </p>
    <button id="btn-start" class="btn">START</button>
  </section>

  <section id="screen-game" class="screen hidden" style="padding:0; justify-content:flex-start;">
    <canvas id="game-canvas"></canvas>
    <div class="hud">
      <div class="hud-block">
        <div class="hud-score" id="hud-score">0</div>
        <div class="hud-combo" id="hud-combo">Combo 0</div>
      </div>
      <div class="hud-block hud-sig">
        <span class="sig-pill" id="hud-sig-pill">4/4</span>
        <span class="hud-bpm">BPM ${BPM}</span>
      </div>
    </div>
    <div class="judge-banner" id="judge-banner"></div>
    <div class="progress-track"><div class="progress-fill" id="progress-fill"></div></div>
  </section>

  <section id="screen-result" class="screen hidden">
    <h1 class="title">RESULT</h1>
    <div class="result-stats" id="result-stats"></div>
    <button id="btn-retry" class="btn">もう一度</button>
  </section>
`;

const screens = {
  start: document.querySelector<HTMLElement>("#screen-start")!,
  game: document.querySelector<HTMLElement>("#screen-game")!,
  result: document.querySelector<HTMLElement>("#screen-result")!,
};

function showScreen(name: keyof typeof screens): void {
  for (const key of Object.keys(screens) as (keyof typeof screens)[]) {
    screens[key].classList.toggle("hidden", key !== name);
  }
}

const canvas = document.querySelector<HTMLCanvasElement>("#game-canvas")!;
const hudScore = document.querySelector<HTMLDivElement>("#hud-score")!;
const hudCombo = document.querySelector<HTMLDivElement>("#hud-combo")!;
const hudSigPill = document.querySelector<HTMLSpanElement>("#hud-sig-pill")!;
const progressFill = document.querySelector<HTMLDivElement>("#progress-fill")!;
const judgeBanner = document.querySelector<HTMLDivElement>("#judge-banner")!;
const resultStats = document.querySelector<HTMLDivElement>("#result-stats")!;

const JUDGE_LABEL: Record<Judgement, string> = {
  perfect: "PERFECT",
  great: "GREAT",
  good: "GOOD",
  miss: "MISS",
};
const JUDGE_COLOR: Record<Judgement, string> = {
  perfect: "#ffce54",
  great: "#57c7ff",
  good: "#a78bfa",
  miss: "#ff6b6b",
};

let currentGame: RhythmGame | null = null;
let bannerTimeout = 0;

function updateHud(stats: EngineStats): void {
  hudScore.textContent = String(stats.score);
  hudCombo.textContent = `Combo ${stats.combo}`;
  const sig = TIME_SIGNATURES[stats.currentSignatureId];
  hudSigPill.textContent = sig.label;
  hudSigPill.style.color = resolveColor(sig.color);
  hudSigPill.style.background = resolveColor(sig.color) + "26";
  progressFill.style.width = `${Math.round(stats.progress * 100)}%`;
}

function resolveColor(cssVarExpr: string): string {
  const match = /var\((--[a-z0-9-]+)\)/i.exec(cssVarExpr);
  if (!match) return cssVarExpr;
  return getComputedStyle(document.documentElement).getPropertyValue(match[1]).trim();
}

function flashJudgement(judgement: Judgement): void {
  judgeBanner.textContent = JUDGE_LABEL[judgement];
  judgeBanner.style.color = JUDGE_COLOR[judgement];
  judgeBanner.style.opacity = "1";
  judgeBanner.style.transform = "translate(-50%, -10px)";
  window.clearTimeout(bannerTimeout);
  bannerTimeout = window.setTimeout(() => {
    judgeBanner.style.opacity = "0";
    judgeBanner.style.transform = "translate(-50%, 0)";
  }, 220);
}

function accuracyOf(stats: EngineStats): number {
  const maxScore = stats.totalNotes * 300;
  if (maxScore === 0) return 100;
  return (stats.score / maxScore) * 100;
}

function showResult(stats: EngineStats): void {
  const acc = accuracyOf(stats);
  resultStats.innerHTML = `
    <div><div class="label">SCORE</div><div class="value">${stats.score}</div></div>
    <div><div class="label">MAX COMBO</div><div class="value">${stats.maxCombo}</div></div>
    <div><div class="label">ACCURACY</div><div class="value">${acc.toFixed(2)}%</div></div>
    <div><div class="label">NOTES</div><div class="value">${stats.totalNotes}</div></div>
    <div><div class="label">PERFECT</div><div class="value">${stats.counts.perfect}</div></div>
    <div><div class="label">GREAT</div><div class="value">${stats.counts.great}</div></div>
    <div><div class="label">GOOD</div><div class="value">${stats.counts.good}</div></div>
    <div><div class="label">MISS</div><div class="value">${stats.counts.miss}</div></div>
  `;
  showScreen("result");
}

function startGame(): void {
  const chart: Chart = generateChart({ measureCount: 48 });
  showScreen("game");

  if (currentGame) currentGame.destroy();
  currentGame = new RhythmGame(canvas, chart, {
    onStats: updateHud,
    onJudgement: (judgement) => flashJudgement(judgement),
    onMeasureSwitch: () => {},
    onComplete: (stats) => {
      showResult(stats);
    },
  });
  currentGame.start();
}

document.querySelector<HTMLButtonElement>("#btn-start")!.addEventListener("click", startGame);
document.querySelector<HTMLButtonElement>("#btn-retry")!.addEventListener("click", () => {
  showScreen("start");
});

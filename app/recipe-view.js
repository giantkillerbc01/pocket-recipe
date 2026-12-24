// The clean recipe screen: rendering, text size, cross-off-on-tap, screen wake lock.

const FONT_SCALE_KEY = "pocketrecipe.fontScale";
const FONT_SCALE_MIN = 0.8;
const FONT_SCALE_MAX = 1.8;
const FONT_SCALE_STEP = 0.1;

let wakeLockSentinel = null;
let currentRecipe = null;

function initTextSizeControls() {
  const saved = parseFloat(localStorage.getItem(FONT_SCALE_KEY));
  const scale = isNaN(saved) ? 1 : saved;
  applyFontScale(scale);

  document.getElementById("font-bigger").addEventListener("click", () => {
    changeFontScale(FONT_SCALE_STEP);
  });
  document.getElementById("font-smaller").addEventListener("click", () => {
    changeFontScale(-FONT_SCALE_STEP);
  });
}

function changeFontScale(delta) {
  const current = parseFloat(document.documentElement.style.getPropertyValue("--text-scale")) || 1;
  let next = Math.round((current + delta) * 10) / 10;
  next = Math.min(FONT_SCALE_MAX, Math.max(FONT_SCALE_MIN, next));
  applyFontScale(next);
  localStorage.setItem(FONT_SCALE_KEY, String(next));
}

function applyFontScale(scale) {
  document.documentElement.style.setProperty("--text-scale", scale);
}

function renderRecipe(recipe, errorMessage) {
  currentRecipe = recipe;

  const errorEl = document.getElementById("r-error");
  errorEl.textContent = errorMessage || "";
  errorEl.hidden = !errorMessage;

  document.getElementById("r-title").textContent = recipe.title || "Untitled Recipe";

  const metaParts = [];
  if (recipe.servings) metaParts.push("Servings: " + recipe.servings);
  if (recipe.time) metaParts.push("Time: " + recipe.time);
  document.getElementById("r-meta").textContent = metaParts.join("  •  ");

  const ingredients = recipe.ingredients || [];
  const steps = recipe.steps || [];

  const ingList = document.getElementById("r-ingredients");
  ingList.innerHTML = "";
  ingredients.forEach(text => ingList.appendChild(makeChecklistItem(text, "li")));
  document.getElementById("r-ingredients-heading").hidden = ingredients.length === 0;
  ingList.hidden = ingredients.length === 0;

  const stepList = document.getElementById("r-steps");
  stepList.innerHTML = "";
  steps.forEach(text => stepList.appendChild(makeChecklistItem(text, "li")));
  document.getElementById("r-steps-heading").hidden = steps.length === 0;
  stepList.hidden = steps.length === 0;

  const linkWrap = document.getElementById("r-link-wrap");
  const link = document.getElementById("r-link");
  if (recipe.sourceUrl) {
    link.href = recipe.sourceUrl;
    linkWrap.hidden = false;
  } else {
    linkWrap.hidden = true;
  }
}

function makeChecklistItem(text, tag) {
  const el = document.createElement(tag);
  el.textContent = text;
  el.addEventListener("click", () => el.classList.toggle("done"));
  return el;
}

async function requestWakeLock() {
  const msgEl = document.getElementById("wake-lock-msg");
  msgEl.hidden = true;

  if (!("wakeLock" in navigator)) {
    showWakeLockFallback(msgEl);
    return;
  }

  try {
    wakeLockSentinel = await navigator.wakeLock.request("screen");
  } catch (err) {
    showWakeLockFallback(msgEl);
  }
}

function showWakeLockFallback(msgEl) {
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
  msgEl.textContent = isIOS
    ? "Your screen may still lock. In Settings > Display & Brightness > Auto-Lock, choose Never while cooking."
    : "Your screen may still lock. In Settings > Display, turn off or extend your screen timeout while cooking.";
  msgEl.hidden = false;
}

function releaseWakeLock() {
  if (wakeLockSentinel) {
    wakeLockSentinel.release().catch(() => {});
    wakeLockSentinel = null;
  }
}

// Re-acquire the wake lock if the tab becomes visible again (iOS/Android both
// release it automatically when the screen locks or the tab goes to background).
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" &&
      !document.getElementById("screen-recipe").hidden &&
      wakeLockSentinel === null) {
    requestWakeLock();
  }
});

// Home screen: search box, category buttons, and rendering results.

const searchBox = document.getElementById("search-box");
const searchGo = document.getElementById("search-go");
const searchStatus = document.getElementById("search-status");
const searchResults = document.getElementById("search-results");
const catButtons = document.querySelectorAll(".cat-btn");

catButtons.forEach(btn => {
  btn.addEventListener("click", () => toggleCategory(btn));
});

// The search box's own text is the source of truth. A category button's
// highlighted state always reflects whether its word is currently in the
// box, so typing a word by hand and tapping its button stay in sync.
searchBox.addEventListener("input", syncCategoryButtons);

function toggleCategory(btn) {
  const word = btn.dataset.word;
  if (wordInBox(word)) {
    removeWordFromBox(word);
  } else {
    addWordToBox(word);
  }
  syncCategoryButtons();
}

function syncCategoryButtons() {
  catButtons.forEach(btn => {
    btn.classList.toggle("active", wordInBox(btn.dataset.word));
  });
}

function wordInBox(word) {
  return wordRegExp(word).test(searchBox.value);
}

function addWordToBox(word) {
  if (wordInBox(word)) return;
  const current = searchBox.value.trim();
  searchBox.value = current.length ? `${current} ${word}` : word;
}

function removeWordFromBox(word) {
  searchBox.value = searchBox.value.replace(wordRegExp(word), "").replace(/\s+/g, " ").trim();
}

function wordRegExp(word) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escaped}\\b`, "i");
}

searchGo.addEventListener("click", runSearch);
searchBox.addEventListener("keydown", e => {
  if (e.key === "Enter") runSearch();
});

async function runSearch() {
  const query = searchBox.value.trim();
  if (!query) return;

  searchResults.innerHTML = "";
  setStatus("Searching...");

  try {
    const resp = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
    if (!resp.ok) {
      const body = await resp.json().catch(() => ({}));
      setStatus(body.detail || "Search didn't work. Try again.");
      return;
    }
    const data = await resp.json();
    renderResults(data.results || []);
  } catch (err) {
    setStatus("Couldn't reach the server. Check your connection.");
  }
}

function renderResults(results) {
  if (results.length === 0) {
    setStatus("No results. Try different words.");
    return;
  }
  setStatus("");

  results.forEach(result => {
    const card = document.createElement("button");
    card.className = "result-card";
    card.innerHTML = `
      <img src="${escapeHtml(result.image || "")}" alt="" onerror="this.style.display='none'">
      <span class="result-text">
        <span class="result-title">${escapeHtml(result.title)}</span>
        <span class="result-site">${escapeHtml(result.site)}</span>
      </span>
    `;
    card.addEventListener("click", () => openSearchResult(result));
    searchResults.appendChild(card);
  });
}

function setStatus(text) {
  searchStatus.textContent = text;
  searchStatus.hidden = !text;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str || "";
  return div.innerHTML;
}

async function openSearchResult(result) {
  setStatus("Loading recipe...");
  try {
    const resp = await fetch(`/api/fetch?url=${encodeURIComponent(result.url)}`);
    if (!resp.ok) {
      // Couldn't read the page automatically -- show a minimal screen
      // with just the title and an "Open original page" link.
      renderRecipe({
        title: result.title,
        servings: "",
        time: "",
        ingredients: [],
        steps: [],
        sourceUrl: result.url,
      }, "We couldn't read this recipe automatically. Use the link below to see it on the original site.");
      showRecipeScreen();
      return;
    }
    const recipe = await resp.json();
    renderRecipe(recipe);
    showRecipeScreen();
  } catch (err) {
    setStatus("Couldn't open that recipe. Check your connection.");
  } finally {
    setStatus("");
  }
}

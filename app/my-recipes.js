// My Recipes screen: category buttons, saved recipe list, backup/restore.
// Everything here reads/writes IndexedDB only -- works with no signal.

const myCategoryButtons = document.getElementById("my-category-buttons");
const savedList = document.getElementById("saved-list");
const newCategoryInput = document.getElementById("new-category-input");

let activeMyCategory = null;

document.getElementById("add-category-btn").addEventListener("click", async () => {
  const name = newCategoryInput.value.trim();
  if (!name) return;
  await addCategory(name);
  newCategoryInput.value = "";
  await renderMyCategoryButtons();
});

document.getElementById("backup-btn").addEventListener("click", backupRecipes);
document.getElementById("restore-btn").addEventListener("click", () => {
  document.getElementById("restore-file-input").click();
});
document.getElementById("restore-file-input").addEventListener("change", restoreFromFile);

async function renderMyRecipesScreen() {
  await renderMyCategoryButtons();
  savedList.innerHTML = "";
  activeMyCategory = null;
}

async function renderMyCategoryButtons() {
  const categories = await listCategories();
  myCategoryButtons.innerHTML = "";

  categories.forEach(name => {
    const btn = document.createElement("button");
    btn.className = "cat-btn";
    btn.textContent = name;
    if (name === activeMyCategory) btn.classList.add("active");
    btn.addEventListener("click", () => showSavedCategory(name));
    myCategoryButtons.appendChild(btn);
  });
}

async function showSavedCategory(name) {
  activeMyCategory = name;
  await renderMyCategoryButtons();

  const recipes = await listRecipesByCategory(name);
  savedList.innerHTML = "";

  if (recipes.length === 0) {
    const p = document.createElement("p");
    p.className = "search-status";
    p.textContent = "Nothing saved here yet.";
    savedList.appendChild(p);
    return;
  }

  recipes.forEach(recipe => {
    const card = document.createElement("button");
    card.className = "result-card";
    card.innerHTML = `
      <img src="${escapeHtml(recipe.image || "")}" alt="" onerror="this.style.display='none'">
      <span class="result-text">
        <span class="result-title">${escapeHtml(recipe.title)}</span>
      </span>
    `;
    card.addEventListener("click", () => {
      renderRecipe(recipe);
      showRecipeScreen();
    });
    savedList.appendChild(card);
  });
}

async function backupRecipes() {
  const recipes = await listAllRecipes();
  const blob = new Blob([JSON.stringify(recipes, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "pocket-recipe-backup.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function restoreFromFile(event) {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;

  try {
    const text = await file.text();
    const recipes = JSON.parse(text);
    if (!Array.isArray(recipes)) throw new Error("Not a recipe backup file");
    await restoreRecipes(recipes);
    alert(`Restored ${recipes.length} recipe(s).`);
    await renderMyCategoryButtons();
    if (activeMyCategory) await showSavedCategory(activeMyCategory);
  } catch (err) {
    alert("That file doesn't look like a Pocket Recipe backup.");
  }
}

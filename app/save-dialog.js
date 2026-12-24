// The "Save to which categories?" dialog, opened from the recipe screen.

const saveDialog = document.getElementById("save-dialog");
const saveCategoryChecks = document.getElementById("save-category-checks");
const saveNewCategoryInput = document.getElementById("save-new-category-input");

document.getElementById("save-btn").addEventListener("click", openSaveDialog);
document.getElementById("save-cancel-btn").addEventListener("click", closeSaveDialog);
document.getElementById("save-confirm-btn").addEventListener("click", confirmSave);
document.getElementById("save-add-category-btn").addEventListener("click", addCategoryFromDialog);

async function openSaveDialog() {
  if (!currentRecipe) return;
  await renderSaveCategoryChecks();
  saveNewCategoryInput.value = "";
  saveDialog.hidden = false;
}

function closeSaveDialog() {
  saveDialog.hidden = true;
}

async function renderSaveCategoryChecks() {
  const categories = await listCategories();
  const alreadySaved = currentRecipe.id ? await getRecipeCategories(currentRecipe.id) : [];

  saveCategoryChecks.innerHTML = "";
  categories.forEach(name => {
    const label = document.createElement("label");
    label.className = "save-category-check";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = name;
    checkbox.checked = alreadySaved.includes(name);

    label.appendChild(checkbox);
    label.appendChild(document.createTextNode(" " + name));
    saveCategoryChecks.appendChild(label);
  });
}

async function getRecipeCategories(id) {
  const all = await listAllRecipes();
  const match = all.find(r => r.id === id);
  return match ? match.categories || [] : [];
}

async function addCategoryFromDialog() {
  const name = saveNewCategoryInput.value.trim();
  if (!name) return;
  await addCategory(name);
  saveNewCategoryInput.value = "";
  await renderSaveCategoryChecks();
}

async function confirmSave() {
  const checked = [...saveCategoryChecks.querySelectorAll("input:checked")].map(c => c.value);
  if (checked.length === 0) {
    alert("Pick at least one category to save this under.");
    return;
  }

  const saved = await saveRecipe(currentRecipe, checked);
  currentRecipe = saved;
  closeSaveDialog();
}

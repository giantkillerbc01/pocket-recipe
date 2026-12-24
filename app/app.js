// Wires the screens together: Search / My Recipes <-> clean recipe screen.

const screenHome = document.getElementById("screen-home");
const screenMyRecipes = document.getElementById("screen-myrecipes");
const screenRecipe = document.getElementById("screen-recipe");
const mainNav = document.getElementById("main-nav");
const navSearchBtn = document.getElementById("nav-search");
const navSavedBtn = document.getElementById("nav-saved");

let lastListScreen = "home";

function showHomeScreen() {
  releaseWakeLock();
  lastListScreen = "home";
  mainNav.hidden = false;
  navSearchBtn.classList.add("active");
  navSavedBtn.classList.remove("active");
  screenRecipe.hidden = true;
  screenMyRecipes.hidden = true;
  screenHome.hidden = false;
}

async function showMyRecipesScreen() {
  releaseWakeLock();
  lastListScreen = "myrecipes";
  mainNav.hidden = false;
  navSavedBtn.classList.add("active");
  navSearchBtn.classList.remove("active");
  screenRecipe.hidden = true;
  screenHome.hidden = true;
  screenMyRecipes.hidden = false;
  await renderMyRecipesScreen();
}

function showRecipeScreen() {
  mainNav.hidden = true;
  screenHome.hidden = true;
  screenMyRecipes.hidden = true;
  screenRecipe.hidden = false;
  requestWakeLock();
}

function showLastListScreen() {
  if (lastListScreen === "myrecipes") {
    showMyRecipesScreen();
  } else {
    showHomeScreen();
  }
}

navSearchBtn.addEventListener("click", showHomeScreen);
navSavedBtn.addEventListener("click", showMyRecipesScreen);
document.getElementById("back-btn").addEventListener("click", showLastListScreen);

document.getElementById("paste-go").addEventListener("click", () => {
  const text = document.getElementById("paste-box").value;
  if (!text.trim()) return;

  const recipe = parsePastedRecipe(text);
  renderRecipe(recipe);
  showRecipeScreen();
});

initTextSizeControls();
ensureDefaultCategories();
requestPersistentStorage();

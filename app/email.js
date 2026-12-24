// "Email this recipe": the phone's share sheet first (Mail, Messages, etc.),
// with a mailto link as a backup when sharing isn't available.

document.getElementById("email-btn").addEventListener("click", emailRecipe);

function buildRecipeText(recipe) {
  const lines = [recipe.title || "Recipe", ""];

  if (recipe.ingredients && recipe.ingredients.length) {
    lines.push("Ingredients:");
    recipe.ingredients.forEach(item => lines.push("- " + item));
    lines.push("");
  }

  if (recipe.steps && recipe.steps.length) {
    lines.push("Steps:");
    recipe.steps.forEach((step, i) => lines.push(`${i + 1}. ${step}`));
    lines.push("");
  }

  if (recipe.sourceUrl) {
    lines.push("Original recipe: " + recipe.sourceUrl);
  }

  return lines.join("\n").trim();
}

async function emailRecipe() {
  if (!currentRecipe) return;

  const title = currentRecipe.title || "Recipe";
  const text = buildRecipeText(currentRecipe);

  if (navigator.share) {
    try {
      await navigator.share({ title, text });
      return;
    } catch (err) {
      if (err && err.name === "AbortError") return; // user closed the share sheet
      // otherwise fall through to the mailto backup
    }
  }

  const mailto = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(text)}`;
  window.location.href = mailto;
}

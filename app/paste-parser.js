// Turns plain pasted recipe text into {title, servings, time, ingredients[], steps[]}.
// No AI call -- just looks for common recipe section words and line shapes.

function parsePastedRecipe(rawText) {
  const lines = rawText
    .split("\n")
    .map(l => l.trim())
    .filter(l => l.length > 0);

  if (lines.length === 0) {
    return { title: "", servings: "", time: "", ingredients: [], steps: [] };
  }

  const ingredientHeaderRe = /^ingredients?\b/i;
  const stepsHeaderRe = /^(instructions?|directions?|steps?|method)\b/i;
  const servingsRe = /(serves|servings|yield)\s*[:\-]?\s*(.+)/i;
  const timeRe = /(prep time|cook time|total time|time)\s*[:\-]?\s*(.+)/i;

  let title = lines[0];
  let servings = "";
  let time = "";
  const ingredients = [];
  const steps = [];

  // mode: 0 = looking for sections, 1 = collecting ingredients, 2 = collecting steps
  let mode = 0;

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];

    if (ingredientHeaderRe.test(line)) { mode = 1; continue; }
    if (stepsHeaderRe.test(line)) { mode = 2; continue; }

    const servingsMatch = line.match(servingsRe);
    if (servingsMatch && !servings) { servings = servingsMatch[2].trim(); continue; }

    const timeMatch = line.match(timeRe);
    if (timeMatch && !time) { time = timeMatch[2].trim(); continue; }

    if (mode === 1) {
      ingredients.push(stripLeadingBullet(line));
    } else if (mode === 2) {
      steps.push(stripLeadingBullet(line));
    } else {
      // Before we've hit a section header, guess based on line shape.
      if (looksLikeIngredient(line)) {
        ingredients.push(stripLeadingBullet(line));
      } else if (steps.length > 0 || ingredients.length > 0) {
        steps.push(stripLeadingBullet(line));
      }
      // else: treat as part of a longer title/intro, ignore
    }
  }

  return { title, servings, time, ingredients, steps };
}

function stripLeadingBullet(line) {
  return line.replace(/^[\-\*•\u2022]+\s*/, "").replace(/^\d+[\.\)]\s*/, "");
}

function looksLikeIngredient(line) {
  // Starts with a number/fraction (quantity) or a common unit word.
  return /^(\d|\d\/\d|½|¼|¾|⅓|⅔)/.test(line) ||
         /^(a |an |one |two |three |pinch|dash|cup|tablespoon|teaspoon|tbsp|tsp)\b/i.test(line);
}

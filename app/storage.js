// IndexedDB: saved recipes, categories, and backup/restore. All on-device,
// nothing sent to any server.

const DB_NAME = "pocketrecipe";
const DB_VERSION = 1;
const DEFAULT_CATEGORIES = ["Dessert", "Main Dish", "Side", "Dip", "Chicken", "Easy"];

let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("recipes")) {
        db.createObjectStore("recipes", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("categories")) {
        db.createObjectStore("categories", { keyPath: "name" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function ensureDefaultCategories() {
  const existing = await listCategories();
  if (existing.length > 0) return;
  for (const name of DEFAULT_CATEGORIES) {
    await addCategory(name);
  }
}

function addCategory(name) {
  const trimmed = name.trim();
  if (!trimmed) return Promise.resolve();
  return openDB().then(
    db =>
      new Promise((resolve, reject) => {
        const tx = db.transaction("categories", "readwrite");
        tx.objectStore("categories").put({ name: trimmed });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      })
  );
}

function listCategories() {
  return openDB().then(
    db =>
      new Promise((resolve, reject) => {
        const tx = db.transaction("categories", "readonly");
        const req = tx.objectStore("categories").getAll();
        req.onsuccess = () => resolve(req.result.map(c => c.name));
        req.onerror = () => reject(req.error);
      })
  );
}

function saveRecipe(recipe, categories) {
  const record = {
    id: recipe.id || generateId(),
    title: recipe.title || "",
    servings: recipe.servings || "",
    time: recipe.time || "",
    ingredients: recipe.ingredients || [],
    steps: recipe.steps || [],
    sourceUrl: recipe.sourceUrl || "",
    image: recipe.image || "",
    categories,
    savedAt: Date.now(),
  };
  return openDB().then(
    db =>
      new Promise((resolve, reject) => {
        const tx = db.transaction("recipes", "readwrite");
        tx.objectStore("recipes").put(record);
        tx.oncomplete = () => resolve(record);
        tx.onerror = () => reject(tx.error);
      })
  );
}

function listAllRecipes() {
  return openDB().then(
    db =>
      new Promise((resolve, reject) => {
        const tx = db.transaction("recipes", "readonly");
        const req = tx.objectStore("recipes").getAll();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      })
  );
}

async function listRecipesByCategory(category) {
  const all = await listAllRecipes();
  return all.filter(r => (r.categories || []).includes(category));
}

function restoreRecipes(recipes) {
  return openDB().then(
    db =>
      new Promise((resolve, reject) => {
        const tx = db.transaction("recipes", "readwrite");
        const store = tx.objectStore("recipes");
        recipes.forEach(r => store.put(r));
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      })
  );
}

function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

async function requestPersistentStorage() {
  if (navigator.storage && navigator.storage.persist) {
    try {
      await navigator.storage.persist();
    } catch (err) {
      // Not critical -- backup/restore is the real safety net.
    }
  }
}

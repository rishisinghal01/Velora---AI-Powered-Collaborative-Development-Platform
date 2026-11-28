import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DIFFICULTY_XP = {
  Easy: 10,
  Medium: 30,
  Hard: 50
};

let cachedProblemsByTitle = null;

export const loadProblemsByTitle = () => {
  if (cachedProblemsByTitle) return cachedProblemsByTitle;

  const candidatePaths = [
    path.resolve(__dirname, "../../frontend/src/data/problems.json"),
    path.resolve(__dirname, "../data/problems.json")
  ];

  for (const filePath of candidatePaths) {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf8");
      const list = JSON.parse(raw);
      cachedProblemsByTitle = new Map(list.map((problem) => [problem.title, problem]));
      return cachedProblemsByTitle;
    }
  }

  cachedProblemsByTitle = new Map();
  return cachedProblemsByTitle;
};

export const getProblemByTitle = (title) => {
  if (typeof title !== "string" || !title.trim()) return null;
  return loadProblemsByTitle().get(title) || null;
};

export const getDifficultyXp = (difficulty) => {
  return DIFFICULTY_XP[difficulty] || 10;
};

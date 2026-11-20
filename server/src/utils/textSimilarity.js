/**
 * Tokenize and normalize text
 * @param {string} text
 * @returns {Set<string>}
 */
function tokenize(text) {
  if (!text || typeof text !== 'string') return new Set();
  const cleaned = text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
  const words = cleaned
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 2); // filter tiny stop-words
  return new Set(words);
}

/**
 * Jaccard similarity coefficient between two word token sets
 * @param {Set<string>} setA
 * @param {Set<string>} setB
 * @returns {number} Score from 0.0 to 1.0
 */
function jaccardSimilarity(setA, setB) {
  if (!setA.size && !setB.size) return 1.0;
  if (!setA.size || !setB.size) return 0.0;

  let intersectionCount = 0;
  for (const token of setA) {
    if (setB.has(token)) {
      intersectionCount++;
    }
  }

  const unionCount = setA.size + setB.size - intersectionCount;
  return unionCount === 0 ? 0 : intersectionCount / unionCount;
}

/**
 * Bigram Dice coefficient for fuzzy character-level similarity
 * @param {string} str1
 * @param {string} str2
 * @returns {number} Score from 0.0 to 1.0
 */
function diceCoefficient(str1, str2) {
  if (!str1 || !str2) return 0.0;
  const s1 = str1.toLowerCase().replace(/\s+/g, '');
  const s2 = str2.toLowerCase().replace(/\s+/g, '');
  if (s1 === s2) return 1.0;
  if (s1.length < 2 || s2.length < 2) return 0.0;

  const getBigrams = (str) => {
    const bigrams = new Map();
    for (let i = 0; i < str.length - 1; i++) {
      const bg = str.substring(i, i + 2);
      bigrams.set(bg, (bigrams.get(bg) || 0) + 1);
    }
    return bigrams;
  };

  const bg1 = getBigrams(s1);
  const bg2 = getBigrams(s2);
  let intersection = 0;

  for (const [bg, count] of bg1.entries()) {
    if (bg2.has(bg)) {
      intersection += Math.min(count, bg2.get(bg));
    }
  }

  const total = (s1.length - 1) + (s2.length - 1);
  return (2 * intersection) / total;
}

/**
 * Compute combined text similarity score (0.0 to 1.0)
 * @param {string} text1
 * @param {string} text2
 * @returns {number}
 */
function calculateTextSimilarity(text1, text2) {
  if (!text1 || !text2) return 0.0;
  const tokens1 = tokenize(text1);
  const tokens2 = tokenize(text2);

  const tokenScore = jaccardSimilarity(tokens1, tokens2);
  const charScore = diceCoefficient(text1, text2);

  // Weighted combination: 60% token semantic overlap + 40% substring/dice similarity
  const combined = tokenScore * 0.6 + charScore * 0.4;
  return Math.round(combined * 100) / 100;
}

module.exports = {
  tokenize,
  jaccardSimilarity,
  diceCoefficient,
  calculateTextSimilarity,
};

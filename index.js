// ======== DOM ELEMENTS ========
const form = document.getElementById("search-form");
const input = document.getElementById("word-input");

const results = document.getElementById("results");
const wordTitle = document.getElementById("word-title");
const phoneticEl = document.getElementById("phonetic");

const definitionsDiv = document.getElementById("definitions");

const audioBtn = document.getElementById("audio-btn");
const audio = document.getElementById("audio");

const errorMessage = document.getElementById("error-message");

const synonymsContainer = document.getElementById("synonyms-container");
const synonymsList = document.getElementById("synonyms");

const saveBtn = document.getElementById("save-btn");
const savedWordsList = document.getElementById("saved-words");

// ======== STATE ========
let currentWord = "";
let savedWords = loadSavedWords();

// Render saved words on page load
updateSavedWords();

// ======== EVENT LISTENERS ========
form.addEventListener("submit", (e) => {
  e.preventDefault();

  const word = input.value.trim();
  if (!word) {
    showError("Please enter a word.");
    return;
  }

  fetchWord(word);
});

audioBtn.addEventListener("click", () => {
  // Only try to play if we have a valid src
  if (audio.src) audio.play();
});

saveBtn.addEventListener("click", () => {
  if (!currentWord) return;

  const normalized = currentWord.toLowerCase();

  if (!savedWords.map(w => w.toLowerCase()).includes(normalized)) {
    savedWords.push(currentWord);
    saveSavedWords(savedWords);
    updateSavedWords();
  }
});

// Click a saved word to re-search it (great SPA UX)
savedWordsList.addEventListener("click", (e) => {
  if (e.target.tagName !== "LI") return;

  const word = e.target.textContent.trim();
  if (!word) return;

  input.value = word;
  fetchWord(word);
});

// ======== FETCH + DISPLAY ========
async function fetchWord(word) {
  try {
    clearUIForNewSearch();

    const response = await fetch(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`
    );

    if (!response.ok) {
      throw new Error("Word not found.");
    }

    const data = await response.json();
    displayWord(data[0]);
  } catch (err) {
    showError(err.message || "Something went wrong.");
  }
}

function displayWord(data) {
  results.classList.remove("hidden");
  errorMessage.classList.add("hidden");

  currentWord = data.word || "";
  wordTitle.textContent = data.word || "Unknown word";

  // Find audio phonetic if available
  const audioSource = Array.isArray(data.phonetics)
    ? data.phonetics.find((p) => p.audio)
    : null;

  // Phonetic display logic (clean + not confusing)
  if (data.phonetic) {
    phoneticEl.textContent = data.phonetic;
  } else if (audioSource) {
    phoneticEl.textContent = "Audio available";
  } else {
    phoneticEl.textContent = "No pronunciation available";
  }

  // Audio button logic
  if (audioSource && audioSource.audio) {
    audio.src = audioSource.audio;
    audioBtn.classList.remove("hidden");
  } else {
    audio.removeAttribute("src");
    audioBtn.classList.add("hidden");
  }

  // Definitions (part of speech + definitions)
  definitionsDiv.innerHTML = "";

  const meanings = Array.isArray(data.meanings) ? data.meanings : [];
  meanings.forEach((meaning) => {
    const part = meaning.partOfSpeech || "unknown";

    const defs = Array.isArray(meaning.definitions) ? meaning.definitions : [];
    const defItems = defs
      .map((d) => `<li>${escapeHTML(d.definition || "No definition provided.")}</li>`)
      .join("");

    const block = document.createElement("div");
    block.innerHTML = `
      <h3>${escapeHTML(part)}</h3>
      <ul>${defItems}</ul>
    `;
    definitionsDiv.appendChild(block);
  });

  // Synonyms (collect + show/hide)
  const synonyms = meanings.flatMap((m) => (Array.isArray(m.synonyms) ? m.synonyms : []));
  const uniqueSynonyms = Array.from(new Set(synonyms.map((s) => String(s).trim()))).filter(Boolean);

  if (uniqueSynonyms.length > 0) {
    synonymsContainer.classList.remove("hidden");
    synonymsList.innerHTML = uniqueSynonyms
      .slice(0, 8)
      .map((s) => `<li>${escapeHTML(s)}</li>`)
      .join("");
  } else {
    synonymsContainer.classList.add("hidden");
    synonymsList.innerHTML = "";
  }
}

// ======== UI HELPERS ========
function showError(message) {
  errorMessage.textContent = message;
  errorMessage.classList.remove("hidden");
  results.classList.add("hidden");
}

function clearUIForNewSearch() {
  // Hide prior error + results while we load new
  errorMessage.classList.add("hidden");
  errorMessage.textContent = "";

  results.classList.add("hidden");

  // Clear dynamic content
  wordTitle.textContent = "";
  phoneticEl.textContent = "";
  definitionsDiv.innerHTML = "";

  synonymsContainer.classList.add("hidden");
  synonymsList.innerHTML = "";

  audioBtn.classList.add("hidden");
  audio.removeAttribute("src");
}

// ======== SAVED WORDS + STORAGE ========
function updateSavedWords() {
  savedWordsList.innerHTML = "";

  if (!savedWords.length) return;

  savedWords.forEach((word) => {
    const li = document.createElement("li");
    li.textContent = word;
    savedWordsList.appendChild(li);
  });
}

function loadSavedWords() {
  try {
    const raw = localStorage.getItem("wordly_saved_words");
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveSavedWords(words) {
  try {
    localStorage.setItem("wordly_saved_words", JSON.stringify(words));
  } catch {
    // ignore storage failures
  }
}

// Basic HTML escaping so definitions/synonyms can’t inject HTML
function escapeHTML(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
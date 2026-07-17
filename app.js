const state = {
  catalog: [],
  selectedCategory: null,
  startingLength: null,
  counts: {},
  theme: getInitialTheme(),
};

const elements = {
  typeScreen: document.querySelector("#typeScreen"),
  calculatorScreen: document.querySelector("#calculatorScreen"),
  typeList: document.querySelector("#typeList"),
  sizeList: document.querySelector("#sizeList"),
  backButton: document.querySelector("#backButton"),
  setupForm: document.querySelector("#setupForm"),
  thaanLength: document.querySelector("#thaanLength"),
  meterPanel: document.querySelector("#meterPanel"),
  selectedCategoryLabel: document.querySelector("#selectedCategoryLabel"),
  calculatorTitle: document.querySelector("#calculatorTitle"),
  remainingMeters: document.querySelector("#remainingMeters"),
  startingMeters: document.querySelector("#startingMeters"),
  usedMeters: document.querySelector("#usedMeters"),
  progressFill: document.querySelector("#progressFill"),
  themeToggle: document.querySelector("#themeToggle"),
  clearCountsButton: document.querySelector("#clearCountsButton"),
};

init();

async function init() {
  document.documentElement.dataset.theme = state.theme;
  elements.themeToggle.addEventListener("click", toggleTheme);
  elements.backButton.addEventListener("click", showTypeScreen);
  elements.setupForm.addEventListener("submit", startThaan);
  elements.clearCountsButton.addEventListener("click", clearCounts);

  try {
    state.catalog = await loadCatalog();
    renderTypeList();
  } catch (error) {
    elements.typeList.innerHTML =
      '<p class="error">Could not load item data. Please check data/catalog.json.</p>';
    console.error(error);
  }

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(console.error);
  }
}

async function loadCatalog() {
  const response = await fetch("data/catalog.json");
  if (!response.ok) {
    throw new Error(`Catalog failed with ${response.status}`);
  }
  return response.json();
}

function renderTypeList() {
  elements.typeList.innerHTML = "";

  state.catalog.forEach((category) => {
    const button = document.createElement("button");
    button.className = "type-card";
    button.type = "button";
    button.innerHTML = `
      <span>
        <strong>${category.name}</strong>
        <span>${category.sizes.length} sizes configured</span>
      </span>
      <span class="chevron" aria-hidden="true">›</span>
    `;
    button.addEventListener("click", () => selectCategory(category.id));
    elements.typeList.append(button);
  });
}

function selectCategory(categoryId) {
  state.selectedCategory = state.catalog.find((category) => category.id === categoryId);
  state.startingLength = null;
  state.counts = Object.fromEntries(state.selectedCategory.sizes.map((size) => [size.label, 0]));

  elements.selectedCategoryLabel.textContent = "Selected";
  elements.calculatorTitle.textContent = state.selectedCategory.name;
  elements.thaanLength.value = "";
  elements.thaanLength.disabled = false;
  elements.setupForm.hidden = false;
  elements.meterPanel.hidden = true;
  elements.sizeList.innerHTML = "";

  showCalculatorScreen();
}

function startThaan(event) {
  event.preventDefault();
  const length = Number.parseFloat(elements.thaanLength.value);
  if (!Number.isFinite(length) || length <= 0) {
    elements.thaanLength.focus();
    return;
  }

  state.startingLength = length;
  elements.thaanLength.disabled = true;
  elements.setupForm.hidden = true;
  elements.meterPanel.hidden = false;
  renderSizeRows();
  updateTotals();
}

function renderSizeRows() {
  elements.sizeList.innerHTML = "";

  state.selectedCategory.sizes.forEach((size) => {
    const row = document.createElement("article");
    row.className = "size-row";
    row.innerHTML = `
      <div>
        <strong class="size-title">Size ${size.label}</strong>
        <span class="size-meta">${formatMeters(size.meters)}m per piece</span>
      </div>
      <div class="counter" aria-label="Count for size ${size.label}">
        <button class="count-button" type="button" data-action="decrement" aria-label="Decrease size ${size.label}">−</button>
        <input
          class="count-value"
          id="count-${size.label}"
          type="number"
          min="0"
          step="1"
          inputmode="numeric"
          value="0"
          aria-label="Count for size ${size.label}"
        />
        <button class="count-button" type="button" data-action="increment" aria-label="Increase size ${size.label}">+</button>
      </div>
    `;

    const countInput = row.querySelector(".count-value");

    countInput.addEventListener("keydown", (event) => {
      if (["e", "E", "+", "-", ".", ","].includes(event.key)) {
        event.preventDefault();
      }
    });

    countInput.addEventListener("input", () => {
      if (countInput.value === "") {
        state.counts[size.label] = 0;
        updateTotals();
        return;
      }

      const parsed = Number.parseInt(countInput.value, 10);
      if (Number.isFinite(parsed) && parsed >= 0) {
        state.counts[size.label] = parsed;
        updateTotals();
      }
    });

    countInput.addEventListener("blur", () => {
      state.counts[size.label] = normalizeCount(countInput.value);
      countInput.value = state.counts[size.label];
      updateTotals();
    });

    row.querySelector('[data-action="decrement"]').addEventListener("click", () => {
      state.counts[size.label] = Math.max(0, state.counts[size.label] - 1);
      updateTotals();
    });

    row.querySelector('[data-action="increment"]').addEventListener("click", () => {
      state.counts[size.label] += 1;
      updateTotals();
    });

    elements.sizeList.append(row);
  });
}

function updateTotals() {
  const used = state.selectedCategory.sizes.reduce((total, size) => {
    const count = state.counts[size.label] || 0;
    const countElement = document.querySelector(`#count-${CSS.escape(size.label)}`);
    if (countElement && document.activeElement !== countElement) {
      countElement.value = count;
    }
    return total + count * size.meters;
  }, 0);

  const remaining = state.startingLength - used;
  const usedPercent = state.startingLength > 0 ? Math.min((used / state.startingLength) * 100, 100) : 0;

  elements.remainingMeters.textContent = formatMeters(remaining);
  elements.startingMeters.textContent = `${formatMeters(state.startingLength)}m`;
  elements.usedMeters.textContent = `${formatMeters(used)}m`;
  elements.progressFill.style.width = `${usedPercent}%`;
  elements.meterPanel.classList.toggle("is-negative", remaining < 0);
}

function clearCounts() {
  Object.keys(state.counts).forEach((key) => {
    state.counts[key] = 0;
  });
  updateTotals();
}

function showTypeScreen() {
  elements.typeScreen.classList.add("is-active");
  elements.calculatorScreen.classList.remove("is-active");
}

function showCalculatorScreen() {
  elements.typeScreen.classList.remove("is-active");
  elements.calculatorScreen.classList.add("is-active");
}

function toggleTheme() {
  state.theme = state.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = state.theme;
}

function getInitialTheme() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function formatMeters(value) {
  return Number(value.toFixed(2)).toString();
}

function normalizeCount(value) {
  const parsed = Number.parseInt(String(value), 10);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return 0;
  }
  return parsed;
}

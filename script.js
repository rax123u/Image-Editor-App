
const filters = {
    brightness: { value: 100, min: 0, max: 200, unit: "%" },
    contrast: { value: 100, min: 0, max: 200, unit: "%" },
    saturation: { value: 100, min: 0, max: 200, unit: "%" },
    hueRotation: { value: 0, min: 0, max: 360, unit: "deg" },
    blur: { value: 0, min: 0, max: 20, unit: "px" },
    grayscale: { value: 0, min: 0, max: 100, unit: "%" },
    sepia: { value: 0, min: 0, max: 100, unit: "%" },
    opacity: { value: 100, min: 0, max: 100, unit: "%" },
    invert: { value: 0, min: 0, max: 100, unit: "%" }
};

const defaultFilters = JSON.parse(JSON.stringify(filters));

const presets = {
    normal: {},
    vintage: { sepia: 50, contrast: 120, brightness: 110 },
    cool: { hueRotation: 180, saturation: 120 },
    warm: { sepia: 30, brightness: 110, saturation: 130 },
    dramatic: { contrast: 150, brightness: 90 },
    bw: { grayscale: 100 },
    inverted: { invert: 100 }
};

const canvas = document.querySelector("#image-canvas");
const ctx = canvas.getContext("2d");
const input = document.querySelector("#image-input");
const rightPanel = document.querySelector(".right");
const placeholder = document.querySelector(".placeholder");

let image = null;
let showOriginal = false;

let history = [];
let redoStack = [];

const controls = document.createElement("div");

const resetBtn = document.createElement("button");
resetBtn.innerText = "Reset";
resetBtn.className = "btn";

const downloadBtn = document.createElement("button");
downloadBtn.innerText = "Download";
downloadBtn.className = "btn";

const toggleBtn = document.createElement("button");
toggleBtn.innerText = "Before / After";
toggleBtn.className = "btn";

controls.append(resetBtn, downloadBtn, toggleBtn);
document.querySelector(".top").appendChild(controls);

rightPanel.innerHTML = "";
const panel = document.createElement("div");
panel.className = "panel";
rightPanel.appendChild(panel);

// ================= FILTER UI =================
const filtersContainer = document.createElement("div");
filtersContainer.className = "filters";
panel.appendChild(filtersContainer);

const sliderMap = {};
const valueMap = {};

function createFilter(name, data) {
    const div = document.createElement("div");
    div.className = "filter-card";

    const top = document.createElement("div");
    top.className = "filter-top";

    const label = document.createElement("span");
    label.innerText = name;

    const value = document.createElement("span");
    value.innerText = data.value;

    const slider = document.createElement("input");
    slider.type = "range";
    slider.min = data.min;
    slider.max = data.max;
    slider.value = data.value;

    slider.addEventListener("input", () => {
        filters[name].value = Number(slider.value);
        value.innerText = slider.value;
        applyFilters();
    });

    sliderMap[name] = slider;
    valueMap[name] = value;

    top.append(label, value);
    div.append(top, slider);

    return div;
}

Object.keys(filters).forEach(name => {
    filtersContainer.appendChild(createFilter(name, filters[name]));
});

const presetsContainer = document.createElement("div");
presetsContainer.className = "presets-grid";
panel.appendChild(presetsContainer);

function createPreset(name, config) {
    const card = document.createElement("div");
    card.className = "preset-card";

    const preview = document.createElement("div");
    preview.className = "preset-preview";

    const label = document.createElement("p");
    label.innerText = name;

    card.append(preview, label);

    card.addEventListener("click", () => {

        Object.keys(filters).forEach(key => {
            filters[key].value = defaultFilters[key].value;
        });

        Object.keys(config).forEach(key => {
            filters[key].value = config[key];
        });

        updateSliders();
        applyFilters();
    });

    return card;
}

Object.keys(presets).forEach(name => {
    presetsContainer.appendChild(createPreset(name, presets[name]));
});

input.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = (event) => {
        const dataURL = event.target.result;

        loadImage(dataURL);
    };

    reader.readAsDataURL(file);
});

document.addEventListener("dragover", (e) => e.preventDefault());

document.addEventListener("drop", (e) => {
    e.preventDefault();

    const file = e.dataTransfer.files[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = (event) => {
        const dataURL = event.target.result;

        localStorage.setItem("savedImage", dataURL);
        loadImage(dataURL);
    };

    reader.readAsDataURL(file);
});

function loadImage(src) {
    const img = new Image();

    img.onload = () => {
        image = img;
        canvas.width = img.width;
        canvas.height = img.height;

        placeholder.style.display = "none";

        resetFilters();
        applyFilters();
    };

    img.src = src;
}



function applyFilters() {
    if (!image) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (showOriginal) {
        ctx.filter = "none";
    } else {
        ctx.filter = `
            brightness(${filters.brightness.value}%)
            contrast(${filters.contrast.value}%)
            saturate(${filters.saturation.value}%)
            hue-rotate(${filters.hueRotation.value}deg)
            blur(${filters.blur.value}px)
            grayscale(${filters.grayscale.value}%)
            sepia(${filters.sepia.value}%)
            opacity(${filters.opacity.value}%)
            invert(${filters.invert.value}%)
        `;
    }

    ctx.drawImage(image, 0, 0);

    saveState();
}

function updateSliders() {
    Object.keys(sliderMap).forEach(key => {
        sliderMap[key].value = filters[key].value;
        valueMap[key].innerText = filters[key].value;
    });
}

function resetFilters() {
    Object.keys(filters).forEach(key => {
        filters[key].value = defaultFilters[key].value;
    });

    updateSliders();
}

function saveState() {
    if (!image) return;

    history.push(canvas.toDataURL("image/png"));

    if (history.length > 20) history.shift();

    redoStack = [];
}

const undoBtn = document.createElement("button");
undoBtn.innerText = "Undo";
undoBtn.className = "btn";
controls.appendChild(undoBtn);

undoBtn.addEventListener("click", () => {
    if (history.length <= 1) return;

    redoStack.push(history.pop());

    const img = new Image();
    img.src = history[history.length - 1];

    img.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
    };
});

const redoBtn = document.createElement("button");
redoBtn.innerText = "Redo";
redoBtn.className = "btn";
controls.appendChild(redoBtn);

redoBtn.addEventListener("click", () => {
    if (!redoStack.length) return;

    const src = redoStack.pop();
    history.push(src);

    const img = new Image();
    img.src = src;

    img.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
    };
});


resetBtn.addEventListener("click", () => {
    resetFilters();
    applyFilters();
});

downloadBtn.addEventListener("click", () => {
    if (!image) return;

    const link = document.createElement("a");
    link.download = "edited.png";
    link.href = canvas.toDataURL("image/png");

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
});

toggleBtn.addEventListener("click", () => {
    showOriginal = !showOriginal;
    applyFilters();
});
/*
  ==================================================
  ZONA EDITABLE · EL ESQUEMA DE LA ENERGÍA
  ==================================================
  - "energies" son las fichas que hay que arrastrar. Las que comparten
    "group" son intercambiables (por ejemplo, las tres mecánicas).
  - "slots" son los recuadros del esquema. "accept" indica qué grupo va en
    cada uno. Las posiciones (left, top, width, height) están en % del esquema.
  - "regions" son los fondos y títulos del esquema, en el orden en que se pintan.
  - Cada energía bien colocada suma 1 punto.
*/
const boardPart = {
  energies: [
    { id: "eolica", text: "Eólica", group: "mecanica" },
    { id: "hidraulica", text: "Hidráulica", group: "mecanica" },
    { id: "mareomotriz", text: "Mareomotriz / undimotriz", group: "mecanica" },
    { id: "fotovoltaica", text: "Solar fotovoltaica", group: "fotovoltaica" },
    { id: "solartermica", text: "Solar térmica", group: "solartermica" },
    { id: "geotermia", text: "Geotermia", group: "geotermia" },
    { id: "biomasa", text: "Biomasa y derivados", group: "biomasa" },
    { id: "fosiles", text: "Combustibles fósiles", group: "fosiles" },
    { id: "nuclear", text: "Nuclear", group: "nuclear" }
  ],

  regions: [
    { cls: "r-renovables", pos: [2, 4, 47.5, 92], title: "RENOVABLES", size: "t-xl", titleTop: 5 },
    { cls: "r-norenovables", pos: [51, 4, 47, 92], title: "NO RENOVABLES", size: "t-xl", titleTop: 5 },
    { cls: "r-mecanicas", pos: [3.5, 19, 24.5, 51], title: "MECÁNICAS", size: "t-lg", titleTop: 7 },
    { cls: "r-termicas", pos: [29.5, 19, 67.5, 74], title: "TÉRMICAS", size: "t-md", titleTop: 2.5 },
    { cls: "r-combustion", pos: [31.5, 25, 63.5, 33], title: "COMBUSTIÓN", size: "t-md", titleTop: 6 },
    { cls: "r-biomasa", pos: [33, 28.5, 15.5, 27] },
    { cls: "r-fosiles", pos: [50, 32, 42.5, 23.5] },
    { cls: "r-nuclear", pos: [52.5, 63, 41.5, 25] },
    { cls: "r-solar", pos: [3.5, 72, 44.5, 20], title: "SOLAR", size: "t-lg", titleTop: 33 },
    { cls: "r-solartermica", pos: [30, 72, 18, 20] }
  ],

  slots: [
    { id: "s-mec1", accept: "mecanica", pos: [5, 30, 11, 17], desc: "Generación eléctrica", answer: "eólica, hidráulica o mareomotriz" },
    { id: "s-mec2", accept: "mecanica", pos: [16.5, 30, 11, 17], desc: "Generación eléctrica", answer: "eólica, hidráulica o mareomotriz" },
    { id: "s-mec3", accept: "mecanica", pos: [7, 50, 18, 16], desc: "Generación eléctrica", answer: "eólica, hidráulica o mareomotriz" },
    { id: "s-biomasa", accept: "biomasa", pos: [34, 31.5, 13.5, 23], desc: "Para las mismas tecnologías que las fósiles", answer: "biomasa y derivados" },
    { id: "s-fosiles", accept: "fosiles", pos: [52, 33.5, 38.5, 21], desc: "Ciclos combinados, motores de combustión interna (transporte y generación eléctrica), calderas (generación eléctrica y calefacción), industria, estufas…", answer: "combustibles fósiles" },
    { id: "s-geotermia", accept: "geotermia", pos: [32, 59, 15, 12.5], desc: "Calor y generación eléctrica", answer: "geotermia" },
    { id: "s-nuclear", accept: "nuclear", pos: [58, 66, 30, 19], desc: "Generación eléctrica y calor", answer: "nuclear" },
    { id: "s-fotovoltaica", accept: "fotovoltaica", pos: [4.5, 75, 15.5, 15], desc: "Generación eléctrica", answer: "solar fotovoltaica" },
    { id: "s-solartermica", accept: "solartermica", pos: [31, 74, 16, 16.5], desc: "Calor y generación eléctrica", answer: "solar térmica" }
  ]
};

// Mensajes finales según el porcentaje de aciertos
const results = [
  { min: 0.8, message: "¡Excelente trabajo! Lo tienes todo en su sitio.", emoji: "👍", good: true, confetti: true },
  { min: 0.5, message: "¡Enhorabuena! Has aprobado, pero aún puedes mejorar.", emoji: "📚✏️", good: true, confetti: true },
  { min: 0, message: "Necesitas seguir practicando. ¡Vuelve a ver el vídeo y lo conseguirás!", emoji: "💪", good: false, confetti: false }
];

/* ================================================== */

const $ = (id) => document.getElementById(id);
const app = document.querySelector(".app");
const screens = {
  start: $("start-screen"),
  board: $("board-screen"),
  result: $("result-screen")
};

const TOTAL = boardPart.energies.length;
let score = 0;

function showScreen(name) {
  Object.values(screens).forEach((s) => s.classList.remove("active", "fade-out"));
  screens[name].classList.add("active");
  app.classList.toggle("wide", name === "board");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function setScore(value) {
  score = value;
  $("board-score").textContent = score;
}

/* ---------- ESQUEMA ---------- */

const board = {
  placements: {}, // slotId -> energyId
  selected: null,
  checked: false
};

const boardEl = $("board");
const bankEl = $("chip-bank");
const checkBtn = $("board-check-btn");
const boardNextBtn = $("board-next-btn");
const boardFeedbackEl = $("board-feedback");

function pct([l, t, w, h]) {
  return `left:${l}%;top:${t}%;width:${w}%;height:${h}%`;
}

function buildBoard() {
  boardEl.innerHTML = "";
  boardPart.regions.forEach((r) => {
    const div = document.createElement("div");
    div.className = `region ${r.cls}`;
    div.style.cssText = pct(r.pos);
    if (r.title) {
      const title = document.createElement("div");
      title.className = `region-title ${r.size}`;
      title.style.top = `${r.titleTop}%`;
      title.textContent = r.title;
      div.appendChild(title);
    }
    boardEl.appendChild(div);
  });

  boardPart.slots.forEach((s) => {
    const slot = document.createElement("div");
    slot.className = "slot";
    slot.style.cssText = pct(s.pos);
    slot.dataset.slot = s.id;

    const drop = document.createElement("div");
    drop.className = "slot-drop";
    drop.dataset.slot = s.id;
    drop.tabIndex = 0;
    drop.setAttribute("role", "button");
    drop.setAttribute("aria-label", `Recuadro: ${s.desc}`);
    drop.addEventListener("click", (e) => {
      if (e.target.closest(".energy-chip")) return;
      if (board.selected) placeEnergy(board.selected, s.id);
    });
    drop.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && board.selected && !e.target.closest(".energy-chip")) {
        e.preventDefault();
        placeEnergy(board.selected, s.id);
      }
    });

    const desc = document.createElement("div");
    desc.className = "slot-desc";
    desc.textContent = s.desc;

    slot.append(drop, desc);
    boardEl.appendChild(slot);
  });
}

function slotOf(energyId) {
  return Object.keys(board.placements).find((k) => board.placements[k] === energyId) || null;
}

function makeChip(energy) {
  const chip = document.createElement("button");
  chip.type = "button";
  chip.className = "energy-chip";
  chip.dataset.energy = energy.id;
  chip.textContent = energy.text;
  chip.disabled = board.checked;
  if (board.selected === energy.id) chip.classList.add("selected");
  chip.addEventListener("pointerdown", (e) => startPointer(e, energy.id, chip));
  chip.addEventListener("click", (e) => {
    // Teclado (Enter / espacio): seleccionar la ficha
    if (e.detail === 0) toggleSelect(energy.id);
  });
  return chip;
}

function renderBoardState() {
  bankEl.innerHTML = "";
  boardPart.energies.forEach((energy) => {
    if (!slotOf(energy.id)) bankEl.appendChild(makeChip(energy));
  });
  bankEl.classList.toggle("empty", bankEl.children.length === 0 && !board.checked);
  bankEl.hidden = board.checked && bankEl.children.length === 0;

  boardEl.querySelectorAll(".slot-drop").forEach((drop) => {
    drop.innerHTML = "";
    const energyId = board.placements[drop.dataset.slot];
    if (energyId) {
      drop.appendChild(makeChip(boardPart.energies.find((e) => e.id === energyId)));
    } else {
      drop.textContent = "?";
    }
    drop.classList.toggle("ready", Boolean(board.selected) && !board.checked);
  });

  const placed = Object.keys(board.placements).length;
  $("board-progress").style.width = `${(placed / boardPart.energies.length) * 100}%`;
  checkBtn.disabled = board.checked || placed < boardPart.energies.length;
}

function toggleSelect(energyId) {
  if (board.checked) return;
  board.selected = board.selected === energyId ? null : energyId;
  renderBoardState();
}

function placeEnergy(energyId, slotId) {
  if (board.checked) return;
  const fromSlot = slotOf(energyId);
  const occupant = board.placements[slotId];
  if (fromSlot) delete board.placements[fromSlot];
  if (occupant && occupant !== energyId && fromSlot) {
    board.placements[fromSlot] = occupant; // intercambio
  }
  board.placements[slotId] = energyId;
  board.selected = null;
  renderBoardState();
}

function returnToBank(energyId) {
  if (board.checked) return;
  const fromSlot = slotOf(energyId);
  if (fromSlot) delete board.placements[fromSlot];
  board.selected = null;
  renderBoardState();
}

bankEl.addEventListener("click", (e) => {
  if (e.target === bankEl && board.selected && slotOf(board.selected)) returnToBank(board.selected);
});

// Arrastrar con ratón, dedo o lápiz (pointer events)
let drag = null;

function startPointer(e, energyId, chip) {
  if (board.checked || e.button > 0) return;
  drag = { energyId, chip, x: e.clientX, y: e.clientY, active: false, ghost: null, over: null };
  window.addEventListener("pointermove", movePointer);
  window.addEventListener("pointerup", endPointer);
  window.addEventListener("pointercancel", cancelPointer);
}

function dropTargetAt(x, y) {
  const el = document.elementFromPoint(x, y);
  if (!el) return null;
  const drop = el.closest(".slot-drop");
  if (drop) return { type: "slot", el: drop };
  if (el.closest("#chip-bank")) return { type: "bank", el: bankEl };
  return null;
}

function movePointer(e) {
  if (!drag) return;
  if (!drag.active) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
    drag.active = true;
    drag.ghost = drag.chip.cloneNode(true);
    drag.ghost.classList.add("drag-ghost");
    drag.ghost.classList.remove("selected");
    drag.ghost.style.fontSize = getComputedStyle(drag.chip).fontSize;
    document.body.appendChild(drag.ghost);
    drag.chip.classList.add("dragging-source");
  }
  e.preventDefault();
  drag.ghost.style.left = `${e.clientX}px`;
  drag.ghost.style.top = `${e.clientY}px`;
  const target = dropTargetAt(e.clientX, e.clientY);
  const overEl = target && target.type === "slot" ? target.el : null;
  if (drag.over && drag.over !== overEl) drag.over.classList.remove("hover");
  if (overEl) overEl.classList.add("hover");
  drag.over = overEl;
}

function cleanupPointer() {
  window.removeEventListener("pointermove", movePointer);
  window.removeEventListener("pointerup", endPointer);
  window.removeEventListener("pointercancel", cancelPointer);
  if (drag) {
    if (drag.ghost) drag.ghost.remove();
    if (drag.over) drag.over.classList.remove("hover");
    drag.chip.classList.remove("dragging-source");
  }
  drag = null;
}

function endPointer(e) {
  if (!drag) return;
  const { energyId, active } = drag;
  const target = active ? dropTargetAt(e.clientX, e.clientY) : null;
  cleanupPointer();
  if (!active) {
    toggleSelect(energyId);
  } else if (target && target.type === "slot") {
    placeEnergy(energyId, target.el.dataset.slot);
  } else if (target && target.type === "bank") {
    returnToBank(energyId);
  } else {
    renderBoardState();
  }
}

function cancelPointer() {
  cleanupPointer();
  renderBoardState();
}

function checkBoard() {
  if (board.checked) return;
  board.checked = true;
  board.selected = null;
  renderBoardState();

  let correct = 0;
  boardPart.slots.forEach((s) => {
    const energy = boardPart.energies.find((e) => e.id === board.placements[s.id]);
    const ok = energy && energy.group === s.accept;
    const drop = boardEl.querySelector(`.slot-drop[data-slot="${s.id}"]`);
    drop.classList.add(ok ? "correct" : "incorrect");
    if (ok) {
      correct += 1;
    } else {
      const fix = document.createElement("div");
      fix.className = "slot-fix";
      fix.textContent = `Aquí va: ${s.answer}`;
      drop.parentElement.appendChild(fix);
    }
  });

  setScore(score + correct);
  const n = boardPart.energies.length;
  boardFeedbackEl.className = "feedback";
  if (correct === n) {
    boardFeedbackEl.textContent = `¡Perfecto! Has colocado bien las ${n} energías.`;
    boardFeedbackEl.classList.add("correct");
  } else {
    boardFeedbackEl.textContent = `Has colocado bien ${correct} de ${n} energías. Revisa las que están en rojo.`;
    boardFeedbackEl.classList.add(correct >= n / 2 ? "correct" : "incorrect");
  }
  checkBtn.classList.add("hidden");
  boardNextBtn.classList.remove("hidden");
}

function startBoard() {
  board.placements = {};
  board.selected = null;
  board.checked = false;
  boardFeedbackEl.textContent = "";
  boardFeedbackEl.className = "feedback";
  checkBtn.classList.remove("hidden");
  boardNextBtn.classList.add("hidden");
  buildBoard();
  renderBoardState();
  showScreen("board");
}

checkBtn.addEventListener("click", checkBoard);
boardNextBtn.addEventListener("click", showFinalResult);

/* ---------- INICIO Y RESULTADO ---------- */

function showFinalResult() {
  const result = results.find((r) => score / TOTAL >= r.min);
  const msg = $("result-message");
  const final = $("final-score");
  msg.classList.remove("score-good", "score-bad");
  final.classList.remove("score-good", "score-bad");
  msg.textContent = result.message;
  final.textContent = `${score} / ${TOTAL} ${result.emoji}`;
  const cls = result.good ? "score-good" : "score-bad";
  msg.classList.add(cls);
  final.classList.add(cls);
  showScreen("result");
  if (result.confetti) createConfetti();
}

function createConfetti() {
  const colors = ["#4898c8", "#98c8e8", "#f8d838", "#e84858", "#78c898", "#3f9a6b"];
  for (let i = 0; i < 150; i += 1) {
    const c = document.createElement("div");
    c.className = "confetti";
    c.style.left = `${Math.random() * 100}vw`;
    const delay = Math.random() * 2;
    const duration = Math.random() * 3 + 2;
    c.style.setProperty("--drift", `${Math.random() * 40 - 20}px`);
    c.style.animation = `fall ${duration}s ease forwards ${delay}s`;
    c.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    document.body.appendChild(c);
    setTimeout(() => c.remove(), (delay + duration + 0.5) * 1000);
  }
}

$("start-btn").addEventListener("click", () => {
  screens.start.classList.add("fade-out");
  setTimeout(() => {
    setScore(0);
    startBoard();
  }, 300);
});

$("restart-btn").addEventListener("click", () => {
  setScore(0);
  showScreen("start");
});

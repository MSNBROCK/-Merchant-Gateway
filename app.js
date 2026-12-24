const $ = (id) => document.getElementById(id);
const STORAGE_KEY = "brockBankDemoRequest";
let currentCode = "";
let timerHandle = null;

function generateCode() {
  currentCode = String(Math.floor(1000 + Math.random() * 9000));
  $("generatedCode").textContent = currentCode;
}
generateCode();
$("refreshCode").addEventListener("click", generateCode);

$("loginForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const id = $("customerId").value.trim().toUpperCase();
  const password = $("password").value;
  const code = $("accessCode").value.trim();
  if (id === "BROCK1001" && password === "demo123" && code === currentCode) {
    $("loginView").classList.add("hidden");
    $("appView").classList.remove("hidden");
    $("logoutBtn").classList.remove("hidden");
    $("loginError").textContent = "";
    showTab("withdraw");
    renderSavedRequest();
  } else {
    $("loginError").textContent = "Details or access code are incorrect. Use the sample customer credentials.";
    generateCode();
    $("accessCode").value = "";
  }
});

$("logoutBtn").addEventListener("click", () => {
  stopTimer();
  $("appView").classList.add("hidden");
  $("loginView").classList.remove("hidden");
  $("logoutBtn").classList.add("hidden");
  $("loginForm").reset();
  generateCode();
});

function showTab(name) {
  ["withdraw","documents","tracking","transactions","statement"].forEach(tab => {
    $(tab + "Tab").classList.toggle("hidden", tab !== name);
  });
  document.querySelectorAll(".service").forEach(btn => btn.classList.toggle("active-service", btn.dataset.tab === name));
}
document.querySelectorAll(".service").forEach(btn => btn.addEventListener("click", () => showTab(btn.dataset.tab)));

$("withdrawForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const amount = Number($("amount").value);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 250000) {
    $("withdrawMessage").textContent = "Enter a demo amount between ₹1 and ₹2,50,000.";
    $("withdrawMessage").classList.remove("hidden");
    return;
  }
  const draft = { amount, method: $("withdrawMethod").value, reference: $("reference").value.trim(), note: $("note").value.trim() };
  sessionStorage.setItem("brockBankDraft", JSON.stringify(draft));
  $("documentsTab").classList.remove("hidden");
  showTab("documents");
  $("docName").value = "Shreyas Demo";
});

$("backToWithdrawal").addEventListener("click", () => showTab("withdraw"));
$("sampleFile").addEventListener("change", () => {
  const file = $("sampleFile").files[0];
  $("fileName").textContent = file ? `Selected: ${file.name} (not uploaded)` : "No file selected. File stays in this browser and is not transmitted.";
});

$("documentsForm").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!$("confirmDetails").checked || !$("agreeTerms").checked) return;
  const draft = JSON.parse(sessionStorage.getItem("brockBankDraft") || "null");
  if (!draft) { showTab("withdraw"); return; }
  const request = {
    ...draft,
    id: "BB-" + Math.random().toString(36).slice(2, 8).toUpperCase(),
    submittedAt: Date.now(),
    documentName: $("docName").value.trim(),
    documentType: $("docType").value,
    documentRef: $("docRef").value.trim(),
    nominee: $("nominee").value.trim()
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(request));
  sessionStorage.removeItem("brockBankDraft");
  addTransaction(request);
  renderSavedRequest();
  showTab("tracking");
});

function addTransaction(request) {
  const row = document.createElement("tr");
  const values = ["Demo withdrawal request", new Date(request.submittedAt).toLocaleDateString("en-IN"), "Debit request", "₹" + request.amount.toLocaleString("en-IN", {minimumFractionDigits:2}), "Submitted"];
  values.forEach((value, index) => {
    const td = document.createElement("td");
    td.textContent = value;
    if (index === 4) { const pill = document.createElement("span"); pill.className = "pill success"; pill.textContent = value; td.textContent = ""; td.appendChild(pill); }
    row.appendChild(td);
  });
  $("transactionRows").prepend(row);
  $("statementCount").textContent = $("transactionRows").children.length + " entries";
}

function renderSavedRequest() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return;
  const request = JSON.parse(saved);
  $("trackAmount").textContent = "₹" + request.amount.toLocaleString("en-IN", {minimumFractionDigits:2});
  $("requestId").textContent = request.id;
  startTimer(request.submittedAt);
}

function startTimer(startedAt) {
  stopTimer();
  const duration = 34 * 24 * 60 * 60 * 1000;
  const milestones = [0, 1, 7, 21, 34];
  const update = () => {
    const elapsed = Math.max(0, Date.now() - startedAt);
    const remaining = Math.max(0, duration - elapsed);
    const days = Math.floor(remaining / 86400000);
    const hours = Math.floor((remaining % 86400000) / 3600000);
    const minutes = Math.floor((remaining % 3600000) / 60000);
    const seconds = Math.floor((remaining % 60000) / 1000);
    $("countdown").textContent = `${days}d ${String(hours).padStart(2,"0")}h ${String(minutes).padStart(2,"0")}m ${String(seconds).padStart(2,"0")}s`;
    const pct = Math.min(100, Math.floor(elapsed / duration * 100));
    $("progressPercent").textContent = pct + "%";
    $("elapsedText").textContent = `${Math.min(34, Math.floor(elapsed / 86400000))} of 34 demo days elapsed`;
    const items = document.querySelectorAll(".timeline-item");
    const elapsedDays = elapsed / 86400000;
    items.forEach((item, index) => {
      const done = elapsedDays >= milestones[index];
      item.classList.toggle("done", done);
      item.querySelector("time").textContent = done ? "Complete" : "Pending";
    });
  };
  update();
  timerHandle = setInterval(update, 1000);
}
function stopTimer() { if (timerHandle) clearInterval(timerHandle); timerHandle = null; }

$("newRequest").addEventListener("click", () => {
  showTab("withdraw");
  $("withdrawForm").reset();
  $("documentsForm").reset();
  $("fileName").textContent = "No file selected. File stays in this browser and is not transmitted.";
});
$("printStatement").addEventListener("click", () => window.print());

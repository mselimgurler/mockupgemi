// ==========================================
// VESSELHQ - INTERACTIVE MOCKUP CONTROLLER
// ==========================================

// --- Initial Mock Data ---
const DEFAULT_VESSELS = [
  {
    id: "9348201",
    name: "MALTA TRADER",
    imo: "9348201",
    callsign: "9HA3928",
    type: "Kargo",
    gt: 54000,
    nt: 28000,
    status: "Aktif",
    owner: "Vanguard Maritime Co.",
    shares: 64,
    regDate: "2024-05-15",
    mortgageBank: "Mediterranean Credit Bank",
    mortgageAmount: 18000000,
    surveys: [
      { date: "2025-05-10", type: "Ara Dönem Denetimi", findings: "Yok", status: "Tamamlandı" },
      { date: "2026-04-12", type: "Yıllık Güvenlik Sörveyi", findings: "Can filikasında ufak hidrolik sızıntısı", status: "Beklemede" }
    ],
    coordinates: { x: 35, y: 55 } // Map simulation coordinates in %
  },
  {
    id: "9811277",
    name: "OCEANIC LILY",
    imo: "9811277",
    callsign: "T8A1902",
    type: "Tanker",
    gt: 104000,
    nt: 62000,
    status: "Aktif",
    owner: "Lily Tanker Ltd.",
    shares: 48,
    regDate: "2025-01-10",
    mortgageBank: "Oceanic Capital Partners",
    mortgageAmount: 35000000,
    surveys: [
      { date: "2025-11-20", type: "Yıllık Güvenlik Sörveyi", findings: "Yok", status: "Tamamlandı" }
    ],
    coordinates: { x: 72, y: 38 }
  },
  {
    id: "9110234",
    name: "GOLDEN EAGLE",
    imo: "9110234",
    callsign: "3ECE9",
    type: "Yat",
    gt: 1200,
    nt: 450,
    status: "Askıda",
    owner: "Eagle Luxury Cruises",
    shares: 64,
    regDate: "2023-11-20",
    mortgageBank: "",
    mortgageAmount: 0,
    surveys: [
      { date: "2024-10-05", type: "Yıllık Güvenlik Sörveyi", findings: "Yangın söndürme ekipmanında süresi dolmuş tüpler", status: "Beklemede" }
    ],
    coordinates: { x: 18, y: 22 }
  }
];

const DEFAULT_LOGS = [
  { time: getFormattedTime(), type: "audit-create", desc: "Sistem veri tabanı varsayılan gemilerle başlatıldı." }
];

// --- State Management ---
let state = {
  vessels: [],
  logs: [],
  currentUser: null,
  activeVesselId: null
};

// --- Helper Functions ---
function getFormattedTime() {
  const now = new Date();
  return now.toISOString().replace('T', ' ').substring(0, 16);
}

function loadState() {
  const savedVessels = localStorage.getItem("vhq_vessels");
  const savedLogs = localStorage.getItem("vhq_logs");
  
  if (savedVessels) {
    state.vessels = JSON.parse(savedVessels);
  } else {
    state.vessels = DEFAULT_VESSELS;
    saveVessels();
  }

  if (savedLogs) {
    state.logs = JSON.parse(savedLogs);
  } else {
    state.logs = DEFAULT_LOGS;
    saveLogs();
  }
}

function saveVessels() {
  localStorage.setItem("vhq_vessels", JSON.stringify(state.vessels));
}

function saveLogs() {
  localStorage.setItem("vhq_logs", JSON.stringify(state.logs));
}

function logEvent(type, desc) {
  const newLog = {
    time: getFormattedTime(),
    type: type, // 'audit-create', 'audit-update', 'audit-alert'
    desc: desc
  };
  state.logs.unshift(newLog);
  saveLogs();
  renderLogs();
}

// --- Navigation / Routing ---
function switchPage(targetPageId) {
  const sections = document.querySelectorAll(".page-section");
  const navItems = document.querySelectorAll(".nav-item");
  const pageTitle = document.getElementById("current-page-title");
  
  sections.forEach(section => {
    section.classList.remove("active");
    if (section.id === targetPageId) {
      section.classList.add("active");
    }
  });

  navItems.forEach(item => {
    item.classList.remove("active");
    if (item.getAttribute("data-target") === targetPageId) {
      item.classList.add("active");
    }
  });

  // Update Page Title in Header
  const titles = {
    "dashboard": "Kontrol Paneli",
    "directory": "Gemi Sicili",
    "registration": "Yeni Gemi Kaydı",
    "vessel-details": "Gemi Detayları",
    "audit-log": "Denetim İzleri (Security Logs)"
  };
  pageTitle.textContent = titles[targetPageId] || "VesselHQ";
}

// --- Render Logic ---

function renderDashboard() {
  // 1. Stats Calculations
  const totalVessels = state.vessels.length;
  const totalTonnage = state.vessels.reduce((sum, v) => sum + Number(v.gt), 0);
  
  let activeSurveys = 0;
  let openDeficiencies = 0;
  
  state.vessels.forEach(v => {
    v.surveys.forEach(s => {
      activeSurveys++;
      if (s.findings !== "Yok" && s.status === "Beklemede") {
        openDeficiencies++;
      }
    });
  });

  document.getElementById("stat-total-vessels").textContent = totalVessels;
  document.getElementById("stat-total-tonnage").textContent = totalTonnage.toLocaleString();
  document.getElementById("stat-active-surveys").textContent = activeSurveys;
  document.getElementById("stat-open-deficiencies").textContent = openDeficiencies;

  // 2. Charts (Donut calculations using SVG)
  const types = { Tanker: 0, Kargo: 0, Yat: 0 };
  state.vessels.forEach(v => {
    if (types[v.type] !== undefined) types[v.type]++;
  });

  document.getElementById("txt-tanker-cnt").textContent = types.Tanker;
  document.getElementById("txt-cargo-cnt").textContent = types.Kargo;
  document.getElementById("txt-yacht-cnt").textContent = types.Yat;

  const totalTypes = totalVessels || 1;
  const tankerPercent = (types.Tanker / totalTypes) * 100;
  const cargoPercent = (types.Kargo / totalTypes) * 100;
  const yachtPercent = (types.Yat / totalTypes) * 100;

  // Calculate Dasharrays: circumference of circle r=60 is ~377 (2 * pi * r)
  const circ = 377;
  const tankerDash = (tankerPercent / 100) * circ;
  const cargoDash = (cargoPercent / 100) * circ;
  const yachtDash = (yachtPercent / 100) * circ;

  document.getElementById("chart-tanker").setAttribute("stroke-dasharray", `${tankerDash} ${circ - tankerDash}`);
  
  document.getElementById("chart-cargo").setAttribute("stroke-dasharray", `${cargoDash} ${circ - cargoDash}`);
  document.getElementById("chart-cargo").setAttribute("stroke-dashoffset", -tankerDash);
  
  document.getElementById("chart-yacht").setAttribute("stroke-dasharray", `${yachtDash} ${circ - yachtDash}`);
  document.getElementById("chart-yacht").setAttribute("stroke-dashoffset", -(tankerDash + cargoDash));

  // 3. Map Vessel Dots
  const mapElement = document.getElementById("live-map");
  // Clear old vessel dots (keep sea lines)
  const dots = mapElement.querySelectorAll(".vessel-dot");
  dots.forEach(d => d.remove());

  state.vessels.forEach(v => {
    const dot = document.createElement("div");
    dot.className = "vessel-dot";
    dot.style.left = `${v.coordinates.x}%`;
    dot.style.top = `${v.coordinates.y}%`;
    
    dot.innerHTML = `
      <div class="tooltip">
        <strong>${v.name}</strong><br>
        IMO: ${v.imo}<br>
        Tipi: ${v.type}<br>
        Hız: 12.4 knots
      </div>
    `;

    dot.addEventListener("click", () => {
      showVesselDetails(v.id);
    });

    mapElement.appendChild(dot);
  });

  // 4. Recent Vessels Table
  const recentList = document.getElementById("recent-vessels-list");
  recentList.innerHTML = "";
  
  // Sort by regDate or just show last 3 items
  const sortedVessels = [...state.vessels].slice(-3).reverse();
  
  sortedVessels.forEach(v => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${v.name}</strong></td>
      <td>${v.imo}</td>
      <td>${v.type}</td>
      <td>${Number(v.gt).toLocaleString()}</td>
      <td><span class="badge ${v.status === 'Aktif' ? 'badge-green' : 'badge-gold'}">${v.status}</span></td>
    `;
    tr.addEventListener("click", () => showVesselDetails(v.id));
    recentList.appendChild(tr);
  });
}

function renderDirectory() {
  const searchVal = document.getElementById("vessel-search-input").value.toLowerCase();
  const filterType = document.getElementById("filter-vessel-type").value;
  const filterStatus = document.getElementById("filter-vessel-status").value;
  
  const tbody = document.getElementById("full-vessels-list");
  tbody.innerHTML = "";

  const filtered = state.vessels.filter(v => {
    const matchesSearch = v.name.toLowerCase().includes(searchVal) || v.imo.includes(searchVal);
    const matchesType = !filterType || v.type === filterType;
    const matchesStatus = !filterStatus || v.status === filterStatus;
    return matchesSearch && matchesType && matchesStatus;
  });

  filtered.forEach(v => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><strong>${v.name}</strong></td>
      <td>${v.imo}</td>
      <td>${v.callsign}</td>
      <td>${v.type}</td>
      <td>${Number(v.gt).toLocaleString()}</td>
      <td><span class="badge ${v.status === 'Aktif' ? 'badge-green' : 'badge-gold'}">${v.status}</span></td>
      <td>
        <button class="btn btn-secondary" style="padding: 6px 12px; font-size:12px; width:auto;">
          İncele <i class="fa-solid fa-arrow-right-long" style="font-size:10px;"></i>
        </button>
      </td>
    `;
    
    tr.addEventListener("click", () => showVesselDetails(v.id));
    tbody.appendChild(tr);
  });
}

function showVesselDetails(vesselId) {
  const vessel = state.vessels.find(v => v.id === vesselId);
  if (!vessel) return;

  state.activeVesselId = vesselId;
  
  // Set Main Titles
  document.getElementById("detail-vessel-name").textContent = vessel.name;
  document.getElementById("detail-vessel-imo-badge").textContent = `IMO: ${vessel.imo}`;
  
  const statusBadge = document.getElementById("detail-vessel-status");
  statusBadge.textContent = vessel.status;
  statusBadge.className = `badge ${vessel.status === 'Aktif' ? 'badge-green' : 'badge-gold'}`;

  // Populate Tab 1: Specs
  document.getElementById("spec-name").textContent = vessel.name;
  document.getElementById("spec-imo").textContent = vessel.imo;
  document.getElementById("spec-callsign").textContent = vessel.callsign;
  document.getElementById("spec-type").textContent = vessel.type;
  document.getElementById("spec-gt").textContent = Number(vessel.gt).toLocaleString();
  document.getElementById("spec-nt").textContent = Number(vessel.nt).toLocaleString();
  document.getElementById("spec-regdate").textContent = vessel.regDate;

  // Populate Tab 2: Ownership & Mortgage
  document.getElementById("owner-detail-name").textContent = vessel.owner;
  document.getElementById("owner-detail-shares").textContent = `${vessel.shares} / 64`;
  
  const mBank = document.getElementById("mortgage-detail-bank");
  const mAmount = document.getElementById("mortgage-detail-amount");
  if (vessel.mortgageBank) {
    mBank.textContent = vessel.mortgageBank;
    mAmount.textContent = `$${Number(vessel.mortgageAmount).toLocaleString()}`;
  } else {
    mBank.textContent = "İpotek bulunmamaktadır.";
    mAmount.textContent = "-";
  }

  // Populate Tab 3: Surveys
  renderSurveys(vessel);

  // Switch tab navigation back to specs
  const tabBtns = document.querySelectorAll("#vessel-details .tab-btn");
  const tabContents = document.querySelectorAll("#vessel-details .tab-content");
  tabBtns.forEach(b => b.classList.remove("active"));
  tabContents.forEach(c => c.classList.remove("active"));
  
  document.querySelector("[data-tab='specs']").classList.add("active");
  document.getElementById("tab-specs").classList.add("active");

  switchPage("vessel-details");
}

function renderSurveys(vessel) {
  const tbody = document.getElementById("vessel-surveys-body");
  tbody.innerHTML = "";

  if (vessel.surveys.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; color:var(--text-muted);">Kayıtlı denetim bulunmamaktadır.</td></tr>`;
    return;
  }

  vessel.surveys.forEach(s => {
    const isCompleted = s.status === "Tamamlandı";
    const hasDeficiencies = s.findings !== "Yok";
    
    let statusClass = "badge-green";
    if (!isCompleted) {
      statusClass = hasDeficiencies ? "badge-red" : "badge-gold";
    }

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${s.date}</td>
      <td>${s.type}</td>
      <td>${s.findings}</td>
      <td><span class="badge ${statusClass}">${s.status}</span></td>
    `;
    tbody.appendChild(tr);
  });
}

function renderLogs() {
  const container = document.getElementById("audit-log-container");
  container.innerHTML = "";

  if (state.logs.length === 0) {
    container.innerHTML = `<div style="text-align:center; color:var(--text-muted); padding: 40px;">Kayıt bulunmuyor.</div>`;
    return;
  }

  state.logs.forEach(l => {
    let icon = "fa-solid fa-info";
    if (l.type === "audit-create") icon = "fa-solid fa-plus";
    if (l.type === "audit-alert") icon = "fa-solid fa-triangle-exclamation";
    if (l.type === "audit-update") icon = "fa-solid fa-pen-to-square";

    const item = document.createElement("div");
    item.className = `audit-item ${l.type}`;
    item.innerHTML = `
      <div class="audit-details">
        <div class="audit-icon">
          <i class="${icon}"></i>
        </div>
        <div class="audit-desc">
          <p>${l.desc}</p>
          <span>Sistem Olayı</span>
        </div>
      </div>
      <div class="audit-time">${l.time}</div>
    `;
    container.appendChild(item);
  });
}

// --- Event Listeners Setups ---

function setupEventListeners() {
  
  // 1. Authentication Form Submit
  document.getElementById("login-form").addEventListener("submit", function(e) {
    e.preventDefault();
    
    const user = document.getElementById("username").value;
    const pass = document.getElementById("password").value;
    const errorEl = document.getElementById("login-error");

    if (user === "admin" && pass === "admin") {
      state.currentUser = "admin";
      errorEl.style.display = "none";
      
      // Update UI initials and name
      document.getElementById("avatar-initials").textContent = "AD";
      document.getElementById("user-display-name").textContent = "Gemi Tescil Md.";
      
      // Hide Auth, Show Main App
      document.getElementById("auth-section").style.display = "none";
      document.getElementById("app-section").style.display = "flex";
      
      logEvent("audit-update", "Sisteme başarılı yönetici girişi yapıldı.");
      
      // Render components
      renderDashboard();
      renderDirectory();
      renderLogs();
      switchPage("dashboard");
    } else {
      errorEl.style.display = "flex";
    }
  });

  // 2. Sidebar Navigation Page Switch
  document.querySelectorAll(".nav-item").forEach(item => {
    item.addEventListener("click", function() {
      const target = this.getAttribute("data-target");
      if (target === "dashboard") renderDashboard();
      if (target === "directory") renderDirectory();
      if (target === "audit-log") renderLogs();
      switchPage(target);
    });
  });

  // 3. View All Vessels link on Dashboard
  document.getElementById("btn-view-all-vessels").addEventListener("click", () => {
    renderDirectory();
    switchPage("directory");
  });

  // 4. Logout Action
  document.getElementById("btn-logout").addEventListener("click", () => {
    logEvent("audit-update", "Yönetici sistem oturumunu kapattı.");
    state.currentUser = null;
    document.getElementById("auth-section").style.display = "flex";
    document.getElementById("app-section").style.display = "none";
  });

  // 5. Vessel Directory Search & Filters
  document.getElementById("vessel-search-input").addEventListener("input", renderDirectory);
  document.getElementById("filter-vessel-type").addEventListener("change", renderDirectory);
  document.getElementById("filter-vessel-status").addEventListener("change", renderDirectory);

  // 6. Vessel Registration Form Submission
  document.getElementById("vessel-registration-form").addEventListener("submit", function(e) {
    e.preventDefault();

    const name = document.getElementById("vessel-name").value.toUpperCase();
    const type = document.getElementById("vessel-type").value;
    const imo = document.getElementById("vessel-imo").value;
    const callsign = document.getElementById("vessel-callsign").value.toUpperCase();
    const gt = Number(document.getElementById("vessel-gt").value);
    const nt = Number(document.getElementById("vessel-nt").value);
    
    const ownerName = document.getElementById("owner-name").value;
    const ownerShares = Number(document.getElementById("owner-shares").value);
    
    const mortgageBank = document.getElementById("mortgage-bank").value;
    const mortgageAmount = Number(document.getElementById("mortgage-amount").value || 0);

    // Random coordinates on map simulation
    const randomX = Math.floor(Math.random() * 80) + 10;
    const randomY = Math.floor(Math.random() * 70) + 15;

    const newVessel = {
      id: imo,
      name: name,
      imo: imo,
      callsign: callsign,
      type: type,
      gt: gt,
      nt: nt,
      status: "Aktif",
      owner: ownerName,
      shares: ownerShares,
      regDate: new Date().toISOString().substring(0, 10),
      mortgageBank: mortgageBank,
      mortgageAmount: mortgageAmount,
      surveys: [],
      coordinates: { x: randomX, y: randomY }
    };

    // Save into state
    state.vessels.push(newVessel);
    saveVessels();
    
    logEvent("audit-create", `Yeni gemi sisteme tescil edildi: ${name} (IMO: ${imo})`);

    // Reset Form
    this.reset();
    
    // Redirect to detail page of the new vessel
    showVesselDetails(imo);
  });

  // Cancel button on registration form
  document.getElementById("btn-cancel-reg").addEventListener("click", () => {
    document.getElementById("vessel-registration-form").reset();
    switchPage("dashboard");
  });

  // 7. Tabs inside Vessel Details
  document.querySelectorAll("#vessel-details .tab-btn").forEach(btn => {
    btn.addEventListener("click", function() {
      const targetTab = this.getAttribute("data-tab");
      
      document.querySelectorAll("#vessel-details .tab-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll("#vessel-details .tab-content").forEach(c => c.classList.remove("active"));

      this.classList.add("active");
      document.getElementById(`tab-${targetTab}`).classList.add("active");
    });
  });

  // Back button on Vessel Details
  document.getElementById("btn-back-to-directory").addEventListener("click", () => {
    renderDirectory();
    switchPage("directory");
  });

  // 8. Survey additions
  document.getElementById("btn-new-survey").addEventListener("click", () => {
    document.getElementById("survey-form-container").style.display = "block";
  });
  
  document.getElementById("btn-close-survey-form").addEventListener("click", () => {
    document.getElementById("survey-form-container").style.display = "none";
    document.getElementById("survey-input-form").reset();
  });

  document.getElementById("survey-input-form").addEventListener("submit", function(e) {
    e.preventDefault();

    const date = document.getElementById("survey-date").value;
    const type = document.getElementById("survey-type").value;
    const findings = document.getElementById("survey-deficiencies").value;

    const vessel = state.vessels.find(v => v.id === state.activeVesselId);
    if (vessel) {
      const newSurvey = {
        date: date,
        type: type,
        findings: findings,
        status: findings === "Yok" ? "Tamamlandı" : "Beklemede"
      };

      vessel.surveys.push(newSurvey);
      saveVessels();
      
      logEvent("audit-update", `${vessel.name} gemisine yeni sörvey raporu eklendi. Bulgular: ${findings}`);
      
      // Update UI
      renderSurveys(vessel);
      document.getElementById("survey-form-container").style.display = "none";
      this.reset();
    }
  });

  // 9. Certificate Preview Modal Events
  document.getElementById("btn-generate-cert").addEventListener("click", () => {
    const vessel = state.vessels.find(v => v.id === state.activeVesselId);
    if (!vessel) return;

    // Populate Certificate Modal fields
    document.getElementById("cert-vessel-name").textContent = vessel.name;
    document.getElementById("cert-vessel-imo").textContent = vessel.imo;
    document.getElementById("cert-vessel-callsign").textContent = vessel.callsign;
    document.getElementById("cert-vessel-type").textContent = vessel.type;
    document.getElementById("cert-vessel-gt").textContent = Number(vessel.gt).toLocaleString();
    document.getElementById("cert-vessel-nt").textContent = Number(vessel.nt).toLocaleString();
    document.getElementById("cert-vessel-owner").textContent = `${vessel.owner} (${vessel.shares}/64 Hisse)`;

    // Open Modal
    document.getElementById("cert-modal").style.display = "flex";
    logEvent("audit-update", `${vessel.name} gemisi için Tescil Sertifikası görüntülendi.`);
  });

  // Close Certificate Modal
  const closeModal = () => {
    document.getElementById("cert-modal").style.display = "none";
  };
  
  document.getElementById("btn-close-cert").addEventListener("click", closeModal);
  document.getElementById("btn-close-cert-ok").addEventListener("click", closeModal);
  
  // Print Certificate Button
  document.getElementById("btn-print-cert").addEventListener("click", () => {
    const printContent = document.getElementById("print-area").innerHTML;
    const originalContent = document.body.innerHTML;

    // Standard print flow simulation
    window.print();
    logEvent("audit-update", `Gemi tescil sertifikası resmi olarak basıldı/PDF olarak indirildi.`);
  });

  // 10. Audit Logs Cleanup
  document.getElementById("btn-clear-logs").addEventListener("click", () => {
    if (confirm("Denetim geçmişini temizlemek istediğinize emin misiniz?")) {
      state.logs = [];
      saveLogs();
      renderLogs();
    }
  });
}

// --- App Initialization ---
window.addEventListener("DOMContentLoaded", () => {
  loadState();
  setupEventListeners();
  
  // For demo convenience, start directly showing the login screen.
  // The layout defaults already have auth-section visible and app-section hidden.
});

(() => {
  "use strict";

  // ============================================================
  // TILPASNING — udfyld disse værdier for det konkrete projekt.
  // Alt andet i filen kan normalt stå urørt.
  // ============================================================
  const CONFIG = {
    // Google Sheet-id: findes i arkets URL mellem /d/ og /edit
    SHEET_ID: "1TGLFRYD_M9GKo5_SVACH3dbmO7Qdo6ybYQOyhuQJ0Hs",
    // Navnet på det faneblad (sheet-tab) dataen står i, fx "Ark1"
    SHEET_TAB: "Ark1",

    // SHA-256 af den fælles adgangskode. Beregn med:
    //   printf '%s' "din-kode-her" | shasum -a 256
    // Læg ALDRIG selve koden i klartekst her.
    PASSCODE_HASH: "f0e2ec37a7236875ed189db6b8dd8527c2d0b99b11dd86a41823caa6f36de000",

    // localStorage-nøgle der husker at brugeren er logget ind.
    // Skal være unik pr. site, ellers deler flere sites samme login-status.
    AUTH_STORAGE_KEY: "bellami-tourne-info-auth",

    // Overskrift på lås-skærmen (det første brugeren ser).
    LOCK_HEADING: "Bellami",

    // Banner-billede øverst på lås-skærmen. Sæt til "" for at skjule det helt.
    // Læg selve billedfilen i projektmappen og peg på filnavnet her.
    BANNER_IMAGE: "",
    BANNER_ALT: "",

    // Topbar-titel, vist som stablede linjer (1-3 linjer virker bedst).
    // Eksempel: ["Firmanavn", "Tourné info", "Showtitel 2026"]
    BRAND_LINES: ["Bellami", "Tourné info"],

    // Label for hustekniker/kontakt-boksen på hvert kort.
    TECH_LABEL: "Hustekniker",

    // Separat Google Sheet med sætlister (driftes af bandmedlem).
    SETLIST_SHEET_ID: "1yKNXWGHvedpriiqoXClpz9O_A4w5D3oaG3eONLUxpLk",
    SETLIST_SHEET_TAB: "Setlister",
    // Fanebladet med sang-biblioteket (bruges kun af redigerings-vinduet).
    LIBRARY_SHEET_TAB: "Alle sange",

    // SHA-256 af en separat redigerings-kode (ikke samme som PASSCODE_HASH),
    // så alle med den almindelige kode kan SE, men kun de der også kender
    // denne kode kan RETTE sætlisten. Beregn på samme måde:
    //   printf '%s' "redigerings-kode" | shasum -a 256
    EDIT_PASSCODE_HASH: "0e4ca0aac1f6af1017cac13b436d0e259f0b71b1a7ca8aae9f95fc7a10e99f92",
    EDIT_AUTH_STORAGE_KEY: "bellami-tourne-info-setlist-edit-auth",

    // URL til det Google Apps Script Web App som skriver ændringer til
    // "Setlister"-fanen (se apps-script/setliste-editor.gs). Ejeren af
    // sætliste-arket deployer scriptet og sender URL'en hertil.
    SETLIST_SCRIPT_URL: "https://script.google.com/macros/s/AKfycbyqiQa7FzEu5lMW33p_dhWRsgvdP2fZVaLmEkuiftTN6dnX4DZvJmTYyjlCAD9UKYDjGw/exec",

    // Versionsnummer vist lille i toppen af siden. Bump ved hver deploy,
    // så I kan se om en tester rent faktisk sidder på den nyeste version
    // (især vigtigt pga. GitHub Pages' ~10 min cache på index.html).
    APP_VERSION: "1.2",
  };
  // ============================================================

  const CSV_URL = `https://docs.google.com/spreadsheets/d/${CONFIG.SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(CONFIG.SHEET_TAB)}`;
  const SETLIST_CSV_URL = `https://docs.google.com/spreadsheets/d/${CONFIG.SETLIST_SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(CONFIG.SETLIST_SHEET_TAB)}`;
  const LIBRARY_CSV_URL = `https://docs.google.com/spreadsheets/d/${CONFIG.SETLIST_SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(CONFIG.LIBRARY_SHEET_TAB)}`;

  // ---------- DOM ----------
  const $ = (id) => document.getElementById(id);

  const lockScreen = $("lock-screen");
  const lockBanner = $("lock-banner");
  const lockHeading = $("lock-heading");
  const lockForm = $("lock-form");
  const lockInput = $("lock-input");
  const lockError = $("lock-error");

  const app = $("app");
  const brandEl = $("brand");
  const appVersionEl = $("app-version");
  const btnList = $("btn-list");
  const btnRefresh = $("btn-refresh");
  const btnLock = $("btn-lock");
  const btnEditSetlist = $("btn-edit-setlist");

  const stateLoading = $("state-loading");
  const stateError = $("state-error");
  const stateErrorDetail = $("state-error-detail");
  const btnRetry = $("btn-retry");

  const cardView = $("card-view");
  const jobPosition = $("job-position");
  const btnPrev = $("btn-prev");
  const btnNext = $("btn-next");
  const jobCard = $("job-card");
  const jobWeekday = $("job-weekday");
  const jobDate = $("job-date");
  const jobVenue = $("job-venue");
  const jobCity = $("job-city");
  const jobAddress = $("job-address");
  const jobAddressLink = $("job-address-link");
  const jobAddressText = $("job-address-text");
  const jobTimes = $("job-times");
  const jobAccess = $("job-access");
  const jobAccessRows = $("job-access-rows");
  const jobHotel = $("job-hotel");
  const jobHotelRows = $("job-hotel-rows");
  const jobTech = $("job-tech");
  const jobTechLabel = $("job-tech-label");
  const jobTechValue = $("job-tech-value");
  const jobNotes = $("job-notes");
  const jobNotesValue = $("job-notes-value");
  const jobSetlist = $("job-setlist");
  const jobSetlistGroups = $("job-setlist-groups");
  const btnPdfDrummer = $("btn-pdf-drummer");
  const btnPdfMusicians = $("btn-pdf-musicians");
  const btnPdfTech = $("btn-pdf-tech");

  const listView = $("list-view");
  const listItems = $("list-items");
  const btnCloseList = $("btn-close-list");

  const setlistEditor = $("setlist-editor");
  const setlistEditorTitle = $("setlist-editor-title");
  const btnCloseSetlistEditor = $("btn-close-setlist-editor");
  const editorGate = $("setlist-editor-gate");
  const editorGateForm = $("setlist-editor-gate-form");
  const editorGateInput = $("setlist-editor-passcode");
  const editorGateError = $("setlist-editor-gate-error");
  const editorBody = $("setlist-editor-body");
  const editorSummaryDel1 = $("summary-del1");
  const editorSummaryDel2 = $("summary-del2");
  const editorSummaryEkstra = $("summary-ekstra");
  const editorSummaryTotal = $("summary-total");
  const editorRowsEl = $("setlist-editor-rows");
  const btnAddSong = $("btn-add-song");
  const btnSaveSetlist = $("btn-save-setlist");
  const editorStatus = $("setlist-editor-status");
  const songPicker = $("song-picker");
  const songPickerDel = $("song-picker-del");
  const songPickerSearch = $("song-picker-search");
  const songPickerList = $("song-picker-list");
  const btnClosePicker = $("btn-close-picker");

  const toastEl = $("toast");

  let jobs = [];
  let setlistEntries = [];
  let currentIndex = 0;
  let toastTimer = null;
  let songLibrary = null; // lazy-loaded, kun brugt af redigerings-vinduet
  let editorDato = null;
  let editorEntries = []; // arbejdskopi: [{ del, titel }]
  let editorCloseTimer = null;

  // ---------- Branding (styres af CONFIG øverst i filen) ----------

  function applyBranding() {
    document.title = CONFIG.BRAND_LINES[0] || CONFIG.LOCK_HEADING;
    lockHeading.textContent = CONFIG.LOCK_HEADING;
    jobTechLabel.textContent = CONFIG.TECH_LABEL;

    if (CONFIG.BANNER_IMAGE) {
      lockBanner.src = CONFIG.BANNER_IMAGE;
      lockBanner.alt = CONFIG.BANNER_ALT || CONFIG.LOCK_HEADING;
      lockBanner.hidden = false;
    } else {
      lockBanner.hidden = true;
    }

    brandEl.innerHTML = "";
    const lineClasses = ["brand-line-main", "brand-line-sub", "brand-line-show"];
    CONFIG.BRAND_LINES.slice(0, 3).forEach((text, i) => {
      if (!text) return;
      const span = document.createElement("span");
      span.className = "brand-line " + (lineClasses[i] || "brand-line-show");
      span.textContent = text;
      brandEl.appendChild(span);
    });

    if (CONFIG.APP_VERSION) {
      appVersionEl.textContent = "v" + CONFIG.APP_VERSION;
      appVersionEl.hidden = false;
    } else {
      appVersionEl.hidden = true;
    }
  }

  // ---------- Passcode gate ----------

  async function sha256Hex(text) {
    const enc = new TextEncoder().encode(text);
    const digest = await crypto.subtle.digest("SHA-256", enc);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  function isUnlocked() {
    return localStorage.getItem(CONFIG.AUTH_STORAGE_KEY) === CONFIG.PASSCODE_HASH;
  }

  function showApp() {
    lockScreen.hidden = true;
    app.hidden = false;
    if (jobs.length === 0) {
      loadData().then((setlistOk) => {
        if (!setlistOk) showToast("Kunne ikke hente setlister");
      });
    }
  }

  function showLock() {
    app.hidden = true;
    lockScreen.hidden = false;
    lockInput.value = "";
    lockError.hidden = true;
    setTimeout(() => lockInput.focus(), 50);
  }

  lockForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const value = lockInput.value.trim();
    if (!value) return;
    const hash = await sha256Hex(value);
    if (hash === CONFIG.PASSCODE_HASH) {
      localStorage.setItem(CONFIG.AUTH_STORAGE_KEY, hash);
      lockError.hidden = true;
      showApp();
    } else {
      lockError.hidden = false;
      lockInput.select();
    }
  });

  btnLock.addEventListener("click", () => {
    localStorage.removeItem(CONFIG.AUTH_STORAGE_KEY);
    showLock();
  });

  // ---------- Redigerings-adgangskode (separat fra visnings-koden) ----------

  function isEditUnlocked() {
    return localStorage.getItem(CONFIG.EDIT_AUTH_STORAGE_KEY) === CONFIG.EDIT_PASSCODE_HASH;
  }

  editorGateForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const value = editorGateInput.value.trim();
    if (!value) return;
    const hash = await sha256Hex(value);
    if (hash === CONFIG.EDIT_PASSCODE_HASH) {
      localStorage.setItem(CONFIG.EDIT_AUTH_STORAGE_KEY, hash);
      editorGateError.hidden = true;
      editorGateInput.value = "";
      showEditorBody();
    } else {
      editorGateError.hidden = false;
      editorGateInput.select();
    }
  });

  // ---------- CSV parsing (RFC4180-ish) ----------

  function parseCsv(text) {
    const rows = [];
    let row = [];
    let field = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const c = text[i];

      if (inQuotes) {
        if (c === '"') {
          if (text[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += c;
        }
        continue;
      }

      if (c === '"') {
        inQuotes = true;
      } else if (c === ",") {
        row.push(field);
        field = "";
      } else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
      } else {
        field += c;
      }
    }
    if (field.length > 0 || row.length > 0) {
      row.push(field);
      rows.push(row);
    }
    return rows.filter((r) => r.some((cell) => cell.trim() !== ""));
  }

  // ---------- TILPASNING: kolonner ----------
  // Kolonner læses ud fra arkets header-række (linje 1), IKKE ud fra
  // deres position — så du kan roligt tilføje/omrokere kolonner i
  // arket uden at ændre koden her, SÅ LÆNGE navnet matcher.
  //
  // For at tilføje et nyt felt fra arket:
  //   1. Tilføj en linje i `col` nedenfor: minNavn: idx("Kolonnenavn i arket")
  //   2. Tilføj `minNavn: get(r, "minNavn"),` i job-objektet
  //   3. Vis det et sted i renderJob() — se eksemplerne:
  //      - tidspunkt-chip: tilføj til `timeFields`-listen
  //      - kopiérbar linje i en boks: brug renderKvRows(...)
  //      - almindelig tekst-boks: kopiér job-tech/job-notes-mønstret

  function rowsToJobs(rows) {
    if (rows.length === 0) return [];
    const header = rows[0].map((h) => h.trim());
    const idx = (name) => header.indexOf(name);

    const col = {
      dato: idx("Dato"),
      by: idx("By"),
      venue: idx("Venue"),
      adresse: idx("Adresse"),
      crewGetIn: idx("Crew get-in"),
      artistGetIn: idx("Artist get-in"),
      lydprove: idx("Lydprøve"),
      aftensmad: idx("Mad"),
      dore: idx("Døre"),
      showtid: idx("Showtid"),
      sluttid: idx("Sluttid"),
      hotelArtist: idx("Hotel Artist"),
      hotelCrew: idx("Hotel Crew"),
      doorcode: idx("Doorcode"),
      ssid: idx("SSID"),
      pass: idx("PASS"),
      hustekniker: idx("Hustekniker"),
      noter: idx("Noter"),
    };

    const get = (r, key) => {
      const i = col[key];
      if (i === -1 || i === undefined) return "";
      return (r[i] || "").trim();
    };

    const result = [];
    let lastDato = "";
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      let dato = get(r, "dato");
      if (dato) lastDato = dato;
      else dato = lastDato;

      const job = {
        dato,
        by: get(r, "by"),
        venue: get(r, "venue"),
        adresse: get(r, "adresse"),
        crewGetIn: get(r, "crewGetIn"),
        artistGetIn: get(r, "artistGetIn"),
        lydprove: get(r, "lydprove"),
        aftensmad: get(r, "aftensmad"),
        dore: get(r, "dore"),
        showtid: get(r, "showtid"),
        sluttid: get(r, "sluttid"),
        hotelArtist: get(r, "hotelArtist"),
        hotelCrew: get(r, "hotelCrew"),
        doorcode: get(r, "doorcode"),
        ssid: get(r, "ssid"),
        pass: get(r, "pass"),
        hustekniker: get(r, "hustekniker"),
        noter: get(r, "noter"),
      };
      if (!job.venue && !job.by) continue;
      result.push(job);
    }
    return result;
  }

  // ---------- Sætliste (separat ark, kun læsning i denne fase) ----------
  // Fanebladet "Setlister" har én række pr. sang, med kolonnerne:
  // Dato, Del, Nr, Titel, Toneart, BPM, Guitar, Capo, Chorus, Kommentar, Varighed, Showtid.
  // Samme mønster som rowsToJobs(): kolonner læses ud fra header-navne.

  function rowsToSetlistEntries(rows) {
    if (rows.length === 0) return [];
    const header = rows[0].map((h) => h.trim());
    const idx = (name) => header.indexOf(name);

    const col = {
      dato: idx("Dato"),
      del: idx("Del"),
      nr: idx("Nr"),
      titel: idx("Titel"),
      toneart: idx("Toneart"),
      bpm: idx("BPM"),
      guitar: idx("Guitar"),
      capo: idx("Capo"),
      chorus: idx("Chorus"),
      kommentar: idx("Kommentar"),
      varighed: idx("Varighed"),
      showtid: idx("Showtid"),
    };

    const get = (r, key) => {
      const i = col[key];
      if (i === -1 || i === undefined) return "";
      return (r[i] || "").trim();
    };

    const result = [];
    let lastDato = "";
    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      let dato = get(r, "dato");
      if (dato) lastDato = dato;
      else dato = lastDato;
      if (!parseDato(dato)) continue;

      const titel = get(r, "titel");
      if (!titel) continue;

      result.push({
        dato,
        del: get(r, "del"),
        nr: get(r, "nr"),
        titel,
        toneart: get(r, "toneart"),
        bpm: get(r, "bpm"),
        guitar: get(r, "guitar"),
        capo: get(r, "capo"),
        chorus: get(r, "chorus"),
        kommentar: get(r, "kommentar"),
        varighed: get(r, "varighed"),
        showtid: get(r, "showtid"),
      });
    }
    return result;
  }

  function getSetlistForJob(job) {
    const target = parseDato(job.dato);
    if (!target) return [];
    return setlistEntries
      .filter((e) => {
        const d = parseDato(e.dato);
        return d && d.getTime() === target.getTime();
      })
      .sort((a, b) => Number(a.nr || 0) - Number(b.nr || 0));
  }

  // ---------- Sang-bibliotek ("Alle sange", kun til redigerings-vinduet) ----------
  // Hentes dovent (kun når redigerings-vinduet åbnes første gang), da det
  // kun er relevant for den ene person der bygger setlisten.

  function rowsToLibrary(rows) {
    if (rows.length === 0) return [];
    const header = rows[0].map((h) => h.trim());
    const idx = (name) => header.indexOf(name);
    const titleIdx = idx("Title") !== -1 ? idx("Title") : idx("Titel");
    const varighedIdx = idx("Varighed");

    const result = [];
    for (let r = 1; r < rows.length; r++) {
      const titel = (rows[r][titleIdx] || "").trim();
      if (!titel) continue;
      const varighed = varighedIdx !== -1 ? (rows[r][varighedIdx] || "").trim() : "";
      result.push({ titel, varighed });
    }
    return result;
  }

  // "M:SS" eller "H:MM:SS" ↔ sekunder — bruges til den løbende tids-sum
  // i redigerings-vinduet (Del 1 / Del 2 / Ekstra / Samlet).
  function parseDurationToSeconds(str) {
    const parts = String(str || "").split(":").map(Number);
    if (parts.some((n) => Number.isNaN(n))) return 0;
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    return 0;
  }

  function formatDurationHMS(totalSeconds) {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  async function ensureSongLibrary() {
    if (songLibrary !== null) return songLibrary;
    try {
      const res = await fetch(LIBRARY_CSV_URL, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      songLibrary = rowsToLibrary(parseCsv(text));
    } catch {
      songLibrary = [];
    }
    return songLibrary;
  }

  // ---------- Sætliste-editor ----------

  function openSetlistEditor() {
    const job = jobs[currentIndex];
    if (!job) return;
    clearTimeout(editorCloseTimer);
    editorDato = job.dato;
    const { date } = formatDato(job.dato);
    setlistEditorTitle.textContent = `Rediger setliste · ${date}`;

    editorEntries = getSetlistForJob(job).map((e) => ({ del: e.del, titel: e.titel, varighed: e.varighed }));
    renderEditorRows();

    editorStatus.hidden = true;
    setlistEditor.hidden = false;

    if (isEditUnlocked()) {
      showEditorBody();
    } else {
      editorGate.hidden = false;
      editorBody.hidden = true;
      editorGateInput.value = "";
      editorGateError.hidden = true;
      setTimeout(() => editorGateInput.focus(), 50);
    }
  }

  function closeSetlistEditor() {
    clearTimeout(editorCloseTimer);
    setlistEditor.hidden = true;
    songPicker.hidden = true;
  }

  function showEditorBody() {
    editorGate.hidden = true;
    editorBody.hidden = false;
    ensureSongLibrary();
  }

  function renderEditorRows() {
    editorRowsEl.innerHTML = "";
    editorEntries.forEach((entry, i) => {
      const row = document.createElement("div");
      row.className = "editor-row";
      row.innerHTML = `
        <select class="editor-del" data-i="${i}">
          <option value="1">Del 1</option>
          <option value="2">Del 2</option>
          <option value="">Ekstra</option>
        </select>
        <span class="editor-titel">${escapeHtml(entry.titel)}</span>
        <span class="editor-duration">${escapeHtml(entry.varighed || "")}</span>
        <div class="editor-row-actions">
          <button type="button" class="icon-btn" data-action="up" data-i="${i}" aria-label="Flyt op">↑</button>
          <button type="button" class="icon-btn" data-action="down" data-i="${i}" aria-label="Flyt ned">↓</button>
          <button type="button" class="icon-btn" data-action="remove" data-i="${i}" aria-label="Fjern">✕</button>
        </div>
      `;
      row.querySelector(".editor-del").value = entry.del || "";
      editorRowsEl.appendChild(row);
    });
    renderEditorSummary();
  }

  function renderEditorSummary() {
    let del1 = 0, del2 = 0, ekstra = 0;
    for (const entry of editorEntries) {
      const seconds = parseDurationToSeconds(entry.varighed);
      if (entry.del === "1") del1 += seconds;
      else if (entry.del === "2") del2 += seconds;
      else ekstra += seconds;
    }
    editorSummaryDel1.textContent = formatDurationHMS(del1);
    editorSummaryDel2.textContent = formatDurationHMS(del2);
    editorSummaryEkstra.textContent = formatDurationHMS(ekstra);
    editorSummaryTotal.textContent = formatDurationHMS(del1 + del2 + ekstra);
  }

  editorRowsEl.addEventListener("change", (e) => {
    if (!e.target.classList.contains("editor-del")) return;
    const i = Number(e.target.dataset.i);
    editorEntries[i].del = e.target.value;
    renderEditorSummary();
  });

  editorRowsEl.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const i = Number(btn.dataset.i);
    const action = btn.dataset.action;
    if (action === "remove") {
      editorEntries.splice(i, 1);
    } else if (action === "up" && i > 0) {
      [editorEntries[i - 1], editorEntries[i]] = [editorEntries[i], editorEntries[i - 1]];
    } else if (action === "down" && i < editorEntries.length - 1) {
      [editorEntries[i + 1], editorEntries[i]] = [editorEntries[i], editorEntries[i + 1]];
    }
    renderEditorRows();
  });

  btnAddSong.addEventListener("click", async () => {
    const lib = await ensureSongLibrary();
    if (lib.length === 0) {
      showToast("Kunne ikke hente sang-bibliotek");
      return;
    }
    // Foreslå samme Del som den seneste sang i listen, så man kan tilføje
    // flere sange i træk til samme Del uden at skulle vælge det hver gang.
    songPickerDel.value = editorEntries.length > 0 ? editorEntries[editorEntries.length - 1].del || "" : "1";
    renderSongPicker(lib);
    songPicker.hidden = false;
    songPickerSearch.value = "";
    setTimeout(() => songPickerSearch.focus(), 50);
  });

  function renderSongPicker(lib) {
    const query = songPickerSearch.value.trim().toLowerCase();
    const filtered = query ? lib.filter((s) => s.titel.toLowerCase().includes(query)) : lib;
    songPickerList.innerHTML = "";
    filtered.forEach((song) => {
      const li = document.createElement("li");
      li.innerHTML = `${escapeHtml(song.titel)}${song.varighed ? ` <span class="song-picker-duration">${escapeHtml(song.varighed)}</span>` : ""}`;
      li.addEventListener("click", () => {
        insertEntryIntoDel({ del: songPickerDel.value, titel: song.titel, varighed: song.varighed }, songPickerDel.value);
        renderEditorRows();
        songPicker.hidden = true;
      });
      songPickerList.appendChild(li);
    });
  }

  // Indsætter en ny sang efter den SIDSTE eksisterende sang med samme Del,
  // så den lander det rigtige sted i listen (fx sidst i Del 1) i stedet
  // for altid nederst i hele listen — undgår manuel omrokering bagefter.
  function insertEntryIntoDel(entry, del) {
    let lastIndex = -1;
    for (let i = 0; i < editorEntries.length; i++) {
      if (editorEntries[i].del === del) lastIndex = i;
    }
    if (lastIndex === -1) {
      editorEntries.push(entry);
    } else {
      editorEntries.splice(lastIndex + 1, 0, entry);
    }
  }

  songPickerSearch.addEventListener("input", async () => {
    renderSongPicker(await ensureSongLibrary());
  });
  btnClosePicker.addEventListener("click", () => {
    songPicker.hidden = true;
  });

  btnSaveSetlist.addEventListener("click", async () => {
    if (editorEntries.length === 0) {
      showToast("Tilføj mindst én sang");
      return;
    }
    btnSaveSetlist.disabled = true;
    editorStatus.hidden = false;
    editorStatus.textContent = "Gemmer…";
    try {
      // isEditUnlocked() er allerede tjekket for at komme hertil, så denne
      // hash er identisk med CONFIG.EDIT_PASSCODE_HASH — sendes med, så
      // scriptet selv kan verificere (frontend-tjek alene stopper ikke
      // nogen der kalder URL'en direkte).
      const passcodeHash = localStorage.getItem(CONFIG.EDIT_AUTH_STORAGE_KEY);
      const res = await fetch(CONFIG.SETLIST_SCRIPT_URL, {
        method: "POST",
        body: JSON.stringify({
          passcodeHash,
          dato: editorDato,
          entries: editorEntries,
        }),
      });
      let data;
      try {
        data = await res.json();
      } catch {
        throw new Error(`Uventet svar fra serveren (HTTP ${res.status})`);
      }
      if (!data.ok) throw new Error(data.error || "Ukendt fejl");

      editorStatus.textContent = "Gemt!";
      // Hent frisk sætliste-data, så kort + PDF-knapper viser ændringen med det samme.
      const setlistRes = await fetch(SETLIST_CSV_URL, { cache: "no-store" });
      if (setlistRes.ok) {
        setlistEntries = rowsToSetlistEntries(parseCsv(await setlistRes.text()));
        renderSetlistBox(jobs[currentIndex]);
      }
      editorCloseTimer = setTimeout(closeSetlistEditor, 800);
    } catch (err) {
      editorStatus.textContent = "Kunne ikke gemme (" + (err && err.message ? err.message : "ukendt fejl") + ")";
    } finally {
      btnSaveSetlist.disabled = false;
    }
  });

  btnEditSetlist.addEventListener("click", openSetlistEditor);
  btnCloseSetlistEditor.addEventListener("click", closeSetlistEditor);

  // ---------- Data loading ----------

  async function loadData() {
    stateLoading.hidden = false;
    stateError.hidden = true;
    cardView.hidden = true;
    jobPosition.hidden = true;

    try {
      const res = await fetch(CSV_URL, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      const rows = parseCsv(text);
      const parsedJobs = rowsToJobs(rows);
      if (parsedJobs.length === 0) throw new Error("Arket ser tomt ud.");

      jobs = parsedJobs;
      currentIndex = findUpcomingIndex(jobs);

      // Sætliste-arket er valgfrit og må ALDRIG blokere job-visningen,
      // så det hentes separat og fejler stille. Kalderen afgør selv om
      // og hvordan fejlen skal vises (se setlistOk-returværdien).
      let setlistOk = true;
      try {
        const setlistRes = await fetch(SETLIST_CSV_URL, { cache: "no-store" });
        if (!setlistRes.ok) throw new Error(`HTTP ${setlistRes.status}`);
        const setlistText = await setlistRes.text();
        setlistEntries = rowsToSetlistEntries(parseCsv(setlistText));
      } catch {
        setlistEntries = [];
        setlistOk = false;
      }

      stateLoading.hidden = true;
      cardView.hidden = false;
      jobPosition.hidden = false;
      renderJob(currentIndex);
      renderList();
      return setlistOk;
    } catch (err) {
      stateLoading.hidden = true;
      stateError.hidden = false;
      stateErrorDetail.textContent =
        "Tjek at Google-arket er delt med 'Alle med linket kan se', og at du har forbindelse til internettet. (" +
        (err && err.message ? err.message : "ukendt fejl") +
        ")";
    }
  }

  function findUpcomingIndex(list) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let i = 0; i < list.length; i++) {
      const d = parseDato(list[i].dato);
      if (d && d >= today) return i;
    }
    return list.length - 1;
  }

  function parseDato(dato) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(dato || "");
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }

  const WEEKDAYS = ["søndag", "mandag", "tirsdag", "onsdag", "torsdag", "fredag", "lørdag"];
  const MONTHS = [
    "januar", "februar", "marts", "april", "maj", "juni",
    "juli", "august", "september", "oktober", "november", "december",
  ];

  function formatDato(dato) {
    const d = parseDato(dato);
    if (!d) return { weekday: "", date: dato || "Dato mangler" };
    return {
      weekday: WEEKDAYS[d.getDay()],
      date: `${d.getDate()}. ${MONTHS[d.getMonth()]} ${d.getFullYear()}`,
    };
  }

  // ---------- Rendering ----------

  function renderJob(index) {
    const job = jobs[index];
    if (!job) return;
    currentIndex = index;

    const { weekday, date } = formatDato(job.dato);
    jobWeekday.textContent = weekday;
    jobDate.textContent = date;

    jobVenue.textContent = job.venue || "Venue ikke angivet";
    jobCity.textContent = job.by || "";
    jobCity.style.display = job.by ? "" : "none";

    if (job.adresse) {
      jobAddress.hidden = false;
      jobAddressText.textContent = job.adresse;
      jobAddressLink.href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(job.adresse);
    } else {
      jobAddress.hidden = true;
    }

    jobTimes.innerHTML = "";
    const timeFields = [
      ["Crew get-in", job.crewGetIn],
      ["Artist get-in", job.artistGetIn],
      ["Lydprøve", job.lydprove],
      ["Mad", job.aftensmad],
      ["Døre", job.dore],
      ["Showtid", job.showtid],
      ["Sluttid", job.sluttid],
    ];
    for (const [label, value] of timeFields) {
      if (!value) continue;
      const chip = document.createElement("div");
      chip.className = "chip";
      chip.innerHTML = `<span class="chip-label">${label}</span>${escapeHtml(value)}`;
      jobTimes.appendChild(chip);
    }

    renderKvRows(jobAccessRows, [
      ["Doorcode", job.doorcode],
      ["Wifi (SSID)", job.ssid],
      ["Wifi-kode", job.pass],
    ]);
    jobAccess.hidden = jobAccessRows.children.length === 0;

    renderKvRows(jobHotelRows, [
      ["Artist", job.hotelArtist],
      ["Crew", job.hotelCrew],
    ]);
    jobHotel.hidden = jobHotelRows.children.length === 0;

    if (job.hustekniker) {
      jobTech.hidden = false;
      jobTechValue.textContent = job.hustekniker;
    } else {
      jobTech.hidden = true;
    }

    if (job.noter) {
      jobNotes.hidden = false;
      jobNotesValue.textContent = job.noter;
    } else {
      jobNotes.hidden = true;
    }

    renderSetlistBox(job);

    btnPrev.disabled = index <= 0;
    btnNext.disabled = index >= jobs.length - 1;
    jobPosition.textContent = `Job ${index + 1} af ${jobs.length}`;

    highlightActiveListItem();
  }

  function renderKvRows(container, fields) {
    container.innerHTML = "";
    for (const [label, value] of fields) {
      if (!value) continue;
      const row = document.createElement("div");
      row.className = "kv-row";
      row.innerHTML = `
        <div class="kv-row-text">
          <span class="kv-row-label">${label}</span>
          <span class="kv-row-value">${escapeHtml(value)}</span>
        </div>
        <button class="copy-btn" type="button">Kopiér</button>
      `;
      row.querySelector(".copy-btn").addEventListener("click", () => copyToClipboard(value));
      container.appendChild(row);
    }
  }

  function renderSetlistBox(job) {
    const entries = getSetlistForJob(job);
    jobSetlistGroups.innerHTML = "";

    if (entries.length === 0) {
      jobSetlist.hidden = true;
      return;
    }

    let currentDel = null;
    let groupEl = null;
    for (const e of entries) {
      if (e.del !== currentDel) {
        currentDel = e.del;
        groupEl = document.createElement("div");
        groupEl.className = "setlist-group";
        groupEl.innerHTML = `<h4>${escapeHtml(e.del ? "Del " + e.del : "Ekstra")}</h4>`;
        jobSetlistGroups.appendChild(groupEl);
      }
      const row = document.createElement("div");
      row.className = "setlist-row";
      row.innerHTML = `<span class="setlist-nr">${escapeHtml(e.nr)}</span><span>${escapeHtml(e.titel)}</span>`;
      groupEl.appendChild(row);
    }

    jobSetlist.hidden = false;
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  function renderList() {
    listItems.innerHTML = "";
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    jobs.forEach((job, i) => {
      const { date } = formatDato(job.dato);
      const d = parseDato(job.dato);
      const li = document.createElement("li");
      li.className = "list-item" + (d && d < today ? " is-past" : "");
      li.dataset.index = String(i);
      li.innerHTML = `
        <span class="list-item-date">${date}</span>
        <span class="list-item-main">
          <span class="list-item-venue">${escapeHtml(job.venue || job.by || "Ukendt")}</span><br/>
          <span class="list-item-city">${escapeHtml(job.by || "")}</span>
        </span>
      `;
      li.addEventListener("click", () => {
        renderJob(i);
        closeList();
      });
      listItems.appendChild(li);
    });
    highlightActiveListItem();
  }

  function highlightActiveListItem() {
    const nodes = listItems.querySelectorAll(".list-item");
    nodes.forEach((node) => {
      node.classList.toggle("is-active", Number(node.dataset.index) === currentIndex);
    });
  }

  // ---------- Navigation ----------

  function goPrev() {
    if (currentIndex > 0) renderJob(currentIndex - 1);
  }

  function goNext() {
    if (currentIndex < jobs.length - 1) renderJob(currentIndex + 1);
  }

  btnPrev.addEventListener("click", goPrev);
  btnNext.addEventListener("click", goNext);

  document.addEventListener("keydown", (e) => {
    if (app.hidden || !listView.hidden) return;
    if (e.key === "ArrowLeft") goPrev();
    if (e.key === "ArrowRight") goNext();
  });

  let touchStartX = null;
  let touchStartY = null;
  jobCard.addEventListener("touchstart", (e) => {
    const t = e.changedTouches[0];
    touchStartX = t.clientX;
    touchStartY = t.clientY;
  }, { passive: true });

  jobCard.addEventListener("touchend", (e) => {
    if (touchStartX === null) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartX;
    const dy = t.clientY - touchStartY;
    touchStartX = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx < 0) goNext();
      else goPrev();
    }
  }, { passive: true });

  // ---------- List view toggle ----------

  function openList() {
    listView.hidden = false;
  }
  function closeList() {
    listView.hidden = true;
  }
  btnList.addEventListener("click", openList);
  btnCloseList.addEventListener("click", closeList);

  // ---------- Refresh / retry ----------

  btnRefresh.addEventListener("click", () => {
    loadData().then((setlistOk) => {
      showToast(setlistOk ? "Opdateret" : "Opdateret (kunne ikke hente setlister)");
    });
  });
  btnRetry.addEventListener("click", () => {
    loadData().then((setlistOk) => {
      if (!setlistOk) showToast("Kunne ikke hente setlister");
    });
  });

  // ---------- Copy / toast ----------

  async function copyToClipboard(value) {
    try {
      await navigator.clipboard.writeText(value);
      showToast("Kopieret: " + value);
    } catch {
      showToast(value);
    }
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2200);
  }

  // ---------- PDF-eksport (sætliste) ----------
  // Samme kilde-rækker, tre forskellige udvalg af kolonner pr. rolle.
  // Ret listerne herunder for at ændre hvad en rolle ser — ingen ændring
  // af arket nødvendig.

  const PDF_COLUMNS = {
    trommeslager: ["nr", "titel", "toneart", "bpm", "showtid"],
    musikere: ["nr", "titel", "toneart", "bpm", "guitar", "capo"],
    tekniker: ["nr", "titel", "chorus", "kommentar", "showtid"],
  };
  const COLUMN_LABELS = {
    nr: "Nr", titel: "Titel", toneart: "Toneart", bpm: "BPM",
    guitar: "Guitar", capo: "Capo", chorus: "Chorus",
    kommentar: "Kommentar", showtid: "Tid",
  };
  const ROLE_LABELS = {
    trommeslager: "Trommeslager",
    musikere: "Øvrige musikere",
    tekniker: "Tekniker",
  };

  function buildSetlistPdf(job, entries, role) {
    try {
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF();
      const { date } = formatDato(job.dato);

      doc.setFontSize(14);
      doc.text(CONFIG.BRAND_LINES[0] || CONFIG.LOCK_HEADING, 14, 16);
      doc.setFontSize(10);
      doc.text(`${date} · ${job.venue || ""} ${job.by ? "· " + job.by : ""}`.trim(), 14, 23);
      doc.text(`Rolle: ${ROLE_LABELS[role]}`, 14, 29);

      const cols = PDF_COLUMNS[role];
      let y = 36;
      let currentDel = null;
      let groupRows = [];

      const flushGroup = () => {
        if (groupRows.length === 0) return;
        doc.autoTable({
          startY: y,
          head: [cols.map((c) => COLUMN_LABELS[c])],
          body: groupRows.map((e) => cols.map((c) => e[c] || "")),
          styles: { fontSize: 10 },
          headStyles: { fillColor: [0, 148, 204] },
        });
        y = doc.lastAutoTable.finalY + 10;
        groupRows = [];
      };

      for (const e of entries) {
        if (e.del !== currentDel) {
          flushGroup();
          currentDel = e.del;
          doc.setFontSize(11);
          doc.text(e.del ? `Del ${e.del}` : "Ekstra", 14, y);
          y += 6;
        }
        groupRows.push(e);
      }
      flushGroup();

      doc.save(`bellami-setliste-${role}-${job.dato.slice(0, 10)}.pdf`);
    } catch (err) {
      showToast("Kunne ikke lave PDF");
    }
  }

  btnPdfDrummer.addEventListener("click", () => {
    buildSetlistPdf(jobs[currentIndex], getSetlistForJob(jobs[currentIndex]), "trommeslager");
  });
  btnPdfMusicians.addEventListener("click", () => {
    buildSetlistPdf(jobs[currentIndex], getSetlistForJob(jobs[currentIndex]), "musikere");
  });
  btnPdfTech.addEventListener("click", () => {
    buildSetlistPdf(jobs[currentIndex], getSetlistForJob(jobs[currentIndex]), "tekniker");
  });

  // ---------- Boot ----------

  applyBranding();

  if (isUnlocked()) {
    showApp();
  } else {
    showLock();
  }
})();

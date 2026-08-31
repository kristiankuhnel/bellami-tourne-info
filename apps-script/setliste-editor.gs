/**
 * Setliste-editor — Google Apps Script Web App
 * ============================================
 *
 * Formål: giver Bellami-appens redigerings-vindue en sikker måde at skrive
 * en ny sætliste-version til "Setlister"-fanen i DETTE regneark, uden at
 * nogen musiker behøver adgang til selve arket eller en Google-konto med
 * redigerings-rettigheder. Scriptet kører altid med DIN (ejerens) egne
 * rettigheder til arket — kun den der har redigerings-koden kan bruge det.
 *
 * OPSÆTNING (gør dette i det regneark der indeholder "Setlister" og
 * "Alle sange"-fanerne):
 *
 * 1. Åbn arket → Extensions (Udvidelser) → Apps Script.
 * 2. Slet evt. eksempelkode i editoren, og indsæt HELE denne fils indhold.
 * 3. Ret EXPECTED_HASH herunder: kør i en terminal
 *      printf '%s' "din-redigerings-kode" | shasum -a 256
 *    og indsæt hash'en (IKKE selve koden i klartekst).
 * 4. Deploy → New deployment → vælg type "Web app".
 *    - "Execute as": Me (dig selv)
 *    - "Who has access": Anyone
 *    Klik Deploy, godkend adgang til dit eget regneark når Google spørger.
 * 5. Kopiér den URL Google viser (slutter på /exec) ind i appens
 *    CONFIG.SETLIST_SCRIPT_URL i app.js.
 * 6. Beregn samme redigerings-kodes hash og sæt den i appens
 *    CONFIG.EDIT_PASSCODE_HASH — den SKAL matche EXPECTED_HASH herunder,
 *    ellers kan appen aldrig kalde scriptet med succes.
 *
 * Ændrer du kolonnerne i "Setlister" eller "Alle sange" (nye felter,
 * omdøbning), skal du opdatere de tilsvarende kolonnenavne herunder — de
 * læses ud fra header-rækkens NAVNE, ikke deres position, ligesom resten
 * af appen.
 */

const EXPECTED_HASH = "0e4ca0aac1f6af1017cac13b436d0e259f0b71b1a7ca8aae9f95fc7a10e99f92"; // redigerings-kode: bellami26
const SETLIST_TAB = "Setlister";
const LIBRARY_TAB = "Alle sange";

const SETLIST_COLUMNS = [
  "Dato", "Del", "Nr", "Titel", "Toneart", "BPM",
  "Guitar", "Capo", "Chorus", "Kommentar", "Varighed", "Showtid",
];

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);

    if (!data.passcodeHash || data.passcodeHash !== EXPECTED_HASH) {
      return respond({ ok: false, error: "Forkert redigerings-kode." });
    }
    if (!data.dato || !/^\d{4}-\d{2}-\d{2}/.test(data.dato)) {
      return respond({ ok: false, error: "Ugyldig eller manglende dato." });
    }
    if (!Array.isArray(data.entries) || data.entries.length === 0) {
      return respond({ ok: false, error: "Setlisten er tom." });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const setlistSheet = ss.getSheetByName(SETLIST_TAB);
    if (!setlistSheet) {
      return respond({ ok: false, error: `Fanebladet "${SETLIST_TAB}" findes ikke.` });
    }
    const librarySheet = ss.getSheetByName(LIBRARY_TAB);
    if (!librarySheet) {
      return respond({ ok: false, error: `Fanebladet "${LIBRARY_TAB}" findes ikke.` });
    }

    const library = readLibrary(librarySheet);
    removeExistingRowsForDato(setlistSheet, data.dato);
    appendNewRows(setlistSheet, data.dato, data.entries, library);

    return respond({ ok: true });
  } catch (err) {
    return respond({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

// ---------- Sang-bibliotek: Titel → detaljer ----------

function readLibrary(sheet) {
  const values = sheet.getDataRange().getValues();
  if (values.length === 0) return {};
  const header = values[0].map((h) => String(h).trim());
  const idx = (name) => header.indexOf(name);
  const col = {
    title: idx("Title") !== -1 ? idx("Title") : idx("Titel"),
    varighed: idx("Varighed"),
    toneart: idx("Toneart"),
    bpm: idx("BPM"),
    guitar: idx("Guitar"),
    capo: idx("Capo"),
    chorus: idx("Chorus"),
    kommentar: idx("MON Kommentar") !== -1 ? idx("MON Kommentar") : idx("Kommentar"),
  };

  const library = {};
  for (let r = 1; r < values.length; r++) {
    const row = values[r];
    const title = String(col.title !== -1 ? row[col.title] : "").trim();
    if (!title) continue;
    library[title] = {
      varighed: col.varighed !== -1 ? String(row[col.varighed] || "").trim() : "",
      toneart: col.toneart !== -1 ? String(row[col.toneart] || "").trim() : "",
      bpm: col.bpm !== -1 ? String(row[col.bpm] || "").trim() : "",
      guitar: col.guitar !== -1 ? String(row[col.guitar] || "").trim() : "",
      capo: col.capo !== -1 ? String(row[col.capo] || "").trim() : "",
      chorus: col.chorus !== -1 ? String(row[col.chorus] || "").trim() : "",
      kommentar: col.kommentar !== -1 ? String(row[col.kommentar] || "").trim() : "",
    };
  }
  return library;
}

// ---------- Fjern gammel version af samme dato ----------

function removeExistingRowsForDato(sheet, dato) {
  const values = sheet.getDataRange().getValues();
  if (values.length === 0) return;
  const header = values[0].map((h) => String(h).trim());
  const datoIdx = header.indexOf("Dato");
  if (datoIdx === -1) return;

  // Ret bagfra og frem, så rækkenumrene ikke forskubbes undervejs.
  // "Dato" udfyldes kun i første række pr. blok (ligesom Job-arket), så
  // forward-fill før sletning for at kunne matche hver enkelt sang-række.
  let lastDato = "";
  const datoPerRow = [];
  for (let r = 1; r < values.length; r++) {
    const cell = normalizeDato(values[r][datoIdx]);
    if (cell) lastDato = cell;
    datoPerRow.push(lastDato);
  }
  for (let r = datoPerRow.length - 1; r >= 0; r--) {
    if (datoPerRow[r] === dato) {
      sheet.deleteRow(r + 2); // +2: 1 for header, 1 for 1-indeks
    }
  }
}

// ---------- Tilføj ny version nederst ----------

function appendNewRows(sheet, dato, entries, library) {
  let cumulativeSeconds = 0;
  const rows = entries.map((entry, i) => {
    const song = library[entry.titel] || {};
    cumulativeSeconds += parseDuration(song.varighed);
    return [
      i === 0 ? dato : "", // Dato skrives kun på første række i blokken, som i Job-arket
      entry.del || "",
      i + 1,
      entry.titel,
      song.toneart,
      song.bpm,
      song.guitar,
      song.capo,
      song.chorus,
      song.kommentar,
      song.varighed,
      formatDuration(cumulativeSeconds),
    ];
  });

  const startRow = sheet.getLastRow() + 1;
  // Tving Dato-kolonnen til ren tekst FØR skrivning, ellers konverterer
  // Sheets automatisk "2026-09-11" til en rigtig dato-værdi, hvilket
  // knækker string-sammenligningen i removeExistingRowsForDato() ved
  // næste redigering af samme dato (gamle rækker slettes ikke).
  sheet.getRange(startRow, 1, rows.length, 1).setNumberFormat("@");
  sheet.getRange(startRow, 1, rows.length, SETLIST_COLUMNS.length).setValues(rows);
}

// ---------- Dato: håndter både tekst og evt. auto-konverterede Date-værdier ----------

function normalizeDato(value) {
  if (Object.prototype.toString.call(value) === "[object Date]") {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, "0");
    const d = String(value.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return String(value || "").trim();
}

// ---------- Varighed: "M:SS" eller "H:MM:SS" ↔ sekunder ----------

function parseDuration(str) {
  const parts = String(str || "").split(":").map(Number);
  if (parts.some(isNaN)) return 0;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 0;
}

function formatDuration(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

// ---------- Svar ----------

function respond(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

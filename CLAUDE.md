# Tourné-info side (skabelon-klon)

Dette projekt er en frisk klon af `../GUI til tourne info` (repoet
`tourne-info`, live på kristiankuhnel.github.io/tourne-info/) — en
mobilvenlig side hvor musikere/crew kan bladre mellem tour-jobs, med
data hentet live fra et Google Sheet. Formålet med dette projekt er at
lave et **nyt, uafhængigt system** med et andet kildeark og en anden
adresse, men samme velafprøvede opskrift.

Filerne er allerede kopieret og fungerer, men er **ikke konfigureret
endnu** — se TODO-listen nederst.

## Status lige nu

Skabelonen er klar (`index.html`, `style.css`, `app.js`), men
`app.js` har placeholder-værdier markeret `TODO_...` i `CONFIG`-blokken
øverst i filen. Intet er deployet endnu — intet git-repo, intet
GitHub-repo, ingen live-side.

## Sådan virker systemet

- **Ingen build-step.** Ren HTML/CSS/JS, ingen dependencies, ingen
  bundler. Tre filer: `index.html`, `style.css`, `app.js`.
- **Data hentes live** fra Google Sheets ved hvert sidebesøg, via
  CSV-eksport-endpointet:
  `https://docs.google.com/spreadsheets/d/{SHEET_ID}/gviz/tq?tqx=out:csv&sheet={TAB}`
  Arket skal deles som "Alle med linket kan se" (Viewer), ellers
  fejler hentningen for besøgende uden adgang til arket.
- **Kolonner læses ud fra header-rækkens NAVNE**, ikke deres position
  (se `rowsToJobs()` i `app.js`). Arkets ejer kan derfor frit tilføje
  eller omrokere kolonner uden at koden knækker — men for at et NYT
  felt skal *vises* på siden, skal der en lille kodeændring til (3
  trin er dokumenteret direkte i `app.js` ved `col`-mapningen).
- **Følsomme data (koder, wifi, hotel osv.) ligger ALDRIG i koden.**
  De hentes live fra arket. Det er vigtigt fordi GitHub Pages (gratis)
  kræver et *public* repo — så selve koden er synlig for alle, men
  dataen er det ikke.
- **Adgangskode-gate** er en let klient-side spærre (SHA-256-hash af
  koden sammenlignes, koden i klartekst ligger aldrig i koden). Det er
  bevidst *ikke* rigtig sikkerhed — bare nok til at holde tilfældige
  forbipasserende ude, siden de rigtige hemmeligheder aldrig er i
  koden i forvejen.
- **Branding er centraliseret** i `CONFIG`-objektet øverst i `app.js`:
  overskrift, banner-billede, topbar-titel (op til 3 linjer), label på
  kontakt-boksen. HTML/CSS behøver normalt ikke røres for at ændre
  branding.

## TODO for at gøre denne klon færdig

Udfyld `CONFIG` i `app.js`:

1. `SHEET_ID` — findes i Google Sheet-URL'en mellem `/d/` og `/edit`
2. `SHEET_TAB` — navnet på faneblad (tab) med dataen
3. `PASSCODE_HASH` — kør `printf '%s' "koden" | shasum -a 256` og
   indsæt hash'en (ikke selve koden)
4. `AUTH_STORAGE_KEY` — gør unik, så den ikke kolliderer med andre
   sites i samme browser
5. `LOCK_HEADING`, `BRAND_LINES`, `BANNER_IMAGE`/`BANNER_ALT`,
   `TECH_LABEL` — branding

Tjek desuden om arkets kolonner matcher `rowsToJobs()`'s antagelser
(Dato, By, Venue, Adresse, Crew get-in, Artist get-in, Lydprøve,
Mad, Døre, Showtid, Sluttid, Hotel Artist, Hotel Crew, Doorcode,
SSID, PASS, Hustekniker, Noter) — tilføj/fjern felter efter behov,
mønstret er dokumenteret i filen.

## Sætliste-funktion (Fase 1: visning + PDF-download)

Et separat Google Sheet (`CONFIG.SETLIST_SHEET_ID`, i dag Bellamis
sætliste-ark) rummer et faneblad `CONFIG.SETLIST_SHEET_TAB`
("Setlister") med én række pr. sang, historik pr. dato:

```
Dato | Del | Nr | Titel | Toneart | BPM | Guitar | Capo | Chorus | Kommentar | Varighed | Showtid
```

- `Dato`: `YYYY-MM-DD`, samme format/parser (`parseDato()`) som job-arket.
- `Del`: `"1"`, `"2"`, eller tom (tom = "Ekstra").
- Ren tilføjelse pr. show: nye rækker tilføjes NEDERST i det samme
  faneblad, tagget med det nye show's dato. Gamle datoer røres ikke —
  det er historikken. **Ikke** en ny fane pr. dato.
- Redigering sker i dag direkte i Google Sheets af bandmedlemmet, ikke
  i appen (det er en senere fase).
- De tre PDF-formater (Trommeslager/Øvrige musikere/Tekniker) er IKKE
  forskellige data i arket — det er samme rækker, bare forskelligt
  kolonne-udvalg valgt i koden (`PDF_COLUMNS` i `app.js`). Justér den
  liste for at ændre hvad en rolle ser.
- PDF genereres client-side med jsPDF + jspdf-autotable (indlæst via
  CDN-`<script>`-tags i `index.html`, ingen build-step).

## Sætliste-redigering i appen (fase 2)

Én musiker kan rette rækkefølge + Del-inddeling af sange direkte i
appens frontend (✎-knappen i topbaren) — uden at røre selve Google
Sheet'et. Ingen Google-login nødvendig. Sådan hænger det sammen:

- **Skrivning sker via et Google Apps Script Web App**
  (`apps-script/setliste-editor.gs`), som ejeren af sætliste-arket selv
  deployer (Extensions → Apps Script i deres eget regneark — se
  udførlig vejledning øverst i filen). Scriptet kører med ejerens egne
  rettigheder, så INGEN musiker behøver redigerings-adgang til arket.
- **Adgang styres af en separat redigerings-kode**
  (`CONFIG.EDIT_PASSCODE_HASH` / `CONFIG.EDIT_AUTH_STORAGE_KEY`), ikke
  samme kode som resten af siden — alle med den almindelige kode kan
  se/downloade PDF, kun dem der også kender redigerings-koden kan rette.
  Samme SHA-256-mønster som `PASSCODE_HASH`. Den SAMME kode/hash skal
  også stå i `EXPECTED_HASH` i selve Apps Script-filen, ellers afviser
  scriptet alle kald.
- **Editoren begrænser sig til rækkefølge + Del** (1/2/Ekstra) af sange
  valgt fra sang-biblioteket ("Alle sange"). Toneart/BPM/Guitar/Capo/
  Kommentar/Varighed hentes IKKE fra editoren, men slås op i "Alle
  sange" af scriptet selv når det gemmer — ret dem der, ikke i appen.
- **Gem overskriver kun DEN valgte dato**: scriptet fjerner alle
  eksisterende "Setlister"-rækker for datoen og tilføjer den nye
  version nederst. Andre datoers historik røres ikke.
- `CONFIG.SETLIST_SCRIPT_URL` skal pege på Apps Script-deployets
  `/exec`-URL.

## Deploy til GitHub Pages

```bash
git init
git add index.html style.css app.js .claude/launch.json
git commit -m "Første version"
gh repo create REPO-NAVN --public --source=. --remote=origin --push
gh api -X POST repos/kristiankuhnel/REPO-NAVN/pages -f "source[branch]=main" -f "source[path]=/"
```

Første build tager typisk 1-3 minutter. Siden ender på
`https://kristiankuhnel.github.io/REPO-NAVN/`.

**Push fra denne sandbox:** almindelig `git push` fejler ofte pga.
manglende interaktiv credential-prompt. Brug i stedet:
```bash
git -c credential.helper='!gh auth git-credential' push origin main
```

## Faldgruber vi allerede har lært (fra søsterprojektet)

- **GitHub Pages cacher statiske filer i ~10 min** (`cache-control:
  max-age=600`). Løsning: `style.css` og `app.js` refereres i
  `index.html` med `?v=N` — bump N ved hver deploy af de filer, så
  browsere automatisk henter frisk kode uden manuel cache-tømning.
  `index.html` selv er stadig underlagt de 10 min, det kan ikke undgås
  på gratis GitHub Pages uden custom headers.
- **Safari's Cmd+Shift+R er IKKE hård genindlæsning** — det skifter
  til Læsevisning. Anbefal i stedet et privat vindue (Cmd+Shift+N) for
  garanteret frisk indhold, eller Udvikler-menuen → Tøm cache.
- **`[hidden] { display: none !important; }`** skal stå globalt i
  CSS'en — ellers overskriver component-specifikke `display: flex`-
  regler den indbyggede `[hidden]`-adfærd, og elementer der skal være
  skjulte forbliver synlige.
- **Test-browserens egen cache kan også vise forældet indhold**, selv
  i en helt ny fane. Ved tvivl: bekræft med `curl` direkte mod den
  lokale server, eller `fetch(url, {cache: 'no-store'})`.
- **CSV-parsing skal håndtere anførselstegn med kommaer i feltet**
  (fx venue-navne som `"Hermans, Tivoli Friheden"`). Den simple
  RFC4180-agtige parser i `app.js` klarer det — undgå `text.split(',')`.
- Test nye/ufyldte kolonner ved at monkey-patche `window.fetch` i
  Browser-pane'ts konsol (match på URL'er der indeholder `gviz`, og
  returnér en selvkomponeret CSV-streng) — så kan layoutet verificeres
  visuelt, før arkets ejer selv har udfyldt de nye felter.

## Søsterprojektet

`../GUI til tourne info` (repo `tourne-info`) er originalen med samme
arkitektur og et rigtigt, udfyldt eksempel — brug det som reference
hvis noget er uklart her.

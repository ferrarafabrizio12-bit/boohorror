# BOOHORROR — Roguelike Horror Retro nella Casa Infestata

Un FPS horror roguelike in stile retro VHS/DOS anni '90 per **Windows** e **macOS (Intel & Apple Silicon M1/M2/M3)**.
Sei un ubriacone intrappolato in una casa infestata infinita generata proceduralmente: bevi alcolici per potenziarti e scatenare la **Modalità Overpower Ubriaca** (con visione doppia, oscillazione e onde CRT), trova armi e munizioni specifiche, scopri aree segrete e tesori rari, ed esci vivo dalla casa con il punteggio più alto possibile.

---

## Caratteristiche Principali

- **Motore 3D Software Raycaster (`360x220`)**: texture procedurali 64x64, scanline CRT, nebbia dinamica, accendino tremolante e post-processing **Visuale da Ubriacone** (rollio, onde sulle scanline, visione doppia, aberrazione cromatica e singhiozzi).
- **Mappa Roguelike Dinamica e Infinita**: piani procedurali con stanze, corridoi, porte, boss ogni 3 piani e **Aree Segrete** nascoste dietro muri crepati (`E` o spinta per aprirli).
- **6 Bottiglie di Alcolici**:
  - **Whisky Torbato**: `+180%` Attacco
  - **Vodka Sputnik 99°**: `+75%` Velocità movimento e attacco
  - **Assenzio Fata Verde**: Visione estesa + **Raggi-X** attraverso i muri per fantasmi, tesori e segreti
  - **Rum del Kraken**: `+40 HP` e `65%` riduzione danni
  - **Grappa Fuoco del Nonno**: attiva subito la **Modalità Overpower**
  - **Vino Marcio della Casa**: `+20 HP` e mantiene alta la sbornia
- **5 Armi Trovabili + Munizioni Specifiche + Drop (`G`)**:
  - **Pugni / Bottiglia Rotta** (`Z`, sempre pronti)
  - **Lama Spettrale** (munizioni: *Lame*)
  - **Pistola .38 Argento** (munizioni: *.38*)
  - **Mitra Tommy** (raffica automatica, munizioni: *9mm*)
  - **Doppietta 12ga** (6 pallettoni a rosa, munizioni: *12ga*)
  - **Cecchino Benedetto** (perfora più fantasmi in linea, munizioni: *.50*)
- **Oggetti Speciali (Reliquie) & High Score**: tesori in 4 rarità (*Comune, Raro, Epico, Leggendario*) con riepilogo dettagliato finale di kill, alcolici, aree segrete, oggetti speciali trovati e record salvato localmente.
- **Audio Procedurale Web Audio**: zero asset esterni — drone horror, battito cardiaco e statico in prossimità dei fantasmi, spari, fendenti, urla glitch, frantumazione ectoplasma e basso Overpower.

---

## Avvio Rapido

### Requisiti
- **Node.js** 18+ ([nodejs.org](https://nodejs.org))

### Su Windows
1. Clona o scarica il repository e apri il terminale nella cartella:
   ```cmd
   npm install
   npm start
   ```
2. Oppure fai doppio clic su `PLAY.bat` (dopo `npm install`) o avvia in modalità browser-app:
   ```cmd
   npm run web
   ```

### Su macOS (Apple Silicon M1 / M2 / M3 & Intel)
1. Apri il Terminale nella cartella del progetto:
   ```bash
   npm install
   npm start
   ```
2. Oppure usa il launcher rapido `PLAY_MAC.command`:
   ```bash
   chmod +x PLAY_MAC.command
   ./PLAY_MAC.command
   ```
   *(Se hai già Node.js o Python3 ma non vuoi installare Electron, `PLAY_MAC.command` avvia automaticamente il gioco nel browser.)*

### Su Smartphone e Tablet (iOS / Android — Touch o Controller Bluetooth)
1. Avvia il server sulla tua rete Wi-Fi locale dal PC/Mac:
   ```bash
   node server.js --lan --port=4747
   ```
2. Apri `http://<IP-DEL-TUO-PC>:4747/` su **Safari (iOS)** o **Chrome/Firefox (Android)**.
   - **Controlli Touch**: joystick virtuale a sinistra per muoverti, trascina il dito a destra per guardare, pulsanti dedicati per Sparare, Bere, Aprire Porte/Segreti, Cambiare/Droppare Arma.
   - **Controller Bluetooth**: collega un pad Xbox / DualSense / PS4 e gioca subito (puoi rimappare i pulsanti in **Impostazioni**).
   - Compatibile con **Chrome, Safari, Firefox ed Edge** (desktop e mobile).

---

## Comandi di Gioco

| Tasto | Azione |
| :--- | :--- |
| `W A S D` / `Frecce Su-Giù` | Muoviti |
| `Mouse` (click sullo schermo) / `Frecce Sx-Dx` / `Q` | Guarda / Ruota |
| `Click Sinistro` / `Spazio` | Colpisci / Spara (tieni premuto col Mitra) |
| `Click Destro` / `F` / `1–4` | Bevi bottiglia dallo zaino |
| `Z X C V` oppure `Tab` / `R` | Seleziona / Cambia arma |
| `G` | Droppa a terra l'arma attiva |
| `E` (o avvicinati) | Apri porte e muri segreti |
| `M` | Audio ON / OFF |
| `ESC` / `P` | Menu di Pausa (Riprendi / Riinizia / Home) |

---

## Test & Sicurezza

Esegui la suite di verifica (sintassi, sicurezza HTTP/allowlist/traversal/CSP e generazione roguelike BFS su 20 piani):

```bash
npm test
```

Per i dettagli sui controlli di sicurezza (sandboxing Electron, CSP, server loopback con allowlist) vedi [SECURITY.md](SECURITY.md).

## Licenza

Distribuito sotto licenza [MIT](LICENSE).

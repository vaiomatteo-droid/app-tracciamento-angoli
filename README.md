# Ripetizioni

App web che dà un voto a ogni ripetizione di un esercizio partendo da un video. Si sceglie l'esercizio, si inserisce l'altezza e si carica la ripresa: l'app segue 33 punti del corpo, conta le ripetizioni, misura angoli, centimetri e tempi e restituisce il video con scheletro, pannello dei voti, correzioni e audio originale. Dopo l'analisi si può creare anche un **report PDF** in A4, con nome, nota e firma facoltativi.

**Indirizzo:** https://vaiomatteo-droid.github.io/app-tracciamento-angoli/

L'analisi usa sempre il modello di tracciamento più preciso. Se il telefono non riesce a caricarlo, passa da sola a quello leggero.

Tutto gira nel browser: il video non viene caricato da nessuna parte. La prima analisi scarica circa 45 MB, poi l'app funziona anche senza rete e si può installare dalla schermata del telefono.

## Due versioni

- **Essenziale** (scelta di partenza), per chi si allena: un consiglio alla volta, un solo controllo in grande, report di una pagina. Se una nota è molto lunga, il report passa a due.
- **Completa**, per chi allena: tutti i controlli, tempi, grafico del movimento, report con tabelle.

Voti e misure sono gli stessi. Dopo un'analisi si può creare anche l'altra versione senza rifare il tracciamento. La velocità in m/s compare solo negli esercizi con carico.

## Esercizi

Squat (di lato o di fronte), stacco, panca piana, military press, trazioni, piegamenti, curl, rematore. Di lato, tranne le trazioni (di fronte o di schiena) e lo squat di fronte.

**Squat di fronte.** Misura quanto ogni ginocchio rientra rispetto alla linea del proprio piede, lo spostamento del bacino, l'inclinazione laterale del busto e la discesa. Si basa sulle distanze e non sull'angolo di valgo, che da un video 2D è poco affidabile. Le soglie del ginocchio ricalcano il test di discesa dal gradino: oltre il secondo dito è un errore lieve, oltre il bordo interno del piede (circa 4 cm) è grave. Quelle di bacino e busto sono scelte pratiche. Rapporto ginocchia/piedi e profondità sono solo indicativi.

## Come vengono dati i voti

- Ogni controllo ha un limite "buono" e uno "grave". Lieve = 4 punti persi, grave = 8. La velocità di discesa vale la metà.
- Margine di errore: 5 gradi, 2 cm, 2 fotogrammi. Chi supera il limite di meno di così risulta "incerto" e non perde punti.
- Voto = 100 × (1 − punti persi / punti che si potevano perdere): 100 è tutto in regola, 0 è tutto sbagliato.
- I controlli sotto i 3 cm (talloni, spalla nel curl, bacino nella panca) sono mostrati ma non danno voto. I talloni sono indicati a parole: a terra fino a 1,5 cm, si alzano oltre 3,5 cm, in mezzo incerto.

## Limiti

- Provata su video reali solo per lo squat di lato. Lo squat di fronte e gli altri esercizi sono stati provati solo su movimenti simulati.
- Un telefono solo sbaglia di qualche grado. Va tenuto fermo a 3-4 metri, all'altezza del bacino.
- L'inclinazione del telefono viene corretta dagli spigoli verticali della stanza (porte, muri). Se non ce ne sono, gli angoli sono letti come se fosse dritto.
- I limiti sono pensati per chi è sano. Non è un parere medico.

## File

| File | Contenuto |
|---|---|
| `index.html`, `js/main.js` | pagina e comandi |
| `js/engine.js` | lettura del video, tracciamento, creazione dell'MP4 |
| `js/moves.js` | esercizi, limiti, ripetizioni, voti |
| `js/persp.js` | correzione dell'inclinazione del telefono |
| `js/draw.js` | grafica sul video |
| `js/pdf.js` | report PDF |
| `js/synth.js` | manichino animato e movimenti di prova |
| `sw.js`, `manifest.webmanifest` | uso senza rete e installazione |
| `vendor/` | librerie e modelli di altri autori, con le loro licenze |

Per cambiare un limite si modifica `js/moves.js`. Poi si controlla che tutto torni con `node test/simulazioni.mjs`.

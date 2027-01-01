# Attivare l'accesso con Google e Discord

Il gioco funziona anche senza: i progressi restano sul dispositivo. Questa guida serve per salvarli online.
Non serve installare niente: si fa tutto dal browser. Puoi attivare anche **solo uno** dei due accessi.

Ti servono un account Cloudflare, uno Google e uno Discord. Tieni aperto un blocco note per gli indirizzi, ma
**non scrivere mai i "secret" nei file del gioco, su GitHub o in una chat**: vanno solo nel pannello Cloudflare.

I nomi dei pulsanti sono quelli delle guide ufficiali a gennaio 2027; se qualcosa si è spostato, cerca la voce simile.

---

## 1. Creare il server su Cloudflare

1. Entra in <https://dash.cloudflare.com> e apri **Workers & Pages**.
2. **Create application** → **Start with Hello World!** → **Get started**.
3. Come nome scrivi `vita-da-gatto`, poi **Deploy**.
4. Copia l'indirizzo che compare, del tipo `https://vita-da-gatto.TUONOME.workers.dev`.

Da qui in poi, dove leggi `<worker>` metti la parte dopo `https://`, cioè `vita-da-gatto.TUONOME.workers.dev`.

## 2. Creare il database

1. Nel pannello Cloudflare apri **D1 SQL database** → **Create Database**.
2. Nome: `vita-da-gatto`. Poi **Create**.
3. Apri il database, scheda **Console**, incolla tutto il contenuto di `server/schema.sql` e premi **Execute**.
   Se la console dà errore, riprova senza le parti che iniziano con `--` (sono solo commenti).
4. In **Tables** deve comparire la tabella `utenti`.

## 3. Collegare il database e caricare il codice

1. Torna in **Workers & Pages** → `vita-da-gatto` → scheda **Bindings** → **Add binding**.
2. **D1 database** → **Add binding**. In **Variable name** scrivi `DB` (maiuscolo), scegli il database
   `vita-da-gatto` e conferma con **Add binding**.
3. Premi **Edit code**, cancella il codice di esempio, incolla tutto `server/worker.js` e premi **Deploy**.

## 4. Creare l'accesso Google

1. Apri <https://console.cloud.google.com/auth/overview> e crea un progetto nuovo, per esempio "Vita da gatto".
2. Premi **Get started** e compila:
   - nome dell'app: `Vita da gatto`, e la tua email di assistenza (chi accede può vederla);
   - pubblico (**Audience**): **External**;
   - la tua email di contatto.
3. Apri **Clients** → **Create client** → tipo **Web application**.
4. In **Authorized redirect URIs** aggiungi esattamente (niente barra finale):

   ```
   https://<worker>/callback/google
   ```

   Lascia vuoto "Authorized JavaScript origins".
5. Premi **Create** e copia **Client ID** e **Client secret**. Il secret si vede **una volta sola**: tieni aperta la
   finestra finché non l'hai messo in Cloudflare (punto 6).
6. Apri **Audience** e premi **Publish app**, così può entrare chiunque e non solo i tester.

Il gioco chiede solo identificativo e nome, non l'email. Non caricare un logo: può far partire una verifica di Google.

## 5. Creare l'accesso Discord

1. Apri <https://discord.com/developers/applications> → **New Application**, nome `Vita da gatto`, **Create**.
2. Nel menu a sinistra apri **OAuth2**.
3. In **Redirects** premi **Add Redirect** e incolla esattamente:

   ```
   https://<worker>/callback/discord
   ```

   Poi **Save Changes** (in fondo alla pagina: è facile dimenticarlo).
4. Copia **Client ID**. Per il **Client Secret** premi **Reset Secret** e copialo: anche questo si vede una volta sola.
5. Se c'è l'interruttore **Public Client**, lascialo spento. Non servono bot né permessi.

## 6. Mettere i segreti in Cloudflare

Prima crea una chiave casuale per `SESSION_SECRET`. Apri PowerShell, incolla questa riga e copia il risultato:

```powershell
$b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
```

Poi **Workers & Pages** → `vita-da-gatto` → **Settings** → **Variables and Secrets** → **Add**, e inserisci:

| Tipo | Nome (identico) | Valore |
|---|---|---|
| Text | `ALLOWED_RETURN` | `https://dez187.github.io/vita-da-gatto/` (con la barra finale) |
| Secret | `SESSION_SECRET` | la chiave casuale appena creata (almeno 32 caratteri) |
| Secret | `GOOGLE_CLIENT_ID` | Client ID di Google |
| Secret | `GOOGLE_CLIENT_SECRET` | Client secret di Google |
| Secret | `DISCORD_CLIENT_ID` | Client ID di Discord |
| Secret | `DISCORD_CLIENT_SECRET` | Client Secret di Discord |

Premi **Deploy**. Se usi un solo servizio, salta le due righe dell'altro: il suo pulsante non comparirà.

## 7. Controllare e accendere

1. Apri `https://<worker>/providers`. Deve comparire `{"providers":["google","discord"]}`.
   Se l'elenco è vuoto manca `DB`, `ALLOWED_RETURN`, `SESSION_SECRET` oppure una coppia ID/secret.
2. Nel file `src/config.js` del gioco scrivi il tuo indirizzo e ripubblica il file su GitHub:

   ```js
   export const SERVER_URL = 'https://vita-da-gatto.TUONOME.workers.dev';
   ```

3. Apri il gioco, accedi, gioca un po', poi accedi da un altro browser: devi ritrovare i progressi.

---

## Se qualcosa non va

- **`redirect_uri_mismatch` (Google) o "Invalid OAuth2 redirect_uri" (Discord)**: l'indirizzo di callback non è identico.
  Controlla `https`, nome del worker e nessuna barra finale. Google può metterci da 5 minuti a qualche ora ad aggiornarsi.
- **`ritorno-non-consentito`**: `ALLOWED_RETURN` non coincide con l'indirizzo del gioco, barra finale compresa.
- **`provider-non-attivo`**: manca l'ID o il secret di quel servizio, oppure non hai premuto **Deploy**.
- **"Il servizio di accesso non ha risposto correttamente"**: di solito il secret è sbagliato. Generane uno nuovo e sostituiscilo.
- **Secret finito in un posto pubblico**: rigeneralo subito (Google: **Clients**; Discord: **Reset Secret**) e aggiornalo in Cloudflare.
- **Far uscire tutti**: cambia `SESSION_SECRET`. I progressi restano, basta rifare l'accesso.

## Che cosa viene conservato

Servizio usato, identificativo utente, nome visibile, progressi, data di iscrizione e data dell'ultimo accesso o salvataggio.
Niente email, password o foto. "Elimina account" nel gioco cancella la riga dal database; Cloudflare tiene
però copie di ripristino automatiche del database per 7 giorni (piano gratuito) o 30 giorni (a pagamento).

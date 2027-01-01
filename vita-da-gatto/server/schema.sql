-- Vita da gatto: una sola tabella, con il minimo indispensabile. Niente email.
CREATE TABLE IF NOT EXISTS utenti (
  provider    TEXT    NOT NULL,  -- 'google' oppure 'discord'
  id          TEXT    NOT NULL,  -- id dell'utente presso il provider
  nome        TEXT    NOT NULL,  -- nome visibile
  salvataggio TEXT,              -- progressi in JSON (NULL = mai salvato)
  creato      INTEGER NOT NULL,  -- data di iscrizione (ms); serve anche a invalidare i vecchi accessi
  aggiornato  INTEGER NOT NULL,  -- data dell'ultimo salvataggio o accesso (ms)
  PRIMARY KEY (provider, id)
);

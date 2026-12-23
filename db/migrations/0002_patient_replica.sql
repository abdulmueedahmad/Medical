-- Secondary replica only; Neon remains authoritative.
CREATE TABLE IF NOT EXISTS clinic_patient_replica (
  kind TEXT NOT NULL CHECK (kind IN ('patients','records')),
  id TEXT NOT NULL,
  ciphertext TEXT NOT NULL,
  snapshot_version TEXT NOT NULL,
  synced_at TEXT NOT NULL,
  PRIMARY KEY (kind,id)
);
CREATE INDEX IF NOT EXISTS clinic_patient_replica_version ON clinic_patient_replica(snapshot_version);

# MIB Smart Daily Note: System Architecture

Developer: Majadul Islam Babar · adv.babar@yahoo.com · https://facebook.com/adv.mibabar

## 1. Shape

    Android app (Expo, TypeScript)            Backend (Phase 2+)
    UI (Expo Router)                          Auth: verifies Google ID token
    Domain (calendar, markdown, parser) <---> AI gateway: routing, budgets, guardrails
    SQLite (source of truth, offline)         RAG: chunks, embeddings, citations
    Sync engine ----> Google Calendar API     Webhooks: calendar watch + push
    Native: share, widgets, tile, biometrics  Billing: Play purchase verification

The phone is the source of truth for notes. Google is the source of truth for a calendar
event unless the phone holds an unpushed edit. Everything except AI, sync and billing works offline.

## 2. Data model

| Area | Tables | Phase |
|---|---|---|
| Core | notes, tags, note_tags, note_links, events, sync_state, settings | 1 (built) |
| Lifestyle | anniversaries, holidays, fasts, charity_entries, timezone_members | 2 |
| AI | ai_jobs, review_queue, memories, token_usage, reminders | 2 |
| Attachments | attachments, ocr_blocks, receipt_items (warranty_until, return_by), transcript_segments | 2 (audio: 3) |
| Studio | note_versions, templates, canvases, canvas_nodes, canvas_edges | 3 |
| Vault | vault_items (ciphertext only) | 3 |

Migrations are append-only (`src/db/schema.ts`). Deletes are soft: Trash is purged after 30 days.

## 3. Google Calendar sync (built)

1. Push local changes: insert with a client-chosen id (safe to retry), patch and delete with `If-Match`.
2. Pull with `syncToken`. The first sync covers the past year onward.
3. On 410, fetch everything again and replace the cache in one transaction. Unpushed edits survive.
4. Conflict: Google's version wins; the phone's edit is kept as a "(phone copy)" event and a banner is shown.

Scope: `calendar.events`, primary calendar. Webhooks need the backend (Phase 2): it opens an
`events.watch` channel, renews it before expiry, and sends a silent push; the phone then runs
the same incremental sync. Until then the app syncs when opened and on demand.

## 4. Backend API (Phase 2)

Suggested stack: TypeScript on Cloud Run or a similar host, Postgres with pgvector, a job queue.
Every route needs a verified user token and is rate limited.

| Route | Purpose |
|---|---|
| POST /v1/ai/parse | Text (bn, en, ar, Banglish) to events, checklists, priorities, reminders |
| POST /v1/ai/transcribe | Voice to timed segments |
| POST /v1/ai/ocr | Handwriting, receipt, whiteboard |
| POST /v1/ai/ask | RAG answer with note and chunk citations |
| POST /v1/ai/plan | Reschedule, prep packet, sub-tasks, burnout and follow-up suggestions |
| POST /v1/index, DELETE /v1/index/{noteId} | Add or remove embeddings |
| POST /v1/google/watch, /webhooks/google | Channel setup and notifications |
| POST /v1/billing/verify, /webhooks/play | Purchases, restore, renewals |
| DELETE /v1/account | Erase server data |

## 5. AI workflows and guardrails

- **Proposals only.** The model returns JSON checked against a schema. The app applies it after
  the user confirms. No model output can delete, send or move anything by itself.
- **Needs Review.** Low confidence, ambiguous dates ("kal", "next Friday") and clashes go to a queue.
  Confidence comes from rule checks and agreement with the offline parser, not only the model's own score.
- **Prompt injection.** OCR and PDF text is passed as quoted data, never as instructions. Calls that
  read untrusted text get no tools. Links and commands inside documents are not followed.
- **Routing and budget.** Rules first, then a small model, then a large model for RAG and planning.
  Per-user monthly token limit enforced on the server.
- **Memory.** Stored as visible, editable entries. The user can delete any of them.
- **RAG.** Indexing is opt-in per user. Vault and ephemeral notes are never indexed. Answers
  without a supporting chunk say so.
- **Prep Packet** is a local notification 15 minutes before a meeting, built from linked notes;
  an AI summary is added only if generated in advance.
- **Meeting Co-Pilot** shows a recording indicator and asks the user to get participants' consent.

## 6. Security

- expo-secure-store for keys and tokens; expo-local-authentication for app lock.
- Vault: key derived from a passphrase with Argon2id, content encrypted with an AEAD cipher,
  optional printed recovery key. The server never receives the key. A lost passphrase and
  recovery key mean the data cannot be recovered. Needs an outside security review before release.
- Backups: encrypted file to the user's chosen location. Restore shows a conflict banner
  when both sides changed.
- Secrets never go in the APK. `EXPO_PUBLIC_*` values are public.

## 7. UX

4 tabs (Today, Notes and Graph, Calendar, AI Hub), actions near the thumb. Per-block text direction,
independent of UI language. Phase 3: two-pane tablet layout, home widgets and Quick Settings tile
(native Kotlin through config plugins), Focus Mode, high contrast, font scaling audit.

## 8. Phases

**Phase 1 (this code):** SQLite, tri-date, 4 tabs, RTL/LTR Markdown notes, tags, backlinks, Trash,
prayer conflict warnings, offline voice-dump parser, PDF and JPG export with watermark and masking,
two-way Google Calendar sync, About, Support, Privacy, Legal, data deletion.

**Phase 2: AI, capture, lifestyle**
Backend and auth, webhooks; AI parse, review queue, budgets, injection defense; Ask My Notes;
rescheduling, prep packet, sub-tasks, memory, burnout shield, follow-ups; Android Share Sheet
with OCR, summary and calendar suggestions; batch calendar and notes export; holidays,
anniversaries, fasting, Zakat and Sadaqah, Golden Hours; encrypted backup and restore,
biometric lock; billing and restore purchases.

**Phase 3: Studio, vault, native**
Version history and diff, templates, Auto-Graph, canvas and mind map, audio tap-to-seek,
PDF chat, live co-pilot, contradiction detector, ephemeral notes, E2EE vault, tablet split view,
widgets, tile, Focus Mode, accessibility, referral and feedback.

## 9. Release risks to plan early

- `calendar.events` is a sensitive OAuth scope: public release needs Google's app verification
  and a hosted privacy policy. While in "Testing", only listed test users can connect.
- Religious calculations (Hijri, holidays, Zakat) are aids. Let the user override them.
- Play policy requires Play Billing for digital purchases and a web route for account deletion.

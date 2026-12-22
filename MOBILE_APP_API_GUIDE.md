# AIMHER Mobile App — Dashboard & Check-in API Guide

This document describes every endpoint the mobile app needs to reproduce the
web dashboard experience: risk score, downstream condition cards, per-model
breakdown, all Quick Actions (check-ins, weekly tools, rPPG), and Today's
Summary — for **both male and female** users.

> **Audience:** mobile app developer. All examples assume the Django REST
> backend is the only API the app talks to. The backend proxies the Node.js ML
> service internally — the app never calls Node.js directly.

---

## 1. Base Configuration

| Item | Value |
|---|---|
| Base URL | `https://ai-mshm-backend-d47t.onrender.com/api/v1` |
| Auth header | `Authorization: Bearer <access_token>` on every request except login/register |
| Content-Type | `application/json` |
| WebSocket | `wss://ai-mshm-backend-d47t.onrender.com/ws/notifications/?token=<access_token>` |

### Response envelope

Every Django endpoint wraps responses like this:

```json
{
  "success": true,
  "status": 200,
  "message": "...",
  "data": { }
}
```

Node.js-proxied endpoints (`/mood/*`, `/menstrual/*`, `/rppg/*`, `/rppg-v8/*`,
`/dashboard/today-summary/`) return the same envelope — the proxy normalizes
them.

### Errors

```json
{ "success": false, "status": 422, "message": "Validation failed",
  "errors": [{ "field": "...", "message": "..." }] }
```

Common codes: `400` bad input, `401` expired token (refresh via
`POST /auth/token/refresh/`), `404` no data yet, `422` validation,
`429` rate limited (session start has a cooldown — see §5.1).

### Auth endpoints (needed before anything else)

| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/auth/register/` | `{full_name, email, password, confirm_password, role:"patient"}` | |
| POST | `/auth/login/` | `{email, password}` | Returns `{access, refresh, user}` in `data` |
| POST | `/auth/token/refresh/` | `{refresh}` | Rotate access token on 401 |
| POST | `/auth/logout/` | `{refresh}` | |
| GET | `/auth/me/` | — | **Returns `gender` — required for male/female UI branching** |

`GET /auth/me/` response `data` includes: `id`, `email`, `unique_id`,
`full_name`, `role`, `avatar_url`, `is_email_verified`,
`onboarding_completed`, `onboarding_step`, `date_joined`, **`gender`**
(`"male"` | `"female"`).

> **Gender rule:** fetch `/auth/me/` once after login and cache `gender`.
> Every check-in form and the disease list depend on it. The backend also
> filters disease keys server-side, but the app should still hide
> female-only UI (period tracking, breast/mastalgia module) for males.

---

## 2. Dashboard Screen

The dashboard makes **4 calls on load** (in this order of importance):

### 2.1 Check-in status — `GET /checkin/today/`

Drives the morning/evening cards, streak ring, completeness %, and
missed-yesterday banner.

**Response `data`:**
```json
{
  "date": "2026-11-08",
  "morning_status": "pending | in_progress | complete",
  "evening_status": "pending | in_progress | complete",
  "morning_session_id": "uuid-or-null",
  "evening_session_id": "uuid-or-null",
  "completeness_pct": 60,
  "streak_days": 5,
  "missed_yesterday": ["morning", "evening"]
}
```

### 2.2 Risk score — `POST /predictions/comprehensive/`

> ⚠️ **Important:** the web app calls **POST**, not GET. POST queues a fresh
> inference job on the Celery worker (async, ~25–45 s) and immediately returns
> the **latest stored** result — stale-while-revalidate. GET returns only the
> stored result (404 if none) and supports `ETag`/`If-None-Match`.

Recommended mobile flow:
1. `POST /predictions/comprehensive/` on dashboard open → shows cached result instantly.
2. Listen for the WebSocket `prediction_update` event (§8) → refetch `GET /predictions/comprehensive/` when it arrives.
3. Fallback: poll `GET /predictions/comprehensive/` every ~5 s for up to ~60 s after both check-ins complete (what the web does).

**Response `data`** (key fields — full list in §3):
```json
{
  "id": "uuid",
  "final_risk_score": 0.452,
  "risk_tier": "Moderate",
  "pcos_specific_score": 0.31,
  "computed_at": "2026-11-08T16:02:34Z",
  "data_completeness_pct": 85,
  "data_layers_used": ["symptom", "menstrual", "rppg", "rppg_v8", "mood"],
  "unified_disease_scores": { "...": "see §3" },
  "rppg_status": { "...": "see §3.4" },
  "all_predictions": { "...": "see §4" },
  "severity_flags": { "ovulatory_dysfunction": false, "hyperandrogenism": true,
                      "metabolic_stress": false, "pcom_suspected": false },
  "clinical_flags": [ {"flag": "...", "label": "...", "description": "...", "severity": "warning"} ],
  "clinical_rules_triggered": ["rotterdam_2_criteria_met"],
  "weights_used": { "T2D": {"symptom": 0.2, "menstrual": 0.2, "rppg": 0.25, "rppg_v8": 0.2, "mood": 0.15} },
  "calculation_breakdown": { "...": "..." },
  "highest_risk_disease": "MAMH",
  "highest_risk_model": "symptom",
  "shap_drivers": [ {"feature": "...", "display_name": "...", "value": 0,
                      "shap_value": 0.12, "direction": "increases_risk",
                      "explanation": "..."} ]
}
```

If `data` is `null` → no prediction yet ("Complete your check-ins to generate
your first score").

**Score display rules (match web exactly):**
- Gauge value = `final_risk_score` × 100 (0–100%).
- `risk_tier` thresholds (backend-computed, but replicate for local logic):
  `<0.25` Low · `<0.50` Moderate · `<0.75` High · `≥0.75` Critical.
- Title: female → "Polyendocrine Metabolic Ovarian Syndrome (PMOS) Score";
  male → "Metabolic-Associated Male Hypogonadism (MAMH)".
- Subtitle under gauge: male → *"Some indicators associated with MAMH are
  present…"*; female → *"…associated with PMOS…"*.

### 2.3 Today's Summary — `GET /dashboard/today-summary/`

One call returning today's rPPG sessions (legacy + v8) + mood log + check-in
vitals. All rPPG/check-in data is filtered to **today only**.

**Response `data`:**
```json
{
  "rppg": {
    "rmssd": 42.5, "mean_temp": 33.1, "mean_eda": 2.4, "asi": 0.31,
    "session_type": "morning", "session_quality": "good",
    "captured_at": "2026-11-08T07:30:00Z",
    "source": "v8"
  },
  "mood": {
    "logDate": "2026-11-08",
    "phq4_total": 5, "affect_valence": 6, "affect_quadrant": "Calm-Relaxed",
    "mood_valence": 6,
    "ChronicStress": 0.22
  },
  "checkin": {
    "gender": "female",
    "fatigue_vas": 4.0, "hrv_rmssd": 42.5, "pelvic_pressure_vas": 2.0,
    "breast_soreness_vas": 1.0, "bloating_delta_cm": 0.5,
    "acne_severity_likert": 2, "hirsutism_mfg_score": 6,
    "male_red_flag_any": false,
    "male_vitality_deficit_index": null,
    "male_chest_tenderness_score": null,
    "male_pelvic_discomfort_score": null,
    "male_urinary_score": null,
    "male_libido_vas": null,
    "male_evening_energy_vas": null,
    "summary_date": "2026-11-08"
  },
  "hrv": {
    "rmssd": 41.8,
    "session_count": 3,
    "v8_sessions": 2,
    "legacy_sessions": 1
  },
  "mood_chronic_stress": 0.22
}
```

Any of `rppg` / `mood` / `checkin` / `hrv` may be `null` (no data yet).

- `rppg` = the **latest session captured today** across both pipelines
  (`source: "v8"` or `"legacy"`), normalized to snake_case fields.
- `hrv.rmssd` = **quality-weighted average RMSSD** across all of today's
  rPPG sessions from both `/rppg-v8/session` and `/rppg/session` pipelines.
  Sessions with `rmssd <= 0` or `session_quality === "motion_artifact"` are
  excluded; V8 sessions weight by `signal_quality/100` (falling back to
  session-quality mapping), legacy sessions by session quality
  (good 0.8 / poor 0.4 / unknown 0.6).
- `checkin.hrv_rmssd` = check-in HRV for today; falls back to the latest
  rPPG session's `rmssd` when the check-in has no HRV value.
- `checkin.gender` = the user's onboarding gender (`"male"` / `"female"` /
  `null`). Use it to decide which field set to render — female fields
  (`breast_soreness_vas`, `bloating_delta_cm`, `acne_severity_likert`,
  `hirsutism_mfg_score`) are null for males, and the `male_*` fields are
  null for females.
- **Male evening scores** are populated only after the evening session is
  submitted via `POST /checkin/session/<id>/submit/` (see §5) — saving
  evening data alone does not create the daily summary, so `checkin` can
  be `null` even though the evening form "saved" successfully.

### 2.4 Hair-pattern latest — `GET /checkin/mfg/`

Used for the "Androgenic Hair Pattern" quick-action subtitle
(`Score: X/36 · Severity`). Returns `data: null` if never assessed.
Response shape = the hair-pattern object in §6.5.

### 2.5 Prediction history (Risk Trends screen) — `GET /predictions/comprehensive/history/`

Paginated (`StandardResultsPagination` → `results`, `count`, `next`, `previous`),
newest first. Each item is the same shape as §2.2 `data`.

Also available:
- `GET /predictions/latest/` + `GET /predictions/history/` — **legacy**
  single-model predictions (6 diseases, female-oriented fields
  `infertility`, `dysmenorrhea`, `pmdd`, `t2d`, `cvd`, `endometrial`,
  `highest_risk`). These refresh automatically once **both** morning and
  evening check-in sessions are submitted for a day (and via
  `POST /predictions/trigger/` for manual runs) — but they cover fewer
  data sources than comprehensive. Prefer `/predictions/comprehensive/`
  + `/comprehensive/history/` for anything user-facing.
- `GET /predictions/pcos/` — lightweight variant of comprehensive
  (risk_score, risk_tier, unified_disease_scores, rppg_status only; ~8 KB).
  Supports `?refresh=true` to force recompute.

---

## 3. Downstream Health Conditions Risk Status

This whole section is driven by **`unified_disease_scores`** inside the
comprehensive prediction (§2.2). One object per disease:

```json
"unified_disease_scores": {
  "T2D": {
    "unified_score": 0.416,
    "severity": "Moderate",
    "contributing_models": 3,
    "model_contributions": {
      "symptom_intensity": { "score": 0.35, "weight": 0.20 },
      "menstrual":         { "score": 0.50, "weight": 0.20 },
      "rppg":              { "score": 0.30, "weight": 0.25 },
      "rppg_v8":           { "score": 0.28, "weight": 0.20 },
      "mood":              { "score": 0.55, "weight": 0.15 }
    }
  }
}
```

- `unified_score` is 0–1 → display as `×100`%.
- `severity`: `Minimal` (<0.20) · `Mild` (<0.40) · `Moderate` (<0.60) ·
  `Severe` (<0.80) · `Extreme` (≥0.80).
- `model_contributions` keys are model family names: `symptom_intensity`,
  `menstrual`, `rppg`, `rppg_v8`, `mood`.

### 3.1 Disease keys — MALE

Male users get the 10 male-evening-model targets mapped into these keys
(female-only diseases are stripped server-side):

| Key | Meaning | Display name on web |
|---|---|---|
| `PCOS` | MEMS — Male Metabolic Phenotype | "Male Metabolic Phenotype (MEMS)" |
| `MAMH` | Metabolic-Associated Male Hypogonadism | MAMH |
| `Hypogonadism` | Functional hypogonadism | Hypogonadism |
| `SexualDysfunction` | Sexual dysfunction | Sexual Dysfunction |
| `ProstateCancer` | Prostate condition | Prostate Condition |
| `Infertility` | Male subfertility | Infertility / Subfertility |
| `Depression` | Depressive symptoms | Depression |
| `T2D` | Type 2 diabetes | Type 2 Diabetes |
| `CVD` | Cardiovascular disease | Cardiovascular |
| `Metabolic` | Metabolic syndrome | Metabolic Syndrome |

Plus shared contributions that can appear: `Anxiety`, `ChronicStress`,
`Stroke`, `HeartFailure`, `Stress`, and rPPG-v8 wellness scores
(`Sleep_Quality`, `Focus_Memory`, `Mental_Wellness`, `Mood_Score` — these
come through `all_predictions.rppg_v8`, not `unified_disease_scores`).

### 3.2 Disease keys — FEMALE

| Key | Meaning |
|---|---|
| `PCOS` | PCOS / Rotterdam phenotype |
| `Infertility` | Infertility |
| `Dysmenorrhea` | Painful periods |
| `PMDD` | Premenstrual dysphoric disorder |
| `Endometrial` | Endometrial cancer risk (display as "Endometrial Cancer") |
| `T2D`, `CVD`, `Metabolic` | Metabolic / cardio |
| `Anxiety`, `Depression`, `ChronicStress`, `Stroke`, `HeartFailure` | Via mood/rPPG-v8 |
| `Sleep_Quality`, `Focus_Memory`, `Mental_Wellness`, `Mood_Score` | rPPG-v8 wellness (higher = better; note inverted severity meaning — see §3.5) |

### 3.3 Web grouping → replicate on mobile

The web groups cards under headers; mobile should do the same:

- **Mental Health**: `Sleep_Quality`, `Focus_Memory`, `Mental_Wellness`,
  `Mood_Score`, `Anxiety`, `Depression`, `ChronicStress`, `PMDD`
- **Metabolic Health**: `T2D`, `Metabolic`
- **Cardiovascular & Neurological**: `CVD`, `Stroke`, `HeartFailure`
- **Reproductive Health** (female): `Infertility`, `Endometrial`,
  `Dysmenorrhea`
- **Men's Health** (male): `PCOS` (as MEMS), `Hypogonadism`, `MAMH`,
  `SexualDysfunction`, `ProstateCancer`

Show a group only if it has ≥1 present key.

### 3.4 rPPG pending state — `rppg_status`

```json
"rppg_status": {
  "metabolic_cardio": {
    "status": "available | pending",
    "message": "...",
    "current_span_days": 12, "required_span_days": 30
  },
  "stress_reproductive": { "...": "..." }
}
```

When `status === "pending"`, the web shows `"{current_span_days}/
{required_span_days} days"` instead of a % — replicate this.

### 3.5 Wellness-score caveat

`Sleep_Quality`, `Focus_Memory`, `Mental_Wellness`, `Mood_Score` are
**wellness** scores (higher = better). In `all_predictions.rppg_v8` they carry
`raw_score` (0–100) and `severity`; the web colors them on an inverted scale
(≥80 emerald … <40 red). Do **not** mix them into `unified_disease_scores` —
they are display-only cards sourced from `rppg_v8_risks`.

### 3.6 "Click to check Downstream Health Conditions Breakdown"

Expanding this button reveals **per-model raw scores**. These come from
`all_predictions` in the same comprehensive response:

```json
"all_predictions": {
  "symptom":    { "T2D": {"risk_score": 0.35, "severity": "Mild"}, "...": "..." },
  "menstrual":  { "Infertility": {"risk_score": 0.5, "severity": "Moderate"}, "...": "..." },
  "rppg":       { "CVD": {"risk_score": 0.3, "severity": "..."}, "_meta": {...} },
  "rppg_v8":    { "T2D": {"raw_score": 42.0, "risk_score": 0.42, "severity": "..."}, "_meta": {"nSessions": 3} },
  "mood":       { "Anxiety": {"risk_score": 0.4, "severity": "..."}, "...": "..." }
}
```

The web renders 5 subsections:
1. **Symptom Intensity** — `all_predictions.symptom` (female: 6 diseases;
   male: 10 mapped targets — `PCOS` key = MEMS).
2. **Menstrual Health** — `all_predictions.menstrual` (female only; absent
   for males).
3. **rPPG / HRV** — `all_predictions.rppg.metabolic.{CVD,T2D,Metabolic,
   HeartFailure}` + `.reproductive.{Stress,Infertility}`; honor
   `rppg_status` pending text; hide `reproductive.Infertility` for males.
4. **rPPG V8 Passive Sensing** — `all_predictions.rppg_v8` minus `_meta`;
   show `nSessions` badge; empty state if no keys.
5. **Mood Analysis** — `all_predictions.mood` (web shows first 3 entries:
   Anxiety, Depression, ChronicStress).

Each cell displays `risk_score × 100`% (v8 cells show `raw_score`% +
severity label).

---

## 4. Quick Actions — endpoints per action

Quick Actions are just navigation. Each destination maps to the endpoints
below. All check-in endpoints require auth + patient role.

### 4.1 Morning Check-In (`/checkin/morning`)

**Flow (web):**
```
GET  /checkin/today/                     → resume state + session_id
POST /checkin/session/start/  {period:"morning"}   → {id, period, status, ...}
POST /checkin/morning/<session_id>/     → save slider data (repeatable, partial)
POST /checkin/session/<id>/autosave/    → mark partial (debounced ~2 s)
POST /checkin/hrv/                      → optional HRV capture or skip
POST /checkin/session/<id>/submit/      → complete → triggers prediction
```

`POST /session/start/` is **idempotent** — call it every time the screen
opens. Body also accepts optional `checkin_date` ("YYYY-MM-DD"). Returns
`CheckinSessionSerializer`:

```json
{ "id": "uuid", "period": "morning", "status": "pending",
  "checkin_date": "2026-11-08", "cycle_phase": null, "cycle_day": null,
  "hrv_sdnn_ms": null, "hrv_rmssd_ms": null, "hrv_skipped": false,
  "started_at": "...", "submitted_at": null, "last_saved_at": null }
```

**Morning payload** — `POST /checkin/morning/<session_id>/`:

Shared (both genders):
| Field | Type | Range | Notes |
|---|---|---|---|
| `fatigue_vas` | number | 0–10 | |
| `pelvic_pressure_vas` | number | 0–10 | Label differs: male → "Pelvic / Perineal Pressure" |
| `psq_skin_sensitivity` | number | 0–10 | PSQ-3 hyperalgesia |
| `psq_muscle_pressure_pain` | number | 0–10 | |
| `psq_body_tenderness` | number | 0–10 | |

Male-only block (omit entirely for females):
| Field | Type | Range |
|---|---|---|
| `genital_discomfort_vas` | number\|null | 0–10 |
| `lower_back_hip_pain_vas` | number\|null | 0–10 |
| `nocturia_count` | int\|null | 0–10 |
| `urinary_symptoms_vas` | number\|null | 0–10 |
| `vitality_libido` | number\|null | 0–10 |
| `vitality_mental_drive` | number\|null | 0–10 |
| `vitality_morning_erection` | number\|null | 0–10 |

> Male optional fields: **omit keys the user hasn't answered** — sending
> `null` can overwrite a previously saved value (web does this deliberately).

Response `data` = full morning record incl. computed read-only fields:
`hyperalgesia_index`, `hyperalgesia_severity`, `vitality_deficit_index`.

`GET /checkin/morning/<session_id>/` returns the saved record (`data: null`
if none).

**HRV submit** — `POST /checkin/hrv/`:
```json
{ "session_id": "uuid", "skipped": true }
```
or with data: `{session_id, skipped:false, hrv_sdnn_ms, hrv_rmssd_ms,
hrv_quality_score (0–100), hrv_artifact_flag, hrv_reliability_note,
heart_rate_bpm, lf_hf_ratio, stress_index_asi, skin_temp_celsius}`.
HRV failure is non-blocking on web — replicate that.

**Session submit** — `POST /checkin/session/<id>/submit/` → `data` =
`DailyCheckinSummary` (see §4.3). If both sessions are now complete, the
backend auto-triggers comprehensive inference → expect a WebSocket
`prediction_update` shortly after.

### 4.2 Evening Check-In (`/checkin/evening`)

Same session flow as morning (`period:"evening"`,
`POST /checkin/evening/<session_id>/`, same submit/autosave endpoints).

**Evening payload — FEMALE module** (omit for males):
| Field | Type | Range/Values |
|---|---|---|
| `breast_left_vas`, `breast_right_vas` | number | 0–10 |
| `mastalgia_side` | string\|null | `"Unilateral"` \| `"Bilateral"` |
| `mastalgia_quality` | string\|null | `"Sharp"` \| `"Dull"` \| `"Pressure"` |
| `unusual_bleeding` | bool | |

**Shared module (both genders):**
| Field | Type | Range |
|---|---|---|
| `acne_forehead`, `acne_right_cheek`, `acne_left_cheek`, `acne_nose`, `acne_chin`, `acne_chest_back` | int | 0–4 each (GAGS) |
| `bloating_delta_cm` | number\|null | cm delta |

**Male-only module** (omit for females):
| Field | Type | Range/Values |
|---|---|---|
| `chest_left_vas`, `chest_right_vas` | number | 0–10 |
| `chest_side` | string | `"Unilateral"` \| `"Bilateral"` |
| `chest_quality` | string | `"Sharp"` \| `"Dull"` \| `"Pressure"` |
| `nipple_sensitivity_vas` | number\|null | 0–10 |
| `testicle_left_vas`, `testicle_right_vas` | number | 0–10 |
| `pelvic_ache_vas` | number | 0–10 |
| `pelvic_quality` | string | `"Sharp"` \| `"Dull"` \| `"Pressure"` \| `"Heaviness"` |
| `oily_skin_vas` | number\|null | 0–10 |
| `urinary_urgency`, `urinary_weak_stream`, `urinary_incomplete_emptying`, `urinary_straining`, `urinary_daytime_frequency` | int\|null | 0–5 each |
| **`daytime_voids_count`** | int\|null | **1–20 — raw count, NEW field** |
| `libido_vas` | number | 0–10 |
| `erection_hardness` | string | `"Not_Attempted"` \| `"0"`–`"4"` (EHS) |
| `evening_energy_vas` | number | 0–10 (0=Drained, 10=Energetic) |
| `strength_stamina_vas` | number | 0–10 |
| `low_mood_vas` | number | 0–10 |
| `hot_flush_intensity_vas` | number | 0–10 |
| `hot_flush_count` | int\|null | 0–20 |
| `drowsiness_after_dinner` | bool | |
| `red_flag_blood_urine_semen`, `red_flag_severe_testicular_pain`, `red_flag_unable_pass_urine`, `red_flag_prolonged_erection` | bool | **alert-only — never model inputs** |

Response `data` = full evening record with computed read-only fields:
`breast_pain_avg`, `cyclic_mastalgia_score`, `breast_soreness_vas`,
`mastalgia_severity`, `gags_score`, `acne_severity_likert`,
`acne_severity_label`, `chest_tenderness_score`, `pelvic_discomfort_score`,
`urinary_score`, `red_flag_any`.

If `red_flag_any === true`, surface a clinical-alert UI (web does).

### 4.3 Daily summary object (returned by session submit)

```json
{ "id": "...", "summary_date": "2026-11-08",
  "pelvic_pressure_vas": 2.0, "fatigue_mfi5_vas": 4.0, "painful_touch_vas": 1.0,
  "breast_soreness_vas": 1.0, "acne_severity_likert": 2,
  "hirsutism_mfg_score": 6, "bloating_delta_cm": 0.5,
  "cycle_phase": null, "cycle_day": null,
  "hrv_sdnn_ms": null, "hrv_rmssd_ms": null,
  "male_red_flag_any": false, "male_vitality_deficit_index": null,
  "male_chest_tenderness_score": null, "male_pelvic_discomfort_score": null,
  "male_urinary_score": null, "male_libido_vas": null, "male_evening_energy_vas": null,
  "morning_complete": true, "evening_complete": true,
  "completeness_pct": 100, "is_ready_for_prediction": true,
  "prediction_run": false, "prediction_run_at": null }
```

Other check-in endpoints:
- `GET /checkin/history/` — past daily summaries
- `GET /checkin/summary/<YYYY-MM-DD>/` — one day's summary
- `POST /checkin/session/<id>/autosave/` — `{}` body, marks partial

### 4.4 Period Tracking — FEMALE ONLY (`/period-logging`)

Hidden entirely for males.

**Log a completed cycle** — `POST /menstrual/log-cycle` (proxied to Node):
```json
{
  "period_start_date": "2026-10-01",
  "period_end_date":   "2026-10-05",
  "bleeding_scores":   [2, 3, 3, 2, 1],
  "has_ovulation_peak": true,
  "unusual_bleeding":   false,
  "rppg_ovulation_day": null
}
```
- `bleeding_scores`: one int **1–4** per day of period (1=Spotting,
  2=Light, 3=Medium, 4=Heavy).
- Response `data`: `{cycle, updated_aggregates, total_cycles_stored,
  criterion_flags}` where `criterion_flags.criteria[]` has
  `{criterion, condition, description, triggered, value, threshold}` and
  `condition` ∈ `oligomenorrhea` | `amenorrhea_risk` |
  `irregular_cycle_pattern`.

**Get menstrual prediction** — `POST /menstrual/predict` → `data`:
```json
{ "predictions": {
    "Infertility":  {"risk_score":0,"risk_probability":0,"risk_flag":0,"severity":"Minimal","threshold_used":0.5},
    "Dysmenorrhea": {"...":"..."}, "PMDD": {"...":"..."},
    "Endometrial":  {"...":"..."}, "T2D": {"...":"..."}, "CVD": {"...":"..."} },
  "derived_features": {"CLV":0,"mean_cycle_len":0,"mean_luteal":0,"luteal_std":0,
    "anovulatory_rate":0,"mean_menses_len":0,"mean_menses_score":0,
    "unusual_bleed_rate":0,"mean_fertility_days":0,"n_cycles":0},
  "cycles_used": 3, "criterion_flags": {"...":"..."} }
```

**Cycle history** — `GET /menstrual/history` → `data`: `{cycles[], total,
aggregates, criterion_flags}`. Also `GET /menstrual/features` (schema) and
`GET /menstrual/model-info` (model card).

The web also calls `POST /predictions/escalate/menstrual/` after logging —
replicate only if you implement center escalation; not needed for display.

### 4.5 Daily Continuous check-in (`/daily-continuous`)

Two sub-tools, logged via mood endpoints:

- **Mood Check** (web: hourly) → `POST /mood/log/affect`:
  ```json
  { "affect_valence": 7, "affect_arousal": 6, "log_date": "2026-11-08" }
  ```
  valence/arousal are **1–10** ints. Response `data`: `{affect_valence,
  affect_arousal, affect_quadrant, log_date}` where quadrant ∈
  `Happy-Energised` | `Calm-Relaxed` | `Anxious-Agitated` |
  `Depressed-Fatigued` | `Neutral` (derived: valence≥6 & arousal≥6 →
  Happy-Energised; v≥6 & a≤5 → Calm-Relaxed; v≤5 & a≥6 → Anxious-Agitated;
  v≤5 & a≤5 → Depressed-Fatigued).

- **Focus & Memory** (web: every 4 h) → `POST /mood/log/focus`:
  ```json
  { "focus_score": 7, "memory_score": 6, "mental_fatigue": 4,
    "log_date": "2026-11-08" }
  ```
  All **1–10** ints. Response `data`: `{cognitive_load_score, log_date}`
  (0–100, server-derived).

Completion check on web = inspect today's entry in `GET /mood/history`
(§4.7) — fields `affectValence` / `cognitiveLoadScore` non-null.

### 4.6 Daily Tools check-in (`/daily-tools`)

- **Mental Wellness (PHQ-4)** → `POST /mood/log/phq4`:
  ```json
  { "phq4_item1": 1, "phq4_item2": 1, "phq4_item3": 0, "phq4_item4": 1,
    "log_date": "2026-11-08" }
  ```
  Each item **0–3** (0=Not at all … 3=Nearly every day). Items 1–2 = GAD-2
  anxiety, 3–4 = PHQ-2 depression. Response `data`: `{phq4_anxiety_score,
  phq4_depression_score, phq4_total, log_date}`.

- **Sleep Quality** → `POST /mood/log/sleep`:
  ```json
  { "sleep_quality": 8, "hours_slept": 7.2, "log_date": "2026-11-08" }
  ```
  quality **1–10** int, hours **0–12**. Response `data`:
  `{sleep_satisfaction, hours_slept, log_date}`.

There's also `POST /mood/log/complete` accepting **all** mood fields at once
(plus optional `cycle_phase`) if you want a single-shot daily log.

### 4.7 Mood history — `GET /mood/history?limit=30`

Response `data.logs[]` — **camelCase Prisma fields** (note: differs from the
snake_case log responses):

```json
{ "id":"...","userId":"...","logDate":"2026-11-08T00:00:00Z",
  "phq4Item1":1,"phq4Item2":1,"phq4Item3":0,"phq4Item4":1,
  "phq4AnxietyScore":2,"phq4DepressionScore":1,"phq4Total":3,
  "phq4AnxietyFlag":0,"phq4DepressionFlag":0,
  "affectValence":7,"affectArousal":6,"affectQuadrant":"Happy-Energised",
  "focusScore":7,"memoryScore":6,"mentalFatigue":4,"cognitiveLoadScore":32.5,
  "sleepQuality":8,"hoursSlept":7.2,"sleepSatisfaction":7.8,
  "psychBurdenScore":12.3,"cyclePhase":null,"createdAt":"...","updatedAt":"..." }
```

`data.total` = count. Use this to determine which daily tools are done.

### 4.8 Androgenic Hair Pattern / Hirsutism Score (`/weekly-tools`)

Both genders use the same endpoint; **semantics differ by gender**.

`GET /checkin/hair-pattern/` (alias `GET /checkin/mfg/`) → `data` = latest
assessment or `null`.

`POST /checkin/hair-pattern/` (or `/checkin/mfg/`):
```json
{
  "assessed_date": "2026-11-08",
  "hair_upper_lip": 1, "hair_chin": 0, "hair_chest": 2,
  "hair_upper_back": 1, "hair_lower_back": 1,
  "hair_upper_abdomen": 0, "hair_lower_abdomen": 0,
  "hair_upper_arm": 0, "hair_thigh": 1,
  "hair_axillary": null, "hair_pubic": null,
  "scalp_hamilton_norwood": null
}
```
- 9 core areas: int **0–4** each → `total_score` 0–36.
- `hair_axillary`, `hair_pubic`: optional 0–4.
- `scalp_hamilton_norwood`: optional **1–7** (male scalp grade).

Response `data` adds computed fields:
```json
{ "...input fields...",
  "total_score": 6,
  "baseline_score": 12, "baseline_date": "2026-10-11",
  "percent_change_from_baseline": -50.0,
  "trend_label": "Decreasing | Stable | Increasing | Insufficient_Data",
  "hirsutism_severity": "Normal | Mild | Moderate | Severe | null" }
```

**Gender semantics:**
- **Female**: `hirsutism_severity` is a diagnostic band (mFG score feeds the
  female symptom model as `mfg_28d`). `trend_label` also computed.
- **Male**: no diagnostic severity — `hirsutism_severity` stays `null`;
  app builds a personal baseline over ~4 weekly assessments, then
  `trend_label` (Stable/Decreasing/Increasing) is the signal. Only
  `scalp_hamilton_norwood` ever fed the *old* male model — the new
  evening model has no hair features, so this tool is **display/trend only**
  for males now.

### 4.9 Measure rPPG HRV — passive sensing (`/rppg-passive`)

Camera-based capture producing ~18 metrics. Two endpoints:

**Save session** — `POST /rppg-v8/session`:
```json
{ "rmssd": 42.5, "hf": 350.0, "lf_hf_ratio": 1.8, "heart_rate": 72.0,
  "hrv": 45.0, "estimated_spo2": 98.0, "skin_temperature": 33.5,
  "hr_trend": null, "mean_eda": 2.1, "mean_temp": 33.2, "asi": 0.4,
  "rmssd_trend": null, "ac": null, "dc": null, "ac_dc_ratio": null,
  "pulse_amplitude": null, "signal_quality": 85.0, "respiratory_rate": 16.0,
  "session_type": "checkin", "session_quality": "good" }
```
Ranges enforced server-side (see Joi schema: rmssd 0–1000, hf 0–5000,
lf_hf_ratio 0–20, heart_rate 30–200, spo2 80–100, skin_temp/mean_temp
25–42, mean_eda 0–20, etc.). `session_type` ∈ `morning|evening|baseline|
checkin`; `session_quality` ∈ `good|poor|motion_artifact`.

**Run predictions** — `POST /rppg-v8/predict` (no body) → `data`:
```json
{ "regression": { "Sleep_Quality": {"target":"Sleep_Quality",
      "predictions":{"XGB":80.1,"LGBM":79.4},"ensemble":79.8}, "...10 targets..." },
  "risk":        { "Type_2_Diabetes": {"domain":"...","risk_score":0.31,
      "risk_probability":0.31,"risk_flag":0,"severity":"Mild"}, "...10 domains..." },
  "mood_check":  {"best_prediction":{"label":"Calm","confidence":0.82,
      "probabilities":[...]},"best_algorithm":"...","all_predictions":{},"classes":[]},
  "deep_learning": { "...4 DL targets..." },
  "feature_vector": {...}, "nSessions": 3 }
```

Regression targets (10): `Sleep_Quality`, `Focus_Memory`,
`Mental_Wellness`, `Mood_Score`, `Metabolic_Syndrome_Risk`,
`T2D_Metabolic_Risk_Index`, `Cardiovascular_Risk_Score`,
`Heart_Failure_Alert_Score`, `Chronic_Stress_Severity`,
`Infertility_Reproductive_Risk`.

Risk domains (10): `Sleep_Quality`, `Focus_Memory`, `Mental_Wellness`,
`Mood_Check`, `Metabolic_Syndrome`, `Type_2_Diabetes`,
`Cardiovascular_Disease`, `Heart_Failure`, `Chronic_Stress`, `Infertility`.

Sub-endpoints if you need single-target calls: `POST
/rppg-v8/predict/regression {target}`, `POST /rppg-v8/predict/risk
{domain}`, `POST /rppg-v8/predict/mood`, `POST /rppg-v8/predict/dl
{target}`; history: `GET /rppg-v8/sessions`, `GET /rppg-v8/predictions`,
`GET /rppg-v8/metadata`.

### 4.10 Measure HRV — camera capture (`/rppg-capture`)

Simpler legacy rPPG (fewer metrics). `POST /rppg/session`:
```json
{ "rmssd": 42.5, "mean_temp": 33.1, "mean_eda": 2.4,
  "asi": 0.31, "session_type": "checkin", "session_quality": "good" }
```
Ranges: rmssd 5–300, mean_temp 25–42, mean_eda 0–20, asi 0–2.
Response `data`: `{session: {...}, session_count: N}` (201).

History/predictions: `GET /rppg/sessions?limit=30`, `GET
/rppg/predictions`, `POST /rppg/predict/metabolic-cardio`,
`POST /rppg/predict/stress-reproductive`, `POST
/rppg/predict/anomaly` → `{is_anomaly, anomaly_score, anomaly_type,
confidence, explanation}`.

> Web schedules next capture via local storage (v8: ~1 h, legacy: ~4 h).
> Predictions for these feed the comprehensive ensemble automatically
> (backend triggers inference on session save) — no extra call needed for
> the dashboard.

### 4.11 Risk Trends (`/risk-trend`)

`GET /predictions/comprehensive/history/` (paginated) — chart
`final_risk_score`/`risk_tier`/`computed_at` over time. The web also fires
the four mood predict calls on this screen for current values:
`POST /mood/predict/mental-health`, `/metabolic`, `/cardio-neuro`,
`/reproductive` — each returns `data.predictions{Disease:
{risk_score, risk_probability, risk_flag, severity, threshold_used}}` +
`derived_features`, `criterion_flags`, `days_logged`, `highest_risk`,
`any_flag_raised` (422 if <3 mood logs).

### 4.12 Weekly Tools combined results (`/weekly-tools/results`)

Same four mood predict calls as §4.11, rendered as disease cards with
`risk_score`%, `severity`, `risk_flag`, plus escalation calls
(`POST /predictions/escalate/mood/` etc.) — escalate endpoints only matter
if you replicate center notifications.

---

## 5. Check-in session lifecycle (quick reference)

```
Screen open  → GET /checkin/today/            (resume or start)
             → POST /checkin/session/start/  {period}   (idempotent)
Slider move  → POST /checkin/<period>/<id>/  (save answers)
             → POST /checkin/session/<id>/autosave/     (debounced)
HRV step     → POST /checkin/hrv/            (or {skipped:true})
Finish       → POST /checkin/session/<id>/submit/
             → backend queues comprehensive inference
WebSocket    → prediction_update event → refetch comprehensive
```

`morning_status`/`evening_status` values: `pending` → `in_progress`
(after autosave/first save) → `complete` (after submit).

---

## 6. WebSocket — real-time updates

Connect: `wss://ai-mshm-backend-d47t.onrender.com/ws/notifications/?token=<JWT>`

Server → client messages:
```json
{ "type": "unread_count",     "count": 3 }
{ "type": "new_notification", "notification": { AppNotification } }
{ "type": "marked_read",      "notification_id": "..." }
{ "type": "all_marked_read",  "count": 5 }
{ "type": "prediction_update","data": { "prediction_id":"...",
    "risk_score":0.45, "risk_tier":"Moderate",
    "data_completeness_pct":85, "computed_at":"..." } }
```

Client → server: `{"action":"mark_read","notification_id":"..."}`,
`{"action":"mark_all_read"}`.

Close codes: `4001` token expired (refresh + reconnect), `1000` normal
(logout — don't reconnect), `1006` network (retry w/ backoff).

REST fallbacks: `GET /notifications/`, `GET /notifications/unread-count/`,
`PATCH /notifications/<id>/read/`, `PATCH /notifications/mark-all-read/`,
`DELETE /notifications/<id>/`, `POST /notifications/push-subscribe/`.

---

## 7. Gender differences — summary table

| Feature | Female | Male |
|---|---|---|
| `/auth/me/` `gender` | `"female"` | `"male"` |
| Morning check-in | 5 shared sliders only | + 7 male fields (genital, back/hip, nocturia, urinary, vitality×3) |
| Evening check-in | breast/mastalgia + unusual_bleeding module | chest/testicle/pelvic + urinary + sexual/energy/mood + **red flags** + `daytime_voids_count` |
| Period Tracking quick action | shown | **hidden** |
| Androgenic Hair Pattern | mFG diagnostic severity feeds model | trend-only (baseline vs % change); no model input |
| Symptom model targets | 6 (Infertility, Dysmenorrhea, PMDD, T2D, CVD, Endometrial) | 10 (mapped: PCOS=MEMS, MAMH, Hypogonadism, SexualDysfunction, ProstateCancer, Infertility=subfertility, Depression, T2D, CVD, Metabolic) |
| Disease keys to hide | — | `PMDD`, `Endometrial`, `Dysmenorrhea` (server already strips them; belt-and-suspenders client-side) |
| Dashboard title | PMOS Score | MAMH |
| Today's Summary 8th card | Infertility | Heart Failure |
| Menstrual model layer | active | skipped server-side |
| rPPG `reproductive.Infertility` card | shown | hidden (male subfertility comes via symptom layer) |

---

## 8. Today's Summary — the 8 cards (exact data mapping)

All values come from §2.2 (comprehensive prediction) + §2.3
(`/dashboard/today-summary/`):

| # | Card | Source field | Display |
|---|---|---|---|
| 1 | HRV | `todaySummary.hrv.rmssd` → fallback `rppg.rmssd` → `checkin.hrv_rmssd` | `toFixed(0)` ms; severity band via HRV label (web: getHrvLabel). `hrv.rmssd` is the quality-weighted avg of today's V8 + legacy rPPG sessions |
| 2 | Mood | `todaySummary.mood.mood_valence` | `toFixed(0)`; fallback inside mood_valence = mood_check_valence → phq4_total → affect_valence |
| 3 | Fatigue | `todaySummary.checkin.fatigue_vas` | `toFixed(1)`; shows `✓` if morning complete but no value |
| 4 | Type 2 Diabetes | `unified_disease_scores.T2D.unified_score` | `×100`% + `severity` |
| 5 | Cardiovascular | `unified_disease_scores.CVD.unified_score` | `×100`% + `severity` |
| 6 | Chronic Stress | `unified_disease_scores.ChronicStress.unified_score`, fallback `todaySummary.mood_chronic_stress` | `×100`% + `severity` |
| 7 | **Female:** Infertility · **Male:** Heart Failure | `unified_disease_scores.Infertility` / `.HeartFailure` | `×100`% + `severity` |
| 8 | Depression | `unified_disease_scores.Depression.unified_score` | `×100`% + `severity` |

Show `—`/empty state when the source is null.

---

## 9. Frontend changes made for male/female (what mobile must replicate)

These are the behavioral changes shipped in the web app — mobile should
match them:

1. **Gender-aware check-in forms** (`useUserGender` hook → `GET /auth/me/`):
   morning/evening forms render entirely different field sets per gender
   (tables in §4.1/§4.2). Optional male fields are omitted from the payload
   when unanswered.
2. **`daytime_voids_count`** added to evening check-in (raw void count,
   1–20) — feeds the male evening model directly.
3. **Disease display renaming for males**: key `PCOS` displays as
   "Male Metabolic Phenotype (MEMS)"; female-only keys
   (`PMDD`, `Endometrial_Cancer`/`Endometrial`, `Dysmenorrhea`) are deleted
   client-side for males even though the backend already strips them.
   `Infertility` is kept for males (it carries Male_Subfertility).
4. **Period Tracking quick action** is rendered only when
   `gender === 'female'`.
5. **Androgenic Hair Pattern** subtitle: female → `Score: X/36 ·
   {hirsutism_severity}`; male → same score + trend-based messaging
   (baseline % change, Stable/Decreasing/Increasing).
6. **Dashboard titles/descriptions** switch PMOS ↔ MAMH text for males.
7. **Today's Summary card 7** swaps Infertility (female) ↔ Heart Failure
   (male).
8. **Stale-while-revalidate predictions**: dashboard POSTs
   `/predictions/comprehensive/` (returns cached instantly), then relies on
   WebSocket `prediction_update` or 3×5 s polling to refresh — mobile should
   do the same rather than blocking on inference.
9. **rPPG pending states**: when `rppg_status.*.status === "pending"`, show
   `"{current_span_days}/{required_span_days} days"` instead of percentages.
10. **Red flags are alert-only**: male evening red-flag booleans surface a
    warning UI but are explicitly excluded from model features.
11. **Menstrual history fetch removed from dashboard** for payload size —
    only fetch `/menstrual/history` when the user opens cycle screens.
12. **Unified scores are server-computed**: the app must NOT re-merge model
    outputs with MAX() — use `unified_disease_scores` as returned. (The web
    kept a fallback path only for legacy cached rows.)

---

## 10. Minimal call sequence for a working dashboard

```
1. POST /auth/login/  → store access/refresh
2. GET  /auth/me/     → cache gender
3. GET  /checkin/today/
4. POST /predictions/comprehensive/     → risk gauge + disease cards
5. GET  /dashboard/today-summary/       → 8 summary cards
6. GET  /checkin/mfg/                   → hair-pattern subtitle
7. WS   /ws/notifications/?token=...   → prediction_update → refetch #4
```

That's everything needed for the dashboard. Each Quick Action destination
then uses the endpoints in §4.

---

## 11. Endpoint corrections & known limitations

Corrections for paths the app may be calling incorrectly, plus features
that don't exist yet server-side.

### Path corrections

| App may call | Correct path | Notes |
|---|---|---|
| `POST /lab-results/upload/` | `POST /direct/lab-documents/` | Multipart upload (`file`, optional `document_type`). Returns a `LabDocument` with PDF text-extraction results. Then `POST /direct/lab-results/` (JSON) to save extracted/manual values — body: `values` (map of the 9 biomarker keys), optional `result_date` (YYYY-MM-DD), optional `document_id`, optional `context` (see below). `/direct/lab-results/` GET lists saved results (most recent first). |

**Lab interpretation (rule engine ≥ rules_version 1.0.0):** every `LabResult` response (GET list and POST create) now includes `context` (stored per-test context) and `interpretation` — a server-computed object. Clients MUST render its `disclaimer`, `critical_alerts`, `patterns`, `context_notes`, and `suggested_tests` verbatim; do not re-implement thresholds client-side.

`context` request fields (all optional, unknown keys rejected):
`cycle_day` (int 1–45), `fasting_confirmed`, `pregnant`, `hormonal_contraception`, `metformin`, `cycle_irregular` (bools), `other_medication` (string ≤200), `symptoms` (list ⊆ `acne, hirsutism, hair_loss, weight_gain, missed_periods`). The server auto-fills age/gender/BMI/cycle regularity/last-period-derived cycle day from the onboarding profile when not supplied.

`interpretation` shape: `{ rules_version, disclaimer, test_date, context, parameters{key:{label,value,unit,reference,flag,flag_meaning}}, derived{lh_fsh_ratio,homa_ir:{value,flag}}, critical_alerts[{severity,parameter,message}], patterns[{id(R1–R10),name,confidence,message,reason,missing_inputs,next_steps,suppressed,suppression_note}], pcos_pattern{score,tier,message}|null, context_notes[], suggested_tests[] }`. `confidence` ∈ `strong_signal | likely | possible`. Interpretation is computed live on read — rule updates apply to historical results.
| `GET /devices/` | `GET /settings/devices/` | List connected wearables. `POST /settings/devices/` to connect, `GET/PATCH/DELETE /settings/devices/<id>/`, `POST /settings/devices/<id>/sync/`. |
| Privacy export | `POST /settings/privacy/export/` | ⚠️ Currently a stub — returns "queued" but no export is generated yet. Don't surface a working "download" promise to users. |
| `POST /checkin/hair-pattern/` | same | Exists and works. `/checkin/mfg/` is a legacy alias — prefer `hair-pattern`. |

### Features that do NOT exist yet (404 — do not call)

- `POST /ultrasound/upload/` — no ultrasound endpoint exists.
- `GET /predict/pcos/referral/` — no referral endpoint. Correct base is
  `/predictions/` (with an `s`), e.g. `GET /predictions/pcos/`.
- `POST /reports/generate/` — no reports endpoint exists.

### Subscription enforcement (HTTP 402)

The API enforces subscriptions **server-side** for `role='patient'` users.
Once a patient's trial/paid period ends, every `/api/v1/` endpoint returns
**402 Payment Required** except this allow-list (profile & account
management stays reachable so users can upgrade or export data):

- `/api/v1/auth/*` — login, register, me, token refresh
- `/api/v1/subscriptions/*` — status, start-trial, initiate, verify
- `/api/v1/onboarding/*` — profile read/update, onboarding steps
- `/api/v1/settings/*` — devices, privacy, data export
- `/api/v1/notifications/*`
- `/api/v1/centers/*` — facility directory
- `/api/v1/health/*`
- `/api/v1/direct/register|status|hospitals|emergency-hospitals|complete/`
  (note: `/direct/lab-results/` and `/direct/lab-documents/` **are** gated)

Everything else — `dashboard/`, `mood/`, `menstrual/`, `rppg*/`,
`checkin/`, `predictions/`, `tips/`, `chat/`, `direct/lab-*` — is gated.

**402 response body:**

```json
{
  "status": "error",
  "message": "Your subscription is inactive. Renew your plan to continue using this feature.",
  "data": {
    "code": "subscription_inactive",
    "plan": "trial",
    "subscription_status": "active",
    "is_trial": true,
    "days_remaining": 0,
    "subscription_status_url": "/api/v1/subscriptions/status/",
    "initiate_payment_url": "/api/v1/subscriptions/initiate/"
  }
}
```

**Client handling:** intercept 402 globally → show the upgrade/paywall
screen → route through `POST /subscriptions/initiate/` → `verify/` →
refresh `GET /subscriptions/status/`. Staff/clinician accounts are never
gated. Patients with no subscription row get an auto-provisioned activated
trial on their first request.

### Behavioral notes

- **`POST /mood/log/complete`** expects the combined payload
  (`phq4_item1-4`, `affect_valence`, `affect_arousal`, `focus_score`,
  `memory_score`, `mental_fatigue`, `sleep_quality`, `hours_slept`,
  optional `cycle_phase`, `log_date`). Validation failures return **422**
  with per-field errors — a **500** means a server-side fault, not a bad
  payload; capture the response `meta.request_id` and report it.
- **`POST /onboarding/step/6/rppg/`** only requires
  `{"baseline_captured": true}`. HRV metric fields (RMSSD, SDNN, LF_HF,
  heart_rate, etc.) are accepted-but-ignored — actual rPPG values are
  stored via `POST /checkin/hrv/` or the rPPG session endpoints instead.
- **`POST /notifications/push-subscribe/`** expects **Web Push** format:
  `{endpoint, p256dh, auth}`. There is no FCM/APNs token support yet —
  native mobile push is not implemented server-side.
- **`POST /predictions/trigger/`** only recomputes the legacy
  `PredictionResult` (see §2.5 warning). To force a fresh comprehensive
  score use `POST /predictions/comprehensive/` or
  `GET /predictions/pcos/?refresh=true`.
- **Email verification is not enforced server-side** — unverified users
  can call the full API. Don't build UX that assumes verification gates
  access.
- **CORS**: the API only allows `aimherhealth.com` origins (+ env-configured
  extras). Flutter **web** builds on localhost/other origins will be
  blocked by the browser — native mobile is unaffected.
- **Rate limits**: auth endpoints are throttled ~10/min per IP (login,
  register), sensitive endpoints ~5/min per user, general ~120/min per
  user. The dashboard's parallel calls are fine once authenticated, but
  login bursts from shared IPs (carrier NAT, offices) can hit 429s.

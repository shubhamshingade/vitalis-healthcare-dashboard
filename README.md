# Vitalis — AI-Powered Healthcare Patient Engagement & Doctor Management Dashboard

Node.js + Express implementation of the dashboards defined in the SRS (Section 9):
**Hospital Admin Dashboard**, **Doctor Dashboard**, and **CEO / Executive Dashboard**,
plus a demo WhatsApp AI Agent widget.

## Tech stack
- **Backend:** Node.js, Express (REST API)
- **Frontend:** Vanilla JS, Chart.js (CDN), no build step required
- **Data:** In-memory seed data modeled on the SRS entities (Patient, Doctor, Appointment,
  Prescription, Complaint, Alert, Performance, Reward) — swap `data/seed.js` for a real
  PostgreSQL/MongoDB layer when moving past the demo stage (see `2.4 Operating Environment`).

## Run it

```bash
npm install
npm start
```

Then open **http://localhost:4000** in your browser.

(Set a different port with `PORT=5000 npm start` if 4000 is in use.)

## What's included

| Dashboard | Maps to SRS | Shows |
|---|---|---|
| Hospital Admin | Section 9.1 | Total patients, today's appointments, active emergencies, complaints by status, revenue by department, live appointment/complaint tables, complaint submission + emergency alert trigger forms |
| Doctor | Section 9.2 | Today's appointments, OPD/IPD count, surgeries, satisfaction, 6-month performance trend, rewards & certificates |
| CEO / Executive | Section 9.3 | Complaint trends & resolution rate, doctor performance rankings, revenue forecast, department comparison, KPI scorecards |
| WhatsApp AI Agent (sidebar) | FR-02 / FR-10 | Rule-based chat demo simulating booking/timing/prescription queries — **not** a live NLP/LLM integration; wire this into the WhatsApp Business API + your NLP engine of choice for production |

## API routes

- `GET /api/dashboard/admin`
- `GET /api/dashboard/doctor/:doctorId`
- `GET /api/dashboard/ceo`
- `GET /api/doctors` · `GET /api/patients` · `GET /api/appointments` · `GET /api/complaints` · `GET /api/alerts` · `GET /api/rewards`
- `POST /api/complaints` — submit + auto-escalate a complaint (UC-05)
- `POST /api/alerts` — trigger an emergency alert (UC-04)
- `POST /api/agent/message` — WhatsApp AI Agent demo reply

## Next steps toward the full SRS scope

1. Replace `data/seed.js` with PostgreSQL/MongoDB models matching Section 8.1.
2. Add real authentication (OTP-based per NFR-05) and role-based access control.
3. Connect `/api/agent/message` to the WhatsApp Business API + an NLP engine for live chat.
4. Add SMS/IVR gateway integrations for reminders and emergency alerts (FR-03, FR-05).
5. Add audit logging (NFR-06) and encryption at rest/in transit (NFR-03).

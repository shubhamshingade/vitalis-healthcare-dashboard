const express = require('express');
const path = require('path');
const { buildDatabase, DEPARTMENTS } = require('./data/seed');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory "database" -- swap for PostgreSQL/MongoDB per SRS section 2.4 in production
let db = buildDatabase();

// ---------- Helper aggregation functions ----------

function todayStr() {
  return '2026-07-09'; // fixed "today" for a deterministic demo dataset
}

function getAdminSummary() {
  const today = todayStr();
  const todaysAppointments = db.appointments.filter((a) => a.dateTime.startsWith(today));
  const activeAlerts = db.alerts.filter((a) => a.status === 'Active');
  const complaintsByStatus = db.complaints.reduce((acc, c) => {
    acc[c.status] = (acc[c.status] || 0) + 1;
    return acc;
  }, {});
  const revenueByDept = DEPARTMENTS.map((dept) => {
    const total = db.performance
      .filter((p) => db.doctors.find((d) => d.doctorId === p.doctorId)?.department === dept)
      .reduce((sum, p) => sum + p.revenue, 0);
    return { department: dept, revenue: total };
  });

  return {
    totalPatients: db.patients.length,
    todaysAppointmentsCount: todaysAppointments.length,
    todaysAppointmentsByStatus: todaysAppointments.reduce((acc, a) => {
      acc[a.status] = (acc[a.status] || 0) + 1;
      return acc;
    }, {}),
    activeEmergencyCount: activeAlerts.length,
    complaintsByStatus,
    revenueByDept,
    recentAppointments: db.appointments.slice(0, 10),
    recentComplaints: db.complaints.slice(0, 6),
    activeAlerts,
  };
}

function getDoctorSummary(doctorId) {
  const doctor = db.doctors.find((d) => d.doctorId === doctorId);
  if (!doctor) return null;
  const today = todayStr();
  const todaysAppointments = db.appointments.filter(
    (a) => a.doctorId === doctorId && a.dateTime.startsWith(today)
  );
  const perf = db.performance.filter((p) => p.doctorId === doctorId);
  const currentMonth = perf[perf.length - 1];
  const rewards = db.rewards.filter((r) => r.doctorId === doctorId);

  return {
    doctor,
    todaysAppointments,
    currentMonth,
    trend: perf,
    rewards,
    opdIpdThisMonth: currentMonth ? { opd: currentMonth.opdCount, ipd: currentMonth.ipdCount } : null,
  };
}

function getCeoSummary() {
  const complaintTrend = ['Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'].map((month, i) => ({
    month,
    raised: 3 + ((i * 2) % 5),
    resolved: 2 + ((i * 3) % 4),
  }));

  const doctorRankings = db.doctors
    .map((doc) => {
      const perf = db.performance.filter((p) => p.doctorId === doc.doctorId);
      const latest = perf[perf.length - 1];
      return {
        doctorId: doc.doctorId,
        name: doc.name,
        department: doc.department,
        performanceScore: doc.performanceScore,
        revenue: latest ? latest.revenue : 0,
        rating: latest ? latest.rating : 0,
      };
    })
    .sort((a, b) => b.performanceScore - a.performanceScore);

  const revenueForecast = ['Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug (proj.)'].map((month, i) => {
    const actual = db.performance
      .filter((p) => p.month === month.split(' ')[0])
      .reduce((s, p) => s + p.revenue, 0);
    return {
      month,
      revenue: actual || Math.round(db.performance.reduce((s, p) => s + p.revenue, 0) / 6 * 1.08),
      projected: month.includes('proj'),
    };
  });

  const deptComparison = DEPARTMENTS.map((dept) => {
    const docs = db.doctors.filter((d) => d.department === dept);
    const avgScore =
      docs.reduce((s, d) => s + d.performanceScore, 0) / (docs.length || 1);
    return { department: dept, avgScore: Math.round(avgScore * 10) / 10, doctorCount: docs.length };
  });

  const kpi = {
    totalPatients: db.patients.length,
    totalDoctors: db.doctors.length,
    complaintResolutionRate: Math.round(
      (db.complaints.filter((c) => c.status === 'Resolved').length / db.complaints.length) * 1000
    ) / 10,
    avgSatisfaction:
      Math.round(
        (db.performance.reduce((s, p) => s + p.rating, 0) / db.performance.length) * 10
      ) / 10,
    activeEmergencies: db.alerts.filter((a) => a.status === 'Active').length,
  };

  return { complaintTrend, doctorRankings, revenueForecast, deptComparison, kpi };
}

// ---------- API routes ----------

app.get('/api/dashboard/admin', (req, res) => res.json(getAdminSummary()));

app.get('/api/dashboard/ceo', (req, res) => res.json(getCeoSummary()));

app.get('/api/dashboard/doctor/:doctorId', (req, res) => {
  const summary = getDoctorSummary(req.params.doctorId);
  if (!summary) return res.status(404).json({ error: 'Doctor not found' });
  res.json(summary);
});

app.get('/api/doctors', (req, res) => res.json(db.doctors));
app.get('/api/patients', (req, res) => res.json(db.patients));
app.get('/api/appointments', (req, res) => res.json(db.appointments));
app.get('/api/complaints', (req, res) => res.json(db.complaints));
app.get('/api/alerts', (req, res) => res.json(db.alerts));
app.get('/api/rewards', (req, res) => res.json(db.rewards));

// FR-07: submit a new complaint (auto-escalation simulation)
app.post('/api/complaints', (req, res) => {
  const { patientId, category, targetId, description } = req.body;
  const patient = db.patients.find((p) => p.patientId === patientId);
  const target = db.doctors.find((d) => d.doctorId === targetId);
  const complaint = {
    complaintId: `CMP-${String(db.complaints.length + 1).padStart(3, '0')}`,
    patientId,
    patientName: patient ? patient.name : 'Unknown',
    category,
    targetId,
    targetName: target ? target.name : '-',
    description,
    status: 'Escalated',
    escalationLevel: 'CEO + DHO',
    raisedOn: todayStr(),
    resolutionDate: null,
  };
  db.complaints.unshift(complaint);
  res.status(201).json(complaint);
});

// UC-04: trigger a new emergency alert
app.post('/api/alerts', (req, res) => {
  const { patientId, type, severity } = req.body;
  const patient = db.patients.find((p) => p.patientId === patientId);
  const doctor = db.doctors[Math.floor(Math.random() * db.doctors.length)];
  const alert = {
    alertId: `ALT-${String(db.alerts.length + 1).padStart(3, '0')}`,
    patientId,
    patientName: patient ? patient.name : 'Unknown',
    type,
    severity,
    doctorNotified: doctor.name,
    teamNotified: true,
    familyNotified: true,
    status: 'Active',
    triggeredAt: 'just now',
    resolvedAt: null,
  };
  db.alerts.unshift(alert);
  res.status(201).json(alert);
});

// Simple rule-based WhatsApp AI Agent simulator (FR-02 / FR-10 demo -- not a real NLP/LLM call)
app.post('/api/agent/message', (req, res) => {
  const text = (req.body.text || '').toLowerCase();
  let reply;
  if (text.includes('book') || text.includes('appointment')) {
    reply = "Sure — which specialty would you like to book with? (e.g. Cardiology, Pediatrics, ENT)";
  } else if (text.includes('timing') || text.includes('hours') || text.includes('open')) {
    reply = "The hospital OPD is open Mon-Sat, 10:00-14:00 and 17:00-20:00.";
  } else if (text.includes('prescription') || text.includes('report')) {
    reply = "Your last prescription was sent to your WhatsApp and registered email after your visit.";
  } else if (text.includes('emergency')) {
    reply = "If this is a medical emergency, please call the hospital emergency line immediately. I'm alerting the on-call team now.";
  } else {
    reply = "I can help you book appointments, check doctor timings, or fetch your last prescription. What would you like to do?";
  }
  res.json({ reply });
});

app.get('/api/departments', (req, res) => res.json(DEPARTMENTS));

app.listen(PORT, () => {
  console.log(`AI-Powered Healthcare Dashboard running at http://localhost:${PORT}`);
});

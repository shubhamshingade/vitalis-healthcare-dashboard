const CHART_COLORS = {
  teal: '#114B54',
  coral: '#E4572E',
  indigo: '#3B5985',
  green: '#2E8B57',
  amber: '#C9A227',
  tealTint: '#9FC3C0',
};

let charts = {};
let doctorsCache = [];
let patientsCache = [];

function renderChart(id, config) {
  const ctx = document.getElementById(id);
  if (!ctx) return;
  if (charts[id]) charts[id].destroy();
  charts[id] = new Chart(ctx, config);
}

function badge(value) {
  return `<span class="badge ${value}">${value}</span>`;
}

// ---------- View switching ----------
const viewMeta = {
  admin: { title: 'Hospital Admin Dashboard', subtitle: "Live snapshot across appointments, emergencies, complaints and revenue." },
  doctor: { title: 'Doctor Dashboard', subtitle: 'Appointments, performance trend, ratings and rewards for the selected doctor.' },
  ceo: { title: 'CEO / Executive Dashboard', subtitle: 'Complaint trends, doctor rankings, revenue forecast and KPI scorecards.' },
};

document.querySelectorAll('.nav-item').forEach((btn) => {
  btn.addEventListener('click', () => switchView(btn.dataset.view));
});

function switchView(view) {
  document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
  document.querySelectorAll('.view').forEach((v) => v.classList.add('hidden'));
  document.getElementById(`view-${view}`).classList.remove('hidden');
  document.getElementById('viewTitle').textContent = viewMeta[view].title;
  document.getElementById('viewSubtitle').textContent = viewMeta[view].subtitle;
  document.getElementById('doctorSelectWrap').classList.toggle('hidden', view !== 'doctor');

  if (view === 'admin') loadAdmin();
  if (view === 'doctor') loadDoctor(document.getElementById('doctorSelect').value);
  if (view === 'ceo') loadCeo();
}

// ---------- Admin ----------
async function loadAdmin() {
  const data = await fetch('/api/dashboard/admin').then((r) => r.json());

  const stats = document.getElementById('adminStats');
  stats.innerHTML = `
    ${statCard('Total Patients', data.totalPatients, 'Registered in system', 'var(--teal)')}
    ${statCard("Today's Appointments", data.todaysAppointmentsCount, Object.entries(data.todaysAppointmentsByStatus).map(([k,v]) => `${v} ${k}`).join(' · ') || 'No appointments today', 'var(--indigo)')}
    ${statCard('Active Emergencies', data.activeEmergencyCount, data.activeEmergencyCount ? 'Requires attention' : 'All clear', 'var(--coral)')}
    ${statCard('Complaints Open', (data.complaintsByStatus.Open||0) + (data.complaintsByStatus.Escalated||0), 'Escalated to CEO / DHO', 'var(--amber)')}
  `;

  renderChart('chartRevenueDept', {
    type: 'bar',
    data: {
      labels: data.revenueByDept.map((d) => d.department),
      datasets: [{ label: 'Revenue (₹)', data: data.revenueByDept.map((d) => d.revenue), backgroundColor: CHART_COLORS.teal, borderRadius: 6 }],
    },
    options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } },
  });

  const statusEntries = Object.entries(data.complaintsByStatus);
  renderChart('chartComplaintStatus', {
    type: 'doughnut',
    data: {
      labels: statusEntries.map((e) => e[0]),
      datasets: [{ data: statusEntries.map((e) => e[1]), backgroundColor: [CHART_COLORS.amber, CHART_COLORS.coral, CHART_COLORS.green, CHART_COLORS.indigo] }],
    },
    options: { plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } } } },
  });

  const apptTable = document.getElementById('tblAppointments');
  apptTable.innerHTML = `<tr><th>ID</th><th>Patient</th><th>Doctor</th><th>Date/Time</th><th>Status</th></tr>` +
    data.recentAppointments.map((a) => `<tr><td>${a.appointmentId}</td><td>${a.patientName}</td><td>${a.doctorName}</td><td>${a.dateTime}</td><td>${badge(a.status)}</td></tr>`).join('');

  renderAlerts(data.activeAlerts);

  const cmpTable = document.getElementById('tblComplaints');
  cmpTable.innerHTML = `<tr><th>ID</th><th>Patient</th><th>Category</th><th>Description</th><th>Status</th></tr>` +
    data.recentComplaints.map((c) => `<tr><td>${c.complaintId}</td><td>${c.patientName}</td><td>${c.category}</td><td>${c.description}</td><td>${badge(c.status)}</td></tr>`).join('');
}

function renderAlerts(alerts) {
  const list = document.getElementById('alertList');
  if (!alerts.length) {
    list.innerHTML = `<div class="alert-item Resolved"><span>No active emergencies right now.</span></div>`;
    return;
  }
  list.innerHTML = alerts.map((a) => `
    <div class="alert-item ${a.status}">
      <div><strong>${a.type} — ${a.patientName}</strong>${a.severity} · Doctor: ${a.doctorNotified}</div>
      ${badge(a.status)}
    </div>`).join('');
}

function statCard(label, value, foot, color) {
  return `<div class="stat-card" style="--accent:${color}">
    <div class="stat-label">${label}</div>
    <div class="stat-value">${value}</div>
    <div class="stat-foot">${foot}</div>
  </div>`;
}

// ---------- Doctor ----------
async function loadDoctor(doctorId) {
  if (!doctorId) return;
  const data = await fetch(`/api/dashboard/doctor/${doctorId}`).then((r) => r.json());
  if (data.error) return;

  const stats = document.getElementById('doctorStats');
  const cm = data.currentMonth || {};
  stats.innerHTML = `
    ${statCard('OPD This Month', cm.opdCount ?? '-', `${data.doctor.department} · Dr. ${data.doctor.name.replace('Dr. ','')}`, 'var(--teal)')}
    ${statCard('IPD This Month', cm.ipdCount ?? '-', 'In-patient admissions', 'var(--indigo)')}
    ${statCard('Surgeries', cm.surgeries ?? '-', 'Successful procedures', 'var(--green)')}
    ${statCard('Satisfaction', cm.rating ? cm.rating + ' / 5' : '-', `Followup success ${cm.followupSuccess ?? '-'}%`, 'var(--amber)')}
  `;

  const apptTable = document.getElementById('tblDoctorAppointments');
  apptTable.innerHTML = `<tr><th>ID</th><th>Patient</th><th>Time</th><th>Status</th></tr>` +
    (data.todaysAppointments.length
      ? data.todaysAppointments.map((a) => `<tr><td>${a.appointmentId}</td><td>${a.patientName}</td><td>${a.dateTime.split(' ')[1] || ''}</td><td>${badge(a.status)}</td></tr>`).join('')
      : `<tr><td colspan="4" style="color:var(--text-muted)">No appointments scheduled today.</td></tr>`);

  renderChart('chartDoctorTrend', {
    type: 'line',
    data: {
      labels: data.trend.map((t) => t.month),
      datasets: [
        { label: 'OPD', data: data.trend.map((t) => t.opdCount), borderColor: CHART_COLORS.teal, backgroundColor: CHART_COLORS.teal, tension: 0.35 },
        { label: 'Revenue (₹)', data: data.trend.map((t) => t.revenue), borderColor: CHART_COLORS.coral, backgroundColor: CHART_COLORS.coral, tension: 0.35, yAxisID: 'y1' },
      ],
    },
    options: {
      scales: { y: { beginAtZero: true }, y1: { position: 'right', grid: { display: false } } },
      plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } } },
    },
  });

  renderChart('chartDoctorRating', {
    type: 'bar',
    data: {
      labels: data.trend.map((t) => t.month),
      datasets: [{ label: 'Rating', data: data.trend.map((t) => t.rating), backgroundColor: CHART_COLORS.amber, borderRadius: 6 }],
    },
    options: { scales: { y: { min: 0, max: 5 } }, plugins: { legend: { display: false } } },
  });

  const rewardList = document.getElementById('rewardList');
  rewardList.innerHTML = data.rewards.length
    ? data.rewards.map((r) => `<div class="reward-item"><div class="reward-badge">★</div><div><strong>${r.month} ${r.year} Reward</strong><br><span style="color:var(--text-muted);font-size:11.5px">${r.criteriaMet.join(', ')}</span></div></div>`).join('')
    : `<div style="color:var(--text-muted);font-size:13px">No rewards issued yet this year.</div>`;
}

// ---------- CEO ----------
async function loadCeo() {
  const data = await fetch('/api/dashboard/ceo').then((r) => r.json());

  const stats = document.getElementById('ceoStats');
  stats.innerHTML = `
    ${statCard('Total Patients', data.kpi.totalPatients, `${data.kpi.totalDoctors} doctors on staff`, 'var(--teal)')}
    ${statCard('Complaint Resolution', data.kpi.complaintResolutionRate + '%', 'Resolved vs. total raised', 'var(--green)')}
    ${statCard('Avg. Satisfaction', data.kpi.avgSatisfaction + ' / 5', 'Across all doctors, trailing 6mo', 'var(--amber)')}
    ${statCard('Active Emergencies', data.kpi.activeEmergencies, 'Hospital-wide right now', 'var(--coral)')}
  `;

  renderChart('chartComplaintTrend', {
    type: 'line',
    data: {
      labels: data.complaintTrend.map((c) => c.month),
      datasets: [
        { label: 'Raised', data: data.complaintTrend.map((c) => c.raised), borderColor: CHART_COLORS.coral, backgroundColor: CHART_COLORS.coral, tension: 0.35 },
        { label: 'Resolved', data: data.complaintTrend.map((c) => c.resolved), borderColor: CHART_COLORS.green, backgroundColor: CHART_COLORS.green, tension: 0.35 },
      ],
    },
    options: { plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 11 } } } } },
  });

  renderChart('chartRevenueForecast', {
    type: 'bar',
    data: {
      labels: data.revenueForecast.map((r) => r.month),
      datasets: [{
        label: 'Revenue (₹)',
        data: data.revenueForecast.map((r) => r.revenue),
        backgroundColor: data.revenueForecast.map((r) => (r.projected ? CHART_COLORS.tealTint : CHART_COLORS.teal)),
        borderRadius: 6,
      }],
    },
    options: { plugins: { legend: { display: false } } },
  });

  const rankTable = document.getElementById('tblRankings');
  rankTable.innerHTML = `<tr><th>#</th><th>Doctor</th><th>Dept.</th><th>Score</th><th>Revenue</th><th>Rating</th></tr>` +
    data.doctorRankings.map((d, i) => `<tr><td>${i+1}</td><td>${d.name}</td><td>${d.department}</td><td>${d.performanceScore}</td><td>₹${d.revenue.toLocaleString('en-IN')}</td><td>${d.rating}</td></tr>`).join('');

  renderChart('chartDeptComparison', {
    type: 'bar',
    data: {
      labels: data.deptComparison.map((d) => d.department),
      datasets: [{ label: 'Avg. Score', data: data.deptComparison.map((d) => d.avgScore), backgroundColor: CHART_COLORS.indigo, borderRadius: 6 }],
    },
    options: { indexAxis: 'y', plugins: { legend: { display: false } } },
  });
}

// ---------- Shared setup: doctor select, patient/target selects, forms ----------
async function bootstrap() {
  doctorsCache = await fetch('/api/doctors').then((r) => r.json());
  patientsCache = await fetch('/api/patients').then((r) => r.json());

  const doctorSelect = document.getElementById('doctorSelect');
  doctorSelect.innerHTML = doctorsCache.map((d) => `<option value="${d.doctorId}">${d.name} — ${d.department}</option>`).join('');
  doctorSelect.addEventListener('change', (e) => loadDoctor(e.target.value));

  const cmpTarget = document.getElementById('cmpTarget');
  cmpTarget.innerHTML = doctorsCache.map((d) => `<option value="${d.doctorId}">${d.name}</option>`).join('');

  const cmpPatient = document.getElementById('cmpPatient');
  cmpPatient.innerHTML = patientsCache.map((p) => `<option value="${p.patientId}">${p.name}</option>`).join('');

  const alertPatient = document.getElementById('alertPatient');
  alertPatient.innerHTML = patientsCache.map((p) => `<option value="${p.patientId}">${p.name}</option>`).join('');

  document.getElementById('complaintForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    await fetch('/api/complaints', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patientId: cmpPatient.value,
        category: document.getElementById('cmpCategory').value,
        targetId: cmpTarget.value,
        description: document.getElementById('cmpDescription').value || 'No description provided.',
      }),
    });
    document.getElementById('cmpDescription').value = '';
    loadAdmin();
  });

  document.getElementById('alertForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    await fetch('/api/alerts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patientId: alertPatient.value,
        type: document.getElementById('alertType').value,
        severity: document.getElementById('alertSeverity').value,
      }),
    });
    loadAdmin();
  });

  document.getElementById('agentForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('agentInput');
    const text = input.value.trim();
    if (!text) return;
    appendAgentMsg(text, 'user');
    input.value = '';
    const { reply } = await fetch('/api/agent/message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    }).then((r) => r.json());
    appendAgentMsg(reply, 'bot');
  });

  loadAdmin();
}

function appendAgentMsg(text, who) {
  const log = document.getElementById('agentLog');
  const div = document.createElement('div');
  div.className = `agent-msg ${who}`;
  div.textContent = text;
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}

bootstrap();

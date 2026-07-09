// Seed data for AI-Powered Healthcare Patient Engagement & Doctor Management System
// Mirrors entities defined in SRS Section 8.1 (Data Requirements)

const DEPARTMENTS = ['Cardiology', 'Orthopedics', 'Pediatrics', 'General Medicine', 'Gynecology', 'ENT'];

const FIRST_NAMES_DOC = ['Manoj', 'Anjali', 'Suresh', 'Kavita', 'Ramesh', 'Priya', 'Nitin', 'Sunita', 'Vikram', 'Meera'];
const LAST_NAMES = ['Nichat', 'Deshmukh', 'Kulkarni', 'Joshi', 'Patil', 'Wagh', 'More', 'Bansal', 'Rane', 'Shinde'];

function makeDoctors() {
  const doctors = [];
  for (let i = 0; i < 10; i++) {
    const dept = DEPARTMENTS[i % DEPARTMENTS.length];
    doctors.push({
      doctorId: `DOC-${String(i + 1).padStart(3, '0')}`,
      name: `Dr. ${FIRST_NAMES_DOC[i]} ${LAST_NAMES[i]}`,
      specialty: dept,
      department: dept,
      mobile: `9${800000000 + i * 7654}`,
      schedule: 'Mon-Sat, 10:00-14:00 & 17:00-20:00',
      performanceScore: Math.round((70 + Math.random() * 28) * 10) / 10,
      rewardCount: Math.floor(Math.random() * 6),
    });
  }
  return doctors;
}

const PATIENT_NAMES = [
  'Rahul Sharma', 'Sneha Patil', 'Arjun Deshpande', 'Pooja Kale', 'Amit Verma',
  'Divya Rao', 'Sanjay Gupta', 'Neha Bhosale', 'Karan Malhotra', 'Isha Chavan',
  'Rohit Jadhav', 'Swati Pawar', 'Deepak Iyer', 'Ritu Singh', 'Manish Thakur',
  'Anita Kadam', 'Vivek Naik', 'Shalini Ghosh', 'Yash Kulkarni', 'Priti Salunkhe',
  'Aarav Mehta', 'Kirti Bhatt', 'Sameer Shaikh', 'Tanvi Joshi', 'Gaurav Nair',
  'Rekha Pillai', 'Harsh Vora', 'Simran Kaur', 'Nikhil Bora', 'Vaishali Pandey',
];

function makePatients() {
  return PATIENT_NAMES.map((name, i) => ({
    patientId: `PAT-${String(i + 1).padStart(3, '0')}`,
    name,
    dob: `19${70 + (i % 40)}-0${(i % 9) + 1}-1${i % 9}`,
    gender: i % 2 === 0 ? 'Male' : 'Female',
    mobile: `9${700000000 + i * 3217}`,
    email: `${name.toLowerCase().replace(/\s+/g, '.')}@example.com`,
    whatsapp: `9${700000000 + i * 3217}`,
    emergencyContact: `9${600000000 + i * 1234}`,
  }));
}

const STATUSES = ['Confirmed', 'Pending', 'Completed', 'Cancelled'];
const CHANNELS = ['WhatsApp', 'Mobile App', 'Web Portal', 'Reception'];

function makeAppointments(patients, doctors) {
  const appts = [];
  const today = new Date('2026-07-09');
  for (let i = 0; i < 45; i++) {
    const patient = patients[i % patients.length];
    const doctor = doctors[i % doctors.length];
    const dayOffset = (i % 10) - 3; // spread across past/future days
    const date = new Date(today);
    date.setDate(date.getDate() + dayOffset);
    const status = STATUSES[i % STATUSES.length];
    const hour = String(9 + (i % 8)).padStart(2, '0');
    const dateStr = date.toISOString().slice(0, 10);
    appts.push({
      appointmentId: `APT-${String(i + 1).padStart(4, '0')}`,
      patientId: patient.patientId,
      patientName: patient.name,
      doctorId: doctor.doctorId,
      doctorName: doctor.name,
      department: doctor.department,
      dateTime: `${dateStr} ${hour}:00`,
      status,
      channel: CHANNELS[i % CHANNELS.length],
      reminderSent: i % 3 !== 0,
      acknowledged: i % 4 !== 0,
    });
  }
  return appts;
}

const COMPLAINT_CATEGORIES = ['Doctor', 'Staff', 'Service'];
const COMPLAINT_STATUSES = ['Open', 'Escalated', 'Resolved', 'Reopened'];

function makeComplaints(patients, doctors) {
  const complaints = [];
  for (let i = 0; i < 14; i++) {
    const patient = patients[(i * 2) % patients.length];
    const doctor = doctors[i % doctors.length];
    complaints.push({
      complaintId: `CMP-${String(i + 1).padStart(3, '0')}`,
      patientId: patient.patientId,
      patientName: patient.name,
      category: COMPLAINT_CATEGORIES[i % COMPLAINT_CATEGORIES.length],
      targetId: doctor.doctorId,
      targetName: doctor.name,
      description: [
        'Long waiting time before consultation.',
        'Prescription details were unclear.',
        'Reception staff was unresponsive.',
        'Doctor was unavailable at scheduled slot.',
        'Billing discrepancy in the invoice.',
      ][i % 5],
      status: COMPLAINT_STATUSES[i % COMPLAINT_STATUSES.length],
      escalationLevel: i % 3 === 0 ? 'CEO + DHO' : i % 2 === 0 ? 'CEO' : 'Department Head',
      raisedOn: `2026-07-${String((i % 8) + 1).padStart(2, '0')}`,
      resolutionDate: i % 3 === 2 ? `2026-07-${String((i % 8) + 3).padStart(2, '0')}` : null,
    });
  }
  return complaints;
}

const ALERT_TYPES = ['Cardiac', 'Respiratory', 'Fall/Injury', 'Critical Vitals'];

function makeAlerts(patients, doctors) {
  const alerts = [];
  for (let i = 0; i < 6; i++) {
    const patient = patients[(i * 5) % patients.length];
    const doctor = doctors[i % doctors.length];
    alerts.push({
      alertId: `ALT-${String(i + 1).padStart(3, '0')}`,
      patientId: patient.patientId,
      patientName: patient.name,
      type: ALERT_TYPES[i % ALERT_TYPES.length],
      severity: i % 3 === 0 ? 'Critical' : i % 2 === 0 ? 'High' : 'Moderate',
      doctorNotified: doctor.name,
      teamNotified: true,
      familyNotified: i % 2 === 0,
      status: i % 3 === 0 ? 'Active' : 'Resolved',
      triggeredAt: `2026-07-${String((i % 8) + 1).padStart(2, '0')} 0${i + 1}:15`,
      resolvedAt: i % 3 !== 0 ? `2026-07-${String((i % 8) + 1).padStart(2, '0')} 0${i + 2}:05` : null,
    });
  }
  return alerts;
}

function makePerformance(doctors) {
  const months = ['Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'];
  const perf = [];
  doctors.forEach((doc) => {
    months.forEach((month, idx) => {
      const base = 60 + (doctors.indexOf(doc) % 5) * 8;
      perf.push({
        doctorId: doc.doctorId,
        doctorName: doc.name,
        month,
        year: 2026,
        opdCount: base + idx * 12 + Math.floor(Math.random() * 15),
        ipdCount: Math.floor((base + idx * 4) / 6),
        surgeries: Math.floor((base + idx * 3) / 15),
        rating: Math.round((3.8 + Math.random() * 1.2) * 10) / 10,
        revenue: (base + idx * 12) * 850,
        followupSuccess: Math.round((72 + Math.random() * 22) * 10) / 10,
      });
    });
  });
  return perf;
}

function makeRewards(doctors) {
  const rewards = [];
  doctors.forEach((doc, i) => {
    if (i % 2 === 0) {
      rewards.push({
        rewardId: `RWD-${String(i + 1).padStart(3, '0')}`,
        doctorId: doc.doctorId,
        doctorName: doc.name,
        month: 'Jun',
        year: 2026,
        criteriaMet: ['OPD >= 1000', 'Satisfaction >= 4.5'],
        certificatePath: `/certificates/${doc.doctorId}-Jun2026.pdf`,
        issuedAt: '2026-07-01',
      });
    }
  });
  return rewards;
}

function buildDatabase() {
  const doctors = makeDoctors();
  const patients = makePatients();
  const appointments = makeAppointments(patients, doctors);
  const complaints = makeComplaints(patients, doctors);
  const alerts = makeAlerts(patients, doctors);
  const performance = makePerformance(doctors);
  const rewards = makeRewards(doctors);

  return { doctors, patients, appointments, complaints, alerts, performance, rewards };
}

module.exports = { buildDatabase, DEPARTMENTS };

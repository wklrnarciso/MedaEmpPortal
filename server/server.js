const express = require('express');
const cors = require('cors');
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

let monthlyOperationalDays = 21; 

let users = [
    { id: "KTG25003", name: "Diosdado Isaac T. Ramos", position: "Junior Web Dev", role: "Employee", baseSalary: 0, sss: 300, phic: 185.71, hdmf: 100 },
    { id: "KTG25005", name: "Wenshi Klaire R. Narciso", position: "Media & Creatives Specialist", role: "Employee", baseSalary: 12000, sss: 300, phic: 185.71, hdmf: 100 },
    { id: "KTG25008", name: "Reymar D. Palban", position: "Division Head - Product Dev't", role: "Employee", baseSalary: 0, sss: 300, phic: 185.71, hdmf: 100 },
    { id: "KTG25009", name: "Maricris C. Dela Cerna", position: "Business Development Executive", role: "Employee", baseSalary: 0, sss: 300, phic: 185.71, hdmf: 100 },
    { id: "KTG25010", name: "John Kristan F. Torremocha", position: "Senior Web Dev", role: "Employee", baseSalary: 0, sss: 300, phic: 185.71, hdmf: 100 },
    { id: "KTG25011", name: "Jazper Tagabunlang", position: "Project Sales & Admin", role: "Employee", baseSalary: 0, sss: 300, phic: 185.71, hdmf: 100 },
    { id: "KTG25012", name: "Al-Jame Guialal Kalim", position: "Project Manager - trainee", role: "Employee", baseSalary: 0, sss: 300, phic: 185.71, hdmf: 100 },
    { id: "KTG25013", name: "Reynald Cabiling", position: "Lead Welding Technician", role: "Employee", baseSalary: 0, sss: 300, phic: 185.71, hdmf: 100 },
    { id: "KTG25014", name: "Ra Ashni Aram D. Piloto", position: "Senior Frontend Dev", role: "Employee", baseSalary: 0, sss: 300, phic: 185.71, hdmf: 100 },
    { id: "DVB25002", name: "Jan Leonor Orit", position: "Junior Account Specialist", role: "Employee", baseSalary: 0, sss: 300, phic: 185.71, hdmf: 100 },
    { id: "DVB25005", name: "Dell Merina", position: "Junior Accountant", role: "Employee", baseSalary: 0, sss: 300, phic: 185.71, hdmf: 100 },
    { id: "SH26001", name: "Kenny Cantilang", position: "HR Manager", role: "HR", baseSalary: 0, sss: 0, phic: 0, hdmf: 0 }
];

let timeLogs = [];
let leaveRequests = []; 
let liquidationLogs = { cashOnHand: 5000, expenses: [] };
let employeeQueries = []; 
let corporateAnnouncements = [
    { id: 1, title: "Welcome to the Meda Portal", message: "Use this dynamic interface to track your operations context seamlessly.", datePosted: new Date() }
];

app.post('/api/login', (req, res) => {
    const { idNumber } = req.body;
    const user = users.find(u => u.id === idNumber);
    if (user) return res.json({ success: true, user });
    res.status(401).json({ success: false, message: "Invalid ID Number" });
});

app.post('/api/timelog', (req, res) => {
    const { userId, cutOff, regularDays, weekends, holidays, overtime } = req.body;
    const totalDays = parseFloat(regularDays) + parseFloat(weekends) + parseFloat(holidays);
    timeLogs.push({ 
        userId, cutOff, 
        regularDays: parseFloat(regularDays), 
        weekends: parseFloat(weekends), 
        holidays: parseFloat(holidays), 
        overtime: parseFloat(overtime), 
        totalDays, dateLogged: new Date()
    });
    res.json({ success: true });
});

app.get('/api/hr/operational-days', (req, res) => res.json({ monthlyOperationalDays }));
app.post('/api/hr/operational-days/update', (req, res) => {
    monthlyOperationalDays = parseFloat(req.body.days) || 21;
    res.json({ success: true, monthlyOperationalDays });
});

app.get('/api/hr/employees', (req, res) => res.json(users.filter(u => u.role !== 'HR')));
app.post('/api/hr/employees/update-compensation', (req, res) => {
    const { userId, baseSalary, sss, phic, hdmf } = req.body;
    const emp = users.find(u => u.id === userId);
    if (emp) {
        emp.baseSalary = parseFloat(baseSalary) || 0;
        emp.sss = parseFloat(sss) || 0;
        emp.phic = parseFloat(phic) || 0;
        emp.hdmf = parseFloat(hdmf) || 0;
    }
    res.json({ success: true });
});

app.get('/api/hr/summary', (req, res) => {
    const summary = timeLogs.map(log => {
        const user = users.find(u => u.id === log.userId);
        const base = user ? user.baseSalary : 0;
        const ratePerDay = base / monthlyOperationalDays;
        const basicPay = ratePerDay * log.totalDays;
        const totalDeductions = (user ? user.sss : 0) + (user ? user.phic : 0) + (user ? user.hdmf : 0);
        return { ...log, employeeName: user ? user.name : "Unknown", position: user ? user.position : "Staff", baseSalary: base, ratePerDay, basicPay, sss: user ? user.sss : 0, phic: user ? user.phic : 0, hdmf: user ? user.hdmf : 0, totalDeductions, netPay: basicPay - totalDeductions };
    });
    res.json(summary);
});

app.post('/api/leaves/request', (req, res) => {
    const { userId, employeeName, startDate, endDate, leaveType, reason } = req.body;
    leaveRequests.push({ 
        id: leaveRequests.length + 1, 
        userId, employeeName, startDate, endDate, leaveType, reason, 
        status: 'Pending', dateSubmitted: new Date(),
        isAcknowledgedByEmployee: false
    });
    res.json({ success: true });
});

app.get('/api/hr/leaves', (req, res) => res.json(leaveRequests));
app.post('/api/hr/leaves/update', (req, res) => {
    const request = leaveRequests.find(r => r.id === req.body.requestId);
    if (request) {
        request.status = req.body.status;
        request.isAcknowledgedByEmployee = false;
    }
    res.json({ success: true });
});
app.post('/api/leaves/acknowledge', (req, res) => {
    const request = leaveRequests.find(r => r.id === req.body.requestId);
    if (request) request.isAcknowledgedByEmployee = true;
    res.json({ success: true });
});

app.get('/api/liquidation/status', (req, res) => {
    const totalExpenses = liquidationLogs.expenses.reduce((sum, exp) => sum + exp.amount, 0);
    res.json({ cashOnHand: liquidationLogs.cashOnHand, expenses: liquidationLogs.expenses, totalExpenses, remainingCash: liquidationLogs.cashOnHand - totalExpenses });
});

app.post('/api/liquidation/expense', (req, res) => {
    const { description, amount } = req.body;
    liquidationLogs.expenses.push({ 
        id: liquidationLogs.expenses.length + 1,
        description, amount: parseFloat(amount), dateLogged: new Date()
    });
    const totalExpenses = liquidationLogs.expenses.reduce((sum, exp) => sum + exp.amount, 0);
    res.json({ success: true, totalExpenses, remainingCash: liquidationLogs.cashOnHand - totalExpenses });
});

app.post('/api/liquidation/update-fund', (req, res) => {
    const { amount } = req.body;
    liquidationLogs.cashOnHand = parseFloat(amount) || 0;
    const totalExpenses = liquidationLogs.expenses.reduce((sum, exp) => sum + exp.amount, 0);
    res.json({ success: true, cashOnHand: liquidationLogs.cashOnHand, totalExpenses, remainingCash: liquidationLogs.cashOnHand - totalExpenses });
});

app.post('/api/queries/submit', (req, res) => {
    const { userId, employeeName, subject, message } = req.body;
    employeeQueries.push({ 
        id: employeeQueries.length + 1, 
        userId, employeeName, subject, message, 
        isRead: false, isResolved: false, timestamp: new Date(),
        isAcknowledgedByEmployee: false 
    });
    res.json({ success: true });
});
app.get('/api/hr/queries', (req, res) => res.json(employeeQueries));
app.post('/api/hr/queries/mark-read', (req, res) => {
    const q = employeeQueries.find(item => item.id === req.body.queryId);
    if (q) q.isRead = true;
    res.json({ success: true });
});
app.post('/api/hr/queries/resolve', (req, res) => {
    const q = employeeQueries.find(item => item.id === req.body.queryId);
    if (q) {
        q.isResolved = true;
        q.isAcknowledgedByEmployee = false;
    }
    res.json({ success: true });
});
app.post('/api/queries/acknowledge', (req, res) => {
    const q = employeeQueries.find(item => item.id === req.body.queryId);
    if (q) q.isAcknowledgedByEmployee = true;
    res.json({ success: true });
});

app.get('/api/announcements', (req, res) => res.json(corporateAnnouncements));
app.post('/api/hr/announcements/post', (req, res) => {
    const { title, message } = req.body;
    corporateAnnouncements.push({
        id: corporateAnnouncements.length + 1,
        title, message, datePosted: new Date()
    });
    res.json({ success: true, corporateAnnouncements });
});

app.listen(PORT, () => console.log(`Backend server running on port ${PORT}`));
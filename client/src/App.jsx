import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css'; 

import logo from './logo.png';
import backgroundPhoto from './login-bg.jpg';
import dashboardBg from './bg.png'; 

function App() {
  const [idNumber, setIdNumber] = useState('');
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('HOME'); 

  // Form entries managed by HR Dashboard
  const [selectedLogEmpId, setSelectedLogEmpId] = useState('');
  const [cutOff, setCutOff] = useState('May 11 to May 25, 2026');
  const [regularDays, setRegularDays] = useState('');
  const [weekends, setWeekends] = useState('');
  const [holidays, setHolidays] = useState('');
  const [overtime, setOvertime] = useState('');
  
  // Employee Submissions
  const [querySubject, setQuerySubject] = useState('');
  const [queryMessage, setQueryMessage] = useState('');

  // Announcements Board State
  const [announcementsList, setAnnouncementsList] = useState([]);
  const [announceTitle, setAnnounceTitle] = useState('');
  const [announceMsg, setAnnounceMsg] = useState('');

  // Leaves & Petty cash
  const [expenseDesc, setExpenseDesc] = useState('');
  const [expenseAmt, setExpenseAmt] = useState('');
  const [liqData, setLiqData] = useState({ expenses: [], totalExpenses: 0, remainingCash: 5000, cashOnHand: 5000 });
  const [newFundAmount, setNewFundAmount] = useState('');
  const [isEditingFund, setIsEditingFund] = useState(false);

  // Archiver criteria selection
  const [archiveHalf, setArchiveHalf] = useState('1'); 
  const [archiveMonth, setArchiveMonth] = useState('05'); 

  // Core Sync States
  const [operationalDays, setOperationalDays] = useState(21);
  const [employeeProfiles, setEmployeeProfiles] = useState([]);
  const [summarySheet, setSummarySheet] = useState([]);
  const [hrLeaveRequests, setHrLeaveRequests] = useState([]);
  const [hrQueries, setHrQueries] = useState([]);

  // Form Memory hooks
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [leaveType, setLeaveType] = useState('Vacation Leave');
  const [reason, setReason] = useState('');

  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [editSalary, setEditSalary] = useState('');
  const [editSss, setEditSss] = useState('');
  const [editPhic, setEditPhic] = useState('');
  const [editHdmf, setEditHdmf] = useState('');

  const [currentTime, setCurrentTime] = useState(new Date());

  // Automatic clock runner hook
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Isomorphic Context Extractors to prevent object re-allocation re-trigger loops
  const userIdPrimitive = user?.id;
  const userRolePrimitive = user?.role;

  // Background state polling loops - Safe primitive checking
  useEffect(() => {
    if (!userIdPrimitive) return;

    fetchAnnouncements();
    fetchHRLeaves();
    fetchHRQueries();
    
    const pollTimer = setInterval(() => {
      fetchHRLeaves();
      fetchHRQueries();
      fetchAnnouncements();
    }, 4000); 

    return () => clearInterval(pollTimer);
  }, [userIdPrimitive]);

  function fetchAnnouncements() {
    axios.get('http://localhost:5000/api/announcements')
      .then((res) => setAnnouncementsList(res.data))
      .catch((err) => console.error("Error fetching announcements:", err));
  }

  function fetchHRLeaves() {
    axios.get('http://localhost:5000/api/hr/leaves')
      .then((res) => setHrLeaveRequests(res.data))
      .catch((err) => console.error("Error fetching leaves:", err));
  }

  function fetchHRQueries() {
    axios.get('http://localhost:5000/api/hr/queries')
      .then((res) => setHrQueries(res.data))
      .catch((err) => console.error("Error fetching queries:", err));
  }

  function fetchEmployeeProfiles() {
    axios.get('http://localhost:5000/api/hr/employees')
      .then((res) => {
        setEmployeeProfiles(res.data);
        if (res.data.length > 0 && !selectedLogEmpId) {
          setSelectedLogEmpId(res.data[0].id);
        }
      })
      .catch((err) => console.error("Error fetching employee profiles:", err));
  }

  function fetchHRSummary() {
    axios.get('http://localhost:5000/api/hr/summary')
      .then((res) => setSummarySheet(res.data))
      .catch((err) => console.error("Error payroll summary:", err));
  }

  function fetchLiquidationStatus() {
    axios.get('http://localhost:5000/api/liquidation/status')
      .then((res) => {
        setLiqData(res.data);
        setNewFundAmount(res.data.cashOnHand);
      })
      .catch((err) => console.error("Error fetching liquidation status:", err));
  }

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post('http://localhost:5000/api/login', { idNumber });
      if (res.data.success) {
        setUser(res.data.user);
        setActiveTab('HOME'); 
        if (res.data.user.role === 'HR') {
          const dRes = await axios.get('http://localhost:5000/api/hr/operational-days');
          setOperationalDays(dRes.data.monthlyOperationalDays);
          fetchEmployeeProfiles();
          fetchHRSummary();
          fetchHRLeaves();
          fetchHRQueries();
          fetchLiquidationStatus();
          fetchAnnouncements();
        }
      }
    } catch (err) {
      alert("Login failed. Check your ID Number.");
    }
  };

  const handlePostAnnouncement = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/hr/announcements/post', { title: announceTitle, message: announceMsg });
      alert("New official board broadcast announcement posted!");
      setAnnounceTitle(''); setAnnounceMsg('');
      fetchAnnouncements();
    } catch (err) {
      console.error("Error posting announcement:", err);
    }
  };

  const updateOperationalDaysSetting = async (e) => {
    e.preventDefault();
    await axios.post('http://localhost:5000/api/hr/operational-days/update', { days: operationalDays });
    alert("Days Context Applied!");
    fetchHRSummary(); 
  };

  const selectEmployeeForEdit = (emp) => {
    setSelectedEmpId(emp.id); setEditSalary(emp.baseSalary); setEditSss(emp.sss); setEditPhic(emp.phic); setEditHdmf(emp.hdmf);
  };

  const handleUpdateCompensationSubmit = async (e) => {
    e.preventDefault();
    await axios.post('http://localhost:5000/api/hr/employees/update-compensation', { userId: selectedEmpId, baseSalary: editSalary, sss: editSss, phic: editPhic, hdmf: editHdmf });
    setSelectedEmpId(''); fetchEmployeeProfiles(); fetchHRSummary(); 
  };

  const handleRefreshSummaryWithConfirmation = () => {
    if (window.confirm("Are you sure you want to refresh the automated summary records?")) {
      if (window.confirm("Confirming initialization: Do you wish to override current calculations and request fresh live counts from the server?")) {
        fetchHRSummary();
        alert("Summary data refreshed successfully.");
      }
    }
  };

  const handleRefreshLeavesWithAlert = () => {
    fetchHRLeaves();
    alert("Incoming leave request pipeline context refreshed.");
  };

  const updateLeaveStatus = async (requestId, status) => {
    await axios.post('http://localhost:5000/api/hr/leaves/update', { requestId, status });
    fetchHRLeaves(); 
  };

  const acknowledgeLeaveNotification = async (requestId) => {
    await axios.post('http://localhost:5000/api/leaves/acknowledge', { requestId });
    fetchHRLeaves();
  };

  const handleExpenseSubmit = async (e) => {
    e.preventDefault();
    await axios.post('http://localhost:5000/api/liquidation/expense', { description: expenseDesc, amount: expenseAmt });
    setExpenseDesc(''); setExpenseAmt(''); fetchLiquidationStatus();
  };

  const handleUpdateFundSubmit = async (e) => {
    e.preventDefault();
    await axios.post('http://localhost:5000/api/liquidation/update-fund', { amount: newFundAmount });
    setIsEditingFund(false);
    fetchLiquidationStatus();
    alert("Petty cash fund baseline modified.");
  };

  const handleTimeSubmitByHR = async (e) => {
    e.preventDefault();
    if (!selectedLogEmpId) {
      alert("Please choose a valid target staff profile.");
      return;
    }
    await axios.post('http://localhost:5000/api/timelog', { 
      userId: selectedLogEmpId, 
      cutOff, 
      regularDays: regularDays || 0, 
      weekends: weekends || 0, 
      holidays: holidays || 0, 
      overtime: overtime || 0 
    });
    alert("Employee work attendance logs calculated and injected successfully!");
    setRegularDays(''); setWeekends(''); setHolidays(''); setOvertime('');
    fetchHRSummary();
  };

  const handleLeaveSubmit = async (e) => {
    e.preventDefault();
    await axios.post('http://localhost:5000/api/leaves/request', { userId: user.id, employeeName: user.name, startDate, endDate, leaveType, reason });
    alert("Leave Request Submitted!");
    setStartDate(''); setEndDate(''); setReason('');
    fetchHRLeaves();
  };

  const handleQuerySubmit = async (e) => {
    e.preventDefault();
    await axios.post('http://localhost:5000/api/queries/submit', { userId: user.id, employeeName: user.name, subject: querySubject, message: queryMessage });
    alert("Formal letter routed to HR system.");
    setQuerySubject(''); setQueryMessage('');
    fetchHRQueries();
  };

  const markQueryAsRead = async (queryId) => {
    await axios.post('http://localhost:5000/api/hr/queries/mark-read', { queryId });
    fetchHRQueries();
  };

  const resolveQuery = async (queryId) => {
    await axios.post('http://localhost:5000/api/hr/queries/resolve', { queryId });
    fetchHRQueries();
  };

  const acknowledgeQueryNotification = async (queryId) => {
    await axios.post('http://localhost:5000/api/queries/acknowledge', { queryId });
    fetchHRQueries();
  };

  // Notification Pipeline Metrics
  const hrPendingLeavesCount = hrLeaveRequests.filter(r => r.status === 'Pending').length;
  const hrUnreadQueriesCount = hrQueries.filter(q => !q.isRead).length;

  const activeEmployeeLeaveAlerts = user 
    ? hrLeaveRequests.filter(r => r.userId === user.id && r.status !== 'Pending' && !r.isAcknowledgedByEmployee)
    : [];

  const activeEmployeeQueryAlerts = user 
    ? hrQueries.filter(q => q.userId === user.id && q.isResolved && !q.isAcknowledgedByEmployee)
    : [];

  const buildSinglePayslipCardHtml = (log) => {
    return `
      <div class="payslip-card-wrapper">
        <div class="line-item"><span class="label">Employee No.</span><span class="value font-mono">${log.userId}</span></div>
        <div class="line-item"><span class="label">Employee Name:</span><span class="value font-bold">${log.employeeName}</span></div>
        <div class="line-item"><span class="label">Position:</span><span class="value">${log.position}</span></div>
        <div class="line-item"><span class="label">Payroll Period:</span><span class="value font-mono">${log.cutOff}</span></div>
        <div class="divider-solid"></div>
        <div class="section-title">Actual workday</div>
        <div class="line-item indented"><span class="label">Regular Day</span><span class="value font-mono">${log.regularDays}</span></div>
        <div class="line-item indented"><span class="label">Weekends</span><span class="value font-mono">${log.weekends}</span></div>
        <div class="line-item indented"><span class="label">Holiday</span><span class="value font-mono">${log.holidays}</span></div>
        <div class="line-item indented"><span class="label">Overtime</span><span class="value font-mono">${log.overtime}</span></div>
        <div class="line-item font-bold"><span class="label">Total No. of days</span><span class="value font-mono">${log.totalDays}</span></div>
        <div class="divider-solid"></div>
        <div class="line-item"><span class="label">Rate/Day</span><span class="value font-mono">${log.ratePerDay.toFixed(2)}</span></div>
        <div class="divider-solid"></div>
        <div class="line-item total-row"><span class="label">Basic Pay</span><span class="value font-mono">PHP ${log.basicPay.toFixed(2)}</span></div>
        <div class="divider-solid"></div>
        <div class="section-title">Deductions:</div>
        <div class="line-item indented"><span class="label">SSS</span><span class="value font-mono">${log.sss.toFixed(2)}</span></div>
        <div class="line-item indented"><span class="label">PHIC</span><span class="value font-mono">${log.phic.toFixed(2)}</span></div>
        <div class="line-item indented"><span class="label">HDMF</span><span class="value font-mono">${log.hdmf.toFixed(2)}</span></div>
        <div class="line-item indented"><span class="label">Others</span><span class="value font-mono">-</span></div>
        <div class="divider-solid"></div>
        <div class="line-item font-bold"><span class="label">Total Deductions</span><span class="value font-mono">${log.totalDeductions.toFixed(2)}</span></div>
        <div class="divider-double"></div>
        <div class="line-item total-row"><span class="label">Net Pay</span><span class="value font-mono">PHP ${log.netPay.toFixed(2)}</span></div>
        <div class="signature-block">
          <div class="sig-row"><span class="sig-lbl">Noted by:</span><span class="sig-line">___________</span><span class="date-lbl">Date: ${new Date().toLocaleDateString()}</span></div>
          <div class="sig-row"><span class="sig-lbl">Received by:</span><span class="sig-line">___________</span></div>
        </div>
      </div>
    `;
  };

  const printPayslip = (log) => {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <style>
            body { font-family: 'Courier New', Courier, monospace; margin: 10px; padding: 0; background: #fff; display: flex; justify-content: center; }
            .payslip-card-wrapper { width: 450px; padding: 25px; border: 1px dashed #333; line-height: 1.4; font-size: 14px; box-sizing: border-box; background: #fff; }
            .line-item { display: flex; justify-content: space-between; margin-bottom: 2px; }
            .font-mono { font-family: 'Courier New', Courier, monospace; }
            .font-bold { font-weight: bold; }
            .indented { padding-left: 25px; }
            .section-title { font-weight: bold; margin-top: 5px; margin-bottom: 3px; }
            .divider-solid { border-top: 1px solid #333; margin: 6px 0; }
            .divider-double { border-top: 1px double #333; border-bottom: 1px double #333; height: 2px; margin: 6px 0; }
            .total-row { font-size: 16px; font-weight: bold; }
            .signature-block { margin-top: 25px; }
            .sig-row { display: flex; margin-bottom: 12px; align-items: flex-end; }
            .sig-lbl { width: 110px; }
            .sig-line { font-family: sans-serif; }
            .date-lbl { margin-left: auto; font-size: 13px; }
          </style>
        </head>
        <body>
          ${buildSinglePayslipCardHtml(log)}
          <script>window.print();</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const printAllPayrollsSideBySide = () => {
    const printWindow = window.open('', '_blank');
    let cardsHtml = summarySheet.map(log => buildSinglePayslipCardHtml(log)).join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>Consolidated Side-by-Side Batch Document</title>
          <style>
            @page { size: landscape; margin: 0.4in; }
            body { font-family: 'Courier New', Courier, monospace; background: #fff; margin: 0; padding: 0; }
            .grid-container { display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; width: 100%; box-sizing: border-box; }
            .payslip-card-wrapper { border: 1px dashed #333; padding: 15px; font-size: 11px; line-height: 1.3; background: #fff; box-sizing: border-box; }
            .line-item { display: flex; justify-content: space-between; margin-bottom: 1px; }
            .font-mono { font-family: 'Courier New', Courier, monospace; }
            .font-bold { font-weight: bold; }
            .indented { padding-left: 15px; }
            .section-title { font-weight: bold; margin-top: 3px; margin-bottom: 1px; }
            .divider-solid { border-top: 1px solid #333; margin: 4px 0; }
            .divider-double { border-top: 3px double #333; margin: 4px 0; }
            .total-row { font-size: 12px; font-weight: bold; }
            .signature-block { margin-top: 12px; font-size: 10px; }
            .sig-row { display: flex; margin-bottom: 6px; align-items: flex-end; }
            .sig-lbl { width: 90px; }
            .date-lbl { margin-left: auto; }
          </style>
        </head>
        <body>
          <div class="grid-container">
            ${cardsHtml || '<div style="grid-column: span 4; text-align:center; padding:50px;">No current operational summary dispatches registered to report.</div>'}
          </div>
          <script>window.print();</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const printHalfMonthArchiveReport = () => {
    const isFirstHalf = archiveHalf === '1';
    
    const filterLogsByHalfMonth = (dateString) => {
      if (!dateString) return false;
      const d = new Date(dateString);
      const day = d.getDate();
      const mStr = String(d.getMonth() + 1).padStart(2, '0');
      if (mStr !== archiveMonth) return false;
      return isFirstHalf ? (day >= 1 && day <= 15) : (day >= 16 && day <= 31);
    };

    const filteredLeaves = hrLeaveRequests.filter(req => filterLogsByHalfMonth(req.dateSubmitted || req.startDate));
    const filteredQueries = hrQueries.filter(q => q.timestamp && filterLogsByHalfMonth(q.timestamp));
    const filteredExpenses = liqData.expenses.filter(exp => exp.dateLogged && filterLogsByHalfMonth(exp.dateLogged));
    const filteredPayroll = summarySheet.filter(p => p.dateLogged ? filterLogsByHalfMonth(p.dateLogged) : true);

    const printWindow = window.open('', '_blank');
    
    let leavesHtml = filteredLeaves.map(l => `
      <tr><td>${l.employeeName} (ID: ${l.userId})</td><td>${l.leaveType}</td><td>${l.startDate} to ${l.endDate}</td><td>Submitted: ${l.dateSubmitted ? new Date(l.dateSubmitted).toLocaleDateString() : 'N/A'}</td><td><strong>${l.status}</strong></td></tr>
    `).join('');

    let queriesHtml = filteredQueries.map(q => `
      <tr><td>${q.employeeName}</td><td>${q.subject}</td><td>Filed: ${new Date(q.timestamp).toLocaleDateString()}</td><td><strong>${q.isResolved ? 'Resolved' : 'Open'}</strong></td></tr>
    `).join('');

    let payrollHtml = filteredPayroll.map(p => `
      <tr><td><strong>${p.employeeName}</strong><br/><small>ID: ${p.userId}</small></td><td>${p.cutOff}</td><td>${p.totalDays} Workdays</td><td>PHP ${p.basicPay.toFixed(2)}</td><td>PHP ${p.netPay.toFixed(2)}</td></tr>
    `).join('');

    let expensesHtml = filteredExpenses.map(e => `
      <tr><td>${new Date(e.dateLogged).toLocaleDateString()}</td><td>${e.description}</td><td style="text-align: right; font-weight: bold;">PHP ${e.amount.toFixed(2)}</td></tr>
    `).join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>Consolidated Periodic Audit Record Archive</title>
          <style>
            @page { size: landscape; margin: 0.5in; }
            body { font-family: 'Segoe UI', Tahoma, Arial, sans-serif; padding: 10px; line-height: 1.4; color: #2c3e50; }
            h2 { color: #0a1d37; margin-bottom: 5px; border-bottom: 3px solid #0a1d37; padding-bottom: 8px; text-transform: uppercase; letter-spacing: 0.5px;}
            h3 { color: #0a1d37; margin: 20px 0 8px 0; font-size: 15px; border-bottom: 2px solid #cbd5e0; padding-bottom: 4px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 12px; }
            th { background: #f7fafc; color: #4a5568; font-weight: 700; text-align: left; padding: 8px; border: 1px solid #cbd5e0; }
            td { padding: 8px; border: 1px solid #cbd5e0; background: #fff; }
            .grid-layout { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
            .full-width { grid-column: span 2; }
          </style>
        </head>
        <body>
          <h2>MEDA Holdings Operational Master Log Audit Summary</h2>
          <div><strong>Report Criteria Scope:</strong> 2026 Calendar Month Code: ${archiveMonth} &mdash; ${isFirstHalf ? 'First Half Division Window (Days 1-15)' : 'Second Half Division Window (Days 16-31)'}</div>
          
          <div class="grid-layout">
            <div class="full-width">
              <h3>1. Comprehensive Processed Payroll Summary Logs</h3>
              <table>
                <thead><tr><th>Employee Entity</th><th>Target Pay Cycle Window</th><th>Total Imputed Time</th><th>Gross Computed Basic</th><th>Net Remittance Payload</th></tr></thead>
                <tbody>${payrollHtml || '<tr><td colSpan="5" style="text-align:center; padding:12px; color:#7f8c8d;">No payroll matrix records compiled inside targeted dates constraint.</td></tr>'}</tbody>
              </table>
            </div>

            <div>
              <h3>2. Filed Leave Request Form Stream</h3>
              <table>
                <thead><tr><th>Employee Name</th><th>Leave Type</th><th>Inclusive Schedule</th><th>Submission Timestamp</th><th>Status Context</th></tr></thead>
                <tbody>${leavesHtml || '<tr><td colSpan="5" style="text-align:center; padding:12px; color:#7f8c8d;">No matching leave application requests recorded.</td></tr>'}</tbody>
              </table>
            </div>

            <div>
              <h3>3. Formal Query Letters & Feedback Inquiries</h3>
              <table>
                <thead><tr><th>Sender Employee</th><th>Subject Matter Subject</th><th>Registration Date</th><th>Current Status</th></tr></thead>
                <tbody>${queriesHtml || '<tr><td colSpan="4" style="text-align:center; padding:12px; color:#7f8c8d;">No formal feedback or queries registered within this timeline grid.</td></tr>'}</tbody>
              </table>
            </div>

            <div class="full-width">
              <h3>4. Item Procurement Logs & Petty Cash Liquidations</h3>
              <table>
                <thead><tr><th>Transaction Date</th><th>Procured Item/Expense Description</th><th style="text-align: right;">Cost Allocation Amount</th></tr></thead>
                <tbody>${expensesHtml || '<tr><td colSpan="3" style="text-align:center; padding:12px; color:#7f8c8d;">No verified petty cash balance liquidations completed within this parameter context.</td></tr>'}</tbody>
              </table>
            </div>
          </div>
          <script>window.print();</script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  if (!user) {
    return (
      <div className="login-page-wrapper" style={{ 
        backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.45), rgba(0, 0, 0, 0.45)), url(${backgroundPhoto})`, 
        backgroundSize: 'cover', 
        backgroundPosition: 'center', 
        height: '100vh', 
        width: '100vw', 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        fontFamily: "'Segoe UI', sans-serif",
        margin: 0,
        padding: 0,
        overflow: 'hidden',
        boxSizing: 'border-box'
      }}>
        <div className="login-glass-card" style={{
          background: 'rgba(255, 255, 255, 0.07)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 255, 255, 0.15)',
          borderRadius: '20px',
          padding: '45px 40px',
          width: '420px',
          boxShadow: '0 25px 50px rgba(0, 0, 0, 0.35)',
          textAlign: 'center',
          color: '#ffffff',
          boxSizing: 'border-box'
        }}>
          <div className="login-header">
            <img src={logo} alt="Company Logo" style={{ height: '110px', objectFit: 'contain', marginBottom: '20px' }} />
            <h2 style={{ fontSize: '28px', fontWeight: '700', margin: '0 0 10px 0', letterSpacing: '0.5px' }}>Welcome Back</h2>
            <p style={{ fontSize: '13px', color: 'rgba(255, 255, 255, 0.75)', lineHeight: '1.4', margin: '0 0 35px 0' }}>
              Please log in using your Employee ID Number to access your portal.
            </p>
          </div>
          <form onSubmit={handleLogin} className="login-form" style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
            <div className="input-group" style={{ display: 'flex', flexDirection: 'column', textAlign: 'left', gap: '8px' }}>
              <label style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px', color: 'rgba(255, 255, 255, 0.65)' }}>Employee ID</label>
              <input 
                type="text" 
                placeholder="e.g., SH26001" 
                value={idNumber} 
                onChange={(e) => setIdNumber(e.target.value)} 
                required 
                style={{
                  padding: '12px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#f3f4f6',
                  color: '#1f2937',
                  fontSize: '15px',
                  fontWeight: '600',
                  outline: 'none',
                  boxSizing: 'border-box',
                  width: '100%',
                  boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.06)'
                }}
              />
            </div>
            <button 
              type="submit" 
              className="login-btn" 
              style={{
                padding: '13px',
                background: '#ffffff',
                color: '#0a1d37',
                border: 'none',
                borderRadius: '8px',
                fontWeight: '700',
                fontSize: '15px',
                cursor: 'pointer',
                marginTop: '10px',
                boxShadow: '0 4px 15px rgba(0, 0, 0, 0.15)',
                boxSizing: 'border-box',
                width: '100%'
              }}
            >
              Sign In
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div style={{ 
      display: 'flex', height: '100vh', width: '100vw', margin: 0, padding: 0, overflow: 'hidden', 
      fontFamily: "'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
      backgroundImage: `linear-gradient(rgba(10, 29, 55, 0.88), rgba(10, 29, 55, 0.88)), url(${dashboardBg})`,
      backgroundSize: 'cover', backgroundPosition: 'center',
      boxSizing: 'border-box'
    }}>
      
      {/* UNIVERSAL PERSISTENT SIDEBAR */}
      <div style={{ width: '250px', background: 'rgba(255, 255, 255, 0.05)', backdropFilter: 'blur(10px)', display: 'flex', flexDirection: 'column', padding: '25px 0', borderRight: '1px solid rgba(255, 255, 255, 0.1)', boxSizing: 'border-box', justifyContent: 'space-between' }}>
        <div>
          {userRolePrimitive === 'HR' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', paddingRight: '15px' }}>
              <button onClick={() => setActiveTab('HOME')} style={{ padding: '16px 24px', width: '100%', border: 'none', background: activeTab === 'HOME' ? '#fcdb03' : 'transparent', fontWeight: 'bold', fontSize: '15px', borderRadius: '0 30px 30px 0', cursor: 'pointer', color: activeTab === 'HOME' ? '#0a1d37' : '#ffffff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', transition: 'all 0.3s ease' }}>
                <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1, textAlign: 'left' }}>HOME</span>
                {hrUnreadQueriesCount > 0 && (
                  <span style={{ background: '#e74c3c', color: 'white', minWidth: '20px', height: '20px', padding: '0 6px', borderRadius: '10px', fontSize: '11px', fontWeight: '800', display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: '10px', boxShadow: '0 2px 5px rgba(0,0,0,0.2)', flexShrink: 0 }}>
                    {hrUnreadQueriesCount}
                  </span>
                )}
              </button>
              
              <button onClick={() => setActiveTab('ANNOUNCEMENT MANAGER')} style={{ padding: '16px 24px', width: '100%', textAlign: 'left', border: 'none', background: activeTab === 'ANNOUNCEMENT MANAGER' ? '#fcdb03' : 'transparent', fontWeight: 'bold', fontSize: '15px', borderRadius: '0 30px 30px 0', cursor: 'pointer', color: activeTab === 'ANNOUNCEMENT MANAGER' ? '#0a1d37' : '#ffffff', transition: 'all 0.3s ease' }}>ANNOUNCEMENTS</button>
              
              <button onClick={() => { setActiveTab('OPERATIONAL MANAGER'); fetchEmployeeProfiles(); }} style={{ padding: '16px 24px', width: '100%', textAlign: 'left', border: 'none', background: activeTab === 'OPERATIONAL MANAGER' ? '#fcdb03' : 'transparent', fontWeight: 'bold', fontSize: '15px', borderRadius: '0 30px 30px 0', cursor: 'pointer', color: activeTab === 'OPERATIONAL MANAGER' ? '#0a1d37' : '#ffffff' }}>OPERATIONAL MANAGER</button>
              <button onClick={() => { setActiveTab('PAYROLL SHEET'); fetchHRSummary(); }} style={{ padding: '16px 24px', width: '100%', textAlign: 'left', border: 'none', background: activeTab === 'PAYROLL SHEET' ? '#fcdb03' : 'transparent', fontWeight: 'bold', fontSize: '15px', borderRadius: '0 30px 30px 0', cursor: 'pointer', color: activeTab === 'PAYROLL SHEET' ? '#0a1d37' : '#ffffff' }}>PAYROLL SHEET</button>
              
              <button onClick={() => { setActiveTab('LEAVE APPLICATION'); fetchHRLeaves(); }} style={{ padding: '16px 24px', width: '100%', border: 'none', background: activeTab === 'LEAVE APPLICATION' ? '#fcdb03' : 'transparent', fontWeight: 'bold', fontSize: '15px', borderRadius: '0 30px 30px 0', cursor: 'pointer', color: activeTab === 'LEAVE APPLICATION' ? '#0a1d37' : '#ffffff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', transition: 'all 0.3s ease' }}>
                <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1, textAlign: 'left' }}>LEAVE APPLICATION</span>
                {hrPendingLeavesCount > 0 && (
                  <span style={{ background: '#e74c3c', color: 'white', minWidth: '20px', height: '20px', padding: '0 6px', borderRadius: '10px', fontSize: '11px', fontWeight: '800', display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: '10px', boxShadow: '0 2px 5px rgba(0,0,0,0.2)', flexShrink: 0 }}>
                    {hrPendingLeavesCount}
                  </span>
                )}
              </button>
              
              <button onClick={() => { setActiveTab('PETTY CASH'); fetchLiquidationStatus(); }} style={{ padding: '16px 24px', width: '100%', textAlign: 'left', border: 'none', background: activeTab === 'PETTY CASH' ? '#fcdb03' : 'transparent', fontWeight: 'bold', fontSize: '15px', borderRadius: '0 30px 30px 0', cursor: 'pointer', color: activeTab === 'PETTY CASH' ? '#0a1d37' : '#ffffff' }}>PETTY CASH</button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', paddingRight: '15px' }}>
              <button onClick={() => setActiveTab('HOME')} style={{ padding: '16px 24px', width: '100%', textAlign: 'left', border: 'none', background: activeTab === 'HOME' ? '#fcdb03' : 'transparent', fontWeight: 'bold', fontSize: '15px', borderRadius: '0 30px 30px 0', cursor: 'pointer', color: activeTab === 'HOME' ? '#0a1d37' : '#ffffff' }}>HOME</button>
              <button onClick={() => setActiveTab('SUBMIT QUERY')} style={{ padding: '16px 24px', width: '100%', textAlign: 'left', border: 'none', background: activeTab === 'SUBMIT QUERY' ? '#fcdb03' : 'transparent', fontWeight: 'bold', fontSize: '15px', borderRadius: '0 30px 30px 0', cursor: 'pointer', color: activeTab === 'SUBMIT QUERY' ? '#0a1d37' : '#ffffff' }}>SUBMIT QUERY</button>
              <button onClick={() => setActiveTab('LEAVE REQUEST')} style={{ padding: '16px 24px', width: '100%', textAlign: 'left', border: 'none', background: activeTab === 'LEAVE REQUEST' ? '#fcdb03' : 'transparent', fontWeight: 'bold', fontSize: '15px', borderRadius: '0 30px 30px 0', cursor: 'pointer', color: activeTab === 'LEAVE REQUEST' ? '#0a1d37' : '#ffffff' }}>LEAVE REQUEST</button>
            </div>
          )}
        </div>
        <button onClick={() => setUser(null)} style={{ margin: '0 25px', padding: '14px', background: 'rgba(231, 76, 60, 0.2)', color: '#ff7675', border: '1px solid rgba(231, 76, 60, 0.4)', borderRadius: '8px', textAlign: 'center', fontWeight: 'bold', cursor: 'pointer', fontSize: '14px' }}>LOGOUT</button>
      </div>

      {/* RIGHT MAIN VIEW FRAME */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', boxSizing: 'border-box' }}>
        
        {/* TOP STATUS BAR */}
        <div style={{ height: '85px', background: 'rgba(255, 255, 255, 0.96)', display: 'flex', justifySelf: 'stretch', justifyContent: 'space-between', alignItems: 'center', padding: '0 40px', boxShadow: '0 2px 15px rgba(0,0,0,0.1)', zIndex: 10, boxSizing: 'border-box' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <img src={logo} alt="Corporate Logo" style={{ height: '130px', width: '130px', objectFit: 'contain' }} />
            <span style={{ background: '#fcdb03', color: '#0a1d37', padding: '3px 8px', fontWeight: 'black', borderRadius: '4px', fontSize: '11px', letterSpacing: '0.5px' }}>{userRolePrimitive} PANEL</span>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '26px', fontWeight: '700', fontFamily: 'monospace', color: '#0a1d37' }}>
              {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>
            <div style={{ fontSize: '11px', fontWeight: '700', color: '#7f8c8d', marginTop: '1px' }}>
              {currentTime.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).toUpperCase()}
            </div>
          </div>
        </div>

        {/* WORKSPACE CONTROLLER FRAME */}
        <div style={{ flex: 1, padding: '40px', overflowY: 'auto', boxSizing: 'border-box' }}>
          
          {/* SYSTEM NOTIFICATION BANNERS FOR EMPLOYEES */}
          {userRolePrimitive === 'Employee' && (activeEmployeeLeaveAlerts.length > 0 || activeEmployeeQueryAlerts.length > 0) && (
            <div style={{ maxWidth: '1100px', margin: '0 auto 25px auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {activeEmployeeLeaveAlerts.map(alertItem => (
                <div key={`l-alert-${alertItem.id}`} style={{ background: 'rgba(255, 255, 255, 0.95)', borderLeft: '6px solid #e67e22', padding: '16px 24px', borderRadius: '12px', color: '#2c3e50', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 10px 25px rgba(0,0,0,0.15)', boxSizing: 'border-box' }}>
                  <div style={{ fontSize: '14px', lineHeight: '1.5' }}>
                    <span style={{ background: '#e67e22', color: 'white', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold', marginRight: '10px', letterSpacing: '0.5px' }}>LEAVE UPDATE</span>
                    Your application request for <strong style={{ color: '#0a1d37' }}>{alertItem.leaveType}</strong> starting on <span style={{ fontFamily: 'monospace', fontWeight: '600' }}>{alertItem.startDate}</span> has been processed as <span style={{ color: alertItem.status === 'Approved' ? '#2ecc71' : '#e74c3c', fontWeight: 'bold' }}>{alertItem.status.toUpperCase()}</span>.
                  </div>
                  <button onClick={() => acknowledgeLeaveNotification(alertItem.id)} style={{ background: '#f5f7fb', color: '#7f8c8d', border: '1px solid #ced4da', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold', marginLeft: '20px' }}>Dismiss</button>
                </div>
              ))}
              {activeEmployeeQueryAlerts.map(qAlert => (
                <div key={`q-alert-${qAlert.id}`} style={{ background: 'rgba(255, 255, 255, 0.95)', borderLeft: '6px solid #9b59b6', padding: '16px 24px', borderRadius: '12px', color: '#2c3e50', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 10px 25px rgba(0,0,0,0.15)', boxSizing: 'border-box' }}>
                  <div style={{ fontSize: '14px', lineHeight: '1.5' }}>
                    <span style={{ background: '#9b59b6', color: 'white', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold', marginRight: '10px', letterSpacing: '0.5px' }}>QUERY RESOLVED</span>
                    The official query submission titled <strong style={{ color: '#0a1d37' }}>"{qAlert.subject}"</strong> has been addressed and marked as <span style={{ color: '#2ecc71', fontWeight: 'bold' }}>RESOLVED</span> by HR.
                  </div>
                  <button onClick={() => acknowledgeQueryNotification(qAlert.id)} style={{ background: '#f5f7fb', color: '#7f8c8d', border: '1px solid #ced4da', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold', marginLeft: '20px' }}>Acknowledge</button>
                </div>
              ))}
            </div>
          )}

          {/* ========================== EMPLOYEE VIEW PANELS ======================== */}
          {userRolePrimitive === 'Employee' && activeTab === 'HOME' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '1100px', margin: '0 auto', boxSizing: 'border-box' }}>
              <div style={{ color: '#fff', fontSize: '32px', fontWeight: '400' }}>
                Welcome, <span style={{color: '#fcdb03', fontWeight: '800'}}>{user.name}</span>
              </div>
              <div style={{ borderBottom: '2px solid rgba(255, 255, 255, 0.2)', width: '100%', margin: '5px 0 15px 0' }}></div>
              <h3 style={{ color: '#fff', fontSize: '20px', margin: '0 0 5px 0', letterSpacing: '0.5px', fontWeight: '600' }}>Corporate Announcements Board</h3>
              {announcementsList.length === 0 ? (
                <div style={{ background: 'rgba(255,255,255,0.05)', padding: '20px', borderRadius: '12px', color: '#cbd5e0', textAlign: 'center', border: '1px dashed rgba(255,255,255,0.15)' }}>
                  No active broadcasts listed on the timeline grid.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  {[...announcementsList].sort((a, b) => b.id - a.id).map(ann => (
                    <div key={`ann-${ann.id}`} style={{ background: 'linear-gradient(135deg, #fff2a3, #fcdb03)', padding: '25px', borderRadius: '16px', color: '#0a1d37', boxShadow: '0 8px 20px rgba(0,0,0,0.12)', borderLeft: '8px solid #0a1d37', boxSizing: 'border-box' }}>
                      <span style={{ background: '#0a1d37', color: '#fcdb03', padding: '3px 8px', borderRadius: '4px', fontSize: '10px', fontWeight: '900', letterSpacing: '0.5px' }}>OFFICIAL BROADCAST</span>
                      <h4 style={{ margin: '10px 0 6px 0', fontSize: '19px', fontWeight: '800' }}>{ann.title}</h4>
                      <p style={{ margin: 0, fontSize: '15px', lineHeight: '1.5', fontWeight: '500' }}>{ann.message}</p>
                      <div style={{ marginTop: '12px', fontSize: '11px', fontWeight: '700', opacity: 0.6 }}>Date Posted: {new Date(ann.datePosted).toLocaleDateString()}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {userRolePrimitive === 'Employee' && activeTab === 'SUBMIT QUERY' && (
            <div style={{ maxWidth: '1100px', margin: '0 auto', boxSizing: 'border-box' }}>
              <div style={{ background: '#fff', padding: '30px', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', boxSizing: 'border-box' }}>
                <h3 style={{ marginTop: 0, borderBottom: '2px solid #f5f7fb', paddingBottom: '12px', color: '#0a1d37', fontWeight: '700' }}>Submit Formal Query Letter to HR</h3>
                <form onSubmit={handleQuerySubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px', marginTop: '15px' }}>
                  <input type="text" placeholder="Subject Heading (e.g., Discrepancy Correction)" value={querySubject} onChange={(e) => setQuerySubject(e.target.value)} style={{ padding: '12px', borderRadius: '6px', border: '1px solid #ced4da', boxSizing: 'border-box' }} required />
                  <textarea placeholder="Type your official letter here. HR will respond through the portal console asynchronously..." value={queryMessage} onChange={(e) => setQueryMessage(e.target.value)} style={{ padding: '12px', height: '150px', borderRadius: '6px', border: '1px solid #ced4da', boxSizing: 'border-box' }} required></textarea>
                  <button type="submit" style={{ padding: '12px', background: '#9b59b6', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', fontSize: '15px', cursor: 'pointer' }}>Dispatch Official Letter to Admin</button>
                </form>
              </div>
            </div>
          )}

          {userRolePrimitive === 'Employee' && activeTab === 'LEAVE REQUEST' && (
            <div style={{ maxWidth: '1100px', margin: '0 auto', boxSizing: 'border-box' }}>
              <div style={{ background: '#fff', padding: '30px', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', boxSizing: 'border-box' }}>
                <h3 style={{ marginTop: 0, borderBottom: '2px solid #f5f7fb', paddingBottom: '12px', color: '#0a1d37' }}>File a Leave Request</h3>
                <form onSubmit={handleLeaveSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginTop: '15px' }}>
                  <div><label style={{ fontSize: '13px', fontWeight: '600', color: '#7f8c8d' }}>Leave Category Type</label><select value={leaveType} onChange={(e) => setLeaveType(e.target.value)} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ced4da', width: '100%', boxSizing: 'border-box' }}><option value="Vacation Leave">Vacation Leave</option><option value="Sick Leave">Sick Leave</option></select></div>
                  <div><label style={{ fontSize: '13px', fontWeight: '600', color: '#7f8c8d' }}>Start Date</label><input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ced4da', width: '100%', boxSizing: 'border-box' }} required /></div>
                  <div><label style={{ fontSize: '13px', fontWeight: '600', color: '#7f8c8d' }}>End Date</label><input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={{ padding: '10px', borderRadius: '6px', border: '1px solid #ced4da', width: '100%', boxSizing: 'border-box' }} required /></div>
                  <div style={{ gridColumn: 'span 2' }}><label style={{ fontSize: '13px', fontWeight: '600', color: '#7f8c8d' }}>Reason / Formal Explanations</label><textarea placeholder="State reason details..." value={reason} onChange={(e) => setReason(e.target.value)} style={{ padding: '10px', width: '100%', height: '80px', borderRadius: '6px', border: '1px solid #ced4da', boxSizing: 'border-box' }} required></textarea></div>
                  <button type="submit" style={{ gridColumn: 'span 2', padding: '12px', background: '#3498db', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold' }}>Submit Leave Application</button>
                </form>
              </div>
            </div>
          )}

          {/* =============================== HR PANELS ============================ */}
          {userRolePrimitive === 'HR' && activeTab === 'HOME' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '25px', boxSizing: 'border-box' }}>
              <div style={{ background: 'rgba(255,255,255,0.1)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.15)', padding: '25px 30px', borderRadius: '16px', color: '#fff', boxSizing: 'border-box' }}>
                <h1 style={{ margin: 0, fontSize: '36px', fontWeight: '400' }}>WELCOME, <span style={{color: '#fcdb03', fontWeight: '800'}}>{user.name.toUpperCase()}</span></h1>
                <p style={{ color: '#bdc3c7', margin: '4px 0 0 0', fontSize: '14px' }}>System Portal Level: Corporate Administrator Context</p>
              </div>
              
              <div style={{ background: 'rgba(255, 255, 255, 0.95)', padding: '25px 30px', borderRadius: '16px', boxShadow: '0 4px 15px rgba(0,0,0,0.1)', boxSizing: 'border-box' }}>
                <h3 style={{ margin: '0 0 15px 0', color: '#0a1d37', fontWeight: '700' }}>Half-Month Operational Master Audit Logger (Record Keeping)</h3>
                <div style={{ display: 'flex', gap: '15px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: '600', color: '#555', display: 'block' }}>Select Target Month</label>
                    <select value={archiveMonth} onChange={(e) => setArchiveMonth(e.target.value)} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #ccc' }}>
                      <option value="01">January</option><option value="02">February</option><option value="03">March</option><option value="04">April</option>
                      <option value="05">May</option><option value="06">June</option><option value="07">July</option><option value="08">August</option>
                      <option value="09">September</option><option value="10">October</option><option value="11">November</option><option value="12">December</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '12px', fontWeight: '600', color: '#555', display: 'block' }}>Select Target Half Window</label>
                    <select value={archiveHalf} onChange={(e) => setArchiveHalf(e.target.value)} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #ccc' }}>
                      <option value="1">First Half Period (Days 1 to 15)</option>
                      <option value="2">Second Half Period (Days 16 to 31)</option>
                    </select>
                  </div>
                  <button onClick={printHalfMonthArchiveReport} style={{ padding: '10px 20px', marginTop: '16px', background: '#e67e22', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>
                    Print Complete Half-Month Master Logs
                  </button>
                </div>
              </div>

              <div style={{ background: 'rgba(255, 255, 255, 0.94)', padding: '35px 40px', borderRadius: '16px', minHeight: '200px', display: 'flex', flexDirection: 'column', gap: '20px', boxShadow: '0 10px 30px rgba(0,0,0,0.15)', boxSizing: 'border-box' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #e9ecef', paddingBottom: '12px' }}>
                  <h3 style={{ margin: 0, color: '#0a1d37', fontWeight: '700', fontSize: '19px' }}>Incoming Employee Letters & Queries</h3>
                  {hrUnreadQueriesCount > 0 && <span style={{ background: '#e74c3c', color: 'white', padding: '4px 12px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold' }}>{hrUnreadQueriesCount} ACTIONS PENDING</span>}
                </div>
                {hrQueries.length === 0 ? (
                  <p style={{ color: '#7f8c8d', textAlign: 'center', marginTop: '30px', fontWeight: '500' }}>No pending employee operations requests received.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {[...hrQueries].sort((a, b) => b.id - a.id).map((q) => (
                      <div key={q.id} style={{ background: '#fff', padding: '24px', borderRadius: '12px', borderLeft: q.isResolved ? '6px solid #2ecc71' : !q.isRead ? '6px solid #e74c3c' : '6px solid #3498db', boxSizing: 'border-box' }}>
                        <div style={{ display: 'flex', justifySelf: 'stretch', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <span style={{ fontSize: '17px', fontWeight: '700' }}>{q.subject}</span>
                            <div style={{ fontSize: '12px', color: '#7f8c8d' }}>From: {q.employeeName}</div>
                          </div>
                          <div style={{ display: 'flex', gap: '10px' }}>
                            {!q.isRead && <button onClick={() => markQueryAsRead(q.id)} style={{ padding: '6px 12px', background: '#3498db', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Mark Read</button>}
                            {!q.isResolved && <button onClick={() => resolveQuery(q.id)} style={{ padding: '6px 12px', background: '#2ecc71', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Resolve Case</button>}
                          </div>
                        </div>
                        <p style={{ background: '#f8f9fa', padding: '12px', borderRadius: '6px', marginTop: '10px', fontSize: '14px' }}>{q.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* HR ANNOUNCEMENT MANAGER VIEW */}
          {userRolePrimitive === 'HR' && activeTab === 'ANNOUNCEMENT MANAGER' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '25px', maxWidth: '1100px', margin: '0 auto', boxSizing: 'border-box' }}>
              <div style={{ background: 'rgba(255, 255, 255, 0.95)', padding: '30px', borderRadius: '16px', boxShadow: '0 4px 15px rgba(0,0,0,0.1)', boxSizing: 'border-box' }}>
                <h3 style={{ margin: '0 0 15px 0', color: '#0a1d37', fontWeight: '700', borderBottom: '2px solid #f5f7fb', paddingBottom: '10px' }}>Broadcast Corporate Announcement to Employee Board</h3>
                <form onSubmit={handlePostAnnouncement} style={{ display: 'flex', flexDirection: 'column', gap: '15px', marginTop: '15px' }}>
                  <input type="text" placeholder="Announcement Title / Heading" value={announceTitle} onChange={(e) => setAnnounceTitle(e.target.value)} style={{ padding: '12px', borderRadius: '6px', border: '1px solid #ced4da', boxSizing: 'border-box' }} required />
                  <textarea placeholder="Type announcement broadcast text context detailed information here..." value={announceMsg} onChange={(e) => setAnnounceMsg(e.target.value)} style={{ padding: '12px', height: '120px', borderRadius: '6px', border: '1px solid #ced4da', boxSizing: 'border-box' }} required></textarea>
                  <button type="submit" style={{ padding: '12px', background: '#fcdb03', color: '#0a1d37', border: 'none', borderRadius: '6px', fontWeight: '800', cursor: 'pointer', fontSize: '15px' }}>Publish Board Broadcast Announcement</button>
                </form>
              </div>

              <div style={{ background: 'rgba(255, 255, 255, 0.95)', padding: '30px', borderRadius: '16px', boxShadow: '0 4px 15px rgba(0,0,0,0.1)', boxSizing: 'border-box' }}>
                <h3 style={{ margin: '0 0 15px 0', color: '#0a1d37', fontWeight: '700' }}>Active Published Announcements Feed</h3>
                {announcementsList.length === 0 ? (
                  <p style={{ color: '#7f8c8d', fontSize: '14px' }}>No active broadcasts posted yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '15px' }}>
                    {[...announcementsList].sort((a, b) => b.id - a.id).map(ann => (
                      <div key={ann.id} style={{ background: '#f8f9fa', padding: '15px 20px', borderRadius: '8px', borderLeft: '4px solid #fcdb03', boxSizing: 'border-box' }}>
                        <div style={{ display: 'flex', justifySelf: 'stretch', justifyContent: 'space-between', fontWeight: 'bold', color: '#0a1d37', fontSize: '15px' }}>
                          <span>{ann.title}</span>
                          <span style={{ fontSize: '11px', color: '#7f8c8d' }}>{new Date(ann.datePosted).toLocaleDateString()}</span>
                        </div>
                        <p style={{ margin: '6px 0 0 0', fontSize: '13px', color: '#4a5568', lineHeight: '1.4' }}>{ann.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {userRolePrimitive === 'HR' && activeTab === 'OPERATIONAL MANAGER' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '25px', boxSizing: 'border-box' }}>
              <div style={{ background: '#ffffff', padding: '30px', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', boxSizing: 'border-box' }}>
                <h3 style={{ marginTop: 0, borderBottom: '2px solid #f5f7fb', paddingBottom: '12px', color: '#0a1d37', fontWeight: '700' }}>Injected Period Duty Attendance Logger</h3>
                <form onSubmit={handleTimeSubmitByHR} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '20px', marginTop: '15px' }}>
                  <div>
                    <label style={{ fontSize: '13px', fontWeight: '600', color: '#7f8c8d' }}>Target Employee Profile</label>
                    <select value={selectedLogEmpId} onChange={(e) => setSelectedLogEmpId(e.target.value)} style={{ padding: '10px', width: '100%', borderRadius: '6px', border: '1px solid #ced4da', background: '#fff', boxSizing: 'border-box' }}>
                      {employeeProfiles.map(emp => (
                        <option key={emp.id} value={emp.id}>{emp.name} (ID: {emp.id})</option>
                      ))}
                    </select>
                  </div>
                  <div><label style={{ fontSize: '13px', fontWeight: '600', color: '#7f8c8d' }}>Payroll Cut-off Period</label><input type="text" value={cutOff} onChange={(e) => setCutOff(e.target.value)} style={{ padding: '10px', width: '100%', borderRadius: '6px', border: '1px solid #ced4da', boxSizing: 'border-box' }} /></div>
                  <div><label style={{ fontSize: '13px', fontWeight: '600', color: '#7f8c8d' }}>Regular Days Worked</label><input type="number" value={regularDays} onChange={(e) => setRegularDays(e.target.value)} style={{ padding: '10px', width: '100%', borderRadius: '6px', border: '1px solid #ced4da', boxSizing: 'border-box' }} required /></div>
                  <div><label style={{ fontSize: '13px', fontWeight: '600', color: '#7f8c8d' }}>Weekends Present</label><input type="number" value={weekends} onChange={(e) => setWeekends(e.target.value)} style={{ padding: '10px', width: '100%', borderRadius: '6px', border: '1px solid #ced4da', boxSizing: 'border-box' }} required /></div>
                  <div><label style={{ fontSize: '13px', fontWeight: '600', color: '#7f8c8d' }}>Holidays</label><input type="number" value={holidays} onChange={(e) => setHolidays(e.target.value)} style={{ padding: '10px', width: '100%', borderRadius: '6px', border: '1px solid #ced4da', boxSizing: 'border-box' }} /></div>
                  <div><label style={{ fontSize: '13px', fontWeight: '600', color: '#7f8c8d' }}>Overtime Count</label><input type="number" value={overtime} onChange={(e) => setOvertime(e.target.value)} style={{ padding: '10px', width: '100%', borderRadius: '6px', border: '1px solid #ced4da', boxSizing: 'border-box' }} /></div>
                  <button type="submit" style={{ gridColumn: 'span 3', padding: '12px', background: '#2ecc71', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer' }}>Calculate & Inject Employee Workday Set</button>
                </form>
              </div>

              <div style={{ background: 'rgba(255, 255, 255, 0.15)', backdropFilter: 'blur(10px)', border: '1px solid rgba(255,255,255,0.15)', padding: '25px', borderRadius: '16px', color: '#fff', boxSizing: 'border-box' }}>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '13px', color: '#fcdb03', fontWeight: '700' }}>GLOBAL OPERATIONAL PARAMETER CONTROL</h4>
                <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                  <span>Standard Days of Operation Per Month:</span>
                  <input type="number" value={operationalDays} onChange={(e) => setOperationalDays(e.target.value)} style={{ padding: '8px', width: '65px', borderRadius: '6px', textAlign: 'center', fontWeight: 'bold', boxSizing: 'border-box' }} />
                  <button onClick={updateOperationalDaysSetting} style={{ padding: '9px 18px', background: '#e67e22', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold' }}>Apply Days Context</button>
                </div>
              </div>

              <div style={{ background: 'rgba(255, 255, 255, 0.96)', padding: '35px 40px', borderRadius: '16px', boxShadow: '0 10px 30px rgba(0,0,0,0.15)', boxSizing: 'border-box' }}>
                <h3 style={{ margin: '0 0 20px 0', color: '#0a1d37', borderBottom: '2px solid #e9ecef', paddingBottom: '15px' }}>Employee Compensation & Benefit Deductions Manager</h3>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ background: '#f8f9fa', borderBottom: '2px solid #edf2f7' }}>
                        <th style={{ padding: '14px' }}>Employee</th><th style={{ padding: '14px' }}>Base Salary</th><th style={{ padding: '14px' }}>SSS</th><th style={{ padding: '14px' }}>PHIC</th><th style={{ padding: '14px' }}>HDMF</th><th style={{ padding: '14px' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {employeeProfiles.map((emp) => (
                        <tr key={emp.id} style={{ borderBottom: '1px solid #edf2f7' }}>
                          <td style={{ padding: '14px' }}><strong>{emp.name}</strong><br/><small>ID: {emp.id}</small></td>
                          {selectedEmpId === emp.id ? (
                            <>
                              <td style={{ padding: '14px' }}><input type="number" value={editSalary} onChange={(e) => setEditSalary(e.target.value)} style={{ width: '100px', padding: '6px', boxSizing: 'border-box' }} /></td>
                              <td style={{ padding: '14px' }}><input type="number" value={editSss} onChange={(e) => setEditSss(e.target.value)} style={{ width: '80px', padding: '6px', boxSizing: 'border-box' }} /></td>
                              <td style={{ padding: '14px' }}><input type="number" value={editPhic} onChange={(e) => setEditPhic(e.target.value)} style={{ width: '80px', padding: '6px', boxSizing: 'border-box' }} /></td>
                              <td style={{ padding: '14px' }}><input type="number" value={editHdmf} onChange={(e) => setEditHdmf(e.target.value)} style={{ width: '80px', padding: '6px', boxSizing: 'border-box' }} /></td>
                              <td style={{ padding: '14px' }}>
                                <button onClick={handleUpdateCompensationSubmit} style={{ background: '#2ecc71', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '4px', marginRight: '6px' }}>Save</button>
                                <button onClick={() => setSelectedEmpId('')} style={{ background: '#a0aec0', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '4px' }}>Cancel</button>
                              </td>
                            </>
                          ) : (
                            <>
                              <td style={{ padding: '14px' }}>PHP {emp.baseSalary.toLocaleString()}</td>
                              <td style={{ padding: '14px' }}>PHP {emp.sss}</td>
                              <td style={{ padding: '14px' }}>PHP {emp.phic}</td>
                              <td style={{ padding: '14px' }}>PHP {emp.hdmf}</td>
                              <td style={{ padding: '14px' }}><button onClick={() => selectEmployeeForEdit(emp)} style={{ background: '#3498db', color: '#fff', border: 'none', padding: '7px 14px', borderRadius: '6px' }}>Modify Matrix</button></td>
                            </>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {userRolePrimitive === 'HR' && activeTab === 'PAYROLL SHEET' && (
            <div style={{ background: 'rgba(255, 255, 255, 0.96)', padding: '35px 40px', borderRadius: '16px', boxShadow: '0 10px 30px rgba(0,0,0,0.15)', boxSizing: 'border-box' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #e9ecef', paddingBottom: '15px', flexWrap: 'wrap', gap: '10px' }}>
                <h3 style={{ margin: 0, color: '#0a1d37', fontSize: '22px', fontWeight: '700' }}>Live Automated Payroll Sheet</h3>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button onClick={printAllPayrollsSideBySide} style={{ padding: '8px 16px', background: '#9b59b6', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: '600', fontSize: '13px' }}>
                    Print Grid Pay slips (Side-by-Side As per Image Sample)
                  </button>
                  <button onClick={handleRefreshSummaryWithConfirmation} style={{ padding: '8px 16px', background: '#0a1d37', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: '600', fontSize: '13px' }}>
                    Refresh Summary Sheet
                  </button>
                </div>
              </div>
              <div style={{ overflowX: 'auto', marginTop: '15px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ background: '#f8f9fa', borderBottom: '2px solid #edf2f7' }}>
                      <th style={{ padding: '14px' }}>Employee</th><th style={{ padding: '14px' }}>Period</th><th style={{ padding: '14px' }}>Days Logged</th><th style={{ padding: '14px' }}>Computed Basic</th><th style={{ padding: '14px' }}>Deductions</th><th style={{ padding: '14px' }}>Net Pay</th><th style={{ padding: '14px' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summarySheet.map((log, index) => (
                      <tr key={index} style={{ borderBottom: '1px solid #edf2f7' }}>
                        <td style={{ padding: '14px' }}><strong>{log.employeeName}</strong><br/><small>{log.position}</small></td>
                        <td style={{ padding: '14px' }}>{log.cutOff}</td>
                        <td style={{ padding: '14px' }}>{log.totalDays} Days</td>
                        <td style={{ padding: '14px' }}>PHP {log.basicPay.toFixed(2)}</td>
                        <td style={{ padding: '14px', color: '#e74c3c' }}>PHP {log.totalDeductions.toFixed(2)}</td>
                        <td style={{ padding: '14px', fontWeight: '700', color: '#27ae60' }}>PHP {log.netPay.toFixed(2)}</td>
                        <td style={{ padding: '14px' }}><button onClick={() => printPayslip(log)} style={{ padding: '7px 14px', background: '#2ecc71', color: 'white', border: 'none', borderRadius: '6px' }}>Print Payslip</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {userRolePrimitive === 'HR' && activeTab === 'LEAVE APPLICATION' && (
            <div style={{ background: 'rgba(255, 255, 255, 0.96)', padding: '35px 40px', borderRadius: '16px', boxShadow: '0 10px 30px rgba(0,0,0,0.15)', boxSizing: 'border-box' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #e9ecef', paddingBottom: '15px', marginBottom: '15px' }}>
                <h3 style={{ margin: 0, color: '#0a1d37', fontWeight: '700' }}>Live Leave Application Stream</h3>
                <button onClick={handleRefreshLeavesWithAlert} style={{ padding: '6px 14px', background: '#0a1d37', color: 'white', border: 'none', borderRadius: '6px', fontSize: '13px', cursor: 'pointer' }}>
                  Refresh Applications Stream
                </button>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                  <thead>
                    <tr style={{ background: '#f8f9fa', borderBottom: '2px solid #edf2f7' }}>
                      <th style={{ padding: '14px' }}>Employee</th><th style={{ padding: '14px' }}>Category</th><th style={{ padding: '14px' }}>Schedule Period</th><th style={{ padding: '14px' }}>Date Submitted</th><th style={{ padding: '14px' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hrLeaveRequests.map((req) => (
                      <tr key={req.id} style={{ borderBottom: '1px solid #edf2f7' }}>
                        <td style={{ padding: '14px', fontWeight: '600' }}>{req.employeeName}</td>
                        <td style={{ padding: '14px' }}>{req.leaveType}</td>
                        <td style={{ padding: '14px' }}>{req.startDate} to {req.endDate}</td>
                        <td style={{ padding: '14px', color: '#7f8c8d', fontSize: '13px' }}>
                          {req.dateSubmitted ? new Date(req.dateSubmitted).toLocaleDateString() : 'Prior Context'}
                        </td>
                        <td style={{ padding: '14px' }}>
                          {req.status === 'Pending' ? (
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <button onClick={() => updateLeaveStatus(req.id, 'Approved')} style={{ background: '#2ecc71', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer' }}>Approve</button>
                              <button onClick={() => updateLeaveStatus(req.id, 'Rejected')} style={{ background: '#e74c3c', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer' }}>Reject</button>
                            </div>
                          ) : (
                            <span style={{ fontWeight: '700', color: req.status === 'Approved' ? '#2ecc71' : '#e74c3c' }}>{req.status}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {userRolePrimitive === 'HR' && activeTab === 'PETTY CASH' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '25px', boxSizing: 'border-box' }}>
              <div style={{ background: 'rgba(255, 255, 255, 0.96)', padding: '35px 40px', borderRadius: '16px', boxShadow: '0 10px 30px rgba(0,0,0,0.15)', boxSizing: 'border-box' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #e9ecef', paddingBottom: '15px', marginBottom: '15px' }}>
                  <h3 style={{ margin: 0, color: '#0a1d37', fontWeight: '700' }}>Petty Cash Balance & Procurement Tracker</h3>
                  <button onClick={fetchLiquidationStatus} style={{ padding: '6px 14px', background: '#0a1d37', color: 'white', border: 'none', borderRadius: '6px', fontSize: '13px' }}>Refresh Cash View</button>
                </div>
                
                <div style={{ marginBottom: '25px', padding: '15px', background: '#f8f9fa', borderRadius: '8px', border: '1px solid #e2e8f0', boxSizing: 'border-box' }}>
                  {isEditingFund ? (
                    <form onSubmit={handleUpdateFundSubmit} style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                      <div>
                        <label style={{ fontSize: '13px', fontWeight: '600', color: '#4a5568' }}>Set Total Float Capital (PHP)</label>
                        <input type="number" value={newFundAmount} onChange={(e) => setNewFundAmount(e.target.value)} required style={{ padding: '8px', borderRadius: '6px', border: '1px solid #cbd5e0', marginTop: '4px', display: 'block', boxSizing: 'border-box' }} />
                      </div>
                      <div style={{ marginTop: '20px' }}>
                        <button type="submit" style={{ padding: '8px 16px', background: '#2ecc71', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold' }}>Save Capital</button>
                        <button type="button" onClick={() => setIsEditingFund(false)} style={{ padding: '8px 16px', background: '#a0aec0', color: 'white', border: 'none', borderRadius: '6px' }}>Cancel</button>
                      </div>
                    </form>
                  ) : (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <span style={{ fontSize: '14px', color: '#7f8c8d' }}>Current Established Fund Allocation:</span>
                        <strong style={{ fontSize: '16px', color: '#0a1d37', marginLeft: '8px' }}>PHP {liqData.cashOnHand.toLocaleString()}</strong>
                      </div>
                      <button onClick={() => setIsEditingFund(true)} style={{ padding: '6px 14px', background: '#3498db', color: 'white', border: 'none', borderRadius: '6px', fontSize: '13px' }}>Modify Fund Allocation</button>
                    </div>
                  )}
                </div>

                <form onSubmit={handleExpenseSubmit} style={{ display: 'flex', gap: '20px', alignItems: 'end', marginTop: '10px' }}>
                  <div style={{ flex: 2 }}><label style={{ fontSize: '13px', fontWeight: '600', color: '#7f8c8d' }}>Expense Item</label><input type="text" value={expenseDesc} onChange={(e) => setExpenseDesc(e.target.value)} required style={{ padding: '10px', width: '100%', borderRadius: '6px', border: '1px solid #ced4da', boxSizing: 'border-box', marginTop: '5px' }} /></div>
                  <div style={{ flex: 1 }}><label style={{ fontSize: '13px', fontWeight: '600', color: '#7f8c8d' }}>Amount (PHP)</label><input type="number" value={expenseAmt} onChange={(e) => setExpenseAmt(e.target.value)} required style={{ padding: '10px', width: '100%', borderRadius: '6px', border: '1px solid #ced4da', boxSizing: 'border-box', marginTop: '5px' }} /></div>
                  <button type="submit" style={{ padding: '11px 24px', background: '#e67e22', color: 'white', border: 'none', borderRadius: '6px', fontWeight: 'bold', height: '41px' }}>Log Expense</button>
                </form>
              </div>

              <div style={{ background: 'rgba(255, 255, 255, 0.96)', padding: '30px 40px', borderRadius: '16px', boxShadow: '0 10px 30px rgba(0,0,0,0.15)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', boxSizing: 'border-box' }}>
                <div style={{ background: '#f8f9fa', padding: '20px', borderRadius: '12px', borderLeft: '5px solid #2ecc71', boxSizing: 'border-box' }}>
                  <span style={{ fontSize: '13px', fontWeight: '700', color: '#7f8c8d' }}>Total Expenses</span>
                  <div style={{ fontSize: '24px', fontWeight: '700', color: '#2c3e50', marginTop: '5px' }}>PHP {liqData.totalExpenses.toFixed(2)}</div>
                </div>
                <div style={{ background: '#f8f9fa', padding: '20px', borderRadius: '12px', borderLeft: '5px solid #3498db', boxSizing: 'border-box' }}>
                  <span style={{ fontSize: '13px', fontWeight: '700', color: '#7f8c8d' }}>Remaining Cash on Hand</span>
                  <div style={{ fontSize: '24px', fontWeight: '700', color: '#0a1d37', marginTop: '5px' }}>PHP {liqData.remainingCash.toFixed(2)}</div>
                </div>
              </div>

              <div style={{ background: 'rgba(255, 255, 255, 0.96)', padding: '35px 40px', borderRadius: '16px', boxShadow: '0 10px 30px rgba(0,0,0,0.15)', boxSizing: 'border-box' }}>
                <h4 style={{ margin: '0 0 15px 0', color: '#0a1d37', fontWeight: '700', fontSize: '16px' }}>Item Procurement Log History</h4>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ background: '#f8f9fa', borderBottom: '2px solid #edf2f7' }}>
                        <th style={{ padding: '12px' }}>Date Logged</th><th style={{ padding: '12px' }}>Item Description</th><th style={{ padding: '12px', textAlign: 'right' }}>Cost Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {liqData.expenses.length === 0 ? (
                        <tr><td colSpan="3" style={{ padding: '20px', textAlign: 'center', color: '#7f8c8d' }}>No historical procurements verified.</td></tr>
                      ) : (
                        [...liqData.expenses].reverse().map((exp) => (
                          <tr key={exp.id} style={{ borderBottom: '1px solid #edf2f7' }}>
                            <td style={{ padding: '12px', fontSize: '14px' }}>{exp.dateLogged ? new Date(exp.dateLogged).toLocaleDateString() : 'N/A'}</td>
                            <td style={{ padding: '12px', fontWeight: '600' }}>{exp.description}</td>
                            <td style={{ padding: '12px', textAlign: 'right', fontWeight: '700', color: '#e74c3c' }}>PHP {exp.amount.toFixed(2)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

export default App;
export const employeeIdentity = {
  name: "Rahil Masood",
  role: "Employee",
  id: "EMP-1024",
  initials: "RM",
  email: "rahil.masood@dayflow.com",
  department: "Product Design",
  manager: "Noor Siddiqui",
  joined: "March 18, 2024",
};

export const adminIdentity = {
  name: "Aisha Khan",
  role: "HR Administrator",
  id: "ADM-008",
  initials: "AK",
  email: "aisha.khan@dayflow.com",
};

export const weekAttendance = [
  { day: "Mon", date: "18", status: "Present", hours: "8h 12m" },
  { day: "Tue", date: "19", status: "Present", hours: "8h 04m" },
  { day: "Wed", date: "20", status: "Half-day", hours: "4h 18m" },
  { day: "Thu", date: "21", status: "Present", hours: "8h 07m" },
  { day: "Fri", date: "22", status: "Present", hours: "4h 21m" },
];

export const employeeActivity = [
  { title: "Checked in at 09:14 AM", detail: "Today · Attendance" },
  { title: "Leave request approved", detail: "Yesterday · Paid leave" },
  { title: "Payslip available", detail: "Aug 01 · July payroll" },
  { title: "Profile updated", detail: "Jul 28 · Personal details" },
];

export const leaveRequests = [
  { employee: "Rahil Masood", initials: "RM", type: "Paid Leave", dates: "Aug 25–26", status: "Pending" },
  { employee: "Meera Iyer", initials: "MI", type: "Sick Leave", dates: "Aug 24", status: "Pending" },
  { employee: "Arjun Patel", initials: "AP", type: "Paid Leave", dates: "Sep 02–05", status: "Pending" },
  { employee: "Zoya Rahman", initials: "ZR", type: "Unpaid Leave", dates: "Sep 11", status: "Pending" },
];

export const hrActivity = [
  { title: "New employee added", detail: "Sara Ali · Engineering · 18 min ago" },
  { title: "Leave request approved", detail: "Dev Malhotra · 1 hour ago" },
  { title: "Salary updated", detail: "EMP-0928 · 3 hours ago" },
  { title: "Attendance record modified", detail: "Rina Bose · Yesterday" },
];

export const employees = [
  { name: "Rahil Masood", id: "EMP-1024", department: "Product Design", role: "Senior Product Designer", status: "Active" },
  { name: "Meera Iyer", id: "EMP-1025", department: "Engineering", role: "Frontend Engineer", status: "Active" },
  { name: "Arjun Patel", id: "EMP-1026", department: "Sales", role: "Account Executive", status: "On Leave" },
  { name: "Zoya Rahman", id: "EMP-1027", department: "Operations", role: "Operations Manager", status: "Active" },
  { name: "Dev Malhotra", id: "EMP-1028", department: "Finance", role: "Financial Analyst", status: "Active" },
];

export const payrollHistory = [
  { month: "July 2026", gross: "₹96,500", deductions: "₹8,420", net: "₹88,080", status: "Paid" },
  { month: "June 2026", gross: "₹96,500", deductions: "₹8,420", net: "₹88,080", status: "Paid" },
  { month: "May 2026", gross: "₹96,500", deductions: "₹8,120", net: "₹88,380", status: "Paid" },
];

export const adminAttendance = [
  { day: "Mon", present: 224, absent: 8, leave: 16 },
  { day: "Tue", present: 228, absent: 7, leave: 13 },
  { day: "Wed", present: 217, absent: 12, leave: 19 },
  { day: "Thu", present: 225, absent: 9, leave: 14 },
  { day: "Fri", present: 219, absent: 12, leave: 17 },
];

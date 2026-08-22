# Dayflow

A modern Human Resource Management System built to simplify everyday employee and HR workflows.

## ✨ Features

### 👤 Employee Portal

Employees can:

- View a personalized dashboard
- Manage their profile
- Track attendance and working hours
- Check attendance status
- Apply for and manage leave
- View leave balances
- Access payroll information
- Review recent activity
- Manage account settings

### 🏢 HR / Admin Portal
- Employee management
- Attendance monitoring
- Leave requests
- Payroll management
- Reports and analytics

## 🛠️ Tech Stack

- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Lucide React
- Express
- Local JSON file storage

## 🚀 Getting Started

```bash
git clone https://github.com/tofuux/OdooxNMIT-Dayflow.git
cd OdooxNMIT-Dayflow
npm install
npm run dev
```

`npm run dev` starts both the Vite website and the local JSON API. Open the Vite URL shown in the terminal.

## Demo accounts

- Employee: `rahil.masood@dayflow.com` / `demo123`
- Employee: `meera.iyer@dayflow.com` / `demo123`
- HR: `aisha.khan@dayflow.com` / `admin123`

## Local data

- Employee account files: `data/employees/*.json`
- HR account file: `data/hr/hr-admin.json`
- API server: `server/index.mjs`

Every employee and HR screen loads its business data from these files. Profile edits, attendance actions, leave requests and approvals, payroll actions, report schedules, settings, and newly added employees are written back to JSON. The Add Employee flow creates a new file in `data/employees/`.

This is intentionally a local demo. Passwords are stored as plain text in the JSON files and must not be used for production.

## 🔮 Future Improvements

- Real-time attendance
- Payroll processing
- Production authentication and a shared database

## 👥 Contributors

- Thrupthi Bhat
- Rahil Masood

---


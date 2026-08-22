import express from "express";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDirectory = path.resolve(__dirname, "..");
const employeesDirectory = path.join(rootDirectory, "data", "employees");
const hrDirectory = path.join(rootDirectory, "data", "hr");
const hrFile = path.join(hrDirectory, "hr-admin.json");
const employeeIdPattern = /^EMP-(\d{4,})$/;
const userIdPattern = /^USR-(?:EMP-\d{4,}|ADM-\d{3,})$/;
const leaveRequestIdPattern = /^LR-[A-Z0-9-]{3,64}$/;
const leaveStatuses = new Set(["Pending", "Approved", "Declined"]);
const writeQueues = new Map();

await Promise.all([
  mkdir(employeesDirectory, { recursive: true }),
  mkdir(hrDirectory, { recursive: true }),
]);

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "1mb", strict: true }));

function apiError(status, code, message, details) {
  const error = new Error(message);
  error.status = status;
  error.code = code;
  error.details = details;
  return error;
}

function assertSafeId(value, pattern, label) {
  if (typeof value !== "string" || !pattern.test(value)) {
    throw apiError(400, "UNSAFE_ID", `Invalid ${label}.`);
  }
  return value;
}

function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function requireString(value, field, { min = 1, max = 200 } = {}) {
  if (typeof value !== "string" || value.trim().length < min || value.trim().length > max) {
    throw apiError(400, "VALIDATION_ERROR", `${field} must be between ${min} and ${max} characters.`);
  }
  return value.trim();
}

function requireEmail(value) {
  const email = requireString(value, "email", { min: 3, max: 254 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw apiError(400, "VALIDATION_ERROR", "email must be a valid email address.");
  }
  return email;
}

function employeeFileFor(employeeId) {
  const match = assertSafeId(employeeId, employeeIdPattern, "employee ID").match(employeeIdPattern);
  return path.join(employeesDirectory, `emp-${match[1]}.json`);
}

async function readJson(file) {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    if (error?.code === "ENOENT") {
      throw apiError(404, "NOT_FOUND", "Account document not found.");
    }
    if (error instanceof SyntaxError) {
      throw apiError(500, "INVALID_DATA", "A stored account document is not valid JSON.");
    }
    throw error;
  }
}

async function atomicWriteJson(file, value) {
  const temporaryFile = path.join(path.dirname(file), `.${path.basename(file)}.${process.pid}.${randomUUID()}.tmp`);
  try {
    await writeFile(temporaryFile, `${JSON.stringify(value, null, 2)}\n`, {
      encoding: "utf8",
      flag: "wx",
      mode: 0o600,
    });
    await rename(temporaryFile, file);
  } catch (error) {
    await unlink(temporaryFile).catch(() => undefined);
    throw error;
  }
}

function withWriteLock(file, operation) {
  const previous = writeQueues.get(file) ?? Promise.resolve();
  const current = previous.catch(() => undefined).then(operation);
  writeQueues.set(file, current);
  return current.finally(() => {
    if (writeQueues.get(file) === current) writeQueues.delete(file);
  });
}

async function listEmployeeFiles() {
  const entries = await readdir(employeesDirectory, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && /^emp-\d{4,}\.json$/.test(entry.name))
    .map((entry) => path.join(employeesDirectory, entry.name));
}

async function readEmployees() {
  return Promise.all((await listEmployeeFiles()).map(readJson));
}

function withoutPassword(document) {
  const { password: _password, ...auth } = document.auth;
  return { ...document, auth };
}

function lightweightEmployee(document) {
  const { employment } = document.profile;
  return {
    id: employment.employeeId,
    name: document.profile.name,
    initials: document.profile.initials,
    email: document.profile.email,
    department: employment.department,
    role: employment.role,
    status: employment.status,
    manager: employment.manager,
    joined: employment.joined,
    phone: document.profile.phone,
    location: document.profile.location,
  };
}

function validateEmployeeDocument(document, expectedEmployeeId) {
  if (!isRecord(document) || !isRecord(document.auth) || !isRecord(document.profile)) {
    throw apiError(400, "VALIDATION_ERROR", "A complete employee document is required.");
  }
  if (document.auth.role !== "employee") {
    throw apiError(400, "VALIDATION_ERROR", "Employee auth.role must be employee.");
  }
  if (document.profile?.employment?.employeeId !== expectedEmployeeId) {
    throw apiError(409, "ID_MISMATCH", "The document employee ID does not match the route.");
  }
  if (document.auth.userId !== `USR-${expectedEmployeeId}`) {
    throw apiError(409, "ID_MISMATCH", "The document user ID does not match the employee ID.");
  }
  requireString(document.auth.name, "auth.name", { min: 2, max: 120 });
  requireEmail(document.auth.email);
  requireString(document.auth.password, "auth.password", { min: 4, max: 200 });
  if (!Array.isArray(document.leave?.requests) || !Array.isArray(document.attendance?.history)) {
    throw apiError(400, "VALIDATION_ERROR", "Employee leave requests and attendance history must be arrays.");
  }
}

function validateHrDocument(document, expectedUserId) {
  if (!isRecord(document) || !isRecord(document.auth) || !isRecord(document.organization)) {
    throw apiError(400, "VALIDATION_ERROR", "A complete HR document is required.");
  }
  if (document.auth.role !== "hr" || document.auth.userId !== expectedUserId) {
    throw apiError(409, "ID_MISMATCH", "The HR document identity does not match the route.");
  }
  requireString(document.auth.name, "auth.name", { min: 2, max: 120 });
  requireEmail(document.auth.email);
  requireString(document.auth.password, "auth.password", { min: 4, max: 200 });
  if (!Array.isArray(document.accessGroups) || !Array.isArray(document.attendance?.employees)) {
    throw apiError(400, "VALIDATION_ERROR", "HR access groups and employee attendance must be arrays.");
  }
}

function initialsFor(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function createEmployeeDocument({ employeeId, name, email, password, department, role }) {
  const today = new Date().toISOString().slice(0, 10);
  const userId = `USR-${employeeId}`;
  const initials = initialsFor(name);
  const balances = [
    { type: "Paid Leave", remaining: 20, total: 20, used: 0, tone: "paid" },
    { type: "Sick Leave", remaining: 8, total: 8, used: 0, tone: "sick" },
    { type: "Unpaid Leave", remaining: 0, total: null, used: 0, tone: "unpaid" },
  ];

  return {
    auth: { userId, name, email, password, role: "employee", lastLoginAt: null },
    profile: {
      name,
      initials,
      email,
      phone: "Not provided",
      location: "Not provided",
      dateOfBirth: "",
      avatarUrl: null,
      employment: {
        employeeId,
        department,
        role,
        status: "Active",
        manager: "To be assigned",
        joined: today,
        employmentType: "Full-time",
        workLocation: "To be assigned",
      },
      documents: [
        { id: `DOC-${employeeId.slice(4)}-01`, name: "Employment agreement", status: "Pending", updatedAt: today },
        { id: `DOC-${employeeId.slice(4)}-02`, name: "Identity verification", status: "Pending", updatedAt: today },
        { id: `DOC-${employeeId.slice(4)}-03`, name: "Tax declaration", status: "Pending", updatedAt: today },
      ],
    },
    dashboard: { leaveBalances: balances, week: [], activity: [] },
    attendance: {
      summary: { period: "", daysPresent: 0, workingDays: 0, averageHours: "0h 00m", attendanceRate: 0 },
      history: [],
      today: {
        date: today,
        checkedIn: false,
        checkedOut: false,
        checkInAt: null,
        checkOutAt: null,
        hours: "0h 00m",
        status: "Not checked in",
      },
    },
    leave: { balances, requests: [] },
    payroll: {
      details: {
        annualCtc: 0,
        monthlyGross: 0,
        totalDeductions: 0,
        nextPayday: "",
        currency: "INR",
        bankAccountLast4: "",
        taxRegime: "New",
      },
      history: [],
    },
    settings: {
      notifications: {
        leaveRequestUpdates: true,
        payrollNotifications: true,
        attendanceReminders: true,
        companyAnnouncements: false,
      },
      security: { passwordUpdatedAt: new Date().toISOString(), twoFactorEnabled: false, activeSessions: 0 },
    },
  };
}

app.post("/api/auth/login", async (request, response, next) => {
  try {
    if (!isRecord(request.body)) throw apiError(400, "VALIDATION_ERROR", "A JSON request body is required.");
    const email = requireEmail(request.body.email);
    const password = requireString(request.body.password, "password", { min: 1, max: 200 });
    const requestedRole = request.body.role;
    if (requestedRole !== undefined && !["employee", "hr"].includes(requestedRole)) {
      throw apiError(400, "VALIDATION_ERROR", "role must be employee or hr.");
    }

    const documents = [...await readEmployees(), await readJson(hrFile)];
    const document = documents.find((candidate) => (
      candidate.auth.email.toLowerCase() === email
      && candidate.auth.password === password
      && (requestedRole === undefined || candidate.auth.role === requestedRole)
    ));
    if (!document) throw apiError(401, "INVALID_CREDENTIALS", "Email, password, or role is incorrect.");

    const file = document.auth.role === "employee"
      ? employeeFileFor(document.profile.employment.employeeId)
      : hrFile;
    document.auth.lastLoginAt = new Date().toISOString();
    await withWriteLock(file, () => atomicWriteJson(file, document));
    const publicDocument = withoutPassword(document);
    response.json({ user: publicDocument.auth, document: publicDocument });
  } catch (error) {
    next(error);
  }
});

app.get("/api/session/:userId", async (request, response, next) => {
  try {
    const userId = assertSafeId(request.params.userId, userIdPattern, "user ID");
    const documents = [...await readEmployees(), await readJson(hrFile)];
    const document = documents.find((candidate) => candidate.auth.userId === userId);
    if (!document) throw apiError(404, "NOT_FOUND", "Session account not found.");
    response.json(withoutPassword(document));
  } catch (error) {
    next(error);
  }
});

app.get("/api/hr/:userId/workspace", async (request, response, next) => {
  try {
    const userId = assertSafeId(request.params.userId, userIdPattern, "user ID");
    const [hr, employees] = await Promise.all([readJson(hrFile), readEmployees()]);
    if (hr.auth.userId !== userId || hr.auth.role !== "hr") {
      throw apiError(404, "NOT_FOUND", "HR account not found.");
    }
    response.json({
      hr: withoutPassword(hr),
      employees: employees.map(lightweightEmployee),
      leaveRequests: employees.flatMap((employee) => employee.leave.requests),
    });
  } catch (error) {
    next(error);
  }
});

app.put("/api/employees/:employeeId", async (request, response, next) => {
  try {
    const employeeId = assertSafeId(request.params.employeeId, employeeIdPattern, "employee ID");
    const file = employeeFileFor(employeeId);
    const updated = await withWriteLock(file, async () => {
      const existing = await readJson(file);
      const document = {
        ...request.body,
        auth: { ...request.body?.auth, password: existing.auth.password },
      };
      validateEmployeeDocument(document, employeeId);
      await atomicWriteJson(file, document);
      return document;
    });
    response.json(withoutPassword(updated));
  } catch (error) {
    next(error);
  }
});

app.put("/api/hr/:userId", async (request, response, next) => {
  try {
    const userId = assertSafeId(request.params.userId, userIdPattern, "user ID");
    const updated = await withWriteLock(hrFile, async () => {
      const existing = await readJson(hrFile);
      const document = {
        ...request.body,
        auth: { ...request.body?.auth, password: existing.auth.password },
      };
      validateHrDocument(document, userId);
      await atomicWriteJson(hrFile, document);
      return document;
    });
    response.json(withoutPassword(updated));
  } catch (error) {
    next(error);
  }
});

app.post("/api/employees", async (request, response, next) => {
  try {
    if (!isRecord(request.body)) throw apiError(400, "VALIDATION_ERROR", "A JSON request body is required.");
    const input = {
      name: requireString(request.body.name, "name", { min: 2, max: 120 }),
      email: requireEmail(request.body.email),
      password: requireString(request.body.password, "password", { min: 4, max: 200 }),
      department: requireString(request.body.department, "department", { min: 2, max: 100 }),
      role: requireString(request.body.role, "role", { min: 2, max: 100 }),
    };

    const employees = await readEmployees();
    if (employees.some((employee) => employee.auth.email.toLowerCase() === input.email)) {
      throw apiError(409, "EMAIL_EXISTS", "An employee with this email already exists.");
    }
    const nextNumber = Math.max(
      1023,
      ...employees.map((employee) => Number(employee.profile.employment.employeeId.slice(4))).filter(Number.isFinite),
    ) + 1;
    const employeeId = `EMP-${nextNumber}`;
    const document = createEmployeeDocument({ employeeId, ...input });
    const file = employeeFileFor(employeeId);
    await withWriteLock(file, async () => {
      try {
        await readFile(file);
        throw apiError(409, "EMPLOYEE_EXISTS", "The next employee ID is already in use.");
      } catch (error) {
        if (error?.code !== "ENOENT") throw error;
      }
      await atomicWriteJson(file, document);
    });
    response.status(201).json(withoutPassword(document));
  } catch (error) {
    next(error);
  }
});

app.patch("/api/leave/:employeeId/:requestId", async (request, response, next) => {
  try {
    const employeeId = assertSafeId(request.params.employeeId, employeeIdPattern, "employee ID");
    const requestId = assertSafeId(request.params.requestId, leaveRequestIdPattern, "leave request ID");
    if (!isRecord(request.body) || !leaveStatuses.has(request.body.status)) {
      throw apiError(400, "VALIDATION_ERROR", "status must be Pending, Approved, or Declined.");
    }

    const file = employeeFileFor(employeeId);
    const updatedRequest = await withWriteLock(file, async () => {
      const document = await readJson(file);
      const leaveRequest = document.leave.requests.find((item) => item.id === requestId);
      if (!leaveRequest) throw apiError(404, "NOT_FOUND", "Leave request not found.");
      leaveRequest.status = request.body.status;
      leaveRequest.reviewedAt = request.body.status === "Pending" ? null : new Date().toISOString();
      leaveRequest.reviewedBy = request.body.status === "Pending"
        ? null
        : typeof request.body.reviewedBy === "string"
          ? request.body.reviewedBy.trim().slice(0, 120)
          : "HR Administrator";
      await atomicWriteJson(file, document);
      return leaveRequest;
    });
    response.json(updatedRequest);
  } catch (error) {
    next(error);
  }
});

app.patch("/api/employees/:employeeId/password", async (request, response, next) => {
  try {
    const employeeId = assertSafeId(request.params.employeeId, employeeIdPattern, "employee ID");
    if (!isRecord(request.body)) throw apiError(400, "VALIDATION_ERROR", "A JSON request body is required.");
    const currentPassword = requireString(request.body.currentPassword, "currentPassword", { min: 1, max: 200 });
    const newPassword = requireString(request.body.newPassword, "newPassword", { min: 8, max: 200 });
    const file = employeeFileFor(employeeId);
    const updated = await withWriteLock(file, async () => {
      const document = await readJson(file);
      if (document.auth.password !== currentPassword) {
        throw apiError(401, "INVALID_PASSWORD", "The current password is incorrect.");
      }
      document.auth.password = newPassword;
      document.settings.security.passwordUpdatedAt = new Date().toISOString();
      await atomicWriteJson(file, document);
      return document;
    });
    response.json(withoutPassword(updated));
  } catch (error) {
    next(error);
  }
});

app.use((request, _response, next) => {
  next(apiError(404, "ROUTE_NOT_FOUND", `No API route matches ${request.method} ${request.path}.`));
});

app.use((error, _request, response, _next) => {
  if (error?.type === "entity.parse.failed") {
    return response.status(400).json({
      error: { code: "INVALID_JSON", message: "Request body must contain valid JSON." },
    });
  }
  if (error?.type === "entity.too.large") {
    return response.status(413).json({
      error: { code: "PAYLOAD_TOO_LARGE", message: "JSON request body exceeds the 1 MB limit." },
    });
  }

  const status = Number.isInteger(error?.status) ? error.status : 500;
  const body = {
    error: {
      code: error?.code ?? "INTERNAL_ERROR",
      message: status === 500 ? "The API could not complete the request." : error.message,
    },
  };
  if (error?.details !== undefined) body.error.details = error.details;
  if (status === 500) console.error(error);
  response.status(status).json(body);
});

const port = Number.parseInt(process.env.PORT ?? "3001", 10);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}

const host = process.env.HOST ?? "127.0.0.1";
app.listen(port, host, () => {
  console.log(`Dayflow JSON API listening at http://${host}:${port}`);
});

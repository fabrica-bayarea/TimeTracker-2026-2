import { HttpResponse } from 'msw';
import { validTaskCreatePayload, validTaskUpdatePayload } from '../../shared/api/validators';

export const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(
  /\/$/,
  '',
);
export const TIMEZONE = 'America/Sao_Paulo';
export const DEMO_MANAGER_ID = 'b06e3df5-c23b-49ec-9a40-081a451620b3';
export const DEMO_MANAGER_TOKEN = `eyJhbGciOiJub25lIn0.eyJzdWIiOiJkZXYtbWFuYWdlciJ9.${'A'.repeat(43)}`;
const DEFAULT_DEMO_EMAIL = 'gestor@demo.local';

let tasks = [];
let sequence = 0;
let demoManagerEmail = DEFAULT_DEMO_EMAIL;

export const collaborators = [
  {
    id: 'd94a4d6c-8542-4c3e-889b-89db302ef4cc',
    username: 'ana',
    full_name: 'Ana Souza',
    department: 'Produto',
  },
  {
    id: '52ba0ef0-0c95-4cbf-b5a8-897b0b93ef27',
    username: 'bruno',
    full_name: 'Bruno Lima',
    department: 'Tecnologia',
  },
];

export function resetMockData() {
  tasks = [];
  sequence = 0;
  demoManagerEmail = DEFAULT_DEMO_EMAIL;
}

export function credentialsAreValid(body, { register = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return false;
  if (typeof body.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email))
    return false;
  if (typeof body.password !== 'string' || body.password.length === 0) return false;
  if (!register) return true;
  const bytes = new TextEncoder().encode(body.password).length;
  return Array.from(body.password).length >= 8 && bytes <= 72;
}

export function setDemoManagerEmail(email) {
  demoManagerEmail = email.trim().toLowerCase();
}

export function demoManager(email = demoManagerEmail) {
  return {
    id: DEMO_MANAGER_ID,
    email: email.trim().toLowerCase(),
    created_at: '2026-10-21T12:00:00Z',
  };
}

export function demoManagerProfile(email = demoManagerEmail) {
  return { ...demoManager(email), association_code: '001234' };
}

export function isDemoManagerRequest(request) {
  return request.headers.get('authorization') === `Bearer ${DEMO_MANAGER_TOKEN}`;
}

export function unauthorizedResponse() {
  return HttpResponse.json({ detail: 'Token demonstrativo inválido' }, { status: 401 });
}

export function makeTaskId() {
  sequence += 1;
  return `00000000-0000-4000-8000-${String(sequence).padStart(12, '0')}`;
}

export function taskBodyIsValid(body, { partial = false } = {}) {
  const collaboratorIds = body?.collaborator_ids;
  const schemaValid = partial ? validTaskUpdatePayload(body) : validTaskCreatePayload(body);
  return (
    schemaValid &&
    body &&
    typeof body === 'object' &&
    !Array.isArray(body) &&
    (!Object.hasOwn(body, 'collaborator_ids') ||
      collaboratorIds.every((id) => collaborators.some((person) => person.id === id)))
  );
}

export function taskFromBody(body, previous = null) {
  const now = new Date().toISOString();
  const task = {
    id: previous?.id || makeTaskId(),
    title: Object.hasOwn(body, 'title') ? body.title.trim() : previous?.title,
    description: Object.hasOwn(body, 'description')
      ? body.description?.trim() || null
      : previous?.description || null,
    collaborators: Object.hasOwn(body, 'collaborator_ids')
      ? body.collaborator_ids.map((id) => {
          const person = collaborators.find((entry) => entry.id === id);
          return { id: person.id, username: person.username, full_name: person.full_name };
        })
      : previous?.collaborators || [],
    created_at: previous?.created_at || now,
    updated_at: now,
  };
  return task;
}

export function getTasks() {
  return tasks;
}

export function setTasks(nextTasks) {
  tasks = nextTasks;
}

export function timestampAt(date, hour, minute) {
  return new Date(
    `${date}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00-03:00`,
  ).toISOString();
}

export function attendanceFor(date, username) {
  const people = [
    {
      username: 'ana',
      first_activity_at: timestampAt(date, 8, 15),
      last_activity_at: timestampAt(date, 17, 42),
    },
    { username: 'bruno', first_activity_at: null, last_activity_at: null },
  ];
  const users = username ? people.filter((person) => person.username === username) : people;
  return { date, timezone: TIMEZONE, as_of: new Date().toISOString(), users };
}

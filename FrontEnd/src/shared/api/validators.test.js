import { describe, expect, it } from 'vitest';
import {
  validManager,
  validManagerProfile,
  validAssociationCode,
  validManagerToken,
  validJwtAccessToken,
  validAgentStatuses,
  validAttendance,
  validRealtime,
  validSettings,
  validSummary,
  validTask,
  validTaskDescription,
  validTaskCreatePayload,
  validTaskHours,
  validTaskSummary,
  validTaskProductivity,
  validTaskTimeline,
  validTaskTitle,
  validTaskUpdatePayload,
  validTaskCollaborators,
  canAssignAnotherCollaborator,
  TASK_COLLABORATOR_MAX,
  validUuid,
  validTasks,
  validUsers,
} from './validators';

const ACCESS_TOKEN = `eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJtYW5hZ2VyIn0.${'A'.repeat(43)}`;

describe('contratos da API', () => {
  it('aceita usuários únicos e campos opcionais ausentes ou nulos', () => {
    expect(validUsers([])).toBe(true);
    expect(validUsers([{ username: 'ana', full_name: null, department: 'TI' }])).toBe(true);
    expect(validUsers([{ username: 'ana' }, { username: 'ana' }])).toBe(false);
    expect(validUsers([{ username: '' }])).toBe(false);
    expect(validUsers([{ username: 'ana', full_name: {} }])).toBe(false);
    expect(validUsers([{ username: 'ana', department: [] }])).toBe(false);
    expect(validUsers(null)).toBe(false);
  });

  it('exige UUID para colaboradores usados em atribuições de Task', () => {
    expect(
      validTaskCollaborators([{ id: 'd94a4d6c-8542-4c3e-889b-89db302ef4cc', username: 'ana' }]),
    ).toBe(true);
    expect(validTaskCollaborators([{ username: 'ana' }])).toBe(false);
    expect(validTaskCollaborators([{ id: 'inválido', username: 'ana' }])).toBe(false);
    expect(validTaskCollaborators([])).toBe(true);
  });

  it('exige estado e segundos inteiros seguros nas leituras realtime', () => {
    const entry = { username: 'ana', status: 'online', seconds_since_last_activity: 0 };
    expect(validRealtime([entry])).toBe(true);
    expect(validRealtime([{ ...entry, status: 'ausente', process_name: null }])).toBe(true);
    expect(validRealtime([{ ...entry, status: 'offline' }])).toBe(true);
    expect(validRealtime([entry, entry])).toBe(false);
    expect(validRealtime([{ ...entry, status: 'desconhecido' }])).toBe(false);
    expect(validRealtime([{ ...entry, seconds_since_last_activity: -1 }])).toBe(false);
    expect(validRealtime([{ ...entry, seconds_since_last_activity: 0.5 }])).toBe(false);
    expect(validRealtime([{ ...entry, process_name: {} }])).toBe(false);
    expect(validRealtime([{ ...entry, is_idle: true }])).toBe(true);
    expect(validRealtime([{ ...entry, is_idle: 'false' }])).toBe(false);
  });

  it('valida data real, identidades e duração por categoria no resumo', () => {
    const user = {
      username: 'ana',
      total_seconds: 60,
      by_category: [{ category: 'Trabalho', total_seconds: 60 }],
    };
    expect(validSummary({ date: '2026-09-25', users: [] })).toBe(true);
    expect(validSummary({ date: '2026-09-25', users: [user] })).toBe(true);
    expect(validSummary({ date: '2026-02-31', users: [] })).toBe(false);
    expect(validSummary({ date: '2026-09-25', users: [user, user] })).toBe(false);
    expect(validSummary({ date: '2026-09-25', users: [{ ...user, username: '' }] })).toBe(false);
    expect(
      validSummary({
        date: '2026-09-25',
        users: [{ ...user, total_seconds: Number.MAX_SAFE_INTEGER + 1 }],
      }),
    ).toBe(false);
    expect(
      validSummary({
        date: '2026-09-25',
        users: [{ ...user, by_category: [{ category: 'Trabalho', total_seconds: -1 }] }],
      }),
    ).toBe(false);
    expect(
      validSummary({
        date: '2026-09-25',
        users: [{ ...user, by_category: [{ ...user.by_category[0], color: {} }] }],
      }),
    ).toBe(false);
    expect(validSummary(null)).toBe(false);
  });

  it('exige ambos os parâmetros globais inteiros positivos', () => {
    const settings = { capture_interval_seconds: 10, idle_timeout_seconds: 300 };
    expect(validSettings(settings)).toBe(true);
    expect(validSettings({ ...settings, capture_interval_seconds: 0 })).toBe(false);
    expect(validSettings({ ...settings, idle_timeout_seconds: 1.5 })).toBe(false);
    expect(validSettings({ ...settings, idle_timeout_seconds: '300' })).toBe(false);
    expect(validSettings({ capture_interval_seconds: 10 })).toBe(false);
    expect(validSettings({ ...settings, updated_at: '2026-10-16T12:00:00Z' })).toBe(true);
    expect(validSettings({ ...settings, updated_at: 42 })).toBe(false);
    expect(validSettings(null)).toBe(false);
  });

  it('validates ManagerOut and ManagerProfile without accepting password fields', () => {
    const manager = {
      id: 'b06e3df5-c23b-49ec-9a40-081a451620b3',
      email: 'gestor@empresa.com',
      created_at: '2026-10-13T12:00:00Z',
    };
    expect(validManager(manager)).toBe(true);
    expect(validManager({ ...manager, password_hash: 'hash' })).toBe(false);
    expect(validManager({ ...manager, password: 'segredo' })).toBe(false);
    expect(validManager({ ...manager, association_code: '012345' })).toBe(true);
    expect(validManager({ ...manager, association_code: '12345' })).toBe(false);
    expect(validManagerProfile({ ...manager, association_code: '001234' })).toBe(true);
    expect(validManagerProfile(manager)).toBe(false);
    expect(validManagerProfile({ ...manager, association_code: '12a456' })).toBe(false);
    expect(validAssociationCode('001234')).toBe(true);
    expect(validAssociationCode(123456)).toBe(false);
    expect(validManager({ ...manager, email: null })).toBe(false);
    expect(validManager({ ...manager, id: 'not-a-uuid' })).toBe(false);
    expect(validManager({ ...manager, created_at: 'ontem' })).toBe(false);
  });

  it('validates bearer token and positive expiry in seconds', () => {
    const token = {
      access_token: ACCESS_TOKEN,
      token_type: 'bearer',
      expires_in: 3600,
    };
    expect(validManagerToken(token)).toBe(true);
    expect(validManagerToken({ ...token, token_type: 'Bearer' })).toBe(false);
    expect(validManagerToken({ ...token, expires_in: 0 })).toBe(false);
    expect(validManagerToken({ ...token, expires_in: 1.5 })).toBe(false);
    expect(validManagerToken({ ...token, access_token: '' })).toBe(false);
    expect(validManagerToken({ ...token, access_token: 'header.payload' })).toBe(false);
    expect(validManagerToken({ ...token, access_token: 'header.payload.signature\n' })).toBe(false);
    expect(validManagerToken({ ...token, password: 'nao-incluir' })).toBe(false);
  });

  it('validates only the compact JWT token shape without verifying its signature', () => {
    expect(validJwtAccessToken(ACCESS_TOKEN)).toBe(true);
    expect(validJwtAccessToken('')).toBe(false);
    expect(validJwtAccessToken(null)).toBe(false);
    expect(validJwtAccessToken(' header.payload.signature')).toBe(false);
    expect(validJwtAccessToken('header.payload.signature\r\nX-Injected: yes')).toBe(false);
    expect(validJwtAccessToken('header.payload')).toBe(false);
    expect(validJwtAccessToken('header..signature')).toBe(false);
    expect(validJwtAccessToken('a.b.c')).toBe(false);
  });

  it('valida o contrato Task com descrição opcional e lista vazia de colaboradores', () => {
    const collaborator = {
      id: 'd94a4d6c-8542-4c3e-889b-89db302ef4cc',
      username: 'ana',
      full_name: 'Ana Souza',
    };
    const task = {
      id: '6e7b94da-5651-46a0-bf28-fcb8f4f14c04',
      title: 'Relatório mensal',
      description: 'Revisar relatório',
      collaborators: [collaborator],
      created_at: '2026-10-13T14:20:00Z',
      updated_at: '2026-10-13T14:20:00Z',
    };
    expect(validTaskTitle('  Relatório  ')).toBe(true);
    expect(validTaskTitle(' ')).toBe(false);
    expect(validTaskTitle(null)).toBe(false);
    expect(validTaskTitle('x'.repeat(200))).toBe(true);
    expect(validTaskTitle('x'.repeat(201))).toBe(false);
    expect(validTaskDescription('  Revisar relatório  ')).toBe(true);
    expect(validTaskDescription(' ')).toBe(true);
    expect(validTaskDescription('x'.repeat(5000))).toBe(true);
    expect(validTaskDescription('x'.repeat(5001))).toBe(false);
    expect(validTaskDescription(null)).toBe(true);
    expect(validTask(task)).toBe(true);
    expect(validTask({ ...task, description: null, collaborators: [] })).toBe(true);
    expect(validTasks([task])).toBe(true);
    expect(validTasks([task, task])).toBe(false);
    expect(validTask({ ...task, id: 'inválido' })).toBe(false);
    expect(validTask({ ...task, updated_at: '2026-10-13T14:20:00' })).toBe(true);
    expect(validTask({ ...task, collaborators: [collaborator, collaborator] })).toBe(false);
    expect(validTask({ ...task, unexpected: true })).toBe(false);
    expect(validTasks(null)).toBe(false);
    expect(validUuid(task.id)).toBe(true);
    expect(validUuid('not-a-uuid')).toBe(false);
  });

  it('valida criação e PUT parcial de Task sem exigir colaboradores', () => {
    const collaboratorId = 'd94a4d6c-8542-4c3e-889b-89db302ef4cc';
    const assignedIds = Array.from(
      { length: 500 },
      (_, index) => `123e4567-e89b-42d3-a456-${String(index).padStart(12, '0')}`,
    );
    expect(validTaskCreatePayload({ title: '  Planejar  ', description: null })).toBe(true);
    expect(validTaskCreatePayload({ title: 'Planejar', collaborator_ids: [] })).toBe(true);
    expect(validTaskCreatePayload({ title: 'Planejar', collaborator_ids: [collaboratorId] })).toBe(
      true,
    );
    expect(validTaskCreatePayload({ title: ' ', collaborator_ids: [] })).toBe(false);
    expect(validTaskCreatePayload({ title: 'x'.repeat(201) })).toBe(false);
    expect(validTaskCreatePayload({ title: 'T', description: 'x'.repeat(5001) })).toBe(false);
    expect(validTaskCreatePayload({ title: 'T', collaborator_ids: ['bad-id'] })).toBe(false);
    expect(validTaskCreatePayload({ title: 'T', collaborator_ids: assignedIds })).toBe(true);
    expect(
      validTaskCreatePayload({ title: 'T', collaborator_ids: [...assignedIds, collaboratorId] }),
    ).toBe(false);
    expect(validTaskUpdatePayload({ collaborator_ids: assignedIds })).toBe(true);
    expect(validTaskUpdatePayload({ collaborator_ids: [...assignedIds, collaboratorId] })).toBe(
      false,
    );
    expect(validTaskUpdatePayload({ title: 'Novo título' })).toBe(true);
    expect(validTaskUpdatePayload({ description: null })).toBe(true);
    expect(validTaskUpdatePayload({ description: 'x'.repeat(5001) })).toBe(false);
    expect(validTaskUpdatePayload({ collaborator_ids: [] })).toBe(true);
    expect(validTaskUpdatePayload({})).toBe(false);
    expect(validTaskUpdatePayload({ collaborator_ids: null })).toBe(false);
    expect(canAssignAnotherCollaborator(0)).toBe(true);
    expect(canAssignAnotherCollaborator(TASK_COLLABORATOR_MAX - 1)).toBe(true);
    expect(canAssignAnotherCollaborator(TASK_COLLABORATOR_MAX)).toBe(false);
    expect(canAssignAnotherCollaborator(TASK_COLLABORATOR_MAX + 1)).toBe(false);
  });

  it('valida resumo candidato de horas por Task e atividade geral sem task_id', () => {
    const summary = {
      date: '2026-10-13',
      timezone: 'America/Sao_Paulo',
      tasks: [
        {
          task_id: '6e7b94da-5651-46a0-bf28-fcb8f4f14c04',
          title: 'Relatório mensal',
          total_seconds: 3600,
          collaborators: [
            {
              id: 'd94a4d6c-8542-4c3e-889b-89db302ef4cc',
              username: 'ana',
              full_name: 'Ana Souza',
            },
          ],
        },
        {
          task_id: null,
          title: 'Sem Task / Atividades gerais',
          total_seconds: 120,
          collaborators: [],
        },
      ],
    };
    expect(validTaskSummary(summary)).toBe(true);
    expect(validTaskSummary({ ...summary, date: '2026-02-31' })).toBe(false);
    expect(
      validTaskSummary({
        ...summary,
        tasks: [{ ...summary.tasks[0], task_id: 'inválido' }],
      }),
    ).toBe(false);
    expect(
      validTaskSummary({ ...summary, tasks: [{ ...summary.tasks[0], total_seconds: -1 }] }),
    ).toBe(false);
    expect(validTaskSummary({ ...summary, timezone: 'UTC' })).toBe(true);
    expect(validTaskSummary({ ...summary, timezone: 'Invalid/Timezone' })).toBe(false);
    expect(validTaskSummary(null)).toBe(false);
  });

  it('valida mÃ©tricas candidatas de produtividade sem aceitar inferÃªncias ou valores fora do escopo', () => {
    const productivity = {
      task_id: '6e7b94da-5651-46a0-bf28-fcb8f4f14c04',
      title: 'RelatÃ³rio mensal',
      registered_seconds: 14400,
      productive_seconds: 11400,
    };
    expect(validTaskProductivity(productivity)).toBe(true);
    expect(validTaskProductivity({ ...productivity, productive_seconds: 0 })).toBe(true);
    expect(validTaskProductivity({ ...productivity, registered_seconds: -1 })).toBe(false);
    expect(validTaskProductivity({ ...productivity, productive_seconds: 1.5 })).toBe(false);
    expect(validTaskProductivity({ ...productivity, productive_seconds: 14401 })).toBe(false);
    expect(validTaskProductivity({ ...productivity, is_idle: false })).toBe(false);
    expect(validTaskProductivity(null)).toBe(false);
  });

  it('valida timeline com timestamps zonados, duraÃ§Ã£o zero e inatividade opcional', () => {
    const timeline = {
      task_id: '6e7b94da-5651-46a0-bf28-fcb8f4f14c04',
      events: [
        {
          id: 'd94a4d6c-8542-4c3e-889b-89db302ef4cc',
          username: 'ana',
          process_name: 'Code.exe',
          window_title: null,
          captured_at: '2026-11-04T12:00:00Z',
          duration_seconds: 0,
          is_idle: false,
        },
        {
          id: 'b50c6ae9-531b-4fa7-9cf7-b7e05e741acc',
          username: 'ana',
          process_name: 'Browser.exe',
          captured_at: '2026-11-04T13:00:00-03:00',
          duration_seconds: 900,
        },
      ],
    };
    expect(validTaskTimeline(timeline)).toBe(true);
    expect(validTaskTimeline({ ...timeline, events: [] })).toBe(true);
    expect(
      validTaskTimeline({
        ...timeline,
        events: [{ ...timeline.events[0], captured_at: '2026-11-04T12:00:00' }],
      }),
    ).toBe(false);
    expect(
      validTaskTimeline({
        ...timeline,
        events: [{ ...timeline.events[0], duration_seconds: -1 }],
      }),
    ).toBe(false);
    expect(
      validTaskTimeline({
        ...timeline,
        events: [timeline.events[0], timeline.events[0]],
      }),
    ).toBe(false);
    expect(validTaskTimeline(null)).toBe(false);
  });

  it('valida jornada com fuso IANA, horários nulos ou instantes explícitos', () => {
    const attendance = {
      date: '2026-10-13',
      timezone: 'America/Sao_Paulo',
      as_of: '2026-10-13T19:50:00Z',
      users: [
        {
          username: 'ana',
          first_activity_at: '2026-10-13T11:15:00Z',
          last_activity_at: '2026-10-13T20:42:00Z',
        },
        { username: 'bruno', first_activity_at: null, last_activity_at: null },
      ],
    };
    expect(validAttendance(attendance)).toBe(true);
    expect(
      validAttendance({
        ...attendance,
        users: [{ ...attendance.users[0], first_activity_at: '2026-10-13T02:59:59Z' }],
      }),
    ).toBe(false);
    expect(
      validAttendance({
        ...attendance,
        users: [{ ...attendance.users[0], last_activity_at: '2026-10-13T03:10:00Z' }],
      }),
    ).toBe(false);
    expect(
      validAttendance({
        ...attendance,
        users: [{ ...attendance.users[0], last_activity_at: null }],
      }),
    ).toBe(false);
    expect(validAttendance({ ...attendance, date: '2026-02-31' })).toBe(false);
    expect(validAttendance({ ...attendance, timezone: 'UTC' })).toBe(true);
    expect(validAttendance({ ...attendance, timezone: 'Invalid/Timezone' })).toBe(false);
    expect(
      validAttendance({ ...attendance, users: [...attendance.users, attendance.users[0]] }),
    ).toBe(false);
    expect(
      validAttendance({
        ...attendance,
        users: [{ ...attendance.users[0], first_activity_at: '2026-10-13T11:15:00' }],
      }),
    ).toBe(false);
    expect(validAttendance(null)).toBe(false);
  });

  it('valida datas bissextas e timestamps com offset e microssegundos', () => {
    const attendance = {
      date: '2024-02-29',
      timezone: 'America/New_York',
      as_of: '2024-03-01T00:30:00.123456+00:00',
      users: [
        {
          username: 'ana',
          first_activity_at: '2024-02-29T18:00:00.123456-05:00',
          last_activity_at: '2024-02-29T19:00:00.654321-05:00',
        },
      ],
    };
    expect(validAttendance(attendance)).toBe(true);
    expect(validAttendance({ ...attendance, date: '2023-02-29' })).toBe(false);
  });

  it('valida horas por Task e conexão do Agent sem confundir is_idle', () => {
    const taskId = '6e7b94da-5651-46a0-bf28-fcb8f4f14c04';
    const hours = {
      start_date: '2026-10-01',
      end_date: '2026-10-13',
      timezone: 'America/Sao_Paulo',
      tasks: [{ task_id: taskId, description: 'Revisar relatório', total_seconds: 3600 }],
    };
    const statuses = {
      agents: [
        {
          username: 'ana',
          hostname: 'ESTACAO-01',
          last_record_at: '2026-10-13T20:42:00Z',
          connection_status: 'online',
        },
        {
          username: 'bruno',
          hostname: 'ESTACAO-02',
          last_record_at: null,
          connection_status: 'unknown',
        },
      ],
    };
    expect(validTaskHours(hours)).toBe(true);
    expect(validTaskHours({ ...hours, start_date: '2026-10-14' })).toBe(false);
    expect(validTaskHours({ ...hours, tasks: [{ ...hours.tasks[0], total_seconds: -1 }] })).toBe(
      false,
    );
    expect(validAgentStatuses(statuses)).toBe(true);
    expect(validAgentStatuses({ agents: [...statuses.agents, statuses.agents[0]] })).toBe(false);
    expect(
      validAgentStatuses({
        agents: [{ ...statuses.agents[0], connection_status: 'offline', is_idle: true }],
      }),
    ).toBe(true);
    expect(
      validAgentStatuses({ agents: [{ ...statuses.agents[0], connection_status: 'ausente' }] }),
    ).toBe(false);
    expect(validAgentStatuses(null)).toBe(false);
  });
});

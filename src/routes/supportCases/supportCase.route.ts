import type { FastifyPluginAsync, preHandlerAsyncHookHandler } from 'fastify';
import type { TypeBoxTypeProvider } from '@fastify/type-provider-typebox';
import type { AuthDependencies } from '../../types/authDependencies.type.js';
import type { SupportCaseRepository } from '../../interfaces/supportCases/supportCaseRepository.interface.js';
import { SupportCaseController } from '../../controllers/supportCases/supportCase.controller.js';
import { createAuthenticateMiddleware, getAuthenticatedPrincipal, requireAuthenticatedRole, requireStaffPermission } from '../../middlewares/authenticate.middleware.js';
import { UserRole } from '../../enums/userRole.enum.js';
import type { SupportCaseParticipantRole, SupportCaseStaffRole } from '../../models/supportCases/supportCase.model.js';
import {
  createSupportCaseBody,
  supportCaseAssigneeBody,
  supportCaseFollowUpBody,
  supportCaseListQuery,
  supportCaseListResponse,
  supportCaseMessageBody,
  supportCaseParams,
  supportCasePriorityBody,
  supportCaseResponse,
  supportCaseStatusBody
} from '../../dtos/supportCases/supportCase.dto.js';

interface Options {
  readonly authDependencies: AuthDependencies;
  readonly supportCaseRepository: SupportCaseRepository;
}

const SUPPORT_READ_PERMISSION = 'support.read';
const SUPPORT_MANAGE_PERMISSION = 'support.case.manage';
const SUPPORT_ASSIGN_PERMISSION = 'support.case.assign';
const SUPPORT_NOTE_PERMISSION = 'support.case.notes';
const SUPPORT_FOLLOW_UP_PERMISSION = 'support.case.followUp';

function supportStaffRole(request: Parameters<typeof getAuthenticatedPrincipal>[0]): SupportCaseStaffRole {
  return getAuthenticatedPrincipal(request).roles.includes(UserRole.SUPER_ADMIN) ? 'SUPER_ADMIN' : 'ADMIN';
}

export const supportCaseRoute: FastifyPluginAsync<Options> = async (app, options) => {
  const api = app.withTypeProvider<TypeBoxTypeProvider>();
  const controller = new SupportCaseController(options.supportCaseRepository);
  const authenticate = createAuthenticateMiddleware(options.authDependencies);
  const common = { tags: ['support cases'], security: [{ bearerAuth: [] }] };

  const registerParticipantRoutes = (basePath: string, role: SupportCaseParticipantRole, guards: preHandlerAsyncHookHandler[]) => {
    const roleName = role === 'CUSTOMER' ? 'Customer' : 'Procurer';
    api.post(basePath, {
      preHandler: guards,
      schema: { ...common, body: createSupportCaseBody, response: { 201: supportCaseResponse }, operationId: `create${roleName}SupportCase` }
    }, async (request, reply) => reply.code(201).send(await controller.create(getAuthenticatedPrincipal(request).userId, role, request.body)));
    api.get(basePath, {
      preHandler: guards,
      schema: { ...common, querystring: supportCaseListQuery, response: { 200: supportCaseListResponse }, operationId: `list${roleName}SupportCases` }
    }, async (request) => controller.listOwned(getAuthenticatedPrincipal(request).userId, role, request.query.offset ?? 0, request.query.limit ?? 20));
    api.get(`${basePath}/:caseId`, {
      preHandler: guards,
      schema: { ...common, params: supportCaseParams, response: { 200: supportCaseResponse }, operationId: `get${roleName}SupportCase` }
    }, async (request) => controller.getOwned(getAuthenticatedPrincipal(request).userId, role, request.params.caseId));
    api.post(`${basePath}/:caseId/messages`, {
      preHandler: guards,
      schema: { ...common, params: supportCaseParams, body: supportCaseMessageBody, response: { 200: supportCaseResponse }, operationId: `send${roleName}SupportCaseMessage` }
    }, async (request) => controller.addMessage(getAuthenticatedPrincipal(request).userId, role, request.params.caseId, request.body.body));
    api.post(`${basePath}/:caseId/reopen`, {
      preHandler: guards,
      schema: { ...common, params: supportCaseParams, response: { 200: supportCaseResponse }, operationId: `reopen${roleName}SupportCase` }
    }, async (request) => controller.transition(getAuthenticatedPrincipal(request).userId, role, request.params.caseId, 'REOPENED'));
  };

  registerParticipantRoutes('/support/cases', 'CUSTOMER', [authenticate, requireAuthenticatedRole(UserRole.CUSTOMER)]);
  registerParticipantRoutes('/procurer-services/me/support-cases', 'PROCURER', [authenticate, requireAuthenticatedRole(UserRole.PROCURER)]);

  const staffRead = [authenticate, requireStaffPermission(SUPPORT_READ_PERMISSION)];
  api.get('/admin/support/cases', {
    preHandler: staffRead,
    schema: { ...common, querystring: supportCaseListQuery, response: { 200: supportCaseListResponse }, operationId: 'listAdminSupportCases' }
  }, async (request) => controller.listStaff(request.query.offset ?? 0, request.query.limit ?? 20));
  api.get('/admin/support/cases/:caseId', {
    preHandler: staffRead,
    schema: { ...common, params: supportCaseParams, response: { 200: supportCaseResponse }, operationId: 'getAdminSupportCase' }
  }, async (request) => {
    const principal = getAuthenticatedPrincipal(request);
    const canReadNotes = principal.roles.includes(UserRole.SUPER_ADMIN) || principal.permissions.includes(SUPPORT_NOTE_PERMISSION);
    return controller.getForStaff(request.params.caseId, canReadNotes);
  });
  api.post('/admin/support/cases/:caseId/messages', {
    preHandler: [authenticate, requireStaffPermission(SUPPORT_MANAGE_PERMISSION)],
    schema: { ...common, params: supportCaseParams, body: supportCaseMessageBody, response: { 200: supportCaseResponse }, operationId: 'sendAdminSupportCaseMessage' }
  }, async (request) => controller.addMessage(getAuthenticatedPrincipal(request).userId, supportStaffRole(request), request.params.caseId, request.body.body));
  api.post('/admin/support/cases/:caseId/notes', {
    preHandler: [authenticate, requireStaffPermission(SUPPORT_NOTE_PERMISSION)],
    schema: { ...common, params: supportCaseParams, body: supportCaseMessageBody, response: { 200: supportCaseResponse }, operationId: 'addAdminSupportCaseNote' }
  }, async (request) => controller.addMessage(getAuthenticatedPrincipal(request).userId, supportStaffRole(request), request.params.caseId, request.body.body, true));
  api.patch('/admin/support/cases/:caseId/status', {
    preHandler: [authenticate, requireStaffPermission(SUPPORT_MANAGE_PERMISSION)],
    schema: { ...common, params: supportCaseParams, body: supportCaseStatusBody, response: { 200: supportCaseResponse }, operationId: 'changeAdminSupportCaseStatus' }
  }, async (request) => controller.transition(getAuthenticatedPrincipal(request).userId, supportStaffRole(request), request.params.caseId, request.body.status, request.body.resolutionDetails));
  api.patch('/admin/support/cases/:caseId/assignee', {
    preHandler: [authenticate, requireStaffPermission(SUPPORT_ASSIGN_PERMISSION)],
    schema: { ...common, params: supportCaseParams, body: supportCaseAssigneeBody, response: { 200: supportCaseResponse }, operationId: 'assignAdminSupportCase' }
  }, async (request) => controller.assign(getAuthenticatedPrincipal(request).userId, supportStaffRole(request), request.params.caseId, request.body.adminUserId));
  api.patch('/admin/support/cases/:caseId/priority', {
    preHandler: [authenticate, requireStaffPermission(SUPPORT_MANAGE_PERMISSION)],
    schema: { ...common, params: supportCaseParams, body: supportCasePriorityBody, response: { 200: supportCaseResponse }, operationId: 'changeAdminSupportCasePriority' }
  }, async (request) => controller.updatePriority(getAuthenticatedPrincipal(request).userId, supportStaffRole(request), request.params.caseId, request.body.priority));
  api.post('/admin/support/cases/:caseId/follow-ups', {
    preHandler: [authenticate, requireStaffPermission(SUPPORT_FOLLOW_UP_PERMISSION)],
    schema: { ...common, params: supportCaseParams, body: supportCaseFollowUpBody, response: { 201: supportCaseResponse }, operationId: 'scheduleAdminSupportCaseFollowUp' }
  }, async (request, reply) => reply.code(201).send(await controller.scheduleFollowUp(getAuthenticatedPrincipal(request).userId, supportStaffRole(request), request.params.caseId, request.body.dueAt)));
};

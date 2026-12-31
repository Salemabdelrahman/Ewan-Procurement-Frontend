/**
 * Port used by shared components that hide what the user may not do.
 * The application provides it from the session (app.config.ts). Display only: the server decides.
 */
export abstract class PermissionChecker {
  abstract has(permission: string): boolean;
}

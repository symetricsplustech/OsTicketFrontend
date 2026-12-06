export type MfaStepUpAction =
  | "organization.create"
  | "organization.impersonate"
  | "organization.suspend"
  | "organization.archive"
  | "organization.reactivate"
  | "user.deactivate"
  | "user.suspend"
  | "role.assign"
  | "permission.grant"
  | "access-policy.manage";

type MfaStepUpHandler = (action: MfaStepUpAction) => Promise<string>;

let handler: MfaStepUpHandler | null = null;
const pending = new Map<MfaStepUpAction, Promise<string>>();
let requestQueue: Promise<void> = Promise.resolve();

export function registerMfaStepUpHandler(
  nextHandler: MfaStepUpHandler,
): () => void {
  handler = nextHandler;
  return () => {
    if (handler === nextHandler) handler = null;
  };
}

export function requestMfaStepUp(action: MfaStepUpAction): Promise<string> {
  const existing = pending.get(action);
  if (existing) return existing;
  if (!handler) {
    return Promise.reject(
      new Error("MFA verification is required, but the verification dialog is unavailable."),
    );
  }

  const request = requestQueue.then(() => {
    if (!handler) {
      throw new Error(
        "MFA verification is required, but the verification dialog is unavailable.",
      );
    }
    return handler(action);
  });
  requestQueue = request.then(
    () => undefined,
    () => undefined,
  );
  void request.then(
    () => pending.delete(action),
    () => pending.delete(action),
  );
  pending.set(action, request);
  return request;
}

import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Field, Input } from "@components/common/ui";
import { Modal } from "@components/common/Modal";
import { API_URL, apiErrorMessage } from "@services/http";
import { TokenStore } from "@services/auth/tokenStore";
import {
  registerMfaStepUpHandler,
  type MfaStepUpAction,
} from "@services/auth/mfaStepUp";

interface PendingPrompt {
  action: MfaStepUpAction;
  resolve: (token: string) => void;
  reject: (error: Error) => void;
}

const ACTION_LABELS: Record<MfaStepUpAction, string> = {
  "organization.create": "create an organization",
  "organization.impersonate": "start an organization support session",
  "organization.suspend": "suspend an organization",
  "organization.archive": "archive an organization",
  "organization.reactivate": "reactivate an organization",
  "user.deactivate": "deactivate a user",
  "user.suspend": "suspend a user",
  "role.assign": "change user roles",
  "permission.grant": "change role permissions",
  "access-policy.manage": "manage access policies",
};

export function MfaStepUpDialog() {
  const [prompt, setPrompt] = useState<PendingPrompt | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const promptRef = useRef(prompt);
  promptRef.current = prompt;

  const requestCode = useCallback(
    (action: MfaStepUpAction) =>
      new Promise<string>((resolve, reject) => {
        setCode("");
        setError("");
        setPrompt({ action, resolve, reject });
      }),
    [],
  );

  useEffect(() => {
    const unregister = registerMfaStepUpHandler(requestCode);
    return () => {
      promptRef.current?.reject(
        new Error("MFA verification is no longer available."),
      );
      unregister();
    };
  }, [requestCode]);

  const close = () => {
    promptRef.current?.reject(new Error("MFA verification was cancelled."));
    setPrompt(null);
    setCode("");
    setError("");
  };

  const verify = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!prompt || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const accessToken = TokenStore.get();
      if (!accessToken) throw new Error("Your session has expired. Sign in again.");
      const response = await fetch(`${API_URL}/auth/mfa/step-up`, {
        method: "POST",
        headers: {
          authorization: `Bearer ${accessToken}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({ action: prompt.action, code }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(apiErrorMessage(body));
      const token = (body as { data?: { token?: unknown } })?.data?.token;
      if (typeof token !== "string" || !token) {
        throw new Error("The verification response did not contain a valid token.");
      }
      prompt.resolve(token);
      setPrompt(null);
      setCode("");
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Unable to verify your code. Try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!prompt) return null;

  return (
    <Modal
      isOpen
      onClose={close}
      title="Verify your identity"
      description={`Enter your authenticator code to ${ACTION_LABELS[prompt.action]}.`}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={close} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="mfa-step-up-form"
            disabled={submitting || code.trim().length < 6}
          >
            {submitting ? "Verifying…" : "Verify"}
          </Button>
        </>
      }
    >
      <form id="mfa-step-up-form" onSubmit={verify} className="space-y-4">
        <Field label="Authenticator or recovery code" htmlFor="mfa-step-up-code">
          <Input
            id="mfa-step-up-code"
            inputMode="text"
            autoComplete="one-time-code"
            autoFocus
            value={code}
            onChange={(event) => setCode(event.target.value)}
            required
            minLength={6}
            maxLength={12}
          />
        </Field>
        {error ? (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}

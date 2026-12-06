import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { AuthLayout } from "./AuthLayout";
import { Button, Field, Input } from "@components/common/ui";
import { useAppDispatch, useAppSelector } from "@store/hooks";
import { logout, selectAuth } from "@services/auth/authSlice";
import {
  apiErrorMessage,
  useRegistrationStatusQuery,
  useResendVerificationMutation,
  useVerifyEmailMutation,
} from "@services/auth";

function Alert({
  type,
  message,
}: {
  type: "error" | "success";
  message: string;
}) {
  const isError = type === "error";
  return (
    <div
      role="alert"
      className={`
        flex items-start gap-2.5 rounded-lg border p-3 text-sm
        ${isError
          ? "border-red-200 bg-red-50 text-red-700"
          : "border-emerald-200 bg-emerald-50 text-emerald-700"}
      `}
    >
      {isError ? (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      ) : (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
      )}
      <span>{message}</span>
    </div>
  );
}

export function VerifyEmailPage() {
  const dispatch = useAppDispatch();
  const auth = useAppSelector(selectAuth);
  const [params] = useSearchParams();
  const location = useLocation();
  const registrationFeedback = location.state as
    | {
        email?: string;
        registrationMessage?: string;
        verificationDeliveryStatus?: string;
      }
    | null;
  const token = params.get("token") ?? "";
  const [verifyEmail] = useVerifyEmailMutation();
  const [resendVerification] = useResendVerificationMutation();
  const { data: registrationStatus } = useRegistrationStatusQuery(undefined, {
    skip: !auth.token,
  });
  const [email, setEmail] = useState(
    registrationFeedback?.email ?? "",
  );
  const [status, setStatus] = useState<
    "idle" | "verifying" | "verified" | "requested" | "error"
  >("idle");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const verificationDelivery =
    registrationStatus?.data?.verificationDelivery ?? null;

  const deliveryStatusMessage =
    verificationDelivery?.status === "SENT"
      ? "The mail provider accepted this message. Check spam or contact your mail administrator if it is still missing."
      : verificationDelivery?.status === "FAILED"
        ? "The mail provider reported a failure. Ask your SaaS administrator to inspect the delivery log and provider configuration."
        : verificationDelivery?.status === "BOUNCED"
          ? "The receiving mail system rejected the message. Check the email address and ask your SaaS administrator to review provider logs."
        : verificationDelivery?.status === "SUPPRESSED"
          ? "Email delivery was suppressed because no provider was available. Ask your SaaS administrator to configure email delivery."
          : verificationDelivery?.status === "QUEUED"
            ? "The verification email is queued for delivery."
            : null;

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    setStatus("verifying");
    void (async () => {
      try {
        await verifyEmail({ token }).unwrap();
        if (!cancelled) {
          dispatch(logout());
          setStatus("verified");
          setMessage("Email verified. You can now sign in.");
        }
      } catch (err) {
        if (!cancelled) {
          setStatus("error");
          setMessage(
            apiErrorMessage((err as { data?: unknown })?.data) ||
              "Verification failed. Request a new link.",
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [dispatch, token, verifyEmail]);

  const handleResend = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage("");
    if (!email) {
      setMessage("Enter your business email address.");
      return;
    }
    setSubmitting(true);
    try {
      const response = await resendVerification({ email }).unwrap();
      setStatus("requested");
      setMessage(response.data.message);
    } catch (err) {
      setMessage(
        apiErrorMessage((err as { data?: unknown })?.data) ||
          "Unable to resend the verification email.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Verify your email"
      description={
        status === "verified"
          ? undefined
          : "Verify your business email address to activate your organization."
      }
      footer={
        <p>
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-medium text-brand-600 hover:underline"
          >
            Sign in
          </Link>
        </p>
      }
    >
      {status === "verified" ? (
        <Alert type="success" message={message} />
      ) : status === "error" ? (
        <Alert type="error" message={message} />
      ) : null}

      {registrationFeedback?.registrationMessage ? (
        <div
          role="status"
          className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700"
        >
          <p className="font-medium">
            Verification delivery:{" "}
            {registrationFeedback.verificationDeliveryStatus ?? "unknown"}
          </p>
          <p className="mt-1">{registrationFeedback.registrationMessage}</p>
        </div>
      ) : null}

      {status === "verified" ? (
        <p className="text-sm text-slate-600">
          Return to <Link to="/login" className="font-medium text-brand-600 hover:underline">
            sign in
          </Link>
          with your verified account.
        </p>
      ) : (
        <form onSubmit={handleResend} className="space-y-5" noValidate>
          <p className="text-sm text-slate-600">
            Check your inbox and spam folder for a verification link sent to{" "}
            <span className="font-medium">{email || "your business email"}</span>.
            If no message arrives, request another and check the delivery status
            below.
          </p>
          <Field label="Resend verification to" htmlFor="resend-email">
            <Input
              id="resend-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              placeholder="admin@acmetech.io"
              required
            />
          </Field>
          <Button
            type="submit"
            loading={submitting && status !== "requested"}
            className="w-full"
          >
            {status === "requested" ? "Request received" : "Resend verification email"}
          </Button>
          {message && !status.startsWith("ver") ? (
            <p className="text-sm text-slate-500">{message}</p>
          ) : null}
          {deliveryStatusMessage ? (
            <div
              role="status"
              className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700"
            >
              <p className="font-medium">
                Latest verification email: {verificationDelivery?.status}
              </p>
              <p className="mt-1">{deliveryStatusMessage}</p>
            </div>
          ) : null}
        </form>
      )}
    </AuthLayout>
  );
}

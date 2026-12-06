import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle } from "lucide-react";
import { AuthLayout } from "./AuthLayout";
import { Button, Field, Input, Select } from "@components/common/ui";
import { PasswordInput } from "@components/common/PasswordInput";
import {
  apiErrorMessage,
  useAcceptInvitationMutation,
  useRegisterOrganizationMutation,
} from "@services/auth";

type RegistrationForm = {
  organizationName: string;
  adminFullName: string;
  businessEmail: string;
  businessPhone: string;
  country: string;
  password: string;
  confirmPassword: string;
  terms: boolean;
};

const INITIAL_FORM: RegistrationForm = {
  organizationName: "",
  adminFullName: "",
  businessEmail: "",
  businessPhone: "",
  country: "India",
  password: "",
  confirmPassword: "",
  terms: false,
};

const COUNTRIES = [
  "India",
  "United States",
  "Canada",
  "United Kingdom",
  "Australia",
] as const;

function splitName(fullName: string): { firstName: string; lastName: string } {
  const trimmed = fullName.trim();
  const space = trimmed.indexOf(" ");
  if (space === -1) return { firstName: trimmed, lastName: trimmed };
  return {
    firstName: trimmed.slice(0, space).trim(),
    lastName: trimmed.slice(space + 1).trim(),
  };
}

function Alert({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";

  const [form, setForm] = useState<RegistrationForm>(INITIAL_FORM);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [invitationPassword, setInvitationPassword] = useState("");
  const [invitationConfirmPassword, setInvitationConfirmPassword] = useState("");
  const [activationError, setActivationError] = useState<string | null>(null);

  const [registerOrganization] = useRegisterOrganizationMutation();
  const [acceptInvitation] = useAcceptInvitationMutation();

  // A `?token=` URL is an invitation acceptance: set a password to activate.
  if (token) {
    const handleAccept = async (event: React.FormEvent) => {
      event.preventDefault();
      setActivationError(null);
      if (!invitationPassword.trim()) {
        setActivationError("Password is required.");
        return;
      }
      if (invitationPassword !== invitationConfirmPassword) {
        setActivationError("Passwords do not match.");
        return;
      }
      try {
        await acceptInvitation({ token, password: invitationPassword }).unwrap();
        navigate("/login", { replace: true });
      } catch (err) {
        setActivationError(
          apiErrorMessage((err as { data?: unknown })?.data),
        );
      }
    };

    return (
      <AuthLayout
        title="Activate your account"
        description="Set a password to accept your invitation."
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
        <p>
          Account creation is invitation-only. Open the activation link from
          your invitation email to continue.
        </p>
        {activationError ? (
          <Alert message={activationError} />
        ) : null}
        <form onSubmit={handleAccept} className="space-y-5" noValidate>
          <h2 className="text-xl font-bold mb-4">Set your password</h2>
          <Field label="New password" htmlFor="password" required>
            <PasswordInput
              id="password"
              value={invitationPassword}
              onChange={(event) => setInvitationPassword(event.target.value)}
              autoComplete="new-password"
              minLength={12}
              placeholder="Use at least 12 characters"
              required
            />
          </Field>
          <Field label="Confirm password" htmlFor="confirmPassword" required>
            <PasswordInput
              id="confirmPassword"
              value={invitationConfirmPassword}
              onChange={(event) =>
                setInvitationConfirmPassword(event.target.value)
              }
              autoComplete="new-password"
              minLength={12}
              placeholder="Use at least 12 characters"
              required
            />
          </Field>
          <Button type="submit" loading={submitting} className="w-full">
            Activate account
          </Button>
        </form>
      </AuthLayout>
    );
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!form.organizationName.trim()) {
      setError("Organization / company name is required.");
      return;
    }
    if (!form.adminFullName.trim()) {
      setError("Organization admin full name is required.");
      return;
    }
    if (!/\S+@\S+\.\S+/.test(form.businessEmail)) {
      setError("A valid business email is required.");
      return;
    }
    if (form.password.length < 12) {
      setError("Password must be at least 12 characters.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!form.terms) {
      setError("You must agree to the Terms of Service and Privacy Policy.");
      return;
    }

    setSubmitting(true);
    const { firstName, lastName } = splitName(form.adminFullName);
    try {
      const result = await registerOrganization(
        {
          name: form.organizationName.trim(),
          adminFirstName: firstName,
          adminLastName: lastName,
          adminEmail: form.businessEmail.trim().toLowerCase(),
          password: form.password,
          metadata: {
            phone: form.businessPhone.trim(),
            country: form.country,
          },
        },
      ).unwrap();
      navigate("/verify-email", {
        replace: true,
        state: {
          email: form.businessEmail.trim().toLowerCase(),
          registrationMessage: result.data.message,
          verificationDeliveryStatus:
            result.data.verificationDeliveryStatus,
        },
      });
    } catch (err) {
      setError(apiErrorMessage((err as { data?: unknown })?.data));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create Your Organization"
      description="Set up your organization and invite your first administrator"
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
      {error ? <Alert message={error} /> : null}

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <h2 className="text-xl font-bold mb-4">Create Your Organization</h2>

        <Field
          label="Organization / Company Name"
          htmlFor="organizationName"
          required
        >
          <Input
            id="organizationName"
            type="text"
            value={form.organizationName}
            onChange={(event) =>
              setForm({ ...form, organizationName: event.target.value })
            }
            autoComplete="organization"
            placeholder="e.g., Acme Technologies"
            required
          />
        </Field>

        <Field label="Organization Admin Full Name" htmlFor="adminFullName" required>
          <Input
            id="adminFullName"
            type="text"
            value={form.adminFullName}
            onChange={(event) =>
              setForm({ ...form, adminFullName: event.target.value })
            }
            autoComplete="name"
            placeholder="e.g., John Doe"
            required
          />
        </Field>

        <Field label="Business Email" htmlFor="businessEmail" required>
          <Input
            id="businessEmail"
            type="email"
            value={form.businessEmail}
            onChange={(event) =>
              setForm({ ...form, businessEmail: event.target.value })
            }
            autoComplete="email"
            placeholder="admin@acmetech.io"
            required
          />
        </Field>

        <Field label="Business Phone" htmlFor="businessPhone">
          <Input
            id="businessPhone"
            type="tel"
            value={form.businessPhone}
            onChange={(event) =>
              setForm({ ...form, businessPhone: event.target.value })
            }
            autoComplete="tel"
            placeholder="+1 (555) 123-4567"
          />
        </Field>

        <Field label="Country" htmlFor="country" required>
          <Select
            id="country"
            value={form.country}
            onChange={(event) =>
              setForm({ ...form, country: event.target.value })
            }
            required
          >
            {COUNTRIES.map((country) => (
              <option key={country} value={country}>
                {country}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Password" htmlFor="password" required>
          <PasswordInput
            id="password"
            value={form.password}
            onChange={(event) =>
              setForm({ ...form, password: event.target.value })
            }
            autoComplete="new-password"
            minLength={12}
            placeholder="••••••••••••"
            required
          />
        </Field>

        <Field label="Confirm Password" htmlFor="confirmPassword" required>
          <PasswordInput
            id="confirmPassword"
            value={form.confirmPassword}
            onChange={(event) =>
              setForm({ ...form, confirmPassword: event.target.value })
            }
            autoComplete="new-password"
            minLength={12}
            placeholder="••••••••••••"
            required
          />
        </Field>

        <Field className="flex items-start gap-2">
          <input
            id="terms"
            type="checkbox"
            checked={form.terms}
            onChange={(event) =>
              setForm({ ...form, terms: event.target.checked })
            }
            className="rounded-md border border-gray-300 focus:border-blue-500 focus:ring-blue-500 mt-0.5 shrink-0"
            required
          />
          <label
            htmlFor="terms"
            className="text-sm text-slate-700 leading-6 cursor-pointer"
          >
            I agree to the Terms of Service and Privacy Policy.
          </label>
        </Field>

        <Button type="submit" loading={submitting} className="w-full">
          {submitting ? "Creating organization" : "Create Organization"}
        </Button>
      </form>
    </AuthLayout>
  );
}

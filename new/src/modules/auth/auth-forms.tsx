"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Role } from "@/domain/types";
import type { Locale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { goToCabinet } from "@/shared/lib/admin";
import { localizedPath } from "@/shared/lib/paths";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/primitives";
import { PhoneInput } from "@/shared/ui/phone-input";
import { useAuth } from "@/modules/auth/auth-context";

const fieldClass =
  "w-full rounded-2xl border border-line bg-[#fbf6ef] px-4 py-3 text-base text-ink outline-none transition placeholder:text-ink-soft/70 focus:border-brand/40 focus:ring-2 focus:ring-brand/15";

type SmsStep = "phone" | "code" | "profile";

function RolePicker({
  locale,
  role,
  onChange,
}: {
  locale: string;
  role: Role;
  onChange: (role: Role) => void;
}) {
  const dictionary = getDictionary(locale as Locale);
  return (
    <div className="grid grid-cols-2 gap-2">
      {(["client", "vendor"] as const).map((item) => (
        <button
          type="button"
          key={item}
          onClick={() => onChange(item)}
          className={cn("rounded-2xl px-3 py-3 text-sm", role === item ? "chip-on" : "bg-brand-soft text-ink")}
        >
          {item === "client" ? dictionary.auth.client : dictionary.auth.vendor}
        </button>
      ))}
    </div>
  );
}

function PhoneAuthFlow({
  locale,
  onSuccess,
  onStepChange,
  defaultRole = "client",
}: {
  locale: string;
  onSuccess: (role: Role) => void;
  onStepChange?: (step: SmsStep) => void;
  defaultRole?: Role;
}) {
  const dictionary = getDictionary(locale as Locale);
  const { verifySms, sendSms, register } = useAuth();
  const [step, setStep] = useState<SmsStep>("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>(defaultRole);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [lastRoleKey, setLastRoleKey] = useState(`${defaultRole}:${step}`);
  if (lastRoleKey !== `${defaultRole}:${step}`) {
    setLastRoleKey(`${defaultRole}:${step}`);
    if (step !== "profile") setRole(defaultRole);
  }

  function go(next: SmsStep) {
    setStep(next);
    onStepChange?.(next);
  }

  async function sendCode(nextPhone = phone) {
    setBusy(true);
    setError("");
    try {
      const result = await sendSms(nextPhone, locale);
      if (!result.ok) {
        setError(dictionary.auth.errorPhone);
        return false;
      }
      setPhone(result.phone);
      setCode("");
      go("code");
      return true;
    } finally {
      setBusy(false);
    }
  }

  if (step === "profile") {
    return (
      <form
        className="mt-5 space-y-4"
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          setError("");
          try {
            const result = await register({ name: name.trim(), email, phone, role, code }, locale);
            if (result.error === "phone") {
              setError(dictionary.auth.errorPhoneTaken);
              return;
            }
            if (result.error === "email") {
              setError(dictionary.auth.errorEmailTaken);
              return;
            }
            if (result.error === "invalid") {
              setError(dictionary.auth.errorPhone);
              return;
            }
            if (result.error === "code") {
              setError(dictionary.auth.errorSms);
              return;
            }
            if (!result.user) return;
            onSuccess(result.user.role);
          } finally {
            setBusy(false);
          }
        }}
      >
        <p className="text-sm text-ink-soft">{dictionary.auth.completeProfile}</p>
        <label className="block text-sm">
          {dictionary.auth.phone}
          <PhoneInput readOnly value={phone} className={cn(fieldClass, "mt-1.5 bg-[#f3eee6]")} />
        </label>
        <RolePicker locale={locale} role={role} onChange={setRole} />
        <input
          required
          autoFocus
          placeholder={dictionary.auth.name}
          value={name}
          onChange={(event) => setName(event.target.value)}
          className={fieldClass}
        />
        <input
          type="email"
          placeholder={dictionary.auth.emailOptional}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={fieldClass}
        />
        {error ? <p className="text-sm text-red-700">{error}</p> : null}
        <Button type="submit" className="w-full" disabled={busy}>
          {dictionary.auth.finishRegister}
        </Button>
      </form>
    );
  }

  if (step === "code") {
    return (
      <form
        className="mt-5 space-y-4"
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          setError("");
          try {
            const result = await verifySms(phone, code, locale);
            if (!result.ok) {
              setError(dictionary.auth.errorSms);
              return;
            }
            if (result.needProfile) {
              setPhone(result.phone);
              go("profile");
              return;
            }
            onSuccess(result.user.role);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="block text-sm">
          {dictionary.auth.phone}
          <PhoneInput readOnly value={phone} className={cn(fieldClass, "mt-1.5 bg-[#f3eee6]")} />
        </label>
        <label className="block text-sm">
          {dictionary.auth.smsCode}
          <input
            autoFocus
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            placeholder={dictionary.auth.smsCode}
            className={cn(fieldClass, "mt-1.5")}
          />
        </label>
        <p className="text-sm text-ink-soft">{dictionary.auth.codeSent}</p>
        {error ? <p className="text-sm text-red-700">{error}</p> : null}
        <Button type="submit" className="w-full" disabled={busy}>
          {dictionary.auth.verifyLogin}
        </Button>
        <div className="flex justify-between text-sm">
          <button
            type="button"
            className="text-ink-soft underline-offset-2 hover:underline"
            onClick={() => {
              setCode("");
              setError("");
              go("phone");
            }}
          >
            {dictionary.auth.changeNumber}
          </button>
          <button
            type="button"
            className="text-ink-soft underline-offset-2 hover:underline"
            onClick={() => sendCode(phone)}
          >
            {dictionary.auth.resendCode}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form
      className="mt-5 space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        sendCode();
      }}
    >
      <label className="block text-sm">
        {dictionary.auth.phone}
        <PhoneInput
          required
          autoFocus
          value={phone}
          onChange={setPhone}
          className={cn(fieldClass, "mt-1.5")}
        />
      </label>
      <p className="text-sm text-ink-soft">{dictionary.auth.smsNewHint}</p>
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      <Button type="submit" className="w-full" disabled={busy}>
        {dictionary.auth.sendCode}
      </Button>
    </form>
  );
}

function useCabinetRedirect(locale: string) {
  const { user, ready } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (ready && user) goToCabinet(locale, user.role, (path) => router.replace(path));
  }, [ready, user, locale, router]);

  return Boolean(ready && user);
}

export function LoginForm({ locale }: { locale: string }) {
  const dictionary = getDictionary(locale as Locale);
  const { login } = useAuth();
  const router = useRouter();
  const busy = useCabinetRedirect(locale);
  const [tab, setTab] = useState<"password" | "sms">("sms");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [smsStep, setSmsStep] = useState<SmsStep>("phone");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function succeed(nextRole: Role) {
    goToCabinet(locale, nextRole, (path) => router.push(path));
  }

  if (busy) return null;

  const extras = smsStep !== "profile";

  return (
    <div className="mt-8 rounded-[2rem] bg-gradient-to-b from-white to-[#fbf6ef] p-8 shadow-glow ring-1 ring-white/80">
      {extras ? (
        <div className="flex rounded-full bg-[#fbf6ef] p-1 ring-1 ring-line">
          {(["sms", "password"] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setTab(item);
                setError("");
                setSmsStep("phone");
              }}
              className={cn("flex-1 rounded-full px-4 py-2 text-sm", tab === item ? "chip-on" : "text-ink-soft")}
            >
              {item === "password" ? dictionary.auth.tabPassword : dictionary.auth.tabSms}
            </button>
          ))}
        </div>
      ) : null}

      {tab === "password" && extras ? (
        <form
          className="mt-5 space-y-4"
          onSubmit={async (event) => {
            event.preventDefault();
            setSubmitting(true);
            setError("");
            try {
              const user = await login(identifier, password, locale);
              if (!user) {
                setError(dictionary.auth.error);
                return;
              }
              succeed(user.role);
            } finally {
              setSubmitting(false);
            }
          }}
        >
          <label className="block text-sm">
            {dictionary.auth.emailOrPhone}
            <input
              required
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              placeholder={dictionary.auth.emailOrPhone}
              className={cn(fieldClass, "mt-1.5")}
            />
          </label>
          <label className="block text-sm">
            {dictionary.auth.password}
            <input
              required
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={dictionary.auth.passwordPlaceholder}
              className={cn(fieldClass, "mt-1.5")}
            />
          </label>
          {error ? <p className="text-sm text-red-700">{error}</p> : null}
          <Button type="submit" className="w-full" disabled={submitting}>
            {dictionary.auth.submitLogin}
          </Button>
        </form>
      ) : (
        <PhoneAuthFlow
          key={tab}
          locale={locale}
          onSuccess={succeed}
          onStepChange={setSmsStep}
        />
      )}

      {extras ? (
        <p className="mt-5 text-center text-sm text-ink-soft">
          {dictionary.auth.noAccount}{" "}
          <a href={localizedPath(locale, "/auth/register")} className="text-ink underline-offset-2 hover:underline">
            {dictionary.nav.register}
          </a>
        </p>
      ) : null}
    </div>
  );
}

export function RegisterForm({ locale }: { locale: string }) {
  const dictionary = getDictionary(locale as Locale);
  const router = useRouter();
  const busy = useCabinetRedirect(locale);
  const [smsStep, setSmsStep] = useState<SmsStep>("phone");
  const [socialRole, setSocialRole] = useState<Role>("client");

  function succeed(nextRole: Role) {
    goToCabinet(locale, nextRole, (path) => router.push(path));
  }

  if (busy) return null;

  return (
    <div className="mt-8 rounded-[2rem] bg-gradient-to-b from-white to-[#fbf6ef] p-8 shadow-glow ring-1 ring-white/80">
      {smsStep !== "profile" ? (
        <div className="mb-1">
          <RolePicker locale={locale} role={socialRole} onChange={setSocialRole} />
        </div>
      ) : null}
      <PhoneAuthFlow locale={locale} onSuccess={succeed} onStepChange={setSmsStep} defaultRole={socialRole} />
      {smsStep !== "profile" ? (
        <p className="mt-5 text-center text-sm text-ink-soft">
          {dictionary.auth.hasAccount}{" "}
          <a href={localizedPath(locale, "/auth/login")} className="text-ink underline-offset-2 hover:underline">
            {dictionary.nav.login}
          </a>
        </p>
      ) : null}
    </div>
  );
}

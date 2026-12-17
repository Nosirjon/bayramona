import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "@/modules/auth/auth-context";
import { sendSmsRequest } from "@/modules/auth/auth.api";
import { isValidPhone } from "@/modules/auth/phone";
import { locales, type Locale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { uzText } from "@/shared/i18n/uzbek";
import { cn } from "@/shared/lib/cn";
import { localizedPath } from "@/shared/lib/paths";
import { PhoneInput } from "@/shared/ui/phone-input";
import { Button } from "@/shared/ui/primitives";
import { connectionError } from "./overrides/client";
import { navigate } from "./router";
import { appTexts } from "./texts";

const field =
  "mt-1.5 w-full rounded-2xl border border-line bg-[#fbf6ef] px-4 py-3 text-base text-ink outline-none placeholder:text-ink-soft/70 focus:border-brand/40 focus:ring-2 focus:ring-brand/15";
const textButton = "py-2 text-sm text-ink-soft underline underline-offset-2 disabled:no-underline disabled:opacity-60";
const languageNames: Record<Locale, string> = { ru: "Рус", uz: uzText("O‘zb"), en: "Eng" };

type Step = "phone" | "code" | "name" | "password";

/** Sign-in for vendors: a code by SMS, or a login and password. A new number becomes a vendor. */
export function Login({ locale }: { locale: Locale }) {
  const { user, ready, login, verifySms, register } = useAuth();
  const copy = getDictionary(locale).auth;
  const t = appTexts[locale];
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (ready && user) navigate(localizedPath(locale, "/vendor/services"), true);
  }, [ready, user, locale]);

  useEffect(() => {
    if (!wait) return;
    const timer = window.setTimeout(() => setWait(wait - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  function go(next: Step) {
    setError("");
    setStep(next);
  }

  async function sendCode() {
    if (!isValidPhone(phone)) return copy.errorPhone;
    const result = await sendSmsRequest(phone, locale);
    if (!result.ok) return result.error.message;
    setPhone(result.data.phone);
    setCode("");
    setWait(60);
    setStep("code");
  }

  async function checkCode() {
    const result = await verifySms(phone, code, locale);
    if (!result.ok) return copy.errorSms;
    if (result.needProfile) setStep("name");
  }

  async function createVendor() {
    const result = await register({ name: name.trim(), email: "", phone, role: "vendor", code }, locale);
    if (result.error === "phone") return copy.errorPhoneTaken;
    if (result.error === "code") return copy.errorSms;
    if (result.error) return copy.errorPhone;
  }

  async function checkPassword() {
    if (!(await login(identifier.trim(), password, locale))) return copy.error;
  }

  /** Runs a step; what it returns is the error to show. */
  async function run(action: () => Promise<string | undefined>) {
    if (busy) return;
    setBusy(true);
    setError("");
    const message = await action();
    setBusy(false);
    if (message) setError(connectionError || message);
  }

  const actions: Record<Step, () => Promise<string | undefined>> = { phone: sendCode, code: checkCode, name: createVendor, password: checkPassword };
  const submitLabels: Record<Step, string> = { phone: copy.sendCode, code: copy.verifyLogin, name: copy.finishRegister, password: copy.submitLogin };

  if (!ready || user) return null;

  return (
    <main className="app-page mx-auto flex min-h-dvh max-w-md flex-col px-5">
      <div className="flex justify-end gap-1 pt-3">
        {locales.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={item === locale}
            onClick={() => navigate(localizedPath(item, "/auth/login"), true)}
            className={cn("rounded-full px-3 py-2 text-sm font-semibold", item === locale ? "bg-ink text-white" : "text-ink-soft")}
          >
            {languageNames[item]}
          </button>
        ))}
      </div>
      <div className="flex flex-1 flex-col justify-center py-8">
        <div className="flex items-center gap-2.5">
          <img src="/logo.svg" alt="Bayramona" className="h-9 w-auto" />
          <span className="rounded-md bg-ink px-2 py-0.5 text-sm font-semibold tracking-wider text-white">CRM</span>
        </div>
        <h1 className="mt-7 text-3xl font-bold tracking-tight text-ink">{copy.loginTitle}</h1>
        <p className="mt-1.5 text-[15px] text-ink-soft">{step === "name" ? t.newVendor : t.lead}</p>

        <form
          className="mt-6 space-y-4"
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            void run(actions[step]);
          }}
        >
          {step === "phone" ? (
            <label className="block text-sm">
              {copy.phone}
              <PhoneInput required value={phone} onChange={setPhone} className={field} />
              <span className="mt-2 block text-[13px] text-ink-soft">{copy.smsNewHint}</span>
            </label>
          ) : null}
          {step === "code" ? (
            <label className="block text-sm">
              {copy.smsCode}
              <input
                autoFocus
                required
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                inputMode="numeric"
                autoComplete="one-time-code"
                className={cn(field, "text-center text-2xl font-bold tracking-[0.3em]")}
              />
              <span className="mt-2 block text-[13px] text-ink-soft">
                {copy.codeSent}: {phone}
              </span>
            </label>
          ) : null}
          {step === "name" ? (
            <label className="block text-sm">
              {t.vendorName}
              <input autoFocus required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} autoComplete="organization" className={field} />
            </label>
          ) : null}
          {step === "password" ? (
            <>
              <label className="block text-sm">
                {copy.emailOrPhone}
                <input required value={identifier} onChange={(event) => setIdentifier(event.target.value)} autoComplete="username" autoCapitalize="none" className={field} />
              </label>
              <label className="block text-sm">
                {copy.password}
                <input required type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" className={field} />
              </label>
            </>
          ) : null}

          {error ? (
            <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </p>
          ) : null}
          <Button type="submit" className="w-full" disabled={busy}>
            {submitLabels[step]}
          </Button>
        </form>

        <div className="mt-3 flex flex-wrap justify-between gap-x-4">
          {step === "code" ? (
            <>
              <button type="button" className={textButton} onClick={() => go("phone")}>
                {copy.changeNumber}
              </button>
              <button type="button" className={textButton} disabled={busy || wait > 0} onClick={() => void run(sendCode)}>
                {copy.resendCode}
                {wait ? ` (${wait})` : ""}
              </button>
            </>
          ) : null}
          {step === "phone" || step === "password" ? (
            <button type="button" className={cn(textButton, "mx-auto")} onClick={() => go(step === "phone" ? "password" : "phone")}>
              {step === "phone" ? t.byPassword : t.bySms}
            </button>
          ) : null}
        </div>
      </div>
    </main>
  );
}

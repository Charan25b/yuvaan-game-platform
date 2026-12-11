"use client";

import gsap from "gsap";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { BadgePill } from "@/components/ui/BadgePill";
import { Button } from "@/components/ui/Button";
import { ComicPanelCard } from "@/components/ui/ComicPanelCard";
import { AlertIcon, Icon } from "@/components/ui/Icons";
import { getAuthGateConfig, loginWithCredentials, registerStudentAccount, requestCredentialReset } from "@/services/authService";
import { useReducedMotionPreference } from "@/lib/usePrefersReducedMotion";
import { useMockSession } from "@/mock-data/MockSessionContext";
import styles from "./AuthGateView.module.css";

type AuthMode = "login" | "register" | "forgot";

export function AuthGateView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    snapshot,
    isSimulatedNetworkFailure,
    applyAuthSession,
    reducedMotion: sessionReducedMotion,
  } = useMockSession();

  const reducedMotion = useReducedMotionPreference(sessionReducedMotion);

  const authConfig = getAuthGateConfig();
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [credential, setCredential] = useState("");
  const [confirmCredential, setConfirmCredential] = useState("");
  const [showCredential, setShowCredential] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  const bodyRef = useRef<HTMLDivElement | null>(null);
  const sessionExpired = searchParams.get("reason") === "session-expired";
  const forceNetworkFail = isSimulatedNetworkFailure;

  useEffect(() => {
    if (reducedMotion || !bodyRef.current) {
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        bodyRef.current,
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.18, ease: "power2.out" }
      );
    });

    return () => ctx.revert();
  }, [mode, reducedMotion]);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage(null);
    setResetMessage(null);
    setShowCredential(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setResetMessage(null);

    try {
      if (mode === "login") {
        const nextSnapshot = await loginWithCredentials(
          email,
          credential,
          forceNetworkFail
        );
        applyAuthSession(nextSnapshot);
        router.push(nextSnapshot.hasCompletedOnboarding ? "/" : "/onboarding");
        return;
      }

      if (mode === "register") {
        const nextSnapshot = await registerStudentAccount(
          email,
          credential,
          confirmCredential,
          forceNetworkFail
        );
        applyAuthSession(nextSnapshot);
        router.push("/onboarding");
        return;
      }

      const result = await requestCredentialReset(email, forceNetworkFail);
      setResetMessage(result.message);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to complete simulated request."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.stack}>
      <ComicPanelCard>
        <div className={styles.stack}>
          {mode !== "forgot" ? (
            <div className={styles.modeTabs} role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "login"}
                className={`${styles.modeTab} ${mode === "login" ? styles.modeTabActive : ""}`}
                onClick={() => switchMode("login")}
                disabled={isSubmitting}
              >
                Log In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "register"}
                className={`${styles.modeTab} ${mode === "register" ? styles.modeTabActive : ""}`}
                onClick={() => switchMode("register")}
                disabled={isSubmitting}
              >
                Register
              </button>
            </div>
          ) : null}

          <div ref={bodyRef} className={styles.stack}>
            <div className={styles.headingBlock}>
              <div>
                <BadgePill tone="info">Mock Student Gate</BadgePill>
              </div>
              <h1 className={styles.title}>
                {mode === "login"
                  ? "Enter the Quest"
                  : mode === "register"
                    ? "Create Student Pass"
                    : "Recover Access"}
              </h1>
              <p className={styles.subtitle}>
                {mode === "login"
                  ? "Sign in to continue your Yuvaan 2027 campus progress."
                  : mode === "register"
                    ? "Start at Level 0 with full access to every mini-game."
                    : "Enter your college email to simulate credential recovery."}
              </p>
            </div>

            {sessionExpired ? (
              <div className={`${styles.alertBox} ${styles.alertWarning}`} role="status">
                <AlertIcon style={{ width: 17, height: 17, flexShrink: 0 }} />
                <span>Your session expired. Sign in again to continue your quest.</span>
              </div>
            ) : null}

            {errorMessage ? (
              <div className={`${styles.alertBox} ${styles.alertError}`} role="alert">
                <AlertIcon style={{ width: 17, height: 17, flexShrink: 0 }} />
                <span>{errorMessage}</span>
              </div>
            ) : null}

            {resetMessage ? (
              <div className={`${styles.alertBox} ${styles.alertSuccess}`} role="status">
                <span>{resetMessage}</span>
              </div>
            ) : null}

            <form className={styles.form} onSubmit={(e) => void handleSubmit(e)} noValidate>
              <div className={styles.field}>
                <label className={styles.label} htmlFor="auth-email">
                  College Email
                </label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  className={styles.input}
                  placeholder={authConfig.emailPlaceholder}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isSubmitting}
                  required
                />
                <span className={styles.helperText}>{authConfig.domainHint}</span>
              </div>

              {mode !== "forgot" ? (
                <div className={styles.field}>
                  <div className={styles.labelRow}>
                    <label className={styles.label} htmlFor="auth-credential">
                      Passcode / Password
                    </label>
                    {mode === "login" ? (
                      <button
                        type="button"
                        className={styles.inlineLink}
                        onClick={() => switchMode("forgot")}
                        disabled={isSubmitting}
                      >
                        Forgot password?
                      </button>
                    ) : null}
                  </div>
                  <div className={styles.inputWrap}>
                    <input
                      id="auth-credential"
                      name="credential"
                      type={showCredential ? "text" : "password"}
                      autoComplete={
                        mode === "login" ? "current-password" : "new-password"
                      }
                      className={`${styles.input} ${styles.inputWithToggle}`}
                      placeholder={
                        mode === "login" ? "Enter passcode" : "At least 6 characters"
                      }
                      value={credential}
                      onChange={(e) => setCredential(e.target.value)}
                      disabled={isSubmitting}
                      required
                    />
                    <button
                      type="button"
                      className={styles.toggleBtn}
                      onClick={() => setShowCredential((prev) => !prev)}
                      aria-label={showCredential ? "Hide passcode" : "Show passcode"}
                    >
                      <Icon name={showCredential ? "eye-off" : "eye"} size={15} />
                      <span>{showCredential ? "Hide" : "Show"}</span>
                    </button>
                  </div>
                </div>
              ) : null}

              {mode === "register" ? (
                <div className={styles.field}>
                  <label className={styles.label} htmlFor="auth-confirm-credential">
                    Confirm Passcode / Password
                  </label>
                  <input
                    id="auth-confirm-credential"
                    name="confirmCredential"
                    type={showCredential ? "text" : "password"}
                    autoComplete="new-password"
                    className={styles.input}
                    placeholder="Re-enter passcode"
                    value={confirmCredential}
                    onChange={(e) => setConfirmCredential(e.target.value)}
                    disabled={isSubmitting}
                    required
                  />
                </div>
              ) : null}

              <Button type="submit" variant="primary" size="lg" fullWidth isLoading={isSubmitting}>
                {isSubmitting
                  ? mode === "login"
                    ? "Signing In..."
                    : mode === "register"
                      ? "Creating Account..."
                      : "Sending..."
                  : mode === "login"
                    ? "Log In to Yuvaan"
                    : mode === "register"
                      ? "Create Account"
                      : "Send Reset Link"}
              </Button>

              {mode === "forgot" ? (
                <Button
                  type="button"
                  variant="secondary"
                  fullWidth
                  onClick={() => switchMode("login")}
                  disabled={isSubmitting}
                >
                  Back to Log In
                </Button>
              ) : null}
            </form>

            <p className={styles.adaptableNote}>{authConfig.authMethodNote}</p>
          </div>
        </div>
      </ComicPanelCard>

      <div className={styles.footerLinks}>
        <Link href="/" className={styles.footerLink}>
          <Icon name="arrow-left" size={15} />
          <span>{snapshot.isAuthenticated ? "Return to Game Home" : "Preview Platform Shell"}</span>
        </Link>
        <Link href="/rules" className={styles.footerLink}>
          Rules &amp; How to Play
        </Link>
      </div>
    </div>
  );
}

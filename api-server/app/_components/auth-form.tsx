"use client";

// ログイン画面・新規登録画面のフォーム（メールアドレスとパスワード）
// - ログイン … next-auth の signIn("credentials") を呼ぶ
// - 新規登録 … POST /api/v1/users で登録してから、そのままログインする

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { errorMessage, registerUser } from "@/lib/api-client";

import { ErrorNotice } from "./error-notice";

type Props = { mode: "login" | "signup" };

const PASSWORD_MIN_LENGTH = 8;

// signIn が返すエラー（lib/auth.ts の authorize の結果）を、画面に出す文に直す
function signInErrorMessage(error: string): string {
  if (error === "RATE_LIMITED") return "ログインの試行が多すぎます。しばらく時間をおいてから、もう一度お試しください。";
  return "メールアドレスかパスワードが違います。";
}

export function AuthForm({ mode }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const isSignup = mode === "signup";
  const passwordTooShort = isSignup && password.length > 0 && password.length < PASSWORD_MIN_LENGTH;

  // 画面を開いたら、すぐ入力できるようにメールアドレス欄にカーソルを置く
  useEffect(() => {
    emailRef.current?.focus();
  }, []);

  // エラーが出たら、もう一度入力しやすいようパスワード欄に戻る（入力欄が押せる状態に戻ってから）
  useEffect(() => {
    if (error && !loading) passwordRef.current?.focus();
  }, [error, loading]);

  const fail = (message: string) => {
    setError(message);
    setLoading(false);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);
    const trimmedEmail = email.trim();

    if (isSignup) {
      try {
        await registerUser(trimmedEmail, password);
      } catch (e) {
        fail(errorMessage(e));
        return;
      }
    }

    let result: Awaited<ReturnType<typeof signIn>>;
    try {
      result = await signIn("credentials", { email: trimmedEmail, password, redirect: false });
    } catch (e) {
      fail(errorMessage(e));
      return;
    }
    if (!result || result.error) {
      // 登録はできたのにログインだけ失敗したときは、もう一度「登録」させず、ログイン画面へ案内する
      fail(
        isSignup
          ? "登録は完了しましたが、ログインできませんでした。ログイン画面からログインしてください。"
          : signInErrorMessage(result?.error ?? ""),
      );
      return;
    }
    // Cookie にログイン状態が入ったので、クイズ画面をサーバーから読み直す。
    // 画面が切り替わるまでボタンは押せないままにする（二重送信を防ぐ）
    window.location.assign("/");
  };

  return (
    <section className="card">
      <p className="eyebrow">SOCCER QUIZ</p>
      <h1>{isSignup ? "新規登録" : "ログイン"}</h1>
      <p className="lead">
        {isSignup
          ? "メールアドレスとパスワードを登録すると、クイズに挑戦できます。"
          : "メールアドレスとパスワードでログインしてください。"}
      </p>

      <ErrorNotice message={error} />

      <form className="auth-form" onSubmit={submit} aria-busy={loading}>
        <label className="field">
          <span className="field-label">メールアドレス</span>
          <input
            ref={emailRef}
            className="field-input"
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            spellCheck={false}
            required
            disabled={loading}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>

        <div className="field">
          <label className="field-label" htmlFor="password">
            パスワード{isSignup && <span className="field-hint">（{PASSWORD_MIN_LENGTH}文字以上）</span>}
          </label>
          <div className="password-box">
            <input
              ref={passwordRef}
              id="password"
              className="field-input"
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete={isSignup ? "new-password" : "current-password"}
              autoCapitalize="none"
              spellCheck={false}
              required
              minLength={isSignup ? PASSWORD_MIN_LENGTH : undefined}
              disabled={loading}
              aria-describedby={isSignup ? "password-count" : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              className="password-toggle"
              type="button"
              aria-controls="password"
              aria-pressed={showPassword}
              onClick={() => setShowPassword((v) => !v)}
            >
              {showPassword ? "隠す" : "表示"}
            </button>
          </div>
          {isSignup && (
            <span id="password-count" className={`field-count${passwordTooShort ? " is-short" : ""}`} aria-live="polite">
              {password.length} / {PASSWORD_MIN_LENGTH}文字以上
            </span>
          )}
        </div>

        <button className="btn btn-primary" type="submit" disabled={loading}>
          {loading ? "送信中…" : isSignup ? "登録してはじめる" : "ログイン"}
        </button>
      </form>

      <p className="auth-switch">
        {isSignup ? (
          <>
            登録済みの方は <Link href="/login">ログイン</Link>
          </>
        ) : (
          <>
            はじめての方は <Link href="/signup">新規登録</Link>
          </>
        )}
      </p>
    </section>
  );
}

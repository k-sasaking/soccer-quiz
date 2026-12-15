import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";

import { authOptions } from "@/lib/auth";

import { AuthForm } from "../_components/auth-form";

export const metadata: Metadata = { title: "新規登録 | サッカークイズ" };

export default async function SignupPage() {
  // ログイン済みならクイズ画面へ
  if (await getServerSession(authOptions)) redirect("/");
  return <AuthForm mode="signup" />;
}

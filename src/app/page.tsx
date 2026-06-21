import { redirect } from "next/navigation";
import { verifySession } from "@/libs/auth";
import LoginForm from "./LoginForm";

export default async function HomePage() {
  const userId = await verifySession();

  // すでにログイン中ならダッシュボードへリダイレクト
  if (userId) {
    redirect("/dashboard");
  }

  return (
    <div className="flex-1 flex flex-col justify-center items-center px-4 py-12 bg-bg-gray">
      <div className="w-full max-w-md p-8 bg-panel-white border border-border-light shadow-sm rounded-none">
        {/* ロゴとヘッダー */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center h-12 w-12 bg-white border border-border-dark text-accent-black font-bold text-xl rounded-none">
            🛡️
          </div>
          <h1 className="text-xl font-bold text-text-primary tracking-tight mt-3">
            SecureAuth ログイン
          </h1>
          <p className="text-text-secondary text-xs mt-1">
            アカウント情報を入力してログインしてください。
          </p>
        </div>

        {/* ログインフォーム */}
        <LoginForm />
      </div>
    </div>
  );
}

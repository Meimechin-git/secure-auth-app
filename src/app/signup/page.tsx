import { redirect } from "next/navigation";
import { verifySession } from "@/libs/auth";
import SignupForm from "./SignupForm";

export default async function SignupPage() {
  const userId = await verifySession();
  
  // 既にログイン中ならダッシュボードへ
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
            新規アカウント作成
          </h1>
          <p className="text-text-secondary text-xs mt-1">
            安全なアカウントを作成して、機能をお試しください。
          </p>
        </div>

        {/* サインアップフォーム */}
        <SignupForm />
      </div>
    </div>
  );
}

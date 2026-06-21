"use client";

import { useState, useEffect, useActionState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { loginAction } from "./_actions/auth";

export default function LoginForm() {
  const searchParams = useSearchParams();
  const showRegisterSuccess = searchParams.get("registered") === "true";
  
  const [email, setEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [autoFillEmail, setAutoFillEmail] = useState(false);

  // サーバーアクションの実行とステート管理
  const [state, formAction, isPending] = useActionState(loginAction, null);

  // ログインID (メールアドレス) の自動入力読み込み
  useEffect(() => {
    const savedEmail = localStorage.getItem("saved_login_email");
    if (savedEmail) {
      setEmail(savedEmail);
      setAutoFillEmail(true);
    }
  }, []);

  // 送信時に「次回から自動入力」が有効ならメールを保存、そうでなければ削除
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    // Note: React 19 / Next.js Server Actions with JavaScript form submission handler
    // We let the action proceed, but intercept onSubmit to handle localStorage.
    if (autoFillEmail) {
      localStorage.setItem("saved_login_email", email);
    } else {
      localStorage.removeItem("saved_login_email");
    }
  };

  return (
    <form action={formAction} onSubmit={handleSubmit} className="space-y-6">
      {/* サインアップ完了メッセージ */}
      {showRegisterSuccess && (
        <div className="p-3 text-sm border border-gray-300 bg-gray-50 text-gray-800 rounded-none">
          登録が完了しました。ログインしてください。
        </div>
      )}

      {/* エラーメッセージ */}
      {state && !state.success && (
        <div className="p-3 text-sm border border-gray-400 bg-gray-50 text-gray-900 font-medium rounded-none">
          ログインに失敗しました: {state.message}
        </div>
      )}

      {/* メールアドレス */}
      <div>
        <label htmlFor="email" className="block text-xs font-bold text-text-secondary uppercase tracking-wider mb-2">
          メールアドレス
        </label>
        <input
          id="email"
          name="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="w-full px-4 py-3 bg-white border border-gray-300 text-text-primary placeholder-gray-400 focus:outline-none focus:border-border-dark transition rounded-none"
          placeholder="you@example.com"
        />
      </div>

      {/* パスワード */}
      <div>
        <label htmlFor="password" className="block text-xs font-bold text-text-secondary uppercase tracking-wider mb-2">
          パスワード
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            required
            className="w-full px-4 py-3 pr-12 bg-white border border-gray-300 text-text-primary placeholder-gray-400 focus:outline-none focus:border-border-dark transition rounded-none"
            placeholder="••••••••"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black text-sm focus:outline-none"
            aria-label={showPassword ? "パスワードを非表示にする" : "パスワードを表示する"}
          >
            {showPassword ? "🙈" : "👁️"}
          </button>
        </div>
      </div>

      {/* 各種オプション */}
      <div className="flex flex-col gap-3 pt-1">
        {/* ログイン状態を保持する */}
        <div className="flex items-center">
          <input
            id="rememberMe"
            name="rememberMe"
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 bg-white border-gray-300 text-black focus:ring-0 rounded-none"
          />
          <label htmlFor="rememberMe" className="ml-2 text-xs text-text-secondary select-none cursor-pointer">
            ログイン状態を保持する (30日間有効)
          </label>
        </div>

        {/* 次回からログインIDを自動入力する */}
        <div className="flex items-center">
          <input
            id="autoFillEmail"
            type="checkbox"
            checked={autoFillEmail}
            onChange={(e) => setAutoFillEmail(e.target.checked)}
            className="h-4 w-4 bg-white border-gray-300 text-black focus:ring-0 rounded-none"
          />
          <label htmlFor="autoFillEmail" className="ml-2 text-xs text-text-secondary select-none cursor-pointer">
            次回からログインIDを自動入力する
          </label>
        </div>
      </div>

      {/* 送信ボタン */}
      <button
        type="submit"
        disabled={isPending}
        className="w-full py-3.5 px-4 text-sm font-bold bg-black hover:bg-gray-800 disabled:bg-gray-200 text-white disabled:text-gray-400 border border-black shadow-none transition duration-200 rounded-none"
      >
        {isPending ? "ログイン中..." : "ログイン"}
      </button>

      {/* 新規登録画面への遷移 */}
      <div className="text-center text-xs text-text-secondary pt-2">
        アカウントをお持ちではないですか？{" "}
        <Link href="/signup" className="text-black hover:text-gray-700 underline font-bold">
          新規登録する
        </Link>
      </div>
    </form>
  );
}

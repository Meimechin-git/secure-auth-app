"use client";

import { useState, useActionState } from "react";
import Link from "next/link";
import { signupAction } from "../_actions/auth";

type StrengthMetric = {
  label: string;
  met: boolean;
};

export default function SignupForm() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  // サーバーアクションの実行とステート管理
  const [state, formAction, isPending] = useActionState(signupAction, null);

  // パスワード強度のメトリクス評価
  const metrics: StrengthMetric[] = [
    { label: "8文字以上", met: password.length >= 8 },
    { label: "英大文字 (A-Z) を含む", met: /[A-Z]/.test(password) },
    { label: "英小文字 (a-z) を含む", met: /[a-z]/.test(password) },
    { label: "数字 (0-9) を含む", met: /\d/.test(password) },
    { label: "記号 (!@#$など) を含む", met: /[^A-Za-z0-9]/.test(password) },
  ];

  const score = metrics.filter((m) => m.met).length;
  
  // スコアに応じたインジケータ色とラベル
  let progressColor = "bg-gray-200";
  let strengthLabel = "非常に脆弱";
  if (score === 1) {
    progressColor = "bg-gray-300";
    strengthLabel = "脆弱";
  } else if (score === 2) {
    progressColor = "bg-gray-400";
    strengthLabel = "やや脆弱";
  } else if (score === 3) {
    progressColor = "bg-gray-500";
    strengthLabel = "普通";
  } else if (score === 4) {
    progressColor = "bg-gray-700";
    strengthLabel = "安全";
  } else if (score === 5) {
    progressColor = "bg-black";
    strengthLabel = "非常に安全";
  }

  const isPasswordMatch = password === confirmPassword;

  return (
    <form action={formAction} className="space-y-6">
      {/* エラーメッセージ */}
      {state && !state.success && (
        <div className="p-3 text-sm border border-gray-400 bg-gray-50 text-gray-900 font-medium rounded-none">
          登録に失敗しました: {state.message}
        </div>
      )}

      {/* ユーザー名 */}
      <div>
        <label htmlFor="name" className="block text-xs font-bold text-text-secondary uppercase tracking-wider mb-2">
          お名前
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          className="w-full px-4 py-3 bg-white border border-gray-300 text-text-primary placeholder-gray-400 focus:outline-none focus:border-border-dark transition rounded-none"
          placeholder="山田 太郎"
        />
      </div>

      {/* メールアドレス */}
      <div>
        <label htmlFor="email" className="block text-xs font-bold text-text-secondary uppercase tracking-wider mb-2">
          メールアドレス
        </label>
        <input
          id="email"
          name="email"
          type="email"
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
            value={password}
            onChange={(e) => setPassword(e.target.value)}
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

        {/* パスワード強度インジケータ */}
        {password.length > 0 && (
          <div className="mt-3 space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="text-text-secondary">パスワード強度:</span>
              <span className="font-bold text-text-primary">
                {strengthLabel}
              </span>
            </div>
            {/* メーターバー */}
            <div className="h-1.5 w-full bg-gray-200 rounded-none overflow-hidden flex gap-0.5">
              {[1, 2, 3, 4, 5].map((step) => (
                <div
                  key={step}
                  className={`h-full flex-1 transition duration-300 ${
                    step <= score ? progressColor : "bg-gray-200"
                  }`}
                />
              ))}
            </div>
            {/* チェック項目リスト */}
            <ul className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] mt-2">
              {metrics.map((m, idx) => (
                <li key={idx} className="flex items-center gap-1.5">
                  <span className={m.met ? "text-black font-bold" : "text-gray-300"}>
                    {m.met ? "✓" : "○"}
                  </span>
                  <span className={m.met ? "text-text-primary" : "text-gray-400"}>
                    {m.label}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* 確認用パスワード */}
      <div>
        <label htmlFor="confirmPassword" className="block text-xs font-bold text-text-secondary uppercase tracking-wider mb-2">
          パスワード (確認)
        </label>
        <div className="relative">
          <input
            id="confirmPassword"
            name="confirmPassword"
            type={showConfirmPassword ? "text" : "password"}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            className="w-full px-4 py-3 pr-12 bg-white border border-gray-300 text-text-primary placeholder-gray-400 focus:outline-none focus:border-border-dark transition rounded-none"
            placeholder="••••••••"
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-black text-sm focus:outline-none"
            aria-label={showConfirmPassword ? "パスワードを非表示にする" : "パスワードを表示する"}
          >
            {showConfirmPassword ? "🙈" : "👁️"}
          </button>
        </div>

        {confirmPassword.length > 0 && (
          <div className="mt-2 text-xs flex items-center gap-1.5">
            <span className={isPasswordMatch ? "text-black font-bold" : "text-gray-400"}>
              {isPasswordMatch ? "✓" : "✗"}
            </span>
            <span className={isPasswordMatch ? "text-text-primary" : "text-black font-bold"}>
              {isPasswordMatch ? "入力されたパスワードと一致しています。" : "パスワードが一致していません。"}
            </span>
          </div>
        )}
      </div>

      {/* 送信ボタン */}
      <button
        type="submit"
        disabled={isPending || score < 4 || !isPasswordMatch}
        className="w-full py-3.5 px-4 text-sm font-bold bg-black hover:bg-gray-800 disabled:bg-gray-200 text-white disabled:text-gray-400 border border-black shadow-none transition duration-200 rounded-none"
      >
        {isPending ? "登録処理中..." : "アカウントを作成する"}
      </button>

      {/* ログイン画面への遷移 */}
      <div className="text-center text-xs text-text-secondary pt-2">
        すでにアカウントをお持ちですか？{" "}
        <Link href="/" className="text-black hover:text-gray-700 underline font-bold">
          ログインする
        </Link>
      </div>
    </form>
  );
}

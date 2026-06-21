import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import Link from "next/link";
import { prisma } from "@/libs/prisma";
import { verifySession } from "@/libs/auth";
import { logoutAction } from "../_actions/auth";
import { deleteSessionAction, deleteOtherSessionsAction } from "../_actions/session";

// キャッシュを無効化
export const dynamic = "force-dynamic";

/**
 * User-Agent を簡易的にパースしてOSとブラウザの文字列にする
 */
function parseUA(uaString: string | null) {
  if (!uaString) return { device: "不明なデバイス", browser: "不明なブラウザ" };
  
  let device = "他のデバイス";
  let browser = "不明なブラウザ";

  if (/windows/i.test(uaString)) device = "Windows PC";
  else if (/macintosh|mac os x/i.test(uaString)) device = "Mac";
  else if (/iphone/i.test(uaString)) device = "iPhone";
  else if (/ipad/i.test(uaString)) device = "iPad";
  else if (/android/i.test(uaString)) device = "Android 端末";
  else if (/linux/i.test(uaString)) device = "Linux PC";

  if (/edg/i.test(uaString)) browser = "Microsoft Edge";
  else if (/chrome|crios/i.test(uaString) && !/opr/i.test(uaString)) browser = "Google Chrome";
  else if (/safari/i.test(uaString) && !/chrome/i.test(uaString)) browser = "Safari";
  else if (/firefox|fxios/i.test(uaString)) browser = "Mozilla Firefox";
  else if (/opr/i.test(uaString)) browser = "Opera";

  return { device, browser };
}

export default async function DashboardPage() {
  const userId = await verifySession();
  
  if (!userId) {
    redirect("/");
  }

  // ユーザー情報の取得
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  });

  if (!user) {
    redirect("/");
  }

  // ユーザーの全アクティブセッションの取得
  const sessions = await prisma.session.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });

  const cookieStore = await cookies();
  const currentSessionId = cookieStore.get("session_id")?.value;

  return (
    <div className="flex-1 flex flex-col max-w-6xl w-full mx-auto p-4 md:p-8 bg-bg-gray">
      {/* ヘッダー */}
      <header className="flex justify-between items-center pb-6 border-b border-border-light">
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-text-primary">
            SecureAuth Dashboard
          </h1>
          <p className="text-text-secondary text-sm mt-1">
            ようこそ、<span className="font-bold text-black">{user.name}</span> さん
          </p>
        </div>
        <div className="flex gap-3">
          {user.role === "ADMIN" && (
            <Link
              href="/admin"
              className="px-4 py-2 text-sm font-bold rounded-none bg-black hover:bg-gray-800 text-white transition duration-200 border border-black shadow-none"
            >
              管理者ダッシュボード
            </Link>
          )}
          <form action={logoutAction}>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-bold rounded-none bg-white hover:bg-gray-50 text-text-primary border border-gray-300 shadow-none transition duration-200"
            >
              ログアウト
            </button>
          </form>
        </div>
      </header>

      {/* メインコンテンツ */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
        {/* 左側: プロフィールカード */}
        <section className="lg:col-span-1">
          <div className="p-6 bg-panel-white border border-border-light rounded-none shadow-none">
            <h2 className="text-base font-bold text-text-primary mb-4 flex items-center gap-2">
              <span className="h-2 w-2 bg-black"></span>
              プロフィール情報
            </h2>
            <div className="space-y-4 text-xs">
              <div>
                <span className="block text-gray-500 font-bold uppercase tracking-wider">お名前</span>
                <span className="text-text-primary font-bold text-sm">{user.name}</span>
              </div>
              <div>
                <span className="block text-gray-500 font-bold uppercase tracking-wider">メールアドレス</span>
                <span className="text-text-primary font-bold text-sm break-all">{user.email}</span>
              </div>
              <div>
                <span className="block text-gray-500 font-bold uppercase tracking-wider">アカウント権限</span>
                <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-bold bg-gray-100 text-gray-800 mt-1 border border-gray-300 rounded-none">
                  {user.role === "ADMIN" ? "管理者" : "一般ユーザー"}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 右側: アクティブセッション一覧 */}
        <section className="lg:col-span-2 space-y-6">
          <div className="p-6 bg-panel-white border border-border-light rounded-none shadow-none">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
                  <span className="h-2 w-2 bg-black"></span>
                  アクティブなセッション管理
                </h2>
                <p className="text-text-secondary text-xs mt-1">
                  現在このアカウントでログイン中の端末・ブラウザです。不審な接続は切断できます。
                </p>
              </div>

              {sessions.length > 1 && (
                <form action={async () => {
                  "use server";
                  await deleteOtherSessionsAction();
                }}>
                  <button
                    type="submit"
                    className="px-3 py-1.5 text-xs font-bold rounded-none bg-white hover:bg-gray-50 text-gray-800 border border-gray-300 transition duration-200"
                  >
                    他の全デバイスからログアウト
                  </button>
                </form>
              )}
            </div>

            {/* セッションリスト */}
            <div className="space-y-4">
              {sessions.map((session) => {
                const { device, browser } = parseUA(session.userAgent);
                const isCurrent = session.id === currentSessionId;

                return (
                  <div
                    key={session.id}
                    className={`p-4 rounded-none flex justify-between items-center border ${
                      isCurrent
                        ? "bg-white border-black"
                        : "bg-white border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <div className="flex gap-4 items-center">
                      {/* デバイスアイコン */}
                      <div className={`p-3 rounded-none border ${isCurrent ? "bg-gray-100 text-black border-black" : "bg-gray-50 text-gray-500 border-gray-200"}`}>
                        <span className="text-xl">
                          {device.includes("PC") || device.includes("Mac") ? "💻" : "📱"}
                        </span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-text-primary">
                            {device} ({browser})
                          </span>
                          {isCurrent && (
                            <span className="px-2 py-0.5 text-[9px] font-bold tracking-wider bg-black text-white rounded-none border border-black">
                              現在の接続端末
                            </span>
                          )}
                        </div>
                        <div className="text-text-secondary text-xs mt-1 space-y-0.5">
                          <div>
                            <span className="text-gray-400 font-medium">IPアドレス:</span> {session.ipAddress || "不明"}
                          </div>
                          <div>
                            <span className="text-gray-400 font-medium">ログイン日時:</span>{" "}
                            {new Date(session.createdAt).toLocaleString("ja-JP")}
                          </div>
                        </div>
                      </div>
                    </div>

                    <form action={async () => {
                      "use server";
                      await deleteSessionAction(session.id);
                    }}>
                      <button
                        type="submit"
                        className={`px-3 py-1.5 text-xs font-bold rounded-none transition duration-200 border ${
                          isCurrent
                            ? "bg-white hover:bg-gray-50 text-gray-600 hover:text-black border-gray-300 hover:border-black"
                            : "bg-white/80 hover:bg-gray-50 text-gray-500 hover:text-black border-gray-200 hover:border-black"
                        }`}
                      >
                        {isCurrent ? "ログアウト" : "切断する"}
                      </button>
                    </form>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

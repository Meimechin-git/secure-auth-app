# SecureAuth

## 概要

堅牢な認証・認可 Next.js ウェブアプリケーシン
本プロジェクトは、「セッションベース認証」を採用した、堅牢でセキュアな設計の Next.js アプリケーションです。

- 開発時間: 10時間

---

## 主な機能と実装内容

### 1. 基本認証基盤（セッションベース認証）
* **方式**: データベース保存型のセッション管理。
* **セッション管理**: ログイン時に一意なセッションID（UUIDv4）を発行し、クライアントの Cookie に保存。
* **Cookie セキュリティ**: 
  * `HttpOnly` 属性により JavaScript からのアクセス（XSS攻撃）を完全防御。
  * `Secure` 属性（本番環境のみ）により通信暗号化を保護。
  * `SameSite=Lax` 属性により CSRF 攻撃からセッションを保護。
* **パスワードの暗号化**: `bcryptjs` を用い、ソルト＆ストレッチングを施した強固なハッシュ値でデータベースに保存。

### 2. 【セキュリティ機能1】アクティブセッション管理（マルチデバイス制御）
ユーザーが現在どこのデバイスやブラウザからログインしているかをダッシュボードで視覚的に管理できます。
* **デバイス自動認識**: 接続時の User-Agent をパースし、「Windows PC (Chrome)」や「iPhone (Safari)」のように認識しやすい文字列に変換して表示。
* **IPアドレス & 日時記録**: 接続元の IP アドレスと最終アクセス日時を記録。
* **セッションの遠隔切断**: 「他の全デバイスからログアウト」や「特定のブラウザを切断」することが可能で、DB上の対応するセッションレコードを即座に破棄します。

### 3. 【セキュリティ機能2】管理者向けユーザー統制ダッシュボード
`ADMIN` ロールを持つ管理者アカウント専用の制御パネルです。
* **ユーザー状態一覧**: システムに登録されている全ユーザーのアカウント状態（アクティブ / 停止中 / ロック中）を一元管理。
* **アカウント一時停止**: 不審なユーザーをワンクリックで `SUSPENDED`（停止）状態にし、そのユーザーの全アクティブセッションを即時強制ログアウトさせます。
* **アカウントロックの手動解除**: ログイン試行失敗によって一時ロックされたアカウントを手動で即時に解除可能。
* **セッションの強制破棄**: ユーザーを指定し、そのユーザーが接続している全デバイスを強制的にログアウトさせます。

### 4. 【セキュリティ追加機能3】安全性を考慮したサインアップ & サインイン UI
* **リアルタイムパスワード強度インジケータ**: 
  * 入力されたパスワードの複雑さ（長さ・大文字・小文字・数字・記号）をリアルタイムに評価し、5段階のゲージとカラーで表示。
  * 安全基準（普通以上）を満たさない限り、登録ボタンが無効化されます。
* **確認用パスワードフィールド**: 誤入力による意図しないパスワード登録を防止。
* **パスワード表示 / 非表示トグル**: 入力内容の確認とショルダーハック（盗み見）防止を両立。
* **ログインIDの自動入力（Remember ID）**: 
  * ブラウザの `localStorage` と連動し、次回ログイン時にメールアドレスを自動復元。
* **ログイン状態の保持（Remember Me）**: 
  * チェックを入れると、セッションの有効期限が最大30日間に自動延長されます。
* **ブルートフォース攻撃対策（アカウントロック）**:
  * 連続して5回ログインに失敗すると、該当アカウントを15分間自動的にロックします。
  * ログイン時、ユーザーが存在しない場合でもハッシュ比較を実行し、タイミング攻撃（ユーザーの存在有無を応答時間から推測する攻撃）を防ぎます。

---

## データベース設計（Prisma Schema）

```prisma
model User {
  id                  String      @id @default(uuid())
  email               String      @unique
  password            String
  name                String
  role                Role        @default(USER)
  status              UserStatus  @default(ACTIVE)
  failedLoginAttempts Int         @default(0) @map("failed_login_attempts")
  lockedUntil         DateTime?   @map("locked_until")
  createdAt           DateTime    @default(now()) @map("created_at")
  updatedAt           DateTime    @updatedAt @map("updated_at")

  sessions            Session[]

  @@map("users")
}

model Session {
  id         String   @id @default(uuid())
  userId     String   @map("user_id")
  user       User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  userAgent  String?  @map("user_agent")
  ipAddress  String?  @map("ip_address")
  createdAt  DateTime @default(now()) @map("created_at")
  expiresAt  DateTime @map("expires_at")

  @@index([userId])
  @@map("sessions")
}
```

---

## アプリケーション動作画面（画像）

以下は実装した機能の画面キャプチャです。

### 1. ログイン画面 (Remember ID / Remember Me 搭載)
![ログイン画面](./docs/images/01_login.png)

### 2. パスワード強度表示機能付きサインアップ画面 (リアルタイム判定)
パスワードの入力内容に応じて、強度がリアルタイムに変化しインジケータが表示されます。

<details>
<summary><b>パスワード強度の変化キャプチャ一覧 (クリックで展開)</b></summary>
<br>

| ① ユーザー名等入力欄 | ② 脆弱 |
| :---: | :---: |
| <img src="./docs/images/02_1_signup.png" width="380" alt="ユーザー名等入力欄" /> | <img src="./docs/images/02_2_signup.png" width="380" alt="脆弱" /> |
| **③ 普通** | **④ 安全 (要件クリア・登録可)** |
| <img src="./docs/images/02_3_signup.png" width="380" alt="普通" /> | <img src="./docs/images/02_4_signup.png" width="380" alt="安全" /> |

</details>

### 3. 一般ユーザー用ダッシュボード (アクティブセッション一覧)
![一般ユーザーダッシュボード](./docs/images/03_dashboard.png)

### 4. 管理者専用制御パネル (全ユーザー監視・制御)
管理者アカウントのみアクセス可能な、全ユーザーとセッションを一元管理するダッシュボードです。

<details>
<summary><b>管理者パネルのキャプチャ一覧 (クリックで展開)</b></summary>
<br>

| ① 管理者用ユーザー一覧と操作パネル | ② アカウントロック解除 / ステータス変更操作 |
| :---: | :---: |
| <img src="./docs/images/04_1_admin.png" width="380" alt="管理者ダッシュボード" /> | <img src="./docs/images/04_2_admin.png" width="380" alt="管理者操作" /> |

</details>

### 5. ログイン失敗によるアカウントロック画面 (5回失敗時)
![アカウントロック](./docs/images/05_account_locked.png)

---

## 起動・動作手順

### 1. 依存パッケージのインストール
```bash
npm install
```

### 2. データベースの初期化とシードデータの適用
Prisma schema を SQLite データベースに適用し、シードデータを流し込みます。
```bash
npx prisma db push
npx prisma generate
npx prisma db seed
```

### 3. 開発サーバーの起動
```bash
npm run dev
```
起動後、ブラウザで [http://localhost:3000](http://localhost:3000) にアクセスしてください。

### 初期検証用アカウント
シードデータとして以下のアカウントが登録されています。

* **管理者アカウント**
  * メールアドレス: `admin@example.com`
  * パスワード: `admin1234`
* **一般ユーザーアカウント**
  * メールアドレス: `user@example.com`
  * パスワード: `user1234`

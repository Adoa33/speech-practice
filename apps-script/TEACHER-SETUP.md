# Teacher setup: save student results to your own Google Sheet
# 教師設定：把學生成績存到你自己的 Google 試算表

Do this **once per teacher**, about 10 minutes. You need a Google account. Your students' results go only into **your** Sheet; other teachers cannot see them.
每位老師只需做**一次**，約 10 分鐘。需要 Google 帳號。學生成績只會存到**你自己的**試算表，其他老師看不到。

---

## English

**A. Make the Sheet**
1. Go to <https://sheets.new> (a new blank Google Sheet opens). Name it, for example, `Speech Practice results`.

**B. Add the script**
2. In the Sheet, click **Extensions → Apps Script**.
3. A code editor opens. Select everything in it and delete it.
4. Open the file `Code.gs` (in this folder), copy all of it, and paste it into the editor.
5. Near the top, change `CHANGE-ME` to your own private teacher code, for example `JON-2026`. Keep the quotation marks. Do not share this code with students.
6. Click the **Save** (disk) icon.

**C. Turn it into a web address**
7. Click **Deploy → New deployment**.
8. Click the gear icon next to "Select type" and choose **Web app**.
9. Set **Execute as: Me** and **Who has access: Anyone**. (Anyone can open the address, but nobody can read results without the teacher code.)
10. Click **Deploy**. Google asks you to authorise: click **Authorize access**, choose your account. If you see "Google hasn't verified this app", click **Advanced → Go to … (unsafe) → Allow**. This is normal for your own script.
11. Copy the **Web app URL** (it ends with `/exec`).

**D. Connect the app**
12. Open the app, tap **Teacher 教師** on the login page.
13. Paste your teacher code and the Web app URL, then tap **Save & test**. You should see "Connected".
14. Under "Add a class", tap **Insert sample** (or paste your class from Class Hub), change the class code if you like (for example `ESP101`), then tap **Save class**.
15. Under "Your classes", tap **Copy student link** and send that link (or a QR code of it) to your students. Students must open this link the first time; it connects them to your Sheet. After that they can use the normal app address.

**E. What students do**
Open your link → tap *First time?* is already selected → type student number, choose a PIN (4+ digits) → start tasks. Results appear in your Sheet (tab **Attempts**) and in the Teacher page (**Load results**).

**If a student forgets their PIN:** Teacher page → **Load results** → **Reset PIN** next to their number. They log in again and choose a new PIN. Their results are kept.

**If you change the script later:** Deploy → **Manage deployments** → pencil icon → Version: **New version** → Deploy. (The address stays the same.)

**Privacy:** the Sheet stores student number, scores, and the transcript (words the computer heard). It never stores audio. PINs are stored scrambled (hashed), so you cannot read them, only reset them.

---

## 中文

**A. 建立試算表**
1. 開啟 <https://sheets.new>（會出現新的空白試算表），命名，例如 `Speech Practice results`。

**B. 加入程式**
2. 在試算表中點 **擴充功能 → Apps Script**。
3. 出現程式編輯器，先全選並刪除裡面所有內容。
4. 開啟本資料夾的 `Code.gs`，全部複製，貼到編輯器中。
5. 在最上方，把 `CHANGE-ME` 改成你自己的私人教師代碼，例如 `JON-2026`（保留引號）。請勿告訴學生。
6. 點**儲存**（磁碟圖示）。

**C. 變成網址**
7. 點**部署 → 新增部署作業**。
8. 點「選取類型」旁的齒輪，選**網頁應用程式**。
9. **執行身分：我**；**誰可以存取：所有人**。（任何人都能開啟網址，但沒有教師代碼就看不到成績。）
10. 點**部署**。Google 會要求授權：點**授權存取**並選你的帳號。若出現「Google 尚未驗證這個應用程式」，點**進階 → 前往…（不安全）→ 允許**。這是你自己的程式，屬正常現象。
11. 複製**網頁應用程式網址**（以 `/exec` 結尾）。

**D. 連接 App**
12. 開啟 App，在登入頁點 **Teacher 教師**。
13. 貼上教師代碼和網頁應用程式網址，點 **Save & test 儲存並測試**，應顯示「Connected 已連接」。
14. 在「新增班級」點 **Insert sample 範例**（或貼上 Class Hub 的班級資料），可修改班級代碼（例如 `ESP101`），再點 **Save class 儲存班級**。
15. 在「你的班級」點 **Copy student link 複製學生連結**，把連結（或其 QR code）傳給學生。學生第一次必須用此連結開啟，才會連到你的試算表；之後可用一般網址。

**E. 學生怎麼做**
開啟你的連結 → 已自動選擇「第一次使用」→ 輸入學號、自訂密碼（4 位數以上）→ 開始任務。成績會出現在你的試算表（**Attempts** 分頁），也可在教師頁按 **Load results 載入結果** 查看。

**學生忘記密碼：** 教師頁 → **Load results** → 該學號旁按 **Reset PIN 重設**。學生重新登入並設定新密碼，成績保留。

**之後修改程式：** 部署 → **管理部署作業** → 鉛筆圖示 → 版本選**新版本** → 部署（網址不變）。

**隱私：** 試算表儲存學號、分數與逐字稿（電腦聽到的文字），**不儲存錄音**。密碼以雜湊（亂碼）儲存，你看不到，只能重設。

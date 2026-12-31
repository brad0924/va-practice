# Issue tracker：GitHub Issues

本 repo 的 issue 與 spec（你可能習慣稱之為 PRD）自 2026-12-31 起改放在 GitHub Issues（`brad0924/va-practice`）。所有操作走 `gh` CLI。

## 舊的 `.scratch/` 怎麼處理

切換前的票與 spec 以 markdown 檔案存放在 `.scratch/<feature-slug>/`，**原地保留、不刪除、不搬移**——它們是決策紀錄，與 commit 訊息、ADR 互為對照，repo 裡多處連結指著它們。切換當下仍未完成的四張票（`i18n/13`、`ios-app/11`、`ios-app/20`、`rn-rewrite/11`，Status 皆為 `needs-triage`）也先留在原地，之後要不要搬進 GitHub 由維護者決定；搬之前不要在 GitHub 重複開同一張。

新的 issue 與 spec 一律開在 GitHub，不再往 `.scratch/` 新增檔案。

## 慣例

- **建立 issue**：`gh issue create --title "..." --body "..."`，多行內文用 heredoc。
- **讀取 issue**：`gh issue view <number> --json number,title,body,labels,comments`。
- **列出 issue**：`gh issue list --state open --json number,title,body,labels,comments`，依需要加 `--label` 與 `--state` 篩選。
- **Spec 與票的關係**：spec 開成一張 issue，實作票開成它的 sub-issue（`gh issue create --parent <parent> ...`，或事後 `gh issue edit <parent> --add-sub-issue <child>`，需 `gh` 2.94+；較舊的 `gh` 用 `gh api --method POST repos/<owner>/<repo>/issues/<parent>/sub_issues -F sub_issue_id=<child-db-id>`）。sub-issue 不可用時，在子票內文最上方寫 `Part of #<parent>`。
- **阻擋關係**：用 GitHub 原生的 issue dependencies（UI 看得到的那種）。`gh issue create --blocked-by <n>,<n> ...` 或 `gh issue edit <child> --add-blocked-by <blocker>`（需 `gh` 2.94+）；較舊的 `gh` 用 `gh api --method POST repos/<owner>/<repo>/issues/<child>/dependencies/blocked_by -F issue_id=<blocker-db-id>`，`<blocker-db-id>` 是 blocker 的數字 database id（`gh api repos/<owner>/<repo>/issues/<n> --jq .id`，不是 `#number` 也不是 `node_id`）。dependencies 不可用時，退回在子票內文最上方寫 `Blocked by: #<n>, #<n>`。blocker 全部關閉，票即解除阻擋。
- **數未關閉的 blocker**：`gh api repos/<owner>/<repo>/issues/<n> --jq .issue_dependencies_summary.blocked_by`（只數未關閉的，0 代表可以開始）。`gh issue view <n> --json blockedBy` 連已關閉的也列，要自己篩：`--jq '[.blockedBy.nodes[] | select(.state == "OPEN")] | length'`。
- **留言**：`gh issue comment <number> --body "..."`。討論紀錄都留在 issue 留言裡，不再追加進檔案。
- **標籤**：`gh issue edit <number> --add-label "..."`／`--remove-label "..."`。Triage 狀態用標籤記錄，角色字串見 `triage-labels.md`；類別用 `bug` 或 `enhancement` 標籤，對應舊票的 `Type:` 一行。
- **關閉**：先用 `gh issue comment <number> --body "..."` 留下結案說明，再 `gh issue close <number>`。已關閉的 issue 上用 `gh issue close --comment` 會把留言丟掉還回傳成功，不要這樣用。
- **完成定義**：票實作完成就關閉 issue，結案說明寫清楚做了什麼、驗證到哪；不要只關不留話。

在 clone 裡執行 `gh` 會自動從 `git remote -v` 推斷 repo。開票前先確認目標是本 repo（`gh repo view --json nameWithOwner`），不要把票開到別人的 repo。

## Pull requests 作為 triage 入口

**PRs as a request surface: no.**（若本 repo 把外部 PR 當成功能請求，改成 `yes`；`/triage` 會讀這個旗標。）

改成 `yes` 時，PR 與 issue 走同一套標籤與狀態，用 `gh pr` 對應指令操作。注意 GitHub 的 issue 與 PR 共用編號空間，裸的 `#42` 可能是任一種：先 `gh pr view 42`，不行再 `gh issue view 42`。

## 當某個 skill 說「發佈到 issue tracker」

建立一張 GitHub issue。

## 當某個 skill 說「取得對應的 ticket」

照上面的〈讀取 issue〉讀。使用者給的若是 `.scratch/` 路徑，讀那個檔案——那是切換前的舊票。

## Wayfinding 操作

供 `/wayfinder` 使用。**地圖**是一張 issue，每張 ticket 各是一張子 issue。

- **地圖**：一張標了 `wayfinder:map` 的 issue，內文為 Notes／Decisions-so-far／Fog 三段。`gh issue create --label wayfinder:map`。
- **子 ticket**：以 sub-issue 連到地圖的 issue（見〈Spec 與票的關係〉）。sub-issue 不可用時，把子票加進地圖內文的 task list，並在子票內文最上方寫 `Part of #<map>`。標籤用 `wayfinder:<type>`（`research`／`prototype`／`grilling`／`task`）。認領後指派給正在推進的開發者。
- **阻擋關係**：見〈慣例〉的阻擋關係。
- **前線**：列出地圖底下未關閉、未指派、且沒有未關閉 blocker 的 sub-issue，照地圖上的順序，編號小的優先。`gh api --paginate repos/{owner}/{repo}/issues/<map>/sub_issues --jq '.[] | select(.state == "open" and (.assignees | length) == 0 and .issue_dependencies_summary.blocked_by == 0) | "#\(.number) \(.title)"'`。sub-issue 不可用時，從地圖的 task list 讀子票，排除已指派或 `Blocked by` 行裡有未關閉 issue 的。
- **認領**：`gh issue edit <n> --add-assignee @me`，這是該次工作階段的第一個寫入動作。
- **解決**：`gh issue comment <n> --body "<answer>"` 留下答案，`gh issue close <n>` 關閉，然後在地圖的 `## Decisions so far` 底下追加一條脈絡指標（摘要加連結）。

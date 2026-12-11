# Issue tracker: GitHub

Issues and specs for this repo live as GitHub issues. Use the `gh` CLI for all operations.

## Conventions

- **Create an issue**: `gh issue create --title "..." --body "..."`. Use a heredoc for multi-line bodies.
- **Read an issue**: `gh issue view <number> --json number,title,body,labels,comments`.
- **List issues**: `gh issue list --state open --json number,title,body,labels,comments --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'` with appropriate `--label` and `--state` filters.
- **Make an issue a sub-issue of a parent**: `gh issue create --parent <parent> ...`, or `gh issue edit <parent> --add-sub-issue <child>` afterwards (`gh` 2.94+). Older `gh`: `gh api --method POST repos/<owner>/<repo>/issues/<parent>/sub_issues -F sub_issue_id=<child-db-id>` (database id, as in **Blocking** below). Without sub-issues, put `Part of #<parent>` at the top of the child body.
- **Blocking**: GitHub's **native issue dependencies**, the canonical, UI-visible representation. Add an edge with `gh issue create --blocked-by <n>,<n> ...` or `gh issue edit <child> --add-blocked-by <blocker>` (`gh` 2.94+). Older `gh`: `gh api --method POST repos/<owner>/<repo>/issues/<child>/dependencies/blocked_by -F issue_id=<blocker-db-id>`, where `<blocker-db-id>` is the blocker's numeric **database id** (`gh api repos/<owner>/<repo>/issues/<n> --jq .id`, _not_ the `#number` or `node_id`). Where dependencies aren't available, fall back to a `Blocked by: #<n>, #<n>` line at the top of the child body. A ticket is unblocked when every blocker is closed.
- **Count open blockers**: `gh api repos/<owner>/<repo>/issues/<n> --jq .issue_dependencies_summary.blocked_by` (open blockers only; 0 means startable). `gh issue view <n> --json blockedBy` also lists closed blockers, so filter it: `--jq '[.blockedBy.nodes[] | select(.state == "OPEN")] | length'`.
- **Comment on an issue**: `gh issue comment <number> --body "..."`
- **Apply / remove labels**: `gh issue edit <number> --add-label "..."` / `--remove-label "..."`
- **Posting**: every issue, comment and description goes out under the user's account, so follow the `forge-communication` skill for each one (attribution, secrets check, read back). Running a skill that reads this doc is the user's ask for the posts and closes it describes on the issues it creates or works, and for nothing else.
- **Close**: post the explanation with `gh issue comment <number> --body "..."`, then `gh issue close <number>`. On an already-closed issue, `gh issue close --comment` drops the comment and still exits 0.

Infer the repo from `git remote -v`; `gh` does this automatically when run inside a clone.

File issues only into this repo. In a fork, `gh` can default to the upstream parent, so before the first `gh issue create` of a session, check the target with `gh repo view --json nameWithOwner` and confirm it with the user if it is not their repo.

## Status

A status is a label. An issue carries at most one; setting one removes the others.

| Status      | Label                |
| ----------- | -------------------- |
| ready       | `status:ready`       |
| in-progress | `status:in-progress` |
| review      | `status:review`      |
| qa          | `status:qa`          |
| done        | closed, no label     |

A spec and a ticket each start with `status:ready`. A spec is the issue that has sub-issues.

- **Set status**: add the new label and remove the current one in one call: `gh issue edit <n> --add-label status:review --remove-label status:in-progress`. For done, close the issue (`gh issue close <n>`) and remove its last status label.
- **A ticket's spec**: `gh api repos/<owner>/<repo>/issues/<n>/parent --jq .number`. A 404 means the ticket has no spec.
- **A spec's tickets**: `gh api repos/<owner>/<repo>/issues/<spec>/sub_issues --jq '.[] | {number, title, state, labels: [.labels[].name]}'`, in number order. Without sub-issues, the issues whose body starts with `Part of #<spec>`: `gh issue list --state all --search '"Part of #<spec>" in:body'`.
- **Open blockers**: see **Count open blockers** under Conventions.
- **A ticket's PRs**: the PRs that mention it: `gh api --paginate repos/<owner>/<repo>/issues/<n>/timeline --jq '.[] | select(.event == "cross-referenced" and .source.issue.pull_request) | .source.issue.html_url'`, then `gh pr view <url> --json state`.

## When a skill says "publish to the issue tracker"

Create a GitHub issue.

## When a skill says "fetch the relevant ticket"

Read it as in **Read an issue** above.

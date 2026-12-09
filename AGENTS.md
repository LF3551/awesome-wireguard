# AGENTS.md

Instructions for AI coding agents working on **Awesome WireGuard**. Human contributors: see [CONTRIBUTING.md](CONTRIBUTING.md), which has the same rules.

This list collects projects, tools, services, guides and talks that are directly about WireGuard, or about Tailscale, Headscale and other tools built on WireGuard.

## Adding an entry

Most pull requests add one entry. A bot checks it and merges it automatically when every check passes, so follow these rules exactly:

**The change**
- Edit only `README.md`. Add **exactly one line**; don't remove, reorder or reformat existing lines.
- One entry per pull request.

**The line**
```markdown
- [Name](https://example.com/) - Description.
```
- Put it under an existing `##` section that fits. Don't use these sections: **Contents**, **Choosing a tool**, **Use the data**, **FAQ**, **Contributing**, **Inactive projects**, **Official resources**.
- Add the line in **alphabetical order by name** (case-insensitive) inside the section.

**The description**
- Say what the project does, factually.
- 12 to 220 characters, starting with a capital letter and ending with a period.
- Don't start it with the entry's name.
- No promotional wording. These words fail the check: best, #1, number one, ultimate, revolutionary, leading, amazing, fastest, cheapest, coupon, discount, free trial.
- No star counts, badges or emoji in the line.

**The link**
- A plain `https://` URL, with no tracking or affiliate parameters (`utm_*`, `ref`, `ref_src`, `aff`, `affiliate`, `via`, `fbclid`, `gclid`).
- Automatic merge needs a **GitHub repository** link (`https://github.com/owner/repo`) with **at least 2 stars**, **not archived**, and with a **commit within the last 12 months**. Other links (sites, guides) are welcome but get a manual review.
- Not already in the list.

**The pull request**
- Its author's GitHub account must be at least 30 days old for the automatic merge.
- In the description, say what the entry is and why it fits.
- If the author of the pull request built the resource or works for its vendor, say so.
- If an AI agent prepared the pull request, say so too.

## Check before opening the pull request

```bash
node --test .github/scripts/validate-pr.test.mjs
npx awesome-lint
```

## Don't

- `_site/` and `projects.json` are built by workflows and aren't in the repository. Don't add or edit them.
- Don't change workflows, scripts or other entries in the same pull request as a new entry.
- Don't add several entries or rewrite descriptions in bulk. Fixes to existing entries are welcome as separate pull requests and get a manual review.

## What happens next

The bot comments with a table of checks. If all pass, the pull request is merged within minutes and the entry appears on the searchable list. If something fails, the comment says what; fix it and push again, or wait for a manual review.

#!/usr/bin/env bash
# Publish every (non-alias) money-* skill to ClawHub as @<owner>/<folder-name>.
#
#   bash tools/publish_clawhub.sh <version> [--dry-run]
#
# Slug = folder name on purpose: skills reference each other's files as ../money/…,
# which only resolves when installed folder names match. ClawHub applies MIT-0 to
# what it hosts (owner decision 2026-12-07 to publish anyway); the GitHub/npm copies
# stay CC BY-NC + commercial license. Prereq: `clawhub login`.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VERSION="${1:?usage: publish_clawhub.sh <version> [--dry-run]}"
DRY=""; [ "${2:-}" = "--dry-run" ] && DRY="--dry-run"
OWNER="${CLAWHUB_OWNER:-iamzifei}"
COMMIT="$(git -C "$ROOT" rev-list -n1 "v$VERSION")"   # the tagged commit the files come from
CHANGELOG="${CLAWHUB_CHANGELOG:-v$VERSION — see https://github.com/iamzifei/show-me-the-money/releases/tag/v$VERSION}"

display_name() {
  case "$1" in
    money)            echo "来财 · Show Me The Money" ;;
    money-discover)   echo "来财·找方向" ;;
    money-strategy)   echo "来财·定价与定位" ;;
    money-panel)      echo "来财·四方评审" ;;
    money-product)    echo "来财·做产品与建站" ;;
    money-quality)    echo "来财·上线前检查" ;;
    money-seo)        echo "来财·被搜到" ;;
    money-content)    echo "来财·写内容" ;;
    money-social)     echo "来财·社媒分发" ;;
    money-outreach)   echo "来财·冷邮件获客" ;;
    money-ads)        echo "来财·投广告" ;;
    money-ops)        echo "来财·自动运营" ;;
    money-finance)    echo "来财·看钱" ;;
    money-portfolio)  echo "来财·多条线怎么分" ;;
    money-decide)     echo "来财·拿不准的时候" ;;
    money-diagnose)   echo "来财·生意卡住了" ;;
    money-state)      echo "来财·存档与到期" ;;
    money-learn)      echo "来财·攒经验" ;;
    money-retro)      echo "来财·每周复盘" ;;
    money-skillify)   echo "来财·做成技能" ;;
    money-upgrade)    echo "来财·更新" ;;
    *)                echo "" ;;
  esac
}

ok=0; fail=0
for d in "$ROOT"/skills/money*/; do
  slug="$(basename "${d%/}")"
  [ -f "$d/SKILL.md" ] || continue
  grep -q '^alias_of:' "$d/SKILL.md" && continue   # renamed in v3.0; never published
  name="$(display_name "$slug")"
  if [ -z "$name" ]; then echo "⚠️  no display name for $slug — skipped"; fail=$((fail+1)); continue; fi
  if out="$(clawhub publish "$d" --slug "$slug" --name "$name" --owner "$OWNER" --version "$VERSION" --changelog "$CHANGELOG" \
      --source-repo iamzifei/show-me-the-money --source-commit "$COMMIT" --source-ref "v$VERSION" --source-path "skills/$slug" $DRY 2>&1)"; then
    echo "✓ $slug ($name)"; ok=$((ok+1))
  else
    echo "✗ $slug: $(echo "$out" | tail -2 | tr '\n' ' ')"; fail=$((fail+1))
  fi
done
echo "ok=$ok fail=$fail"
[ "$fail" -eq 0 ]

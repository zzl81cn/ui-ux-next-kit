#!/usr/bin/env bash
# Static a11y clues for B-end console (WCAG 2.2 AA subset). See references/a11y-wcag.md.
# Output is clues only — agent must verify before writing the audit report.
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=lib.sh
source "$DIR/lib.sh"
ROOT="${1:-.}"
cd "$ROOT"
TOOL="$(resolve_search)"

echo "=== ui-ux-next-kit: check-a11y ==="
echo "cwd: $(pwd)"
echo "search: $TOOL"
echo "criteria: references/a11y-wcag.md (O3/O1/O2/P1/O7 clues)"
echo

EX_RG=(--glob '!**/node_modules/**' --glob '!**/dist/**' --glob '!**/build/**' --glob '!**/.next/**' --glob '!**/coverage/**')
EX_GREP=(--exclude-dir=node_modules --exclude-dir=dist --exclude-dir=build --exclude-dir=.next --exclude-dir=coverage)

if [[ "$TOOL" != "grep" ]]; then
  echo "--- O3 outline:none / outline:0 (need focus-visible alternative) ---"
  "$TOOL" -n 'outline\s*:\s*(none|0)\b' --glob '*.{css,less,scss,tsx,jsx,vue}' "${EX_RG[@]}" . 2>/dev/null | head -40 || true
  echo
  echo "--- O1 clickable non-interactive (div/span onClick) ---"
  "$TOOL" -n '<(div|span)[^>]+\bonClick\b' --glob '*.{tsx,jsx,vue}' "${EX_RG[@]}" . 2>/dev/null | head -40 || true
  echo
  echo "--- O2 / P1 img without alt ---"
  "$TOOL" -n '<img(?![^>]*\balt=)[^>]*>' --glob '*.{tsx,jsx,vue,html}' "${EX_RG[@]}" . 2>/dev/null | head -30 || true
  echo
  echo "--- O2 Button/button opening tag without aria-label|aria-labelledby (review icon-only) ---"
  "$TOOL" -n '<(Button|button)\b(?![^>]*(aria-label=|aria-labelledby=))[^>]*>' --glob '*.{tsx,jsx,vue}' "${EX_RG[@]}" . 2>/dev/null | head -40 || true
  echo
  echo "--- R-ish aria-hidden on elements with onClick ---"
  "$TOOL" -n 'aria-hidden=\{?true\}?[^>]*onClick|onClick[^>]*aria-hidden=\{?true\}?' --glob '*.{tsx,jsx,vue}' "${EX_RG[@]}" . 2>/dev/null | head -20 || true
  echo
  echo "--- O7 CSS files with @keyframes|transition but no prefers-reduced-motion ---"
  while IFS= read -r f; do
    [[ -z "$f" ]] && continue
    if ! "$TOOL" -q 'prefers-reduced-motion' "$f" 2>/dev/null; then
      echo "$f"
    fi
  done < <("$TOOL" -l '@keyframes|transition\s*:' --glob '*.{css,less,scss}' "${EX_RG[@]}" . 2>/dev/null | head -40 || true)
else
  echo "(ripgrep not installed; using grep -RE. Prefer: brew install ripgrep)"
  echo "--- O3 outline:none sample ---"
  grep -REn "${EX_GREP[@]}" --include='*.css' --include='*.tsx' --include='*.jsx' --include='*.vue' \
    'outline[[:space:]]*:[[:space:]]*(none|0)' . 2>/dev/null | head -40 || true
  echo; echo "--- O1 div/span onClick sample ---"
  grep -REn "${EX_GREP[@]}" --include='*.tsx' --include='*.jsx' --include='*.vue' \
    '<(div|span)[^>]*onClick' . 2>/dev/null | head -40 || true
  echo; echo "--- P1 img tags (review alt manually) ---"
  grep -REn "${EX_GREP[@]}" --include='*.tsx' --include='*.jsx' --include='*.vue' --include='*.html' \
    '<img' . 2>/dev/null | head -30 || true
fi

echo
echo "Done. Clues only — map hits to a11y-wcag.md IDs; discard false positives (design tokens, demo charts with aria-hidden, etc.)."

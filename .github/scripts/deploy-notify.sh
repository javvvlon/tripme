#!/usr/bin/env bash
# Posts a site release note to the team's Telegram chat; run by
# .github/workflows/deploy-notify.yml when Vercel finishes a Production deploy.
# Without TELEGRAM_DEPLOY_BOT_TOKEN or TELEGRAM_DEPLOY_CHAT_ID it only prints the message.

set -euo pipefail

STATUS="${NOTIFY_STATUS:?}"
TO="${NOTIFY_TO:?}"
DEPLOYMENT_ID="${NOTIFY_DEPLOYMENT_ID:-}"
REPO="${GITHUB_REPOSITORY:?}"
SERVER="${GITHUB_SERVER_URL:-https://github.com}"
HOST="tripme.uz"
MAX_ITEMS=8

esc() { local s="$1"; s="${s//&/&amp;}"; s="${s//</&lt;}"; s="${s//>/&gt;}"; printf '%s' "$s"; }
short() { printf '%s' "${1:0:7}"; }
ghq() { local out; out="$(gh api "$@" 2>/dev/null)" || return 1; printf '%s' "$out"; }

plural() {
  local n=$1 m10=$(( $1 % 10 )) m100=$(( $1 % 100 ))
  if [ "$m10" -eq 1 ] && [ "$m100" -ne 11 ]; then printf '%s %s' "$n" "$2"
  elif [ "$m10" -ge 2 ] && [ "$m10" -le 4 ] && { [ "$m100" -lt 12 ] || [ "$m100" -gt 14 ]; }; then printf '%s %s' "$n" "$3"
  else printf '%s %s' "$n" "$4"; fi
}

previous_release() {
  local row state
  [ -n "$DEPLOYMENT_ID" ] || return 0
  for row in $(ghq "repos/$REPO/deployments?environment=Production&per_page=30" \
      --jq ".[] | select(.id < $DEPLOYMENT_ID) | \"\(.id):\(.sha)\""); do
    state="$(ghq "repos/$REPO/deployments/${row%%:*}/statuses?per_page=1" --jq '.[0].state // ""' || true)"
    case "$state" in success|inactive) printf '%s' "${row#*:}"; return 0 ;; esac
  done
}

FROM=""
if [ -n "$DEPLOYMENT_ID" ] && [ "$STATUS" = success ]; then
  successes="$(ghq "repos/$REPO/deployments/$DEPLOYMENT_ID/statuses?per_page=100" \
    --jq '[.[] | select(.state == "success")] | length' || echo 1)"
  if [ "${successes:-1}" -gt 1 ]; then FROM="$TO"; fi
fi
[ -n "$FROM" ] || FROM="$(previous_release || true)"

COMMITS=""
TOTAL=0
if [ -n "$FROM" ] && [ "$FROM" != "$TO" ]; then
  if COMMITS="$(ghq "repos/$REPO/compare/$FROM...$TO" \
      --jq '.commits | reverse | .[] | (.commit.message | split("\n")[0])')"; then
    TOTAL="$(printf '%s\n' "$COMMITS" | grep -c . || true)"
  else
    COMMITS=""
  fi
fi
if [ -z "$COMMITS" ] && [ "$FROM" != "$TO" ]; then
  COMMITS="$(ghq "repos/$REPO/commits/$TO" --jq '.commit.message | split("\n")[0]' || true)"
  [ -z "$COMMITS" ] || TOTAL=1
fi
AUTHOR="$(ghq "repos/$REPO/commits/$TO" --jq '.author.login // .commit.author.name' || true)"

NEW=""; FIXED=""; TECH=""; N_NEW=0; N_FIXED=0; N_TECH=0
while IFS= read -r subject; do
  [ -n "$subject" ] || continue
  case "$subject" in Merge\ *) continue ;; esac
  subject="$(printf '%s' "$subject" | sed -E 's/[[:space:]]*\[(skip ci|ci skip|no ci)\]//g')"
  type="other"; scope=""; text="$subject"
  if printf '%s' "$subject" | grep -qE '^[a-z]+(\([^)]*\))?!?:[[:space:]]*'; then
    type="$(printf '%s' "$subject" | sed -E 's/^([a-z]+).*/\1/')"
    scope="$(printf '%s' "$subject" | sed -nE 's/^[a-z]+\(([^)]*)\).*/\1/p')"
    text="$(printf '%s' "$subject" | sed -E 's/^[a-z]+(\([^)]*\))?!?:[[:space:]]*//')"
  fi
  text="$(printf '%s' "$text" | awk '{ print toupper(substr($0, 1, 1)) substr($0, 2) }')"
  line="• $(esc "$text")"
  [ -z "$scope" ] || line="$line <i>· $(esc "$scope")</i>"
  case "$type" in
    feat) N_NEW=$(( N_NEW + 1 )); [ "$N_NEW" -gt "$MAX_ITEMS" ] || NEW="$NEW$line"$'\n' ;;
    fix) N_FIXED=$(( N_FIXED + 1 )); [ "$N_FIXED" -gt "$MAX_ITEMS" ] || FIXED="$FIXED$line"$'\n' ;;
    *) N_TECH=$(( N_TECH + 1 )); [ "$N_TECH" -gt "$MAX_ITEMS" ] || TECH="$TECH$line"$'\n' ;;
  esac
done <<<"$COMMITS"

more() { [ "$1" -le "$MAX_ITEMS" ] || printf '<i>и ещё %s</i>\n' "$(( $1 - MAX_ITEMS ))"; }

if [ -n "$FROM" ] && [ "$FROM" != "$TO" ]; then
  RANGE="<a href=\"$SERVER/$REPO/compare/$FROM...$TO\">$(short "$FROM") → $(short "$TO")</a>"
else
  RANGE="<a href=\"$SERVER/$REPO/commit/$TO\">$(short "$TO")</a>"
fi

if [ "$STATUS" = success ]; then
  META="<a href=\"https://$HOST\">$HOST</a>"
  if [ "$FROM" = "$TO" ]; then META="$META · та же версия, перевыпуск"
  elif [ "$TOTAL" -gt 0 ]; then META="$META · $(plural "$TOTAL" коммит коммита коммитов)"; fi
  MSG="✅ <b>Сайт обновлён</b>"$'\n'"$META"$'\n'
  [ "$N_NEW" -eq 0 ] || MSG="$MSG"$'\n'"<b>Новое</b>"$'\n'"$NEW$(more "$N_NEW")"
  [ "$N_FIXED" -eq 0 ] || MSG="$MSG"$'\n'"<b>Исправлено</b>"$'\n'"$FIXED$(more "$N_FIXED")"
  if [ "$N_TECH" -gt 0 ]; then
    TECH_BLOCK="${TECH%$'\n'}"
    [ "$N_TECH" -le "$MAX_ITEMS" ] || TECH_BLOCK="$TECH_BLOCK"$'\n'"$(more "$N_TECH")"
    MSG="$MSG"$'\n'"<b>Техническое</b>"$'\n'"<blockquote expandable>$TECH_BLOCK</blockquote>"$'\n'
  fi
else
  MSG="❌ <b>Сайт: выпуск не удался</b>"$'\n'"Сборка на Vercel не прошла. На $HOST осталась прежняя версия"
  [ -z "$FROM" ] || MSG="$MSG <code>$(short "$FROM")</code>"
  MSG="$MSG."$'\n'
fi

FOOT="$RANGE"
[ -z "$AUTHOR" ] || FOOT="$FOOT · $(esc "$AUTHOR")"
MSG="$MSG"$'\n'"$FOOT"

if [ -z "${TELEGRAM_DEPLOY_BOT_TOKEN:-}" ] || [ -z "${TELEGRAM_DEPLOY_CHAT_ID:-}" ]; then
  echo "Telegram is not configured (TELEGRAM_DEPLOY_BOT_TOKEN, TELEGRAM_DEPLOY_CHAT_ID); message:"
  printf '%s\n' "$MSG"
  exit 0
fi

args=(--data-urlencode "chat_id=$TELEGRAM_DEPLOY_CHAT_ID" --data-urlencode "text=$MSG"
  --data-urlencode "parse_mode=HTML" --data-urlencode 'link_preview_options={"is_disabled":true}')
[ -z "${TELEGRAM_DEPLOY_THREAD_ID:-}" ] || args+=(--data-urlencode "message_thread_id=$TELEGRAM_DEPLOY_THREAD_ID")
resp="$(mktemp)"
code="$(curl -sS -o "$resp" -w '%{http_code}' -X POST "${args[@]}" \
  "https://api.telegram.org/bot$TELEGRAM_DEPLOY_BOT_TOKEN/sendMessage" || true)"
if [ "$code" != 200 ]; then
  echo "::warning::Telegram did not take the message (HTTP $code): $(jq -r '.description // empty' "$resp" 2>/dev/null)"
fi
rm -f "$resp"

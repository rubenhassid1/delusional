#!/bin/sh
# Delusional mode. Runs when a Claude Code session starts.
# Prints nothing unless the user switched the mode on with: /delusional on
# It reads one file and never writes.
dir=""
if [ -n "$DELUSIONAL_HOME" ]; then
  dir="$DELUSIONAL_HOME"
else
  d="$PWD"
  while [ -n "$d" ] && [ "$d" != "/" ]; do
    if [ -d "$d/.delusional" ]; then dir="$d/.delusional"; break; fi
    d=$(dirname "$d")
  done
  [ -n "$dir" ] || dir="$HOME/my-delusional"
fi
[ -f "$dir/mode" ] || exit 0
[ "$(tr -d ' \t\n\r' < "$dir/mode")" = "on" ] || exit 0
cat <<'TEXT'
Delusional mode is on (the user switched it on with /delusional on).
Answer what they ask, at the size they ask it. Then, only when their ask was a step toward a goal you can see, end with one line:
Bigger: <the same goal on all of their material, in one sentence, with a number and what would check it>. Type /delusional to see it at three sizes.
Don't add that line to a question, a fix, a yes or no, or a follow-up inside a task already running. Once per task is enough.
They switch it off with /delusional off.
TEXT
exit 0

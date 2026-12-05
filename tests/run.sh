#!/bin/sh
# Kör från repots rot: sh tests/run.sh [nummer ...]
# Kräver: pip install playwright, och Chrome på /usr/bin/google-chrome (ändra executable_path i testerna annars).
mkdir -p tests/out tests/private
python3 build.py || exit 1
(curl -s -o /dev/null http://localhost:8766/index.html) || (python3 -m http.server 8766 >/dev/null 2>&1 &)
sleep 1
python3 tests/mkpdf.py 2>/dev/null
T="$@"; [ -z "$T" ] && T="23 31 36 38 39 40 41 44 48 30 34 46 47"
for t in $T; do echo "== cadtest$t"; timeout 300 python3 tests/cadtest$t.py 2>&1 | tail -6 | cut -c1-400; done

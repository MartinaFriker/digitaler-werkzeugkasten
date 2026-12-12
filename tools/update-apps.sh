#!/bin/sh
# Bring the copies of the apps under diklusion-werkzeugbox.ch/<app>/ up to date.
# Run this after an app was released (pushed to main in its own repository).
set -e
cd "$(dirname "$0")/.."
git pull --ff-only
git submodule update --init --remote
if git diff --quiet; then
  echo "All apps are already up to date."
  exit 0
fi
git submodule summary
git commit -am "Update apps to their latest version"
git push

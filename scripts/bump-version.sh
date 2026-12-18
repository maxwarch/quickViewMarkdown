#!/usr/bin/env bash
set -euo pipefail

PART="${1:-patch}"
ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
VERSION_FILE="$ROOT_DIR/VERSION"

if [[ ! -f "$VERSION_FILE" ]]; then
  echo "Erreur : fichier VERSION introuvable." >&2
  exit 1
fi

CURRENT_VERSION="$(tr -d '[:space:]' < "$VERSION_FILE")"
IFS='.' read -r MAJOR MINOR PATCH <<< "$CURRENT_VERSION"

case "$PART" in
  major)
    MAJOR=$((MAJOR + 1))
    MINOR=0
    PATCH=0
    ;;
  minor)
    MINOR=$((MINOR + 1))
    PATCH=0
    ;;
  patch)
    PATCH=$((PATCH + 1))
    ;;
  *)
    echo "Usage: $0 [major|minor|patch]" >&2
    exit 1
    ;;
esac

NEW_VERSION="${MAJOR}.${MINOR}.${PATCH}"
BUILD_NUMBER=$((MAJOR * 10000 + MINOR * 100 + PATCH))

echo "$NEW_VERSION" > "$VERSION_FILE"

/usr/libexec/PlistBuddy -c "Set :CFBundleShortVersionString $NEW_VERSION" "$ROOT_DIR/App/Info.plist"
/usr/libexec/PlistBuddy -c "Set :CFBundleVersion $BUILD_NUMBER" "$ROOT_DIR/App/Info.plist"
/usr/libexec/PlistBuddy -c "Set :CFBundleShortVersionString $NEW_VERSION" "$ROOT_DIR/Extension/Info.plist"
/usr/libexec/PlistBuddy -c "Set :CFBundleVersion $BUILD_NUMBER" "$ROOT_DIR/Extension/Info.plist"
/usr/libexec/PlistBuddy -c "Set :CFBundleShortVersionString $NEW_VERSION" "$ROOT_DIR/ShareExtension/Info.plist"
/usr/libexec/PlistBuddy -c "Set :CFBundleVersion $BUILD_NUMBER" "$ROOT_DIR/ShareExtension/Info.plist"

sed -i '' "s/MARKETING_VERSION = .*;/MARKETING_VERSION = $NEW_VERSION;/g" "$ROOT_DIR/QuickViewMarkdown.xcodeproj/project.pbxproj"
sed -i '' "s/CURRENT_PROJECT_VERSION = .*;/CURRENT_PROJECT_VERSION = $BUILD_NUMBER;/g" "$ROOT_DIR/QuickViewMarkdown.xcodeproj/project.pbxproj"

echo "Version mise à jour : $CURRENT_VERSION -> $NEW_VERSION (build $BUILD_NUMBER)"

git -C "$ROOT_DIR" add VERSION App/Info.plist Extension/Info.plist ShareExtension/Info.plist QuickViewMarkdown.xcodeproj/project.pbxproj
git -C "$ROOT_DIR" commit -m "chore(release): v$NEW_VERSION"
git -C "$ROOT_DIR" tag -a "v$NEW_VERSION" -m "Release v$NEW_VERSION"

echo "Commit et tag v$NEW_VERSION créés. Poussez avec :"
echo "  git push origin main --tags"
echo "  gh release create v$NEW_VERSION --generate-notes"

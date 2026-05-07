# Surgical Refactor Session

## Session Targets
- split giant hooks
- defer realtime startup
- lazy
cd ~/Documents/HealthSignals

echo "======================================================"
echo "HOOK DECOMPOSITION EXECUTION"
echo "======================================================"

mkdir -p \
reports/decomposition \
reports/decomposition/hooks

echo
echo "PHASE 1 — TOP GIANT HOOKS"

find src/hooks -name "*.ts*" \
-exec wc -l {} + \
| sort -nr \
| head -10 \
> reports/decomposition/hooks/top-hooks.txt

cat reports/decomposition/hooks/top-hooks.txt

echo
echo "PHASE 2 — SDK IMPORT ANALYSIS"

(
grep -R "@supabase" src/hooks || true
grep -R "recharts" src/hooks || true
grep -R "tesseract" src/hooks || true
grep -R "tensorflow" src/hooks || true
) > reports/decomposition/hooks/sdk-imports.txt

cat reports/decomposition/hooks/sdk-imports.txt

echo
echo "PHASE 3 — REALTIME IMPORT ANALYSIS"

grep -R ".channel(" src/hooks \
> reports/decomposition/hooks/realtime-hooks.txt || true

cat reports/decomposition/hooks/realtime-hooks.txt

echo
echo "PHASE 4 — CROSS-DOMAIN IMPORT ANALYSIS"

(
grep -R "../components" src/hooks || true
grep -R "../../components" src/hooks || true
grep -R "../pages" src/hooks || true
) > reports/decomposition/hooks/cross-domain-imports.txt

cat reports/decomposition/hooks/cross-domain-imports.txt

echo
echo "PHASE 5 — CREATE TARGET ARCHITECTURE"

cat > reports/decomposition/hooks/target-architecture.md <<'EOF'
# Hook Target Architecture

## Desired Separation

hooks/
  ui/
  realtime/
  queries/
  analytics/
  orchestration/
  camera/
  biomarker/

## Refactor Goals
- remove SDK imports from UI hooks
- isolate websocket lifecycle
- isolate async services
- isolate selectors
- isolate state orchestration

## Hook Size Targets
- ideal: <150 LOC
- max: <250 LOC

## Runtime Goals
- lower startup work
- reduced hydration pressure
- lower Android RAM
- improved lazy loading

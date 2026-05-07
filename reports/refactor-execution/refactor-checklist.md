# Refactor Execution Checklist

## Immediate Targets
- giant hooks
- eager realtime startup
- chart-heavy dashboards
- oversized admin pages
- SDK-heavy hooks

## First Runtime Refactors
1. split giant hooks
2. isolate websocket startup
3. viewport chart hydration
4. tab-level lazy rendering
5. shared component cleanup

## Runtime Goals
- lower Android RAM
- smoother tablet rendering
- faster startup
- reduced hydration pressure

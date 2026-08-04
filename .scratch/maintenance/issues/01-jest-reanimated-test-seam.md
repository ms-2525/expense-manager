# 01 — Jest Reanimated test seam

**What to build:** `npm test` passes all suites again. The overflow-pill visible-count logic is testable without pulling in `react-native-reanimated` through the component import chain.

**Blocked by:** None — can start immediately.

**Status:** done

- [x] Pure `overflowPillVisibleCount` (or equivalent) lives in a file that does not import Reanimated
- [x] `OverflowPillRow` delegates to that pure helper
- [x] Jest setup mocks `react-native-reanimated` for any remaining component tests that need it
- [x] All 31 test suites pass; pill overflow behaviour unchanged on device

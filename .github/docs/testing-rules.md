# Testing Rules (Vitest + React Testing Library)

> **HARD RULES**: Zero act warnings. Zero JSDOM-missing API calls in runtime. Deterministic timer tests.

## Stack

- **Framework**: Vitest 4.x with `test.projects` (inline project definitions)
- **DOM Environment**: jsdom
- **React Testing**: `@testing-library/react`, `@testing-library/user-event`
- **Setup**: `tests/setup/vitest.setup.ts`
- **Orchestrator**: `tests/scripts/runTests.ts` (runs the projects with bounded parallelism)

## Project Architecture (OOM Prevention)

Tests are split into projects, each in its own process pool to bound memory. `tests/projects.json` is the one list: name, globs, environment. `vitest.config.ts`, the runner and the CI matrix read it. `npm run test:projects` prints it. `npm run test:enforce` checks that each test file is in exactly one project.

Run individual projects: `npx vitest run --project unit:hooks`

All projects inherit the root config via `extends: true`, getting shared plugins, aliases, setup files, and coverage settings.

## When Tests Run

| When | What |
| ---- | ---- |
| An agent stops | `tests/scripts/mirrorTests.ts --hook`: the mirrored tests of files changed against HEAD, and changed tests. A changed `src` file without its mirror fails too |
| `git push` | `npm run health:check`, then `npm test`, through `.git/hooks/pre-push`. Stops at the first failure. Not when the push only deletes refs |
| `v*` tag | Everything, in CI |

The stop hook tests each state of the working tree once and keeps it in `.cache/mirror-tests.json`, so a failure blocks once per state and five times in a row at most. A test that passed runs again only when it or the changed file it mirrors changes; a change in any other import does not run it, `git push` does. It does not block when vitest cannot run or takes over four minutes.

`npm install` and `npm run setup` put the `pre-push` lines in front of the Git LFS ones. A hook with other commands is left alone, with a warning. `git lfs update` then reports that the hook exists; do not run it with `--force`.

`.paw/gates/weakenedTests.gate.ts` rejects deleted tests, fewer cases and new `skip` or `only` markers in a commit. Ignore directives do not work on it. Only the user can let an obsolete test go, in `paw tui` under `approvals`, for one commit.

## File Structure

```
tests/
├── unit/src/           # Mirrors src/ structure
├── integration/src/    # Integration tests
├── fixtures/           # Shared test data
├── setup/
│   ├── vitest.setup.ts # Global mocks
│   └── actWarnings.ts  # Fails tests with act() warnings
└── scripts/
    ├── runTests.ts      # Project orchestrator
    ├── testMirror.ts    # Source file to test file
    ├── mirrorTests.ts   # Tests of changed files, stop hook
    └── enforceCoverage.ts   # Coverage enforcement
```

---

## DO / DO NOT

### ✅ DO

```tsx
// 1. Use async userEvent (no act warnings)
const user = userEvent.setup();
await user.click(button);

// 2. Use waitFor for async assertions
await waitFor(() => {
  expect(screen.getByText('Updated')).toBeInTheDocument();
});

// 3. Wrap state updates with act when needed
await act(async () => {
  vi.advanceTimersByTime(1000);
});

// 4. Use fake timers for notification/timer tests
beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

// 5. Mock createPortal for portal-rendered components
vi.mock('react-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-dom')>();
  return {
    ...actual,
    createPortal: (node: React.ReactNode) => node,
  };
});

// 6. Wrap with NotificationProvider when testing notification-dependent code
render(
  <NotificationProvider>
    <ComponentUnderTest />
  </NotificationProvider>,
);

// 7. Clean up mocks in afterEach
afterEach(() => {
  vi.clearAllMocks();
});
```

### ❌ DO NOT

```tsx
// 1. DO NOT use non-async fireEvent for interactions that cause state updates
fireEvent.click(button); // ❌ May cause act warnings
await userEvent.click(button); // ✅

// 2. DO NOT leave un-awaited userEvent calls
userEvent.click(button); // ❌ Missing await
await userEvent.click(button); // ✅

// 3. DO NOT call JSDOM-missing APIs in runtime code
alert('Error!'); // ❌ JSDOM does not implement alert
notifications.error('Error!'); // ✅ Use notification system

// 4. DO NOT use real timers for notification tests
// ❌ Flaky - depends on real time
expect(screen.queryByText('Notification')).not.toBeInTheDocument();
// ✅ Use fake timers
vi.advanceTimersByTime(5000);

// 5. DO NOT hardcode magic timer values
setTimeout(callback, 4000); // ❌ What is 4000?
setTimeout(callback, NOTIFICATION_DEFAULT_DURATIONS.success); // ✅ Named constant

// 6. DO NOT leave console warnings about missing providers
render(<ComponentUsingNotifications />); // ❌ Missing provider
```

---

## Act Warnings Prevention

### Understanding Act Warnings

Act warnings occur when:

1. State updates happen outside of `act()` scope
2. Async operations complete after test assertions
3. Timers fire without being wrapped

`tests/setup/actWarnings.ts` fails the test that causes one. It reads `console.error`, so a test that replaces `console.error` hides its warnings.

A test that ends while a request is still open can warn after its last assertion. Await the result with `findBy*` or `waitFor`, or call `unmount()` as the last statement.

### Common Patterns

**Timer-based components** (notifications, tooltips):

```tsx
describe('AutoDismiss', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should auto-dismiss after duration', async () => {
    render(
      <NotificationProvider>
        <TestComponent />
      </NotificationProvider>,
    );

    // Trigger notification
    fireEvent.click(screen.getByText('Show'));
    expect(screen.getByText('Message')).toBeInTheDocument();

    // Advance timers within act
    await act(async () => {
      vi.advanceTimersByTime(NOTIFICATION_DEFAULT_DURATIONS.info);
    });

    await waitFor(() => {
      expect(screen.queryByText('Message')).not.toBeInTheDocument();
    });
  });
});
```

**Hover/focus interactions**:

```tsx
it('should show tooltip on hover', async () => {
  const user = userEvent.setup();
  render(
    <Tooltip content='Tip'>
      <button>Hover me</button>
    </Tooltip>,
  );

  await user.hover(screen.getByRole('button'));

  await waitFor(() => {
    expect(screen.getByText('Tip')).toBeInTheDocument();
  });
});
```

---

## NotificationProvider Wrapping

The notification system requires a provider. For tests:

```tsx
import { NotificationProvider, useNotifications } from '@/lib/components/ui';

// Test component that uses notifications
function TestConsumer() {
  const notifications = useNotifications();
  return <button onClick={() => notifications.success('Done!')}>Save</button>;
}

describe('Feature using notifications', () => {
  it('should show notification', async () => {
    const user = userEvent.setup();
    vi.useFakeTimers();

    render(
      <NotificationProvider>
        <TestConsumer />
      </NotificationProvider>,
    );

    await user.click(screen.getByText('Save'));

    expect(screen.getByText('Done!')).toBeInTheDocument();

    vi.useRealTimers();
  });
});
```

---

## Mock Patterns

### Portal Rendering (Modals, Notifications, Tooltips)

```tsx
vi.mock('react-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-dom')>();
  return {
    ...actual,
    createPortal: (node: React.ReactNode) => node,
  };
});
```

### next-intl (Translations)

Already configured in `tests/setup/vitest.setup.ts`:

```tsx
vi.mock('next-intl/navigation', () => ({
  createNavigation: vi.fn(() => ({
    Link: vi.fn(),
    redirect: vi.fn(),
    usePathname: vi.fn(() => '/'),
    useRouter: vi.fn(() => ({ push: vi.fn(), replace: vi.fn() })),
  })),
}));
```

For translation functions:

```tsx
vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));
```

### SVG Imports

Already configured in `tests/setup/vitest.setup.ts` to prevent jsdom XML parser errors.

### localStorage/sessionStorage

```tsx
const mockStorage: Record<string, string> = {};
vi.spyOn(Storage.prototype, 'getItem').mockImplementation(
  (key) => mockStorage[key] ?? null,
);
vi.spyOn(Storage.prototype, 'setItem').mockImplementation((key, value) => {
  mockStorage[key] = value;
});
```

---

## Acceptance Checks (grep-based)

Run these to validate test quality:

```bash
# No un-awaited userEvent calls
grep -r "userEvent\.\w\+(" tests/ | grep -v "await userEvent\." | grep -v "userEvent\.setup"

# No alert() calls (should use notifications)
grep -rn "alert(" src/ --include="*.ts" --include="*.tsx"

# No magic timer numbers in notification tests
grep -rn "advanceTimersByTime(\d" tests/ | grep -v "NOTIFICATION_"
```

---

## Test Timing Constants

When testing notifications, use exported constants:

```tsx
import {
  NOTIFICATION_EXIT_ANIMATION_MS,
  NOTIFICATION_DEFAULT_DURATIONS,
  NOTIFICATION_MAX_VISIBLE,
} from '@/lib/components/ui/pushNotification';

// Use in tests
vi.advanceTimersByTime(NOTIFICATION_DEFAULT_DURATIONS.success);
vi.advanceTimersByTime(NOTIFICATION_EXIT_ANIMATION_MS);
```

---

## Common Issues and Fixes

### "Unable to fire event - please provide a DOM element"

**Cause**: Querying portal-rendered content with `container.querySelector` when portal renders to `document.body`

**Fix**: Use `screen` queries instead:

```tsx
// ❌ Won't find portal content
const dialog = container.querySelector('[role="dialog"]');

// ✅ Finds anywhere in document
const dialog = screen.getByRole('dialog');
```

### "A suspended resource finished loading inside a test"

**Cause**: Async components completing after test ends

**Fix**: Await all async operations:

```tsx
await waitFor(() => {
  expect(screen.getByText('Content')).toBeInTheDocument();
});
```

### Console warnings about missing props

**Cause**: next-intl or other providers not mocked

**Fix**: Add mocks in test file or `vitest.setup.ts`

---

## Related Documentation

- [SCSS Theme Rules](./scss-theme-rules.md) - Color token requirements
- [JSDoc Standards](./jsdoc.md) - Documentation requirements
- [Encounter Module](./encounter-module.md) - Play Mode testing patterns

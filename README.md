# statezero-react-hooks

[![npm version](https://img.shields.io/npm/v/statezero-react-hooks)](https://www.npmjs.com/package/statezero-react-hooks)
[![Test](https://github.com/andornaut/statezero-react-hooks/actions/workflows/test.yml/badge.svg?branch=main&event=push)](https://github.com/andornaut/statezero-react-hooks/actions/workflows/test.yml)
[![Release](https://github.com/andornaut/statezero-react-hooks/actions/workflows/release.yml/badge.svg)](https://github.com/andornaut/statezero-react-hooks/actions/workflows/release.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/license/MIT)

[React hooks](https://react.dev/reference/react/hooks) for [statezero](https://github.com/andornaut/statezero).

## Getting Started

Install from [npm](https://www.npmjs.com/package/statezero-react-hooks).

```bash
npm install react statezero statezero-react-hooks --save
```

statezero-react-hooks provides ES module, CommonJS, and browser global entry points.

### ES6 Module (Recommended)

```javascript
import { useStatezero, useStatezeroPath } from "statezero-react-hooks";
```

### CommonJS

```javascript
const { useStatezero, useStatezeroPath } = require("statezero-react-hooks");
```

### ES6 Module from Source

Import directly from unbundled source files for maximum flexibility:

```javascript
// Note that the import path ends with '/src'
import { useStatezero, useStatezeroPath } from "statezero-react-hooks/src";
```

This gives your bundler complete control over transpilation and tree-shaking.

### Browser Global

The browser bundle expects React and Statezero as globals. Load a React build that exposes `window.React` before these scripts.

```html
<script src="./node_modules/statezero/dist/statezero.js"></script>
<script src="./node_modules/statezero-react-hooks/dist/statezero-react-hooks.js"></script>
<script>
  const { useStatezero } = window.statezeroReactHooks;
</script>
```

## Usage

### useStatezero(selector, isSync)

Subscribe to state changes matching the selector. Returns the current selected state value.

- `selector` - Optional. A string path, array of paths, or selector function (see [statezero selectors](https://github.com/andornaut/statezero#subscribing-to-state-change-notifications))
- `isSync` - Optional. If true, updates are synchronous; otherwise debounced (default: false)

```javascript
import { useStatezero } from "statezero-react-hooks";

function Counter() {
  const count = useStatezero("count");
  return <div>Count: {count}</div>;
}

function UserProfile() {
  const user = useStatezero((state) => state.user);
  return <div>Hello, {user?.name}</div>;
}
```

### useStatezeroPath(path, isSync)

Subscribe to a specific path in state. Returns a `[value, setValue]` tuple similar to React's `useState`.

- `path` - Required. A dot notation string path (e.g., `"count"`, `"user.name"`, `"deeply.nested.value"`). Unlike `useStatezero`, this hook does **not** accept function or array selectors.
- `isSync` - Optional. If true, updates are synchronous; otherwise debounced (default: false)

```javascript
import { useStatezeroPath } from "statezero-react-hooks";

function Counter() {
  const [count, setCount] = useStatezeroPath("count");
  return (
    <div>
      <span>Count: {count}</span>
      <button onClick={() => setCount(count + 1)}>Increment</button>
    </div>
  );
}

function NestedValue() {
  const [value, setValue] = useStatezeroPath("deeply.nested.value");
  return (
    <input value={value || ""} onChange={(e) => setValue(e.target.value)} />
  );
}
```

### Sync Variants

By default, state change notifications are debounced to the next tick. Use the sync variants for immediate updates:

```javascript
import { useStatezeroSync, useStatezeroPathSync } from "statezero-react-hooks";

const count = useStatezeroSync("count");
const [value, setValue] = useStatezeroPathSync("path.to.value");
```

### Selector Stability

A changed selector reads its current value on render. Define function or array selectors outside the component or memoize them when possible to avoid resubscribing on every render:

```javascript
// Good: selector defined outside component
const selectUser = (state) => state.user;

function UserProfile() {
  const user = useStatezero(selectUser);
  return <div>{user?.name}</div>;
}

// Good: memoized selector
function FilteredItems({ category }) {
  const selector = useMemo(
    () => (state) => state.items.filter((i) => i.category === category),
    [category],
  );
  const items = useStatezero(selector);
  return (
    <ul>
      {items.map((i) => (
        <li key={i.id}>{i.name}</li>
      ))}
    </ul>
  );
}
```

String path selectors (e.g., `"user.name"`) don't have this issue since strings are primitives.

## API Reference

| Hook                   | Arguments              | Returns           | Description                                       |
| ---------------------- | ---------------------- | ----------------- | ------------------------------------------------- |
| `useStatezero`         | `(selector?, isSync?)` | `value`           | Subscribe to state, return selected value         |
| `useStatezeroSync`     | `(selector?)`          | `value`           | Synchronous version of useStatezero               |
| `useStatezeroPath`     | `(path, isSync?)`      | `[value, setter]` | Subscribe to string path, return value and setter |
| `useStatezeroPathSync` | `(path)`               | `[value, setter]` | Synchronous version of useStatezeroPath           |

## Developing

Use `make check` for the complete automation gate with stock Node.js and ShellCheck
images. It does not build a project image.
It checks formatting, Markdown and lint rules, runs Jest, builds the bundles, checks their size, and verifies the packed npm entry points.

Optional `make build` runs the build checks and exports `dist/` with the ES module, CommonJS bridge, browser bundle, and type declarations.
Other checks keep generated files in disposable scratch.

Native npm commands run locally and do not delegate to Make. Select the Node.js
version in `.nvmrc` and install the lockfile dependencies with `npm ci`.

```bash
make check
make build
npm test -- test/test_hooks.js
npm run lint
npm run build
npm run format
npm run test:watch
```

The pre-commit hook runs `npx lint-staged --concurrent false` with local Prettier
and ESLint. It automatically fixes staged files while preserving partial staging.

### Test dependency override

Jest's reporters, configuration, runtime, and coverage helper still resolve affected
`glob` 13.x and 10.x versions. The four parent-scoped npm overrides select
`glob` 14.0.9 for these development dependencies. [Glob security advisory](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g)

CLEANUP (added 2026-12-11) Remove each override once its parent accepts a patched
`glob` version and the refreshed lockfile resolves an unaffected version for that parent.

## Publishing

```bash
npm version minor    # or major/patch - updates package.json and creates git tag
git push && git push --tags
```

Pushing the tag is the whole release. The Release workflow runs the checks,
cuts the GitHub release, and publishes to npm. `npm publish` is not run by
hand.

Nothing here holds an npm token. The workflow authenticates with a short-lived
credential minted from its own OIDC claim, against a trusted publisher
registered on npm that names this repository and
`.github/workflows/release.yml`. Renaming that file stops publishing until the
trusted publisher is updated to match. Publishing this way also attests
provenance, which is why no `--provenance` flag appears anywhere.

## Related Projects

- [statezero](https://github.com/andornaut/statezero) - The core state management library

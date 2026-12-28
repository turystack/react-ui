<div align="center">
  <a href="https://tury.dev"><img src="https://tury.dev/logo.svg" alt="Turystack" width="88" height="88" /></a>
  <h1>@turystack/react-ui</h1>
  <p>React components for web products, built on Base UI and Tailwind CSS.</p>
  <p>
    <a href="https://www.npmjs.com/package/@turystack/react-ui"><img src="https://img.shields.io/npm/v/@turystack/react-ui" alt="npm version" /></a>
    <a href="https://github.com/turystack/react-ui/actions/workflows/typecheck.yml"><img src="https://github.com/turystack/react-ui/actions/workflows/typecheck.yml/badge.svg?branch=main" alt="Typecheck and Lint" /></a>
    <a href="https://github.com/turystack/react-ui/actions/workflows/tests.yml"><img src="https://github.com/turystack/react-ui/actions/workflows/tests.yml/badge.svg?branch=main" alt="Tests" /></a>
    <a href="https://github.com/turystack/react-ui/actions/workflows/build.yml"><img src="https://github.com/turystack/react-ui/actions/workflows/build.yml/badge.svg?branch=main" alt="Build" /></a>
    <a href="https://github.com/turystack/react-ui/actions/workflows/tests.yml"><img src="https://img.shields.io/badge/coverage-%E2%89%A585%25%20per%20file-brightgreen" alt="Coverage of at least 85% in every file" /></a>
    <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&amp;logoColor=white" alt="TypeScript" /></a>
    <a href="https://github.com/turystack/react-ui/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license" /></a>
  </p>
  <p>
    <a href="https://tury.dev/libs/react-ui">Documentation</a> ·
    <a href="https://www.npmjs.com/package/@turystack/react-ui">npm</a> ·
    <a href="https://github.com/turystack/react-ui/issues">Issues</a>
  </p>
</div>

## What it solves

TuryStack React web component library built with Base UI and shadcn patterns.

- **The parts of a product screen:** tables, filters, forms, schedulers, uploads, notifications and layouts.
- **Behaviour through props:** components take semantic props, not class names.
- **Themes in CSS:** every painted element has a class and data attributes to override.
- **Words and formats by locale:** the messages come from `@turystack/react-i18n`.
- **Keyboard and screen readers** through the Base UI primitives underneath.

## Installation

```bash
pnpm add @turystack/react-ui
```

### Peer dependencies

The host application provides these:

```bash
pnpm add @turystack/react-hooks @turystack/react-icons react react-dom tailwindcss
```

## Example

```tsx
import { Badge, Button, Card, TuryProvider } from '@turystack/react-ui'
import '@turystack/react-ui/styles.css'

export function App() {
  return (
    <TuryProvider>
      <Card>
        <Badge>Paid</Badge>
        <Button onClick={() => window.print()} variant="outline">
          Print the receipt
        </Button>
      </Card>
    </TuryProvider>
  )
}
```

## Entry points

```ts
import { /* … */ } from '@turystack/react-ui'
import '@turystack/react-ui/styles.css'
```

## Documentation

Options, API reference and examples:

**https://tury.dev/libs/react-ui**

## Development

```bash
pnpm install
pnpm typecheck
pnpm check
pnpm test
pnpm build
```

## License

[MIT](https://github.com/turystack/react-ui/blob/main/LICENSE) © Turystack

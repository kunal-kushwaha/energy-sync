# Test Suite

This project uses Vitest for testing with React Testing Library.

## Setup

```bash
npm install
```

## Running Tests

### Run all tests
```bash
npm test
```

### Run tests in watch mode
```bash
npm run test:watch
```

### Run tests with coverage
```bash
npm run test:coverage
```

## Test Structure

```
test/
├── api/              # API route tests
│   ├── routes.test.ts      # API endpoint structure tests
│   └── profile.test.ts     # Profile helper function tests
├── components/       # React component tests
│   ├── Tooltip.test.tsx
│   ├── SmartEditor.test.tsx
│   └── EnergyRadar.test.tsx
├── lib/              # Utility function tests
│   └── aws-sigv4.test.ts
├── pages/            # Page component tests
│   └── home.test.tsx
├── unit/             # Unit tests
│   └── env.test.ts
└── setup.ts          # Test environment setup
```

## Writing Tests

### Unit Tests

```typescript
import { describe, it, expect } from "vitest";

describe("Function Name", () => {
  it("should do something", () => {
    expect(result).toBe(expected);
  });
});
```

### Component Tests

```typescript
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

describe("Component Name", () => {
  it("should render component", () => {
    render(<Component />);
    expect(screen.getByText("text")).toBeDefined();
  });
});
```

## Code Coverage

The project includes code coverage reporting:

```bash
npm run test:coverage
```

Coverage reports are generated in the `coverage/` directory.

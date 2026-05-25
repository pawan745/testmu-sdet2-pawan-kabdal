/**
 * Test data factory.
 *
 * Why a factory beats hardcoded JSON:
 * - Unique data per run (no test bleed across parallel workers)
 * - Defaults are sane; tests only override what matters to them
 * - One place to change data shape when the app evolves
 */

export interface UserData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  telephone: string;
}

export interface ProductSearchData {
  query: string;
  expectedMinResults: number;
}

let counter = 0;
function nextId(): string {
  counter += 1;
  return `${Date.now()}${counter}`;
}

export class TestDataFactory {
  static user(overrides: Partial<UserData> = {}): UserData {
    const id = nextId();
    return {
      email: `pawan.test.${id}@testmu.test`,
      password: 'TestPass@2026',
      firstName: 'Pawan',
      lastName: `Test${id.slice(-4)}`,
      telephone: '9999999999',
      ...overrides,
    };
  }

  static invalidLoginPairs(): Array<{ name: string; email: string; password: string }> {
    return [
      { name: 'unregistered email', email: 'nobody@nowhere.test', password: 'WrongPass1!' },
      { name: 'empty password', email: 'someone@test.com', password: '' },
      { name: 'empty email', email: '', password: 'SomePass1!' },
      { name: 'malformed email', email: 'not-an-email', password: 'SomePass1!' },
    ];
  }

  static productSearches(): ProductSearchData[] {
    return [
      { query: 'iPhone', expectedMinResults: 1 },
      { query: 'MacBook', expectedMinResults: 1 },
      { query: 'HTC', expectedMinResults: 1 },
    ];
  }
}

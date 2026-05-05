
import '@testing-library/jest-dom';

// Set up Jest globals without explicit import
// We'll use the globals directly from the package

// Make Jest functions available globally
// TypeScript needs these declarations
declare global {
  namespace NodeJS {
    interface Global {
      expect: typeof import('@jest/globals').expect;
      jest: typeof import('@jest/globals').jest;
      describe: typeof import('@jest/globals').describe;
      it: typeof import('@jest/globals').it;
      beforeEach: typeof import('@jest/globals').beforeEach;
      afterEach: typeof import('@jest/globals').afterEach;
    }
  }
}

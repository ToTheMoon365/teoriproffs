const preset = require('jest-expo/jest-preset');

/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  setupFiles: ['<rootDir>/src/test/setup.ts'],
  // The limit stops a test that hangs. The runners of GitHub take about five times
  // as long as a developer's computer, where the slowest test takes two seconds.
  testTimeout: 20_000,
  // For React Native, Lucide's package exports each icon as an ES module
  // (.mjs), which Jest cannot require. Tests use its CommonJS build instead.
  // three has ES modules only, so Jest compiles it, as it does with Expo's.
  moduleNameMapper: {
    '^lucide-react-native/icons/(.*)$':
      '<rootDir>/node_modules/lucide-react-native/dist/cjs/icons/$1.js',
    '^three$': '<rootDir>/node_modules/three/build/three.module.js',
  },
  transformIgnorePatterns: preset.transformIgnorePatterns.map((pattern) =>
    pattern.replace('(?!(.pnpm|', '(?!(.pnpm|three|'),
  ),
};

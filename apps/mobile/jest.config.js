module.exports = {
  preset: 'jest-expo',
  // Without it, the animation library looks for its native part, which tests do not have.
  resolver: 'react-native-reanimated/jest/resolver',
  // The first test of a file loads the whole app, which is slow on the CI machines.
  testTimeout: 20000,
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
};

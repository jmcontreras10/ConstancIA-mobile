module.exports = {
  preset: 'jest-expo',
  // Without it, the animation library looks for its native part, which tests do not have.
  resolver: 'react-native-reanimated/jest/resolver',
  moduleNameMapper: { '^@/(.*)$': '<rootDir>/src/$1' },
};

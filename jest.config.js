module.exports = {
  testEnvironment: 'node',
  transform: {
    '^.+\\.(js|jsx)$': 'babel-jest',
  },
  testMatch: ['**/*.{test,spec}.js'],
  collectCoverage: true,
  coverageDirectory: 'coverage',
  coverageReporters: ['text-summary', 'lcov', 'json-summary'],
  collectCoverageFrom: [
    'app/helpers/**/*.{js,jsx}',
    'app/data/file-explorer/**/*.{js,jsx}',
    'app/utils/**/*.{js,jsx}',
    '!**/*.spec.js',
    '!**/*.test.js',
  ],
  coveragePathIgnorePatterns: ['/node_modules/', '/build/', '/docs/'],
};

// Unit tests for the pure domain core (src/domain). UI is checked on device.
module.exports = {
  testEnvironment: "node",
  roots: ["<rootDir>/src"],
  transform: { "^.+\\.tsx?$": ["ts-jest", { tsconfig: { strict: true, esModuleInterop: true, target: "es2022", module: "commonjs" }, diagnostics: false }] },
};

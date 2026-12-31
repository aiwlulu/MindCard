module.exports = {
  testEnvironment: "jest-environment-jsdom",
  // Babel is for Jest only; a root babel.config.js would switch Next off SWC,
  // which next/font needs.
  transform: {
    "^.+\\.[jt]sx?$": [
      "babel-jest",
      {
        presets: [
          "@babel/preset-env",
          "@babel/preset-react",
          "@babel/preset-typescript",
        ],
      },
    ],
  },
  setupFilesAfterEnv: ["<rootDir>/test/setup.ts"],
  moduleNameMapper: {
    "^@/lib/firebase$": "<rootDir>/test/mocks/firebase.ts",
    "^@/lib/(.*)$": "<rootDir>/lib/$1",
    "^@/components/(.*)$": "<rootDir>/components/$1",
    "^@/app/(.*)$": "<rootDir>/app/$1",
    "^firebase/firestore/lite$": "<rootDir>/test/mocks/firestore-lite.ts",
    "^firebase/auth$": "<rootDir>/test/mocks/firebase-auth.ts",
  },
};

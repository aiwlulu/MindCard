const mockGetApps = jest.fn();
const mockInitializeApp = jest.fn();
const mockCert = jest.fn((serviceAccount: unknown) => ({ serviceAccount }));
const mockGetAuth = jest.fn();
const mockGetFirestore = jest.fn();

jest.mock(
  "firebase-admin/app",
  () => ({
    cert: mockCert,
    getApps: mockGetApps,
    initializeApp: mockInitializeApp,
  }),
  { virtual: true }
);

jest.mock(
  "firebase-admin/auth",
  () => ({ getAuth: mockGetAuth }),
  { virtual: true }
);

jest.mock(
  "firebase-admin/firestore",
  () => ({ getFirestore: mockGetFirestore }),
  { virtual: true }
);

function loadAdminModule() {
  let adminModule!: typeof import("./admin");
  jest.isolateModules(() => {
    adminModule = require("./admin") as typeof import("./admin");
  });
  return adminModule;
}

describe("Firebase Admin access", () => {
  const originalEnvironment = { ...process.env };

  beforeEach(() => {
    jest.clearAllMocks();
    process.env = {
      ...originalEnvironment,
      NEXT_PUBLIC_FIREBASE_PROJECT_ID: "public-project",
      FIREBASE_ADMIN_PROJECT_ID: "admin-project",
      FIREBASE_ADMIN_CLIENT_EMAIL: "firebase-admin@example.com",
      FIREBASE_ADMIN_PRIVATE_KEY: "line-one\\nline-two",
    };
    mockGetApps.mockReturnValue([]);
    mockInitializeApp.mockReturnValue({ name: "mindcard-admin" });
    mockGetAuth.mockReturnValue({ auth: "instance" });
    mockGetFirestore.mockReturnValue({ firestore: "instance" });
  });

  afterEach(() => {
    process.env = originalEnvironment;
  });

  it("initializes lazily with Vercel-safe service account variables", () => {
    const { getAdminAuth } = loadAdminModule();

    expect(mockInitializeApp).not.toHaveBeenCalled();

    expect(getAdminAuth()).toEqual({ auth: "instance" });
    expect(mockCert).toHaveBeenCalledWith({
      projectId: "admin-project",
      clientEmail: "firebase-admin@example.com",
      privateKey: "line-one\nline-two",
    });
    expect(mockInitializeApp).toHaveBeenCalledWith({
      credential: { serviceAccount: expect.any(Object) },
    });
  });

  it("reuses an existing Admin app without reinitializing it", () => {
    const existingApp = { name: "existing-admin" };
    mockGetApps.mockReturnValue([existingApp]);
    const { getAdminAuth, getAdminDb } = loadAdminModule();

    getAdminAuth();
    getAdminDb();

    expect(mockInitializeApp).not.toHaveBeenCalled();
    expect(mockGetAuth).toHaveBeenCalledWith(existingApp);
    expect(mockGetFirestore).toHaveBeenCalledWith(existingApp);
  });
});

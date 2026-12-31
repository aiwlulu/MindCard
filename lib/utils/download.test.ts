import { downloadBlob, DOWNLOAD_URL_LIFETIME_MS } from "./download";

describe("downloadBlob", () => {
  const createObjectURL = jest.fn(() => "blob:mindcard/1");
  const revokeObjectURL = jest.fn();

  beforeEach(() => {
    jest.useFakeTimers();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    createObjectURL.mockClear();
    revokeObjectURL.mockClear();
  });

  afterEach(() => jest.useRealTimers());

  it("keeps the URL alive until the browser has started the download", () => {
    const click = jest
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function (this: HTMLAnchorElement) {
        expect(this.download).toBe("MindCard-map.png");
        expect(this.href).toBe("blob:mindcard/1");
      });

    downloadBlob(new Blob(["x"]), "MindCard-map.png");

    expect(click).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).not.toHaveBeenCalled();
    jest.advanceTimersByTime(DOWNLOAD_URL_LIFETIME_MS);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:mindcard/1");
    click.mockRestore();
  });
});

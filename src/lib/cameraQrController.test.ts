import { describe, expect, it, vi } from "vitest";
import { QR_SCANNER_COPY } from "@/constants/qrAndVouchers";
import {
  buildCameraConstraints,
  createCameraQrController,
  type CameraControllerCallbacks,
  type CameraControllerDeps,
  type JsQrDecoder,
} from "@/lib/cameraQrController";

interface FakeTrack {
  stop: ReturnType<typeof vi.fn>;
}

function createFakeStream(name: string, events?: string[]) {
  const track: FakeTrack = {
    stop: vi.fn(() => {
      events?.push(`stop:${name}`);
    }),
  };
  const stream = {
    getTracks: () => [track],
  } as unknown as MediaStream;
  return { stream, track };
}

function createHarness(
  overrides: Partial<CameraControllerDeps> = {},
  events: string[] = []
) {
  const callbacks: CameraControllerCallbacks = {
    onStarting: vi.fn(),
    onReady: vi.fn(),
    onDecoded: vi.fn(),
    onFailure: vi.fn(),
    onSwitchError: vi.fn(),
  };

  let timerSeq = 1;
  const scheduled = new Map<number, () => void>();
  const mockDecoder: JsQrDecoder = vi.fn(() => null);

  const deps: CameraControllerDeps = {
    getUserMedia: vi.fn(async () => createFakeStream("default", events).stream),
    isSecureContext: () => true,
    hasMediaDevices: () => true,
    loadDecoder: vi.fn(async () => mockDecoder),
    attachVideoStream: vi.fn(async () => ({
      readyState: 4,
      videoWidth: 640,
      videoHeight: 480,
    })),
    clearVideoStream: vi.fn(() => {
      events.push("clearVideo");
    }),
    readFrameImageData: vi.fn(() => ({
      data: new Uint8ClampedArray(4),
      width: 1,
      height: 1,
    })),
    scheduleTimeout: vi.fn((fn) => {
      const id = timerSeq++;
      scheduled.set(id, fn);
      return id as unknown as ReturnType<typeof setTimeout>;
    }),
    clearTimeout: vi.fn((handle) => {
      scheduled.delete(handle as unknown as number);
    }),
    ...overrides,
  };

  const controller = createCameraQrController(deps, callbacks);
  return { controller, deps, callbacks, events, scheduled, mockDecoder };
}

describe("createCameraQrController", () => {
  it("defaults to rear-facing camera (environment) with no physical device listing", async () => {
    const { controller, deps, callbacks } = createHarness();

    await controller.start();

    expect(controller.getFacingMode()).toBe("environment");
    expect(deps.getUserMedia).toHaveBeenCalledTimes(1);
    expect(deps.getUserMedia).toHaveBeenCalledWith(
      buildCameraConstraints("environment", false)
    );
    expect(callbacks.onReady).toHaveBeenCalledWith({
      facingMode: "environment",
    });
  });

  it("switches to front-facing mode, stops previous tracks before acquiring replacement, and switches back to rear-facing", async () => {
    const events: string[] = [];
    const s1 = createFakeStream("rear-1", events);
    const s2 = createFakeStream("front-2", events);
    const s3 = createFakeStream("rear-3", events);
    const streams = [s1.stream, s2.stream, s3.stream];

    const getUserMedia = vi.fn(async (constraints: MediaStreamConstraints) => {
      const mode = (constraints.video as MediaTrackConstraints)?.facingMode;
      events.push(`acquire:${JSON.stringify(mode)}`);
      return streams.shift()!;
    });

    const { controller, callbacks } = createHarness({ getUserMedia }, events);

    await controller.start();
    expect(controller.getFacingMode()).toBe("environment");

    await controller.switchCamera();
    expect(controller.getFacingMode()).toBe("user");
    expect(getUserMedia).toHaveBeenNthCalledWith(
      2,
      buildCameraConstraints("user", true)
    );

    await controller.switchCamera();
    expect(controller.getFacingMode()).toBe("environment");
    expect(getUserMedia).toHaveBeenNthCalledWith(
      3,
      buildCameraConstraints("environment", true)
    );
    expect(callbacks.onSwitchError).not.toHaveBeenCalled();

    expect(events).toEqual([
      "clearVideo",
      'acquire:{"ideal":"environment"}',
      "stop:rear-1",
      "clearVideo",
      'acquire:{"exact":"user"}',
      "stop:front-2",
      "clearVideo",
      'acquire:{"exact":"environment"}',
    ]);
  });

  it("handles initial camera acquisition failures distinctly (denied, no-camera, unsupported, insecure, error)", async () => {
    const deniedErr = new Error("Denied");
    deniedErr.name = "NotAllowedError";
    const hDenied = createHarness({
      getUserMedia: vi.fn().mockRejectedValue(deniedErr),
    });
    await hDenied.controller.start();
    expect(hDenied.callbacks.onFailure).toHaveBeenCalledWith({
      reason: "denied",
      message: QR_SCANNER_COPY.cameraDeniedMessage,
    });

    const missingErr = new Error("None");
    missingErr.name = "NotFoundError";
    const hMissing = createHarness({
      getUserMedia: vi.fn().mockRejectedValue(missingErr),
    });
    await hMissing.controller.start();
    expect(hMissing.callbacks.onFailure).toHaveBeenCalledWith({
      reason: "no-camera",
      message: QR_SCANNER_COPY.noCameraMessage,
    });

    const hInsecure = createHarness({
      isSecureContext: () => false,
    });
    await hInsecure.controller.start();
    expect(hInsecure.callbacks.onFailure).toHaveBeenCalledWith({
      reason: "unsupported",
      isInsecureContext: true,
      message: QR_SCANNER_COPY.insecureContextMessage,
    });

    const hUnsupported = createHarness({
      hasMediaDevices: () => false,
    });
    await hUnsupported.controller.start();
    expect(hUnsupported.callbacks.onFailure).toHaveBeenCalledWith({
      reason: "unsupported",
      message: QR_SCANNER_COPY.unsupportedCameraMessage,
    });
  });

  it("recovers previous camera with switch warning if front camera fails, or reports failure when recovery fails", async () => {
    const sInitial = createFakeStream("rear-init");
    const sRecovered = createFakeStream("rear-recovered");
    const overconstrained = new Error("No front cam");
    overconstrained.name = "OverconstrainedError";

    const getUserMediaRecover = vi
      .fn()
      .mockResolvedValueOnce(sInitial.stream)
      .mockRejectedValueOnce(overconstrained)
      .mockResolvedValueOnce(sRecovered.stream);

    const hRecover = createHarness({ getUserMedia: getUserMediaRecover });
    await hRecover.controller.start();
    await hRecover.controller.switchCamera();

    expect(sInitial.track.stop).toHaveBeenCalledTimes(1);
    expect(hRecover.controller.getFacingMode()).toBe("environment");
    expect(hRecover.callbacks.onSwitchError).toHaveBeenCalledWith(
      expect.stringContaining("Could not switch to Front Camera")
    );
    expect(hRecover.callbacks.onFailure).not.toHaveBeenCalled();

    const hardwareErr = new Error("Busy");
    hardwareErr.name = "NotReadableError";
    const sBase = createFakeStream("rear-base");
    const getUserMediaTotalFail = vi
      .fn()
      .mockResolvedValueOnce(sBase.stream)
      .mockRejectedValue(hardwareErr);

    const hTotalFail = createHarness({ getUserMedia: getUserMediaTotalFail });
    await hTotalFail.controller.start();
    await hTotalFail.controller.switchCamera();

    expect(sBase.track.stop).toHaveBeenCalledTimes(1);
    expect(hTotalFail.controller.hasActiveStream()).toBe(false);
    expect(hTotalFail.callbacks.onFailure).toHaveBeenCalledWith(
      expect.objectContaining({
        reason: "camera-error",
        message: expect.stringContaining("Could not switch to Front Camera"),
      })
    );
  });

  it("stops active tracks and clears decode timers on stop/dispose, and stops late-resolving streams on unmount", async () => {
    const sActive = createFakeStream("active");
    const h = createHarness({
      getUserMedia: vi.fn().mockResolvedValue(sActive.stream),
    });

    await h.controller.start();
    expect(h.controller.hasActiveStream()).toBe(true);
    expect(h.scheduled.size).toBe(1);

    h.controller.dispose();
    expect(sActive.track.stop).toHaveBeenCalledTimes(1);
    expect(h.deps.clearVideoStream).toHaveBeenCalled();
    expect(h.controller.hasActiveStream()).toBe(false);
    expect(h.scheduled.size).toBe(0);

    // Late stream resolving after unmount/close must stop immediately and never invoke onReady.
    let resolveLate!: (stream: MediaStream) => void;
    const latePromise = new Promise<MediaStream>((resolve) => {
      resolveLate = resolve;
    });
    const sLate = createFakeStream("late");
    const hLate = createHarness({
      getUserMedia: vi.fn(() => latePromise),
    });

    const pendingStart = hLate.controller.start();
    hLate.controller.dispose();
    resolveLate(sLate.stream);
    await pendingStart;

    expect(sLate.track.stop).toHaveBeenCalledTimes(1);
    expect(hLate.callbacks.onReady).not.toHaveBeenCalled();
    expect(hLate.controller.hasActiveStream()).toBe(false);
  });

  it("passes full untruncated camera-decoded strings to onDecoded and halts the decode loop", async () => {
    const oversizedPayload = "X".repeat(50);
    const h = createHarness({
      loadDecoder: vi.fn(async () => () => ({ data: oversizedPayload }) as never),
    });

    await h.controller.start();
    const firstTick = Array.from(h.scheduled.values())[0];
    firstTick();

    expect(h.callbacks.onDecoded).toHaveBeenCalledWith(oversizedPayload);
    expect(h.callbacks.onDecoded).toHaveBeenCalledTimes(1);
  });
});

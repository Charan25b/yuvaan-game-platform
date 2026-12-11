import { QR_SCANNER_COPY } from "@/constants/qrAndVouchers";

export type CameraFacingMode = "environment" | "user";

export type CameraUnavailableReason =
  | "denied"
  | "no-camera"
  | "unsupported"
  | "camera-error";

export interface CameraFailureEvent {
  reason: CameraUnavailableReason;
  isInsecureContext?: boolean;
  message: string;
}

export type JsQrDecoder = (
  data: Uint8ClampedArray,
  width: number,
  height: number,
  options?: {
    inversionAttempts?:
      | "dontInvert"
      | "onlyInvert"
      | "attemptBoth"
      | "invertFirst";
  }
) => { data: string } | null;

export interface VideoFrameSource {
  readyState: number;
  videoWidth: number;
  videoHeight: number;
}

export interface CameraControllerDeps {
  getUserMedia: (constraints: MediaStreamConstraints) => Promise<MediaStream>;
  isSecureContext: () => boolean;
  hasMediaDevices: () => boolean;
  loadDecoder: () => Promise<JsQrDecoder>;
  attachVideoStream: (stream: MediaStream) => Promise<VideoFrameSource | null>;
  clearVideoStream: () => void;
  readFrameImageData: (
    video: VideoFrameSource
  ) => { data: Uint8ClampedArray; width: number; height: number } | null;
  scheduleTimeout: (fn: () => void, ms: number) => unknown;
  clearTimeout: (handle: unknown) => void;
}

export interface CameraControllerCallbacks {
  onStarting: (info: { facingMode: CameraFacingMode; isSwitching: boolean }) => void;
  onReady: (info: { facingMode: CameraFacingMode }) => void;
  onDecoded: (rawText: string) => void;
  onFailure: (failure: CameraFailureEvent) => void;
  onSwitchError: (message: string) => void;
}

export const CAMERA_DECODE_INTERVAL_MS = 220;

export function getNextCameraFacingMode(
  current: CameraFacingMode
): CameraFacingMode {
  return current === "environment" ? "user" : "environment";
}

export function getCameraFacingLabel(facingMode: CameraFacingMode): string {
  return facingMode === "user"
    ? QR_SCANNER_COPY.frontCameraLabel
    : QR_SCANNER_COPY.backCameraLabel;
}

export function buildCameraConstraints(
  facingMode: CameraFacingMode,
  requireExact: boolean
): MediaStreamConstraints {
  return {
    audio: false,
    video: {
      facingMode: requireExact ? { exact: facingMode } : { ideal: facingMode },
    },
  };
}

export function mapCameraErrorToFailure(
  error: unknown,
  isInsecureContextNow = false
): CameraFailureEvent {
  if (isInsecureContextNow) {
    return {
      reason: "unsupported",
      isInsecureContext: true,
      message: QR_SCANNER_COPY.insecureContextMessage,
    };
  }

  const name =
    error instanceof DOMException || error instanceof Error ? error.name : "";

  if (
    name === "NotAllowedError" ||
    name === "PermissionDeniedError" ||
    name === "SecurityError"
  ) {
    return {
      reason: "denied",
      message: QR_SCANNER_COPY.cameraDeniedMessage,
    };
  }

  if (
    name === "NotFoundError" ||
    name === "DevicesNotFoundError" ||
    name === "OverconstrainedError"
  ) {
    return {
      reason: "no-camera",
      message: QR_SCANNER_COPY.noCameraMessage,
    };
  }

  return {
    reason: "camera-error",
    message: QR_SCANNER_COPY.cameraErrorMessage,
  };
}

function stopMediaStreamTracks(stream: MediaStream | null): void {
  if (!stream) {
    return;
  }
  for (const track of stream.getTracks()) {
    track.stop();
  }
}

export interface CameraQrController {
  start: (requestedMode?: CameraFacingMode) => Promise<void>;
  switchCamera: () => Promise<void>;
  stop: () => void;
  dispose: () => void;
  getFacingMode: () => CameraFacingMode;
  hasActiveStream: () => boolean;
}

/**
 * Framework-agnostic camera stream & QR decode controller.
 * Exposes only two logical facing modes ("environment" Back Camera default, "user" Front Camera),
 * lets the browser choose the physical lens, stops old tracks before opening replacements,
 * and cleans up safely on close, unmount, or late stream resolution.
 */
export function createCameraQrController(
  deps: CameraControllerDeps,
  callbacks: CameraControllerCallbacks
): CameraQrController {
  let facingMode: CameraFacingMode = "environment";
  let activeStream: MediaStream | null = null;
  let decodeTimer: unknown = null;
  let decoderFn: JsQrDecoder | null = null;
  let disposed = false;
  let requestToken = 0;

  const clearDecodeTimer = () => {
    if (decodeTimer !== null) {
      deps.clearTimeout(decodeTimer);
      decodeTimer = null;
    }
  };

  const stopActiveStream = () => {
    clearDecodeTimer();
    stopMediaStreamTracks(activeStream);
    activeStream = null;
    deps.clearVideoStream();
  };

  const ensureDecoder = async (): Promise<JsQrDecoder> => {
    if (decoderFn) {
      return decoderFn;
    }
    decoderFn = await deps.loadDecoder();
    return decoderFn;
  };

  const scheduleDecodeLoop = (token: number) => {
    clearDecodeTimer();

    const runTick = () => {
      if (disposed || token !== requestToken || !activeStream) {
        return;
      }

      if (decoderFn) {
        // Defer video attachment inspection to injected adapter safely.
        const currentVideo = currentVideoRef;
        if (
          currentVideo &&
          currentVideo.readyState >= 2 &&
          currentVideo.videoWidth > 0 &&
          currentVideo.videoHeight > 0
        ) {
          const frame = deps.readFrameImageData(currentVideo);
          if (frame) {
            const decoded = decoderFn(frame.data, frame.width, frame.height, {
              inversionAttempts: "attemptBoth",
            });
            if (decoded?.data) {
              callbacks.onDecoded(decoded.data);
              return;
            }
          }
        }
      }

      decodeTimer = deps.scheduleTimeout(runTick, CAMERA_DECODE_INTERVAL_MS);
    };

    decodeTimer = deps.scheduleTimeout(runTick, CAMERA_DECODE_INTERVAL_MS);
  };

  let currentVideoRef: VideoFrameSource | null = null;

  const checkCapabilities = (): boolean => {
    if (!deps.isSecureContext()) {
      callbacks.onFailure({
        reason: "unsupported",
        isInsecureContext: true,
        message: QR_SCANNER_COPY.insecureContextMessage,
      });
      return false;
    }
    if (!deps.hasMediaDevices()) {
      callbacks.onFailure({
        reason: "unsupported",
        message: QR_SCANNER_COPY.unsupportedCameraMessage,
      });
      return false;
    }
    return true;
  };

  const acquireInitialStream = async (
    mode: CameraFacingMode
  ): Promise<MediaStream> => {
    try {
      return await deps.getUserMedia(buildCameraConstraints(mode, false));
    } catch (err) {
      const name = err instanceof DOMException || err instanceof Error ? err.name : "";
      if (name === "OverconstrainedError") {
        return await deps.getUserMedia({ audio: false, video: true });
      }
      throw err;
    }
  };

  const activateStream = async (
    stream: MediaStream,
    token: number,
    activeMode: CameraFacingMode
  ): Promise<boolean> => {
    if (disposed || token !== requestToken) {
      stopMediaStreamTracks(stream);
      return false;
    }

    activeStream = stream;
    const attached = await deps.attachVideoStream(stream);
    if (disposed || token !== requestToken || !attached) {
      stopActiveStream();
      if (!disposed && token === requestToken && !attached) {
        callbacks.onFailure({
          reason: "camera-error",
          message: QR_SCANNER_COPY.cameraErrorMessage,
        });
      }
      return false;
    }

    currentVideoRef = attached;
    facingMode = activeMode;
    callbacks.onReady({ facingMode });
    scheduleDecodeLoop(token);
    return true;
  };

  const start = async (requestedMode?: CameraFacingMode): Promise<void> => {
    const modeToUse = requestedMode ?? facingMode;
    const token = ++requestToken;
    currentVideoRef = null;
    stopActiveStream();

    if (!checkCapabilities()) {
      return;
    }

    callbacks.onStarting({ facingMode: modeToUse, isSwitching: false });

    try {
      const [stream] = await Promise.all([
        acquireInitialStream(modeToUse),
        ensureDecoder(),
      ]);
      await activateStream(stream, token, modeToUse);
    } catch (error) {
      stopActiveStream();
      if (disposed || token !== requestToken) {
        return;
      }
      callbacks.onFailure(
        mapCameraErrorToFailure(error, !deps.isSecureContext())
      );
    }
  };

  const switchCamera = async (): Promise<void> => {
    const previousMode = facingMode;
    const targetMode = getNextCameraFacingMode(previousMode);
    const token = ++requestToken;
    currentVideoRef = null;

    // Stop previous stream tracks before opening the replacement camera stream.
    stopActiveStream();

    if (!checkCapabilities()) {
      return;
    }

    callbacks.onStarting({ facingMode: targetMode, isSwitching: true });

    try {
      const [nextStream] = await Promise.all([
        deps.getUserMedia(buildCameraConstraints(targetMode, true)),
        ensureDecoder(),
      ]);
      await activateStream(nextStream, token, targetMode);
    } catch (switchErr) {
      stopActiveStream();
      if (disposed || token !== requestToken) {
        return;
      }

      const mapped = mapCameraErrorToFailure(switchErr, !deps.isSecureContext());
      if (mapped.reason === "denied") {
        callbacks.onFailure(mapped);
        return;
      }

      const targetLabel = getCameraFacingLabel(targetMode);
      const fallbackLabel = getCameraFacingLabel(previousMode);
      const switchFeedback = `${QR_SCANNER_COPY.cameraSwitchFailedPrefix} ${targetLabel}. ${QR_SCANNER_COPY.cameraSwitchFailedSuffix}`;

      // Try restoring the previous logical camera so the user is not stranded.
      try {
        const [recoveredStream] = await Promise.all([
          acquireInitialStream(previousMode),
          ensureDecoder(),
        ]);
        const restored = await activateStream(
          recoveredStream,
          token,
          previousMode
        );
        if (restored) {
          callbacks.onSwitchError(
            `${QR_SCANNER_COPY.cameraSwitchFailedPrefix} ${targetLabel}. Using ${fallbackLabel} instead, or enter a code manually.`
          );
        }
      } catch (recoveryErr) {
        stopActiveStream();
        if (disposed || token !== requestToken) {
          return;
        }
        const recoveryFailure = mapCameraErrorToFailure(
          recoveryErr,
          !deps.isSecureContext()
        );
        callbacks.onFailure({
          ...recoveryFailure,
          message:
            recoveryFailure.reason === "denied"
              ? recoveryFailure.message
              : switchFeedback,
        });
      }
    }
  };

  const stop = () => {
    requestToken += 1;
    currentVideoRef = null;
    stopActiveStream();
  };

  const dispose = () => {
    disposed = true;
    stop();
  };

  return {
    start,
    switchCamera,
    stop,
    dispose,
    getFacingMode: () => facingMode,
    hasActiveStream: () => activeStream !== null,
  };
}

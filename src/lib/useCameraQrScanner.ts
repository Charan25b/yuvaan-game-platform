"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { QR_SCANNER_COPY } from "@/constants/qrAndVouchers";

export type CameraUnavailableReason =
  | "denied"
  | "no-camera"
  | "unsupported"
  | "camera-error";

export interface VideoInputDeviceOption {
  deviceId: string;
  label: string;
}

export interface CameraFailureEvent {
  reason: CameraUnavailableReason;
  isInsecureContext?: boolean;
  message: string;
}

interface UseCameraQrScannerOptions {
  onDecoded: (rawText: string) => void;
  onCameraReady: () => void;
  onCameraStarting: () => void;
  onCameraFailure: (failure: CameraFailureEvent) => void;
  onVisibilityPaused: () => void;
}

type JsQrDecoder = (
  data: Uint8ClampedArray,
  width: number,
  height: number,
  options?: { inversionAttempts?: "dontInvert" | "onlyInvert" | "attemptBoth" | "invertFirst" }
) => { data: string } | null;

const DECODE_INTERVAL_MS = 220;
const MAX_CAPTURE_EDGE_PX = 640;

function mapCameraErrorToFailure(error: unknown): CameraFailureEvent {
  if (typeof window !== "undefined" && window.isSecureContext === false) {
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

/**
 * Manages client-side camera capture, rear-camera preference, post-permission device enumeration,
 * lazy jsQR loading, throttled canvas frame decoding, and strict track cleanup across close/unmount/tab hide.
 */
export function useCameraQrScanner({
  onDecoded,
  onCameraReady,
  onCameraStarting,
  onCameraFailure,
  onVisibilityPaused,
}: UseCameraQrScannerOptions) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const decoderRef = useRef<JsQrDecoder | null>(null);
  const mountedRef = useRef(true);
  const requestTokenRef = useRef(0);
  const activeCameraIdRef = useRef<string | null>(null);

  const [cameras, setCameras] = useState<VideoInputDeviceOption[]>([]);
  const [activeCameraId, setActiveCameraId] = useState<string | null>(null);

  const callbacksRef = useRef({
    onDecoded,
    onCameraReady,
    onCameraStarting,
    onCameraFailure,
    onVisibilityPaused,
  });

  useEffect(() => {
    callbacksRef.current = {
      onDecoded,
      onCameraReady,
      onCameraStarting,
      onCameraFailure,
      onVisibilityPaused,
    };
  }, [onDecoded, onCameraReady, onCameraStarting, onCameraFailure, onVisibilityPaused]);

  const clearScanTimer = useCallback(() => {
    if (scanTimerRef.current !== null) {
      window.clearTimeout(scanTimerRef.current);
      scanTimerRef.current = null;
    }
  }, []);

  const stopTracks = useCallback(() => {
    clearScanTimer();
    const stream = streamRef.current;
    if (stream) {
      for (const track of stream.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, [clearScanTimer]);

  const stopCamera = useCallback(() => {
    requestTokenRef.current += 1;
    stopTracks();
  }, [stopTracks]);

  const scheduleDecodeTick = useCallback(
    (token: number) => {
      clearScanTimer();

      const runTick = () => {
        if (!mountedRef.current || token !== requestTokenRef.current) {
          return;
        }

        const video = videoRef.current;
        const decoder = decoderRef.current;

        if (
          video &&
          decoder &&
          video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
          video.videoWidth > 0 &&
          video.videoHeight > 0
        ) {
          const scale = Math.min(
            1,
            MAX_CAPTURE_EDGE_PX / Math.max(video.videoWidth, video.videoHeight)
          );
          const targetW = Math.max(1, Math.round(video.videoWidth * scale));
          const targetH = Math.max(1, Math.round(video.videoHeight * scale));

          if (!canvasRef.current) {
            canvasRef.current = document.createElement("canvas");
          }
          const canvas = canvasRef.current;
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }

          const ctx = canvas.getContext("2d", { willReadFrequently: true });
          if (ctx) {
            ctx.drawImage(video, 0, 0, targetW, targetH);
            const frame = ctx.getImageData(0, 0, targetW, targetH);
            const decoded = decoder(frame.data, targetW, targetH, {
              inversionAttempts: "attemptBoth",
            });
            if (decoded?.data) {
              callbacksRef.current.onDecoded(decoded.data);
              return;
            }
          }
        }

        scanTimerRef.current = window.setTimeout(runTick, DECODE_INTERVAL_MS);
      };

      scanTimerRef.current = window.setTimeout(runTick, DECODE_INTERVAL_MS);
    },
    [clearScanTimer]
  );

  const startCamera = useCallback(
    async (preferredDeviceId?: string | null) => {
      const token = ++requestTokenRef.current;
      stopTracks();

      if (typeof window !== "undefined" && window.isSecureContext === false) {
        callbacksRef.current.onCameraFailure({
          reason: "unsupported",
          isInsecureContext: true,
          message: QR_SCANNER_COPY.insecureContextMessage,
        });
        return;
      }

      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== "function"
      ) {
        callbacksRef.current.onCameraFailure({
          reason: "unsupported",
          message: QR_SCANNER_COPY.unsupportedCameraMessage,
        });
        return;
      }

      callbacksRef.current.onCameraStarting();

      try {
        const decoderPromise = decoderRef.current
          ? Promise.resolve(decoderRef.current)
          : import("jsqr").then((mod) => {
              const fn =
                typeof mod.default === "function"
                  ? mod.default
                  : (mod as unknown as JsQrDecoder);
              decoderRef.current = fn;
              return fn;
            });

        const acquireStream = async (): Promise<MediaStream> => {
          const primaryConstraints: MediaStreamConstraints = {
            audio: false,
            video: preferredDeviceId
              ? { deviceId: { exact: preferredDeviceId } }
              : { facingMode: { ideal: "environment" } },
          };
          try {
            return await navigator.mediaDevices.getUserMedia(primaryConstraints);
          } catch (primaryErr) {
            const errName =
              primaryErr instanceof DOMException || primaryErr instanceof Error
                ? primaryErr.name
                : "";
            if (!preferredDeviceId && errName === "OverconstrainedError") {
              return await navigator.mediaDevices.getUserMedia({
                audio: false,
                video: true,
              });
            }
            throw primaryErr;
          }
        };

        const [stream] = await Promise.all([acquireStream(), decoderPromise]);

        if (!mountedRef.current || token !== requestTokenRef.current) {
          for (const track of stream.getTracks()) {
            track.stop();
          }
          return;
        }

        streamRef.current = stream;

        const videoEl = videoRef.current;
        if (!videoEl) {
          stopTracks();
          callbacksRef.current.onCameraFailure({
            reason: "camera-error",
            message: QR_SCANNER_COPY.cameraErrorMessage,
          });
          return;
        }

        videoEl.srcObject = stream;
        videoEl.setAttribute("playsinline", "true");
        videoEl.muted = true;
        await videoEl.play();

        if (!mountedRef.current || token !== requestTokenRef.current) {
          stopTracks();
          return;
        }

        // Enumerate devices only after permission has been granted so labels are populated cleanly.
        const currentTrackDeviceId =
          stream.getVideoTracks()[0]?.getSettings?.().deviceId ?? null;
        activeCameraIdRef.current = currentTrackDeviceId;
        setActiveCameraId(currentTrackDeviceId);

        if (typeof navigator.mediaDevices.enumerateDevices === "function") {
          try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            if (mountedRef.current && token === requestTokenRef.current) {
              const videoInputs = devices
                .filter((device) => device.kind === "videoinput")
                .map((device, index) => ({
                  deviceId: device.deviceId,
                  label: device.label || `Camera ${index + 1}`,
                }));
              setCameras(videoInputs);
            }
          } catch {
            // Non-fatal: active camera stream can still scan even if enumeration fails.
          }
        }

        callbacksRef.current.onCameraReady();
        scheduleDecodeTick(token);
      } catch (error) {
        stopTracks();
        if (!mountedRef.current || token !== requestTokenRef.current) {
          return;
        }
        callbacksRef.current.onCameraFailure(mapCameraErrorToFailure(error));
      }
    },
    [scheduleDecodeTick, stopTracks]
  );

  const switchCamera = useCallback(() => {
    if (cameras.length <= 1) {
      return;
    }
    const currentIndex = cameras.findIndex(
      (cam) => cam.deviceId === activeCameraIdRef.current
    );
    const nextCamera = cameras[(currentIndex + 1) % cameras.length];
    if (nextCamera) {
      void startCamera(nextCamera.deviceId);
    }
  }, [cameras, startCamera]);

  // Stop active hardware camera tracks when tab becomes hidden or screen locks, and cleanly on unmount.
  useEffect(() => {
    mountedRef.current = true;

    const handleVisibilityChange = () => {
      if (document.hidden && streamRef.current) {
        stopCamera();
        callbacksRef.current.onVisibilityPaused();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      mountedRef.current = false;
      requestTokenRef.current += 1;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      stopTracks();
    };
  }, [stopCamera, stopTracks]);

  return {
    videoRef,
    cameras,
    activeCameraId,
    startCamera,
    stopCamera,
    switchCamera,
  };
}

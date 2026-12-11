"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  createCameraQrController,
  type CameraFacingMode,
  type CameraFailureEvent,
  type CameraQrController,
  type CameraUnavailableReason,
  type JsQrDecoder,
} from "@/lib/cameraQrController";

export type {
  CameraFacingMode,
  CameraFailureEvent,
  CameraUnavailableReason,
};

interface UseCameraQrScannerOptions {
  onDecoded: (rawText: string) => void;
  onCameraReady: () => void;
  onCameraStarting: () => void;
  onCameraFailure: (failure: CameraFailureEvent) => void;
  onVisibilityPaused: () => void;
}

const MAX_CAPTURE_EDGE_PX = 640;

/**
 * React hook wrapping createCameraQrController for live QR video capture.
 * Uses only logical Front ("user") and Back ("environment", default) camera choices,
 * dynamically imports jsQR on camera start, and stops all tracks on close/unmount/tab hide.
 */
export function useCameraQrScanner({
  onDecoded,
  onCameraReady,
  onCameraStarting,
  onCameraFailure,
  onVisibilityPaused,
}: UseCameraQrScannerOptions) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<CameraQrController | null>(null);

  const [facingMode, setFacingMode] = useState<CameraFacingMode>("environment");
  const [switchError, setSwitchError] = useState<string | null>(null);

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
  }, [
    onDecoded,
    onCameraReady,
    onCameraStarting,
    onCameraFailure,
    onVisibilityPaused,
  ]);

  // Mount controller fresh in effect so React Strict Mode remounts cleanly.
  useEffect(() => {
    const controller = createCameraQrController(
      {
        getUserMedia: (constraints) =>
          navigator.mediaDevices.getUserMedia(constraints),
        isSecureContext: () =>
          typeof window === "undefined" || window.isSecureContext !== false,
        hasMediaDevices: () =>
          typeof navigator !== "undefined" &&
          Boolean(navigator.mediaDevices) &&
          typeof navigator.mediaDevices.getUserMedia === "function",
        loadDecoder: async () => {
          const mod = await import("jsqr");
          return typeof mod.default === "function"
            ? mod.default
            : (mod as unknown as JsQrDecoder);
        },
        attachVideoStream: async (stream) => {
          const videoEl = videoRef.current;
          if (!videoEl) {
            return null;
          }
          videoEl.srcObject = stream;
          videoEl.setAttribute("playsinline", "true");
          videoEl.muted = true;
          await videoEl.play();
          return videoEl;
        },
        clearVideoStream: () => {
          if (videoRef.current) {
            videoRef.current.srcObject = null;
          }
        },
        readFrameImageData: () => {
          const video = videoRef.current;
          if (!video || video.videoWidth <= 0 || video.videoHeight <= 0) {
            return null;
          }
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
          if (!ctx) {
            return null;
          }
          ctx.drawImage(video, 0, 0, targetW, targetH);
          return ctx.getImageData(0, 0, targetW, targetH);
        },
        scheduleTimeout: (fn, ms) => window.setTimeout(fn, ms),
        clearTimeout: (handle) => window.clearTimeout(handle as number),
      },
      {
        onStarting: ({ isSwitching }) => {
          if (!isSwitching) {
            setSwitchError(null);
          }
          callbacksRef.current.onCameraStarting();
        },
        onReady: ({ facingMode: activeMode }) => {
          setFacingMode(activeMode);
          callbacksRef.current.onCameraReady();
        },
        onDecoded: (rawText) => {
          callbacksRef.current.onDecoded(rawText);
        },
        onFailure: (failure) => {
          setSwitchError(null);
          callbacksRef.current.onCameraFailure(failure);
        },
        onSwitchError: (message) => {
          setSwitchError(message);
        },
      }
    );

    controllerRef.current = controller;

    const handleVisibilityChange = () => {
      if (document.hidden && controller.hasActiveStream()) {
        controller.stop();
        callbacksRef.current.onVisibilityPaused();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  const startCamera = useCallback(async (requestedMode?: CameraFacingMode) => {
    setSwitchError(null);
    await controllerRef.current?.start(requestedMode);
  }, []);

  const stopCamera = useCallback(() => {
    controllerRef.current?.stop();
  }, []);

  const switchCamera = useCallback(async () => {
    setSwitchError(null);
    await controllerRef.current?.switchCamera();
  }, []);

  return {
    videoRef,
    facingMode,
    switchError,
    clearSwitchError: useCallback(() => setSwitchError(null), []),
    startCamera,
    stopCamera,
    switchCamera,
  };
}

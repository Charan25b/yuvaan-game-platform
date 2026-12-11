/**
 * Centralized student-facing copy for the Campus QR Scanner and Reward Voucher Drawer.
 * Provisional/preview disclaimers remain active until backend validation & organizer rules are finalized.
 */

export const QR_SCANNER_COPY = {
  modalTitle: "Campus QR Scanner",
  previewNotice: "Preview mode: codes are locally mocked.",
  viewfinderReadyHint: "Point camera at a campus Quest QR poster.",
  initialisingMessage: "Starting camera...",
  scanningInstruction: "Align the Quest QR inside the frame.",
  processingMessage: "Checking code...",
  manualToggleLabel: "Enter code instead",
  manualHideLabel: "Use camera instead",
  manualFieldLabel: "Enter code manually",
  manualFieldPlaceholder: "e.g. YUVAAN-LVL-4",
  manualSubmitLabel: "Check Code",
  manualFutureNote: "Printed posters will show fallback codes in live mode.",
  emptyCodeError: "Enter a code before submitting.",
  oversizedCodeError: "QR code is too long. Maximum 14 characters allowed.",
  oversizedTitle: "Code Too Long",
  backCameraLabel: "Back Camera",
  frontCameraLabel: "Front Camera",
  switchToFrontLabel: "Switch to Front Camera",
  switchToBackLabel: "Switch to Back Camera",
  cameraSwitchFailedPrefix: "Could not switch to",
  cameraSwitchFailedSuffix: "Use current camera or enter a code manually.",
  retryCameraLabel: "Retry Camera",
  startCameraLabel: "Start Camera",
  dismissResultLabel: "Scan Another",
  cameraDeniedTitle: "Camera Blocked",
  cameraDeniedMessage:
    "Camera permission is blocked. Allow access in site settings or enter the code manually below.",
  noCameraTitle: "No Camera Found",
  noCameraMessage:
    "No camera detected on this device. Enter the code manually below.",
  unsupportedCameraTitle: "Camera Unavailable",
  unsupportedCameraMessage:
    "Camera scanning is unavailable here. Enter the code manually below.",
  insecureContextTitle: "HTTPS Required",
  insecureContextMessage:
    "Camera access requires HTTPS or localhost. Enter the code manually below.",
  cameraErrorTitle: "Camera Error",
  cameraErrorMessage:
    "Camera failed to start. Retry access or enter the code manually below.",
  ticketDetectedTitle: "Event Ticket Code",
  ticketDetectedMessage:
    "This is an Event Ticket reference, not a Quest QR. Open My Tickets to use it.",
  ticketCtaLabel: "My Tickets",
  invalidTitle: "Unrecognized Code",
  invalidMessage:
    "Not a recognized Quest QR. Scan a campus Level poster or check manual spelling.",
  unknownPlainTextNote:
    "Shown as plain text only — links are never opened automatically.",
  alreadyUnlockedTitle: "Already Unlocked",
  capRequiredTitle: "Cap Required First",
  scanErrorTitle: "Scanning Error",
} as const;

export const REWARD_VOUCHER_COPY = {
  eyebrow: "Reward Details",
  viewVoucherAction: "View voucher",
  closeAriaLabel: "Close reward voucher",
  closeButtonLabel: "Close",
  placeholderNotice:
    "Preview notice: Voucher codes, expiry dates, and stall redemption steps are pending ([OPEN DECISION]).",
  missingCatalogueNotice:
    "Full catalogue description unavailable in preview for this item.",
  ticketBoundaryNote:
    "Event Tickets live in My Tickets (/tickets).",
  officialExclusionNote:
    "Redeemed strictly with Store Points or cash placeholder — never Official Competition Points.",
} as const;

/**
 * Centralized student-facing copy for the Campus QR Scanner and Reward Voucher Drawer.
 * Provisional/preview disclaimers remain active until backend validation & organizer rules are finalized.
 */

export const QR_SCANNER_COPY = {
  modalTitle: "Campus QR Scanner",
  previewNotice: "Preview mode: codes are not verified yet.",
  viewfinderReadyHint:
    "Point your camera at a physical campus quest QR poster inside an illuminated frame.",
  initialisingMessage: "Starting camera and loading QR scanner...",
  scanningInstruction: "Align a campus quest QR code inside the camera viewfinder.",
  processingMessage: "Checking code against your player progression...",
  manualToggleLabel: "Enter code instead",
  manualHideLabel: "Use camera instead",
  manualFieldLabel: "Enter code manually",
  manualFieldPlaceholder: "Enter printed campus or reference code",
  manualSubmitLabel: "Check Code",
  manualFutureNote:
    "Future backend updates will issue short human-enterable fallback codes alongside printed QR posters.",
  emptyCodeError: "Enter a code before submitting.",
  oversizedCodeError: "QR code is too long. Maximum 14 characters allowed.",
  oversizedTitle: "Code Too Long",
  backCameraLabel: "Back Camera",
  frontCameraLabel: "Front Camera",
  switchToFrontLabel: "Switch to Front Camera",
  switchToBackLabel: "Switch to Back Camera",
  cameraSwitchFailedPrefix: "Could not switch to",
  cameraSwitchFailedSuffix: "Continuing with current camera or enter a code manually.",
  retryCameraLabel: "Retry Camera Access",
  startCameraLabel: "Start Camera",
  dismissResultLabel: "Scan Another Code",
  cameraDeniedTitle: "Camera Permission Denied",
  cameraDeniedMessage:
    "Camera permission was blocked in this browser. Allow camera access in site settings to scan posters, or enter your code manually below.",
  noCameraTitle: "No Camera Found",
  noCameraMessage:
    "No usable camera was detected on this device. Enter your code manually below to continue.",
  unsupportedCameraTitle: "Camera Scanning Unavailable",
  unsupportedCameraMessage:
    "This browser or environment does not support live camera scanning. Enter your code manually below.",
  insecureContextTitle: "Secure Connection Required",
  insecureContextMessage:
    "Browser camera access requires HTTPS (or localhost). Enter your code manually below instead.",
  cameraErrorTitle: "Camera Error",
  cameraErrorMessage:
    "Could not initialize the camera feed right now. Retry camera access or enter your code manually below.",
  ticketDetectedTitle: "Event Ticket Code",
  ticketDetectedMessage: "This is an event ticket, not a quest code.",
  ticketCtaLabel: "My Tickets",
  invalidTitle: "Unrecognized Code",
  invalidMessage:
    "Unrecognized QR code. Scan an official Yuvaan 2027 campus quest code.",
  unknownPlainTextNote:
    "Decoded content is shown strictly as plain text and is never opened automatically.",
  alreadyUnlockedTitle: "Already Unlocked",
  capRequiredTitle: "Cap Required First",
  scanErrorTitle: "Scanning Error",
} as const;

export const REWARD_VOUCHER_COPY = {
  eyebrow: "Inventory Reward Details",
  viewVoucherAction: "View voucher",
  closeAriaLabel: "Close reward voucher",
  closeButtonLabel: "Close",
  placeholderNotice:
    "Placeholder notice (awaiting organiser confirmation): Redemption codes, voucher references, expiry dates, sponsor terms, and stall fulfilment instructions are not available in preview.",
  missingCatalogueNotice:
    "Additional catalogue description or artwork is unavailable in the current preview catalog for this inventory entry.",
  ticketBoundaryNote:
    "Event Tickets use their separate venue entry pass view under My Tickets (/tickets).",
  officialExclusionNote:
    "Game Store rewards track exclusively via Redeemable Game Points or placeholder cash checkout—never Official Competition Points.",
} as const;

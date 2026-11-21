/**
 * FocusMate AI - Hidden Distraction Detector
 * Evaluates whether the student appears focused/reading on camera
 * while browsing an off-task website on their device.
 */

export function isHiddenDistraction(cameraState, webCategory) {
  if (webCategory !== 'offtask') {
    return false;
  }
  // If camera detects reading or focused posture, but user is on an off-task site
  return cameraState === 'reading' || cameraState === 'focused';
}

// Enhanced mudra detection with advanced algorithms and confidence scoring

export const calculateDistance = (point1, point2) => {
  return Math.sqrt(
    Math.pow(point1.x - point2.x, 2) + 
    Math.pow(point1.y - point2.y, 2) + 
    Math.pow(point1.z - point2.z, 2)
  );
};

export const calculateAngle = (point1, vertex, point2) => {
  const vector1 = {
    x: point1.x - vertex.x,
    y: point1.y - vertex.y,
    z: point1.z - vertex.z
  };
  const vector2 = {
    x: point2.x - vertex.x,
    y: point2.y - vertex.y,
    z: point2.z - vertex.z
  };
  
  const dot = vector1.x * vector2.x + vector1.y * vector2.y + vector1.z * vector2.z;
  const magnitude1 = Math.sqrt(vector1.x ** 2 + vector1.y ** 2 + vector1.z ** 2);
  const magnitude2 = Math.sqrt(vector2.x ** 2 + vector2.y ** 2 + vector2.z ** 2);
  
  const cosAngle = dot / (magnitude1 * magnitude2);
  return Math.acos(Math.max(-1, Math.min(1, cosAngle))) * (180 / Math.PI);
};

export const getFingerExtensionState = (landmarks) => {
  // More accurate finger extension detection using multiple points
  const fingers = {
    thumb: {
      tip: landmarks[4],
      ip: landmarks[3],
      mcp: landmarks[2],
      cmc: landmarks[1]
    },
    index: {
      tip: landmarks[8],
      dip: landmarks[7],
      pip: landmarks[6],
      mcp: landmarks[5]
    },
    middle: {
      tip: landmarks[12],
      dip: landmarks[11],
      pip: landmarks[10],
      mcp: landmarks[9]
    },
    ring: {
      tip: landmarks[16],
      dip: landmarks[15],
      pip: landmarks[14],
      mcp: landmarks[13]
    },
    pinky: {
      tip: landmarks[20],
      dip: landmarks[19],
      pip: landmarks[18],
      mcp: landmarks[17]
    }
  };

  const wrist = landmarks[0];
  
  return {
    thumb: isThumbExtended(fingers.thumb, wrist),
    index: isFingerExtended(fingers.index),
    middle: isFingerExtended(fingers.middle),
    ring: isFingerExtended(fingers.ring),
    pinky: isFingerExtended(fingers.pinky)
  };
};

const isThumbExtended = (thumb, wrist) => {
  // Thumb extension is more complex due to its different orientation
  const tipToWrist = calculateDistance(thumb.tip, wrist);
  const mcpToWrist = calculateDistance(thumb.mcp, wrist);
  return tipToWrist > mcpToWrist * 1.2;
};

const isFingerExtended = (finger) => {
  // Check if finger is extended by comparing tip position to joints
  const tipToMcp = calculateDistance(finger.tip, finger.mcp);
  const pipToMcp = calculateDistance(finger.pip, finger.mcp);
  
  // Also check angle at PIP joint
  const pipAngle = calculateAngle(finger.mcp, finger.pip, finger.tip);
  
  return tipToMcp > pipToMcp * 1.4 && pipAngle > 140;
};

export const getFingerTouchingPatterns = (landmarks) => {
  const thumbTip = landmarks[4];
  const indexTip = landmarks[8];
  const middleTip = landmarks[12];
  const ringTip = landmarks[16];
  const pinkyTip = landmarks[20];
  
  // Thresholds for different types of contact
  const touchThreshold = 0.04;
  const nearThreshold = 0.08;
  
  return {
    thumbIndex: {
      distance: calculateDistance(thumbTip, indexTip),
      touching: calculateDistance(thumbTip, indexTip) < touchThreshold,
      near: calculateDistance(thumbTip, indexTip) < nearThreshold
    },
    thumbMiddle: {
      distance: calculateDistance(thumbTip, middleTip),
      touching: calculateDistance(thumbTip, middleTip) < touchThreshold,
      near: calculateDistance(thumbTip, middleTip) < nearThreshold
    },
    thumbRing: {
      distance: calculateDistance(thumbTip, ringTip),
      touching: calculateDistance(thumbTip, ringTip) < touchThreshold,
      near: calculateDistance(thumbTip, ringTip) < nearThreshold
    },
    thumbPinky: {
      distance: calculateDistance(thumbTip, pinkyTip),
      touching: calculateDistance(thumbTip, pinkyTip) < touchThreshold,
      near: calculateDistance(thumbTip, pinkyTip) < nearThreshold
    }
  };
};

export const detectSpecificMudra = (landmarks, mudraId) => {
  const extensions = getFingerExtensionState(landmarks);
  const touches = getFingerTouchingPatterns(landmarks);
  
  switch (mudraId) {
    case 'gyan':
      return detectGyanMudra(extensions, touches);
    case 'shuni':
      return detectShuniMudra(extensions, touches);
    case 'surya':
      return detectSuryaMudra(extensions, touches, landmarks);
    case 'prithvi':
      return detectPrithviMudra(extensions, touches);
    case 'vayu':
      return detectVayuMudra(extensions, touches, landmarks);
    case 'jal':
      return detectJalMudra(extensions, touches);
    case 'anjali':
      return detectAnjaliMudra(landmarks);
    case 'apana':
      return detectApanaMudra(extensions, touches);
    case 'dhyana':
      return detectDhyanaMudra(landmarks);
    case 'hakini':
      return detectHakiniMudra(landmarks);
    default:
      return { confidence: 0, detected: false };
  }
};

const detectGyanMudra = (extensions, touches) => {
  let confidence = 0;
  
  // Primary requirement: thumb and index touching
  if (touches.thumbIndex.touching) confidence += 40;
  else if (touches.thumbIndex.near) confidence += 20;
  
  // Other fingers should be extended
  if (extensions.middle) confidence += 20;
  if (extensions.ring) confidence += 20;
  if (extensions.pinky) confidence += 20;
  
  return { confidence, detected: confidence > 60 };
};

const detectShuniMudra = (extensions, touches) => {
  let confidence = 0;
  
  // Primary requirement: thumb and middle touching
  if (touches.thumbMiddle.touching) confidence += 40;
  else if (touches.thumbMiddle.near) confidence += 20;
  
  // Other fingers should be extended
  if (extensions.index) confidence += 20;
  if (extensions.ring) confidence += 20;
  if (extensions.pinky) confidence += 20;
  
  return { confidence, detected: confidence > 60 };
};

const detectPrithviMudra = (extensions, touches) => {
  let confidence = 0;
  
  // Primary requirement: thumb and ring touching
  if (touches.thumbRing.touching) confidence += 40;
  else if (touches.thumbRing.near) confidence += 20;
  
  // Other fingers should be extended
  if (extensions.index) confidence += 20;
  if (extensions.middle) confidence += 20;
  if (extensions.pinky) confidence += 20;
  
  return { confidence, detected: confidence > 60 };
};

const detectJalMudra = (extensions, touches) => {
  let confidence = 0;
  
  // Primary requirement: thumb and pinky touching
  if (touches.thumbPinky.touching) confidence += 40;
  else if (touches.thumbPinky.near) confidence += 20;
  
  // Other fingers should be extended
  if (extensions.index) confidence += 20;
  if (extensions.middle) confidence += 20;
  if (extensions.ring) confidence += 20;
  
  return { confidence, detected: confidence > 60 };
};

const detectVayuMudra = (extensions, touches, landmarks) => {
  let confidence = 0;
  
  // Index finger should be bent and pressed by thumb
  if (!extensions.index) confidence += 30;
  
  // Thumb should be near/touching the bent index finger
  const thumbToIndexMiddle = calculateDistance(landmarks[4], landmarks[6]);
  if (thumbToIndexMiddle < 0.06) confidence += 30;
  
  // Other fingers extended
  if (extensions.middle) confidence += 15;
  if (extensions.ring) confidence += 15;
  if (extensions.pinky) confidence += 10;
  
  return { confidence, detected: confidence > 60 };
};

const detectSuryaMudra = (extensions, touches, landmarks) => {
  let confidence = 0;
  
  // Ring finger should be bent and pressed by thumb
  if (!extensions.ring) confidence += 30;
  
  // Thumb should be near/touching the bent ring finger
  const thumbToRingMiddle = calculateDistance(landmarks[4], landmarks[14]);
  if (thumbToRingMiddle < 0.06) confidence += 30;
  
  // Other fingers extended
  if (extensions.index) confidence += 15;
  if (extensions.middle) confidence += 15;
  if (extensions.pinky) confidence += 10;
  
  return { confidence, detected: confidence > 60 };
};

const detectApanaMudra = (extensions, touches) => {
  let confidence = 0;
  
  // Thumb touching both middle and ring fingers
  if (touches.thumbMiddle.touching && touches.thumbRing.touching) {
    confidence += 50;
  } else if (touches.thumbMiddle.near && touches.thumbRing.near) {
    confidence += 30;
  }
  
  // Index and pinky should be extended
  if (extensions.index) confidence += 25;
  if (extensions.pinky) confidence += 25;
  
  return { confidence, detected: confidence > 70 };
};

const detectAnjaliMudra = (landmarks) => {
  // This would ideally require two hands, but we can detect single hand prayer position
  let confidence = 0;
  
  const extensions = getFingerExtensionState(landmarks);
  
  // All fingers should be extended and aligned
  if (extensions.index && extensions.middle && extensions.ring && extensions.pinky) {
    confidence += 60;
  }
  
  // Check if fingers are relatively parallel (simplified)
  const fingerAlignment = checkFingerAlignment(landmarks);
  confidence += fingerAlignment * 40;
  
  return { confidence, detected: confidence > 50 };
};

const detectDhyanaMudra = (landmarks) => {
  // Simplified detection for single hand (traditional dhyana requires both hands)
  let confidence = 0;
  
  const extensions = getFingerExtensionState(landmarks);
  const touches = getFingerTouchingPatterns(landmarks);
  
  // Gentle thumb contact or near contact
  if (touches.thumbIndex.near) confidence += 30;
  
  // Relaxed finger position
  if (!extensions.middle && !extensions.ring && !extensions.pinky) {
    confidence += 40;
  }
  
  // Palm should be facing up (check wrist orientation)
  const palmOrientation = checkPalmOrientation(landmarks);
  if (palmOrientation === 'up') confidence += 30;
  
  return { confidence, detected: confidence > 60 };
};

const detectHakiniMudra = (landmarks) => {
  let confidence = 0;
  
  // All fingertips should be close to each other (temple shape)
  const fingertips = [landmarks[4], landmarks[8], landmarks[12], landmarks[16], landmarks[20]];
  
  let avgDistance = 0;
  let distanceCount = 0;
  
  for (let i = 0; i < fingertips.length; i++) {
    for (let j = i + 1; j < fingertips.length; j++) {
      avgDistance += calculateDistance(fingertips[i], fingertips[j]);
      distanceCount++;
    }
  }
  
  avgDistance /= distanceCount;
  
  // All fingertips should be relatively close
  if (avgDistance < 0.08) confidence += 80;
  else if (avgDistance < 0.12) confidence += 50;
  else if (avgDistance < 0.16) confidence += 20;
  
  return { confidence, detected: confidence > 60 };
};

const checkFingerAlignment = (landmarks) => {
  // Simplified finger alignment check
  const fingertips = [landmarks[8], landmarks[12], landmarks[16], landmarks[20]];
  let alignment = 1.0;
  
  // Check if fingertips are roughly at same height
  const avgY = fingertips.reduce((sum, tip) => sum + tip.y, 0) / fingertips.length;
  const variance = fingertips.reduce((sum, tip) => sum + Math.pow(tip.y - avgY, 2), 0) / fingertips.length;
  
  alignment = Math.max(0, 1 - variance * 10);
  return alignment;
};

const checkPalmOrientation = (landmarks) => {
  // Simplified palm orientation detection
  const wrist = landmarks[0];
  const middleMcp = landmarks[9];
  
  if (middleMcp.y < wrist.y) return 'up';
  if (middleMcp.y > wrist.y) return 'down';
  return 'neutral';
};

export const detectMudra = (landmarks, mudras) => {
  if (!landmarks || landmarks.length < 21) return null;

  const detectionResults = [];
  
  // Test all mudras and get confidence scores
  const mudraIds = ['gyan', 'shuni', 'prithvi', 'surya', 'vayu', 'jal', 'anjali', 'apana', 'dhyana', 'hakini'];
  
  mudraIds.forEach(mudraId => {
    const result = detectSpecificMudra(landmarks, mudraId);
    if (result.detected) {
      detectionResults.push({
        id: mudraId,
        confidence: result.confidence
      });
    }
  });
  
  // Sort by confidence and return the best match
  detectionResults.sort((a, b) => b.confidence - a.confidence);
  
  if (detectionResults.length > 0 && detectionResults[0].confidence > 60) {
    return detectionResults[0].id;
  }
  
  return null;
};

// Debug function to get detailed analysis
export const getMudraAnalysis = (landmarks) => {
  if (!landmarks || landmarks.length < 21) return null;
  
  const extensions = getFingerExtensionState(landmarks);
  const touches = getFingerTouchingPatterns(landmarks);
  const palmOrientation = checkPalmOrientation(landmarks);
  
  const allDetections = {};
  const mudraIds = ['gyan', 'shuni', 'prithvi', 'surya', 'vayu', 'jal', 'anjali', 'apana', 'dhyana', 'hakini'];
  
  mudraIds.forEach(mudraId => {
    allDetections[mudraId] = detectSpecificMudra(landmarks, mudraId);
  });
  
  return {
    fingerExtensions: extensions,
    fingerTouches: touches,
    palmOrientation,
    mudraScores: allDetections,
    bestMatch: detectMudra(landmarks, null)
  };
};

// Stability checker to avoid false positives
export class MudraStabilityChecker {
  constructor(requiredFrames = 5, maxHistory = 10) {
    this.history = [];
    this.requiredFrames = requiredFrames;
    this.maxHistory = maxHistory;
  }
  
  addDetection(mudraId) {
    this.history.push({
      mudra: mudraId,
      timestamp: Date.now()
    });
    
    // Keep only recent history
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }
  }
  
  getStableMudra() {
    if (this.history.length < this.requiredFrames) return null;
    
    // Check if the last N detections are the same
    const recentDetections = this.history.slice(-this.requiredFrames);
    const firstMudra = recentDetections[0].mudra;
    
    const isStable = recentDetections.every(detection => 
      detection.mudra === firstMudra
    );
    
    return isStable ? firstMudra : null;
  }
  
  reset() {
    this.history = [];
  }
}
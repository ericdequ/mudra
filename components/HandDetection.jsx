'use client';

import React, { useRef, useEffect, useState } from 'react';
import Webcam from 'react-webcam';
// Static import of Mediapipe
import { Hands } from '@mediapipe/hands';

const HandDetection = ({ onHandDetected, isActive }) => {
  const webcamRef = useRef(null);
  const canvasRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [fingerTrails, setFingerTrails] = useState({});
  const handsRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined') return; // avoid SSR crash

    try {
      const hands = new Hands({
        locateFile: (file) =>
          `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
      });

      hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.7,
        minTrackingConfidence: 0.5,
      });

      hands.onResults(onResults);
      handsRef.current = hands;
      setIsLoading(false);
    } catch (err) {
      console.error('Error initializing hands:', err);
      setError('Failed to initialize hand detection. Please reload the page.');
      setIsLoading(false);
    }
  }, []);

  const onResults = (results) => {
    if (!canvasRef.current || !webcamRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = webcamRef.current.video?.videoWidth || 640;
    canvas.height = webcamRef.current.video?.videoHeight || 480;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
      const landmarks = results.multiHandLandmarks[0];

      // Update finger trails
      updateFingerTrails(landmarks, canvas.width, canvas.height);
      
      // Draw all AI visualization elements
      drawFingerTrails(ctx);
      drawHandSkeleton(ctx, landmarks, canvas.width, canvas.height);
      drawLandmarks(ctx, landmarks, canvas.width, canvas.height);
      drawFingerLabels(ctx, landmarks, canvas.width, canvas.height);
      drawHandInfo(ctx, landmarks, canvas.width, canvas.height);
      
      onHandDetected(landmarks);
    } else {
      onHandDetected(null);
      // Fade out trails when no hand detected
      fadeFingerTrails();
    }
  };

  const updateFingerTrails = (landmarks, width, height) => {
    const fingerTips = [4, 8, 12, 16, 20]; // thumb, index, middle, ring, pinky
    const now = Date.now();
    
    setFingerTrails(prev => {
      const newTrails = { ...prev };
      
      fingerTips.forEach(tipIndex => {
        const landmark = landmarks[tipIndex];
        const x = landmark.x * width;
        const y = landmark.y * height;
        
        if (!newTrails[tipIndex]) {
          newTrails[tipIndex] = [];
        }
        
        // Add new point
        newTrails[tipIndex].push({ x, y, timestamp: now });
        
        // Keep only last 20 points (trail length)
        newTrails[tipIndex] = newTrails[tipIndex].slice(-20);
      });
      
      return newTrails;
    });
  };

  const fadeFingerTrails = () => {
    setFingerTrails(prev => {
      const newTrails = { ...prev };
      Object.keys(newTrails).forEach(key => {
        newTrails[key] = newTrails[key].slice(-5); // Keep fewer points when fading
      });
      return newTrails;
    });
  };

  const drawFingerTrails = (ctx) => {
    const fingerColors = {
      4: '#ff6b6b',   // thumb - red
      8: '#4ecdc4',   // index - teal
      12: '#45b7d1',  // middle - blue
      16: '#96ceb4',  // ring - green
      20: '#feca57'   // pinky - yellow
    };

    Object.entries(fingerTrails).forEach(([tipIndex, trail]) => {
      if (trail.length < 2) return;
      
      const color = fingerColors[tipIndex];
      
      for (let i = 1; i < trail.length; i++) {
        const current = trail[i];
        const previous = trail[i - 1];
        const alpha = i / trail.length; // Fade effect
        
        ctx.strokeStyle = color + Math.floor(alpha * 255).toString(16).padStart(2, '0');
        ctx.lineWidth = 3 * alpha;
        ctx.lineCap = 'round';
        
        ctx.beginPath();
        ctx.moveTo(previous.x, previous.y);
        ctx.lineTo(current.x, current.y);
        ctx.stroke();
      }
    });
  };

  const drawHandSkeleton = (ctx, landmarks, width, height) => {
    const connections = [
      // Thumb
      [0, 1], [1, 2], [2, 3], [3, 4],
      // Index finger
      [0, 5], [5, 6], [6, 7], [7, 8],
      // Middle finger
      [0, 9], [9, 10], [10, 11], [11, 12],
      // Ring finger
      [0, 13], [13, 14], [14, 15], [15, 16],
      // Pinky
      [0, 17], [17, 18], [18, 19], [19, 20],
      // Palm
      [0, 5], [5, 9], [9, 13], [13, 17], [17, 0]
    ];

    // Draw glowing skeleton
    ctx.shadowColor = '#00ff88';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = '#00ff88';
    ctx.lineWidth = 2;
    
    connections.forEach(([start, end]) => {
      const startPoint = landmarks[start];
      const endPoint = landmarks[end];
      
      ctx.beginPath();
      ctx.moveTo(startPoint.x * width, startPoint.y * height);
      ctx.lineTo(endPoint.x * width, endPoint.y * height);
      ctx.stroke();
    });
    
    ctx.shadowBlur = 0; // Reset shadow
  };

  const drawLandmarks = (ctx, landmarks, width, height) => {
    const fingerTips = [4, 8, 12, 16, 20];
    const joints = [2, 3, 6, 7, 10, 11, 14, 15, 18, 19]; // finger joints
    
    landmarks.forEach((landmark, index) => {
      const x = landmark.x * width;
      const y = landmark.y * height;
      
      ctx.beginPath();
      
      if (fingerTips.includes(index)) {
        // Finger tips - larger with glow
        ctx.arc(x, y, 8, 0, 2 * Math.PI);
        ctx.fillStyle = '#ff3b30';
        ctx.shadowColor = '#ff3b30';
        ctx.shadowBlur = 15;
      } else if (joints.includes(index)) {
        // Joints - medium size
        ctx.arc(x, y, 5, 0, 2 * Math.PI);
        ctx.fillStyle = '#007aff';
        ctx.shadowColor = '#007aff';
        ctx.shadowBlur = 8;
      } else if (index === 0) {
        // Wrist - special marker
        ctx.arc(x, y, 6, 0, 2 * Math.PI);
        ctx.fillStyle = '#ff9500';
        ctx.shadowColor = '#ff9500';
        ctx.shadowBlur = 12;
      } else {
        // Other landmarks - small
        ctx.arc(x, y, 3, 0, 2 * Math.PI);
        ctx.fillStyle = '#34c759';
        ctx.shadowColor = '#34c759';
        ctx.shadowBlur = 5;
      }
      
      ctx.fill();
      
      // White border for visibility
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'white';
      ctx.lineWidth = 1;
      ctx.stroke();
    });
  };

  const drawFingerLabels = (ctx, landmarks, width, height) => {
    const fingerLabels = {
      4: 'THUMB',
      8: 'INDEX',
      12: 'MIDDLE',
      16: 'RING',
      20: 'PINKY'
    };

    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'white';
    ctx.strokeStyle = 'black';
    ctx.lineWidth = 2;

    Object.entries(fingerLabels).forEach(([index, label]) => {
      const landmark = landmarks[parseInt(index)];
      const x = landmark.x * width;
      const y = landmark.y * height - 15; // Offset above finger
      
      // Text with outline
      ctx.strokeText(label, x, y);
      ctx.fillText(label, x, y);
    });
  };

  const drawHandInfo = (ctx, landmarks, width, height) => {
    // Calculate hand metrics
    const wrist = landmarks[0];
    const middleTip = landmarks[12];
    const handLength = Math.sqrt(
      Math.pow((middleTip.x - wrist.x) * width, 2) + 
      Math.pow((middleTip.y - wrist.y) * height, 2)
    );

    // Info panel
    const panelX = 10;
    const panelY = 10;
    const panelWidth = 200;
    const panelHeight = 120;

    // Semi-transparent background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(panelX, panelY, panelWidth, panelHeight);
    
    // Border
    ctx.strokeStyle = '#00ff88';
    ctx.lineWidth = 2;
    ctx.strokeRect(panelX, panelY, panelWidth, panelHeight);

    // Info text
    ctx.font = '14px Arial';
    ctx.fillStyle = '#00ff88';
    ctx.textAlign = 'left';
    
    const info = [
      'HAND TRACKING ACTIVE',
      `Hand Length: ${Math.round(handLength)}px`,
      `Landmarks: ${landmarks.length}`,
      `FPS: ~10`,
      `Status: TRACKING`
    ];

    info.forEach((text, index) => {
      ctx.fillText(text, panelX + 10, panelY + 20 + (index * 18));
    });

    // Scanning line effect
    const scanY = panelY + (Date.now() % 2000) / 2000 * panelHeight;
    ctx.strokeStyle = 'rgba(0, 255, 136, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(panelX, scanY);
    ctx.lineTo(panelX + panelWidth, scanY);
    ctx.stroke();
  };

  useEffect(() => {
    if (!isActive || !handsRef.current || !webcamRef.current) return;

    const detectHands = async () => {
      if (webcamRef.current?.video?.readyState === 4) {
        const video = webcamRef.current.video;
        try {
          await handsRef.current.send({ image: video });
        } catch (err) {
          console.error('Detection error:', err);
        }
      }
    };

    const interval = setInterval(detectHands, 100);
    return () => clearInterval(interval);
  }, [isActive]);

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-600">Error: {error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-2 px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
        >
          Reload Page
        </button>
      </div>
    );
  }

  return (
    <div className="relative bg-black rounded-lg overflow-hidden">
      <Webcam
        ref={webcamRef}
        className="rounded-lg"
        mirrored
        videoConstraints={{
          width: 640,
          height: 480,
          facingMode: 'user',
        }}
      />
      <canvas
        ref={canvasRef}
        className="absolute top-0 left-0"
        style={{ pointerEvents: 'none' }}
      />
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-50">
          <div className="text-white text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-2"></div>
            <div>Loading hand detection...</div>
          </div>
        </div>
      )}
      
      {/* AI-style overlay indicators */}
      {isActive && !isLoading && (
        <>
          {/* Corner indicators */}
          <div className="absolute top-2 left-2 text-green-400 text-xs font-mono">
            ◉ LIVE
          </div>
          <div className="absolute top-2 right-2 text-green-400 text-xs font-mono">
            AI TRACKING
          </div>
          <div className="absolute bottom-2 left-2 text-green-400 text-xs font-mono">
            MEDIAPIPE ML
          </div>
          <div className="absolute bottom-2 right-2 text-green-400 text-xs font-mono">
            {new Date().toLocaleTimeString()}
          </div>
        </>
      )}
    </div>
  );
};

export default HandDetection;
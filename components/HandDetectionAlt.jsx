import React, { useRef, useEffect, useState } from 'react';
import Webcam from 'react-webcam';

const HandDetection = ({ onHandDetected, isActive }) => {
  const webcamRef = useRef(null);
  const canvasRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const handsRef = useRef(null);

  useEffect(() => {
    const loadMediaPipeScript = () => {
      return new Promise((resolve, reject) => {
        if (window.Hands) {
          resolve();
          return;
        }

        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js';
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('Failed to load MediaPipe script'));
        document.head.appendChild(script);
      });
    };

    const initializeHands = async () => {
      try {
        await loadMediaPipeScript();
        
        const hands = new window.Hands({
          locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
        });

        hands.setOptions({
          maxNumHands: 1,
          modelComplexity: 1,
          minDetectionConfidence: 0.7,
          minTrackingConfidence: 0.5
        });

        hands.onResults(onResults);
        handsRef.current = hands;
        setIsLoading(false);
      } catch (error) {
        console.error('Error initializing hands:', error);
        setError('Failed to initialize hand detection. Please check your internet connection.');
        setIsLoading(false);
      }
    };

    initializeHands();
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
      
      drawLandmarks(ctx, landmarks, canvas.width, canvas.height);
      onHandDetected(landmarks);
    } else {
      onHandDetected(null);
    }
  };

  const drawLandmarks = (ctx, landmarks, width, height) => {
    const fingerTips = [4, 8, 12, 16, 20];
    
    landmarks.forEach((landmark, index) => {
      const x = landmark.x * width;
      const y = landmark.y * height;
      
      ctx.beginPath();
      ctx.arc(x, y, fingerTips.includes(index) ? 6 : 4, 0, 2 * Math.PI);
      ctx.fillStyle = fingerTips.includes(index) ? '#ef4444' : '#3b82f6';
      ctx.fill();
      
      ctx.strokeStyle = 'white';
      ctx.lineWidth = 1;
      ctx.stroke();
    });

    const connections = [
      [0, 1], [1, 2], [2, 3], [3, 4],
      [0, 5], [5, 6], [6, 7], [7, 8],
      [0, 9], [9, 10], [10, 11], [11, 12],
      [0, 13], [13, 14], [14, 15], [15, 16],
      [0, 17], [17, 18], [18, 19], [19, 20],
      [0, 5], [5, 9], [9, 13], [13, 17], [17, 0]
    ];

    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2;
    connections.forEach(([start, end]) => {
      const startPoint = landmarks[start];
      const endPoint = landmarks[end];
      ctx.beginPath();
      ctx.moveTo(startPoint.x * width, startPoint.y * height);
      ctx.lineTo(endPoint.x * width, endPoint.y * height);
      ctx.stroke();
    });
  };

  useEffect(() => {
    if (!isActive || !handsRef.current || !webcamRef.current) return;

    const detectHands = async () => {
      if (webcamRef.current?.video?.readyState === 4) {
        const video = webcamRef.current.video;
        try {
          await handsRef.current.send({ image: video });
        } catch (error) {
          console.error('Detection error:', error);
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
          facingMode: "user"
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
    </div>
  );
};

export default HandDetection;

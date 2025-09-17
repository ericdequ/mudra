import React, { useState, useEffect, useRef } from 'react';
import HandDetection from '../../components/HandDetection';
import MudraCard from '../../components/MudraCard';
import { 
  detectMudra, 
  getMudraAnalysis, 
  MudraStabilityChecker,
  detectSpecificMudra 
} from '../../utils/mudraDetection';
import mudrasData from '../../data/mudras.json';

export default function Home() {
  // Core states
  const [currentMudra, setCurrentMudra] = useState(null);
  const [selectedMudra, setSelectedMudra] = useState(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [practiceMode, setPracticeMode] = useState(false);
  
  // Enhanced detection states
  const [detectionMode, setDetectionMode] = useState('explore'); // explore, practice, challenge
  const [confidence, setConfidence] = useState(0);
  const [stabilityChecker] = useState(new MudraStabilityChecker(3, 8));
  const [realTimeAnalysis, setRealTimeAnalysis] = useState(null);
  
  // Session and analytics states
  const [sessionStats, setSessionStats] = useState({
    correctDetections: 0,
    totalDetections: 0,
    startTime: null,
    sessionDuration: 0,
    mudrasAttempted: new Set(),
    bestStreak: 0,
    currentStreak: 0
  });
  
  // Progress tracking
  const [practiceProgress, setPracticeProgress] = useState({
    currentLevel: 1,
    xp: 0,
    mudrasMastered: [],
    totalPracticeTime: 0,
    achievements: []
  });
  
  // UI states
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [detectionSensitivity, setDetectionSensitivity] = useState(70);
  const [selectedCategory, setSelectedCategory] = useState('all'); // all, beginner, intermediate, advanced
  
  // Challenge mode states
  const [challengeActive, setChallengeActive] = useState(false);
  const [challengeQueue, setChallengeQueue] = useState([]);
  const [challengeScore, setChallengeScore] = useState(0);
  const [challengeTimeLeft, setChallengeTimeLeft] = useState(60);
  
  const mudras = mudrasData.mudras;
  const sessionTimerRef = useRef(null);
  const challengeTimerRef = useRef(null);

  // Filter mudras by category
  const filteredMudras = mudras.filter(mudra => {
    if (selectedCategory === 'all') return true;
    return mudra.difficulty?.toLowerCase() === selectedCategory;
  });

  const handleHandDetected = (landmarks) => {
    if (!isDetecting || !landmarks) {
      setCurrentMudra(null);
      setRealTimeAnalysis(null);
      return;
    }

    // Get comprehensive analysis
    const analysis = getMudraAnalysis(landmarks);
    setRealTimeAnalysis(analysis);

    // Determine detected mudra based on mode
    let detectedMudra = null;
    let detectionConfidence = 0;

    if (practiceMode && selectedMudra) {
      // In practice mode, focus on specific mudra
      const result = detectSpecificMudra(landmarks, selectedMudra);
      detectionConfidence = result.confidence;
      detectedMudra = result.detected ? selectedMudra : null;
    } else {
      // General detection
      detectedMudra = detectMudra(landmarks, mudras);
      if (detectedMudra && analysis?.mudraScores?.[detectedMudra]) {
        detectionConfidence = analysis.mudraScores[detectedMudra].confidence;
      }
    }

    // Add to stability checker
    stabilityChecker.addDetection(detectedMudra);
    const stableMudra = stabilityChecker.getStableMudra();
    
    setCurrentMudra(stableMudra);
    setConfidence(detectionConfidence);

    // Update session stats
    updateSessionStats(stableMudra, detectionConfidence);

    // Handle challenge mode
    if (challengeActive && stableMudra) {
      handleChallengeDetection(stableMudra);
    }
  };

  const updateSessionStats = (detectedMudra, detectionConfidence) => {
    setSessionStats(prev => {
      const newStats = { ...prev };
      newStats.totalDetections += 1;

      if (practiceMode && selectedMudra) {
        if (detectedMudra === selectedMudra && detectionConfidence > detectionSensitivity) {
          newStats.correctDetections += 1;
          newStats.currentStreak += 1;
          newStats.bestStreak = Math.max(newStats.bestStreak, newStats.currentStreak);
          
          // Add XP for successful detection
          addXP(10 + Math.floor(detectionConfidence / 10));
        } else {
          newStats.currentStreak = 0;
        }
        
        newStats.mudrasAttempted.add(selectedMudra);
      }

      return newStats;
    });
  };

  const addXP = (amount) => {
    setPracticeProgress(prev => {
      const newXP = prev.xp + amount;
      const newLevel = Math.floor(newXP / 100) + 1;
      
      return {
        ...prev,
        xp: newXP,
        currentLevel: newLevel
      };
    });
  };

  const startPractice = (mudraId) => {
    setSelectedMudra(mudraId);
    setPracticeMode(true);
    setDetectionMode('practice');
    setIsDetecting(true);
    setConfidence(0);
    
    const startTime = Date.now();
    setSessionStats({
      correctDetections: 0,
      totalDetections: 0,
      startTime,
      sessionDuration: 0,
      mudrasAttempted: new Set([mudraId]),
      bestStreak: 0,
      currentStreak: 0
    });

    // Start session timer
    sessionTimerRef.current = setInterval(() => {
      setSessionStats(prev => ({
        ...prev,
        sessionDuration: Date.now() - startTime
      }));
    }, 1000);

    stabilityChecker.reset();
  };

  const stopPractice = () => {
    setPracticeMode(false);
    setIsDetecting(false);
    setSelectedMudra(null);
    setCurrentMudra(null);
    setConfidence(0);
    setDetectionMode('explore');
    
    if (sessionTimerRef.current) {
      clearInterval(sessionTimerRef.current);
    }

    // Add to total practice time
    setPracticeProgress(prev => ({
      ...prev,
      totalPracticeTime: prev.totalPracticeTime + sessionStats.sessionDuration
    }));

    stabilityChecker.reset();
  };

  const startChallenge = () => {
    setChallengeActive(true);
    setDetectionMode('challenge');
    setIsDetecting(true);
    setChallengeScore(0);
    setChallengeTimeLeft(60);
    
    // Generate random mudra queue
    const shuffledMudras = [...mudras].sort(() => Math.random() - 0.5);
    setChallengeQueue(shuffledMudras.slice(0, 10));
    
    // Start challenge timer
    challengeTimerRef.current = setInterval(() => {
      setChallengeTimeLeft(prev => {
        if (prev <= 1) {
          endChallenge();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const endChallenge = () => {
    setChallengeActive(false);
    setDetectionMode('explore');
    setIsDetecting(false);
    
    if (challengeTimerRef.current) {
      clearInterval(challengeTimerRef.current);
    }
    
    // Add challenge XP
    addXP(challengeScore * 5);
  };

  const handleChallengeDetection = (detectedMudra) => {
    if (challengeQueue.length > 0 && detectedMudra === challengeQueue[0].id) {
      setChallengeScore(prev => prev + 1);
      setChallengeQueue(prev => prev.slice(1));
      
      if (challengeQueue.length === 1) {
        // Challenge completed!
        endChallenge();
        addXP(100); // Bonus for completing challenge
      }
    }
  };

  const toggleDetection = () => {
    if (practiceMode || challengeActive) return;
    setIsDetecting(!isDetecting);
    if (isDetecting) {
      setCurrentMudra(null);
      setRealTimeAnalysis(null);
    }
  };

  const selectedMudraData = mudras.find(m => m.id === selectedMudra);
  const accuracy = sessionStats.totalDetections > 0 
    ? Math.round((sessionStats.correctDetections / sessionStats.totalDetections) * 100) 
    : 0;

  const formatDuration = (ms) => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    return `${minutes}:${(seconds % 60).toString().padStart(2, '0')}`;
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (sessionTimerRef.current) clearInterval(sessionTimerRef.current);
      if (challengeTimerRef.current) clearInterval(challengeTimerRef.current);
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-blue-50 to-purple-50 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Enhanced Header */}
        <header className="text-center mb-8">
          <div className="flex items-center justify-center gap-4 mb-4">
            <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              🧘 Mudra Master AI
            </h1>
            <div className="text-sm bg-white rounded-full px-3 py-1 shadow-sm">
              Level {practiceProgress.currentLevel}
            </div>
          </div>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto mb-4">
            Master sacred hand gestures with advanced AI detection and personalized learning
          </p>
          
          {/* XP Progress Bar */}
          <div className="max-w-md mx-auto bg-white rounded-full p-2 shadow-sm">
            <div className="flex justify-between text-xs mb-1">
              <span>XP: {practiceProgress.xp}</span>
              <span>Next Level: {((practiceProgress.currentLevel) * 100)}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all"
                style={{ width: `${(practiceProgress.xp % 100)}%` }}
              ></div>
            </div>
          </div>
        </header>

        {/* Mode Selector */}
        <div className="flex justify-center mb-6">
          <div className="bg-white rounded-lg p-1 shadow-sm">
            {['explore', 'practice', 'challenge'].map(mode => (
              <button
                key={mode}
                onClick={() => !practiceMode && !challengeActive && setDetectionMode(mode)}
                className={`px-4 py-2 rounded-md font-medium transition-all ${
                  detectionMode === mode
                    ? 'bg-blue-500 text-white shadow-md'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
                disabled={practiceMode || challengeActive}
              >
                {mode.charAt(0).toUpperCase() + mode.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Challenge Mode Header */}
        {challengeActive && (
          <div className="bg-gradient-to-r from-orange-400 to-red-500 text-white rounded-xl p-4 mb-6 text-center">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold">Challenge Mode Active!</h3>
                <p>Score: {challengeScore} | Time: {challengeTimeLeft}s</p>
              </div>
              <div className="text-right">
                <p className="text-sm">Next Mudra:</p>
                <p className="font-bold">{challengeQueue[0]?.name || 'Complete!'}</p>
              </div>
            </div>
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Camera Section - Enhanced */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-xl p-6 shadow-lg">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-semibold text-gray-800">AI Hand Detection</h2>
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowAnalytics(!showAnalytics)}
                    className="px-3 py-1 bg-gray-100 rounded text-sm hover:bg-gray-200"
                  >
                    Analytics
                  </button>
                  <button
                    onClick={() => setShowSettings(!showSettings)}
                    className="px-3 py-1 bg-gray-100 rounded text-sm hover:bg-gray-200"
                  >
                    Settings
                  </button>
                </div>
              </div>
              
              <HandDetection 
                onHandDetected={handleHandDetected}
                isActive={isDetecting}
              />
              
              {/* Enhanced Status Panel */}
              <div className="mt-4 space-y-4">
                {/* Detection Status */}
                <div className="p-4 bg-gray-50 rounded-lg">
                  <div className="grid grid-cols-2 gap-4 mb-3">
                    <div>
                      <span className="text-sm font-medium text-gray-700">Status:</span>
                      <span className={`ml-2 px-2 py-1 rounded-full text-xs ${
                        isDetecting ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {isDetecting ? 'ACTIVE' : 'STOPPED'}
                      </span>
                    </div>
                    <div>
                      <span className="text-sm font-medium text-gray-700">Detected:</span>
                      <span className="ml-2 text-sm font-medium text-blue-600">
                        {currentMudra ? mudras.find(m => m.id === currentMudra)?.name || 'Unknown' : 'None'}
                      </span>
                    </div>
                  </div>
                  
                  {confidence > 0 && (
                    <div className="mb-3">
                      <div className="flex justify-between text-sm mb-1">
                        <span>Confidence</span>
                        <span>{Math.round(confidence)}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full transition-all duration-300 ${
                            confidence > 80 ? 'bg-green-500' : 
                            confidence > 60 ? 'bg-yellow-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${confidence}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Practice Mode Stats */}
                {practiceMode && selectedMudraData && (
                  <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3">
                      <div className="text-center">
                        <div className="text-lg font-bold text-blue-600">{accuracy}%</div>
                        <div className="text-xs text-gray-600">Accuracy</div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-bold text-green-600">{sessionStats.currentStreak}</div>
                        <div className="text-xs text-gray-600">Streak</div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-bold text-purple-600">{sessionStats.bestStreak}</div>
                        <div className="text-xs text-gray-600">Best</div>
                      </div>
                      <div className="text-center">
                        <div className="text-lg font-bold text-orange-600">
                          {formatDuration(sessionStats.sessionDuration)}
                        </div>
                        <div className="text-xs text-gray-600">Time</div>
                      </div>
                    </div>
                    
                    <div className="text-center">
                      <h3 className="font-semibold text-blue-800 mb-2">
                        Practicing: {selectedMudraData.name}
                      </h3>
                      <p className="text-sm text-gray-600 mb-2">{selectedMudraData.instructions}</p>
                      
                      {confidence > 85 && (
                        <div className="bg-green-100 border border-green-200 rounded p-2">
                          <span className="text-green-800 font-medium">
                            🎉 Perfect form! Hold this position.
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Real-time Analysis Panel */}
                {showAnalytics && realTimeAnalysis && (
                  <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                    <h4 className="font-semibold mb-2">Real-time Analysis</h4>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="font-medium">Finger Extensions:</span>
                        <ul className="mt-1">
                          {Object.entries(realTimeAnalysis.fingerExtensions).map(([finger, extended]) => (
                            <li key={finger} className={extended ? 'text-green-600' : 'text-red-600'}>
                              {finger}: {extended ? '✓' : '✗'}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <span className="font-medium">Top Matches:</span>
                        <ul className="mt-1">
                          {Object.entries(realTimeAnalysis.mudraScores)
                            .sort(([,a], [,b]) => b.confidence - a.confidence)
                            .slice(0, 3)
                            .map(([mudra, score]) => (
                            <li key={mudra}>
                              {mudra}: {Math.round(score.confidence)}%
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}

                {/* Settings Panel */}
                {showSettings && (
                  <div className="p-4 bg-gray-50 rounded-lg border">
                    <h4 className="font-semibold mb-3">Detection Settings</h4>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium mb-1">
                          Detection Sensitivity: {detectionSensitivity}%
                        </label>
                        <input
                          type="range"
                          min="50"
                          max="95"
                          value={detectionSensitivity}
                          onChange={(e) => setDetectionSensitivity(Number(e.target.value))}
                          className="w-full"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
              
              {/* Control Buttons */}
              <div className="mt-6 flex gap-3 flex-wrap">
                {!practiceMode && !challengeActive ? (
                  <>
                    <button
                      onClick={toggleDetection}
                      className={`px-6 py-3 rounded-lg font-medium transition-colors ${
                        isDetecting 
                          ? 'bg-red-500 text-white hover:bg-red-600'
                          : 'bg-blue-500 text-white hover:bg-blue-600'
                      }`}
                    >
                      {isDetecting ? 'Stop Detection' : 'Start Detection'}
                    </button>
                    <button
                      onClick={startChallenge}
                      className="px-6 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-lg font-medium hover:from-orange-600 hover:to-red-600 transition-colors"
                    >
                      Start Challenge
                    </button>
                  </>
                ) : (
                  <button
                    onClick={practiceMode ? stopPractice : endChallenge}
                    className="px-6 py-3 bg-red-500 text-white rounded-lg font-medium hover:bg-red-600 transition-colors"
                  >
                    {practiceMode ? 'Stop Practice' : 'End Challenge'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Mudras Section - Enhanced */}
          <div className="space-y-6">
            <div className="bg-white rounded-xl p-6 shadow-lg">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-semibold text-gray-800">Mudra Library</h2>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="px-3 py-1 border rounded text-sm"
                >
                  <option value="all">All Levels</option>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
              
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {filteredMudras.map((mudra) => (
                  <div key={mudra.id} className="space-y-2">
                    <MudraCard
                      mudra={mudra}
                      isActive={selectedMudra === mudra.id}
                      onSelect={() => {}}
                      showPracticeButton={!practiceMode && !challengeActive}
                      onPractice={startPractice}
                    />
                    
                    {/* Enhanced mudra info */}
                    <div className="px-4 pb-2">
                      <div className="flex justify-between text-xs text-gray-500">
                        <span>{mudra.chakra}</span>
                        <span>{mudra.element} Element</span>
                        <span>{mudra.difficulty}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Progress Summary */}
            <div className="bg-white rounded-xl p-6 shadow-lg">
              <h3 className="text-lg font-semibold mb-4">Your Progress</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span>Level</span>
                  <span className="font-bold">{practiceProgress.currentLevel}</span>
                </div>
                <div className="flex justify-between">
                  <span>Total XP</span>
                  <span className="font-bold">{practiceProgress.xp}</span>
                </div>
                <div className="flex justify-between">
                  <span>Practice Time</span>
                  <span className="font-bold">{formatDuration(practiceProgress.totalPracticeTime)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Mudras Attempted</span>
                  <span className="font-bold">{sessionStats.mudrasAttempted.size}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
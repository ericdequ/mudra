import React, { useState } from 'react';

const MudraCard = ({ 
  mudra, 
  isActive, 
  onSelect, 
  showPracticeButton, 
  onPractice,
  practiceStats = null,
  userProgress = null,
  showDetailedView = false,
  onFavorite = null,
  isFavorited = false
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showBenefitsDetails, setShowBenefitsDetails] = useState(false);

  const getDifficultyColor = (difficulty) => {
    switch (difficulty?.toLowerCase()) {
      case 'beginner': return 'bg-green-100 text-green-800 border-green-200';
      case 'intermediate': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'advanced': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getChakraColor = (chakra) => {
    const chakraColors = {
      'Muladhara': 'text-red-600',
      'Svadhisthana': 'text-orange-600', 
      'Manipura': 'text-yellow-600',
      'Anahata': 'text-green-600',
      'Vishuddha': 'text-blue-600',
      'Ajna': 'text-indigo-600',
      'Sahasrara': 'text-purple-600'
    };
    return chakraColors[chakra?.split(' ')[0]] || 'text-gray-600';
  };

  const getElementIcon = (element) => {
    const icons = {
      'Earth': '🌍',
      'Water': '💧',
      'Fire': '🔥',
      'Air': '💨',
      'Space': '✨',
      'Light': '💡'
    };
    return icons[element] || '⚡';
  };

  const getMasteryLevel = () => {
    if (!practiceStats) return null;
    const { successRate, totalAttempts } = practiceStats;
    if (totalAttempts < 10) return 'Learning';
    if (successRate >= 90) return 'Master';
    if (successRate >= 75) return 'Advanced';
    if (successRate >= 50) return 'Intermediate';
    return 'Beginner';
  };

  const masteryLevel = getMasteryLevel();
  const masteryColors = {
    'Learning': 'bg-gray-100 text-gray-600',
    'Beginner': 'bg-blue-100 text-blue-600',
    'Intermediate': 'bg-yellow-100 text-yellow-600', 
    'Advanced': 'bg-orange-100 text-orange-600',
    'Master': 'bg-purple-100 text-purple-600'
  };

  return (
    <div
      className={`relative p-6 rounded-xl border-2 cursor-pointer transition-all duration-300 transform hover:scale-[1.02] ${
        isActive 
          ? 'border-blue-500 bg-gradient-to-br from-blue-50 to-indigo-50 shadow-lg ring-2 ring-blue-200' 
          : 'border-gray-200 hover:border-gray-300 hover:shadow-md bg-white'
      }`}
      onClick={onSelect}
    >
      {/* Header Section */}
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h3 className="text-xl font-bold text-gray-800">{mudra.name}</h3>
            {onFavorite && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onFavorite(mudra.id);
                }}
                className={`p-1 rounded-full transition-colors ${
                  isFavorited ? 'text-red-500 hover:text-red-600' : 'text-gray-400 hover:text-red-500'
                }`}
              >
                <svg className="w-5 h-5" fill={isFavorited ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.682l-1.318-1.364a4.5 4.5 0 00-6.364 0z" />
                </svg>
              </button>
            )}
          </div>
          
          {mudra.sanskritName && (
            <p className="text-sm text-gray-500 mb-2 font-medium">{mudra.sanskritName}</p>
          )}
        </div>

        {/* Badges */}
        <div className="flex flex-col gap-2 items-end">
          {mudra.difficulty && (
            <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getDifficultyColor(mudra.difficulty)}`}>
              {mudra.difficulty}
            </span>
          )}
          {masteryLevel && (
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${masteryColors[masteryLevel]}`}>
              {masteryLevel}
            </span>
          )}
        </div>
      </div>

      {/* Description */}
      <p className="text-gray-600 mb-4 leading-relaxed">{mudra.description}</p>

      {/* Metadata Row */}
      <div className="flex items-center justify-between mb-4 p-3 bg-gray-50 rounded-lg">
        <div className="flex items-center gap-4 text-sm">
          {mudra.element && (
            <div className="flex items-center gap-1">
              <span>{getElementIcon(mudra.element)}</span>
              <span className="text-gray-600">{mudra.element}</span>
            </div>
          )}
          {mudra.chakra && (
            <div className={`font-medium ${getChakraColor(mudra.chakra)}`}>
              {mudra.chakra.split(' ')[0]}
            </div>
          )}
          {mudra.duration && (
            <div className="text-gray-600">
              {mudra.duration}
            </div>
          )}
        </div>
      </div>

      {/* Instructions */}
      <div className="mb-4">
        <h4 className="font-semibold mb-2 text-gray-800 flex items-center gap-2">
          <span className="w-2 h-2 bg-blue-500 rounded-full"></span>
          Instructions
        </h4>
        <div className="text-sm text-gray-700 bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-100">
          {mudra.instructions}
        </div>
      </div>

      {/* Practice Stats */}
      {practiceStats && (
        <div className="mb-4 p-3 bg-green-50 rounded-lg border border-green-100">
          <h4 className="font-semibold mb-2 text-green-800 text-sm">Your Progress</h4>
          <div className="grid grid-cols-3 gap-3 text-sm">
            <div className="text-center">
              <div className="font-bold text-green-600">{practiceStats.successRate || 0}%</div>
              <div className="text-xs text-gray-600">Success Rate</div>
            </div>
            <div className="text-center">
              <div className="font-bold text-blue-600">{practiceStats.totalAttempts || 0}</div>
              <div className="text-xs text-gray-600">Attempts</div>
            </div>
            <div className="text-center">
              <div className="font-bold text-purple-600">{practiceStats.bestStreak || 0}</div>
              <div className="text-xs text-gray-600">Best Streak</div>
            </div>
          </div>
        </div>
      )}

      {/* Benefits Preview */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <h4 className="font-semibold text-gray-800 flex items-center gap-2">
            <span className="w-2 h-2 bg-green-500 rounded-full"></span>
            Benefits
          </h4>
          {mudra.benefits && mudra.benefits.length > 3 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowBenefitsDetails(!showBenefitsDetails);
              }}
              className="text-xs text-blue-600 hover:text-blue-800 font-medium"
            >
              {showBenefitsDetails ? 'Show Less' : `+${mudra.benefits.length - 3} more`}
            </button>
          )}
        </div>
        
        <ul className="text-sm text-gray-600 space-y-2">
          {mudra.benefits?.slice(0, showBenefitsDetails ? undefined : 3).map((benefit, index) => (
            <li key={index} className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full mt-2 flex-shrink-0"></span>
              <span className="leading-relaxed">{benefit}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Expandable Detailed Information */}
      {showDetailedView && (
        <div className="space-y-4">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsExpanded(!isExpanded);
            }}
            className="w-full text-left p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="font-medium text-gray-700">Additional Details</span>
              <svg 
                className={`w-5 h-5 text-gray-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </button>

          {isExpanded && (
            <div className="space-y-4 p-4 bg-gray-50 rounded-lg border-l-4 border-blue-500">
              {mudra.breathing && (
                <div>
                  <h5 className="font-medium text-gray-800 mb-1">Breathing Technique</h5>
                  <p className="text-sm text-gray-600">{mudra.breathing}</p>
                </div>
              )}
              
              {mudra.precautions && (
                <div>
                  <h5 className="font-medium text-gray-800 mb-1 text-orange-600">Precautions</h5>
                  <p className="text-sm text-gray-600">{mudra.precautions}</p>
                </div>
              )}
              
              {mudra.bestTime && (
                <div>
                  <h5 className="font-medium text-gray-800 mb-1">Best Practice Time</h5>
                  <p className="text-sm text-gray-600">{mudra.bestTime}</p>
                </div>
              )}

              {mudra.physicalBenefits && (
                <div>
                  <h5 className="font-medium text-gray-800 mb-1">Physical Benefits</h5>
                  <ul className="text-sm text-gray-600 space-y-1">
                    {mudra.physicalBenefits.map((benefit, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-green-500">•</span>
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {mudra.mentalBenefits && (
                <div>
                  <h5 className="font-medium text-gray-800 mb-1">Mental Benefits</h5>
                  <ul className="text-sm text-gray-600 space-y-1">
                    {mudra.mentalBenefits.map((benefit, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-blue-500">•</span>
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {mudra.spiritualBenefits && (
                <div>
                  <h5 className="font-medium text-gray-800 mb-1">Spiritual Benefits</h5>
                  <ul className="text-sm text-gray-600 space-y-1">
                    {mudra.spiritualBenefits.map((benefit, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-purple-500">•</span>
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-3 mt-6">
        {showPracticeButton && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onPractice(mudra.id);
            }}
            className="flex-1 py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-lg font-medium hover:from-green-600 hover:to-emerald-600 transition-all duration-200 transform hover:scale-105 shadow-sm"
          >
            Practice {mudra.name.split(' ')[0]}
          </button>
        )}
        
        {showDetailedView && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              // Could trigger a detailed view modal or navigation
            }}
            className="px-4 py-3 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition-colors"
          >
            Learn More
          </button>
        )}
      </div>

      {/* Active Indicator */}
      {isActive && (
        <div className="absolute top-3 left-3 w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
      )}
    </div>
  );
};

export default MudraCard;
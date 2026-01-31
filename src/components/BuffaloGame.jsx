import React, { useContext, useState, useRef, useEffect } from "react";
import { AuthContext } from "../contexts/AuthContext";
import buffaloLogo from "../assets/buffalo/500-200x200.png";
import africanBuffaloImage from "../assets/buffalo/af.png";
import BASE_URL from "../hooks/baseUrl";

const BuffaloGame = () => {
  const { user } = useContext(AuthContext);
  const [gameUrl, setGameUrl] = useState(null);
  const [launchingGame, setLaunchingGame] = useState(false);
  const [currentGame, setCurrentGame] = useState(null);
  const scrollContainerRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch games from API
  useEffect(() => {
    const fetchGames = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const response = await fetch(`${BASE_URL}/buffalo/game-list?provider=African Buffalo`, {
          method: "GET",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        });

        if (!response.ok) {
          throw new Error("Failed to fetch games");
        }

        const data = await response.json();
        
        // Handle both API response formats
        if (data.code === 200 && data.results) {
          // New API format: {code: 200, results: [...]}
          setGames(data.results);
        } else if (data.code === 1 && data.data && data.data.games) {
          // Old API format: {code: 1, data: {games: [...]}}
          setGames(data.data.games);
        } else {
          throw new Error(data.message || data.msg || "Failed to fetch games");
        }
      } catch (err) {
        console.error("Fetch games error:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchGames();
  }, []);

  // Extract minBet from game name (e.g., "African Buffalo (50)" -> 50)
  const extractMinBet = (gameName) => {
    const match = gameName.match(/\((\d+)\)/);
    return match ? parseInt(match[1], 10) : 0;
  };

  const handleLaunchGame = async (game) => {
    if (!user) {
      alert("Please login to play Buffalo game");
      return;
    }

    try {
      setLaunchingGame(true);
      setError(null);

      const response = await fetch(`${BASE_URL}/buffalo/launch-game`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          type_id: 1,
          provider_id: 23,
          game_id: parseInt(game.gameId) || game.gameId,
          room_id: parseInt(game.roomId) || game.roomId,
          site_prefix: "sym",
        }),
      });

      if (!response.ok) {
        throw new Error("Launch Game failed");
      }

      const data = await response.json();
      
      if (data.code === 1) {
        setGameUrl(data.Url || data.game_url);
        setCurrentGame(game);
      } else {
        alert(data.msg || "Failed to launch game");
      }
    } catch (error) {
      console.error("Launch Game error:", error);
      alert("Failed to launch game. Please try again.");
    } finally {
      setLaunchingGame(false);
    }
  };

  const handleBackToGames = () => {
    setGameUrl(null);
    setCurrentGame(null);
  };

  const canPlayRoom = (minBet) => {
    if (!user) return false;
    // If minBet is 0 or N/A, allow play (games without room numbers)
    if (minBet === 0) return true;
    return user.balance >= minBet;
  };

  // Get RTP from provider_info or default
  const getRTP = (game) => {
    return game.provider_info?.rtp ? `${game.provider_info.rtp}%` : "95%";
  };

  // Get provider name for display
  const getProviderName = (game) => {
    return game.provider || "African Buffalo";
  };

  // Scroll functions
  const scroll = (direction) => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const scrollAmount = container.offsetWidth * 0.6; // Scroll 60% of container width for smaller cards
    const targetScroll = direction === 'left' 
      ? container.scrollLeft - scrollAmount 
      : container.scrollLeft + scrollAmount;

    container.scrollTo({
      left: targetScroll,
      behavior: 'smooth'
    });
  };

  // Update scroll button states and active card indicator
  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) return;

    setCanScrollLeft(container.scrollLeft > 10);
    setCanScrollRight(
      container.scrollLeft < container.scrollWidth - container.offsetWidth - 10
    );

    // Calculate active card index based on scroll position
    const cardWidth = container.offsetWidth * 0.22; // Updated for smaller cards
    const scrollPosition = container.scrollLeft + (container.offsetWidth / 2);
    const newIndex = Math.floor(scrollPosition / (cardWidth + 24)); // 24px gap
    setActiveCardIndex(Math.min(Math.max(0, newIndex), games.length - 1));
  };

  // Add touch/swipe support
  const handleTouchStart = (e) => {
    const container = scrollContainerRef.current;
    if (!container) return;
    
    container.dataset.touchStartX = e.touches[0].clientX;
    container.dataset.scrollLeft = container.scrollLeft;
  };

  const handleTouchMove = (e) => {
    const container = scrollContainerRef.current;
    if (!container || !container.dataset.touchStartX) return;
    
    const touchX = e.touches[0].clientX;
    const touchStartX = parseFloat(container.dataset.touchStartX);
    const scrollLeft = parseFloat(container.dataset.scrollLeft);
    const diff = touchStartX - touchX;
    
    container.scrollLeft = scrollLeft + diff;
  };

  // Show contained game iframe when game is launched
  if (gameUrl) {
    return (
      <div className="min-h-screen bg-black relative">
        {/* Back Button - Mobile Responsive */}
        <div className="fixed top-2 left-2 sm:top-4 sm:left-4 z-30">
          <button
            onClick={handleBackToGames}
            className="bg-black/70 hover:bg-black/90 active:bg-black text-white px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg transition-all duration-300 flex items-center space-x-1 sm:space-x-2 backdrop-blur-sm shadow-lg text-sm sm:text-base"
          >
            <span className="text-lg sm:text-xl">←</span>
            <span className="hidden sm:inline">Back to Games</span>
            <span className="sm:hidden">Back</span>
          </button>
        </div>

        {/* Game Iframe */}
        <div className="fixed inset-0 bg-black">
          <iframe
            src={gameUrl}
            className="w-full h-full border-0"
            title={currentGame?.name || "Buffalo Game"}
            allowFullScreen
            allow="autoplay; fullscreen; microphone; camera; payment; gamepad; accelerometer; gyroscope; web-share; cross-origin-isolated"
            sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation allow-top-navigation-by-user-activation"
            loading="eager"
            referrerPolicy="no-referrer-when-downgrade"
            style={{ 
              border: 'none',
              background: 'transparent',
              width: '100vw',
              height: '100vh',
              position: 'absolute',
              top: 0,
              left: 0,
              zIndex: 10
            }}
            onLoad={() => {
              console.log('Buffalo game iframe loaded successfully');
            }}
            onError={() => {
              console.log('Iframe failed to load');
            }}
          />
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 sm:h-16 sm:w-16 border-b-2 border-yellow-400 mx-auto mb-4"></div>
          <h2 className="text-lg sm:text-xl font-bold text-yellow-400">Loading Games...</h2>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
        <div className="text-center max-w-md mx-auto p-4 sm:p-8">
          <div className="text-red-400 text-3xl sm:text-4xl mb-4">⚠️</div>
          <h2 className="text-lg sm:text-xl font-bold text-red-400 mb-4">Failed to Load Games</h2>
          <p className="text-gray-300 mb-4 text-sm sm:text-base">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-gradient-to-r from-yellow-400 to-orange-500 text-black px-4 py-2 sm:px-6 sm:py-3 rounded-lg font-bold hover:from-yellow-300 hover:to-orange-400 active:scale-95 transition-all duration-300 text-sm sm:text-base"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 p-3 sm:p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Game Grid - Mobile First: 1 col on mobile, 2 on tablet, 3 on desktop */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 md:gap-6">
          {games.map((game) => {
            const minBet = extractMinBet(game.name);
            const providerName = getProviderName(game);
            return (
              <div key={game.id} className="flex flex-col">
                {/* Game Card with Golden Border */}
                <div 
                  className={`relative rounded-lg sm:rounded-xl overflow-hidden transition-all duration-300 hover:scale-105 cursor-pointer ${
                    (canPlayRoom(minBet) || minBet === 0) 
                      ? 'border-2 border-yellow-400 shadow-[0_0_15px_rgba(250,204,21,0.4)] sm:shadow-[0_0_20px_rgba(250,204,21,0.5)] hover:shadow-[0_0_25px_rgba(250,204,21,0.7)] sm:hover:shadow-[0_0_30px_rgba(250,204,21,0.8)]' 
                      : 'border-2 border-gray-600/50 opacity-60'
                  }`}
                  style={{
                    aspectRatio: '4/3'
                  }}
                >
                  {/* Game Image */}
                  <img 
                    src={game.image || africanBuffaloImage} 
                    alt={game.name} 
                    className="w-full h-full object-cover transition-transform duration-200"
                    onError={(e) => {
                      e.target.src = africanBuffaloImage;
                    }}
                  />
                  
                  {/* Play Button Overlay */}
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 active:opacity-100 sm:hover:opacity-100 transition-opacity duration-300 bg-black/40">
                    <button
                      onClick={() => handleLaunchGame(game)}
                      disabled={!user || (minBet > 0 && !canPlayRoom(minBet)) || launchingGame}
                      className={`px-4 py-2 sm:px-6 sm:py-3 rounded-lg sm:rounded-xl font-bold text-sm sm:text-lg transition-all duration-300 ${
                        (canPlayRoom(minBet) || minBet === 0) && !launchingGame
                          ? 'bg-gradient-to-r from-yellow-400 to-orange-500 text-black hover:from-yellow-300 hover:to-orange-400 hover:shadow-2xl hover:scale-105 active:scale-95'
                          : 'bg-gray-600/80 text-gray-300 cursor-not-allowed'
                      }`}
                    >
                      {launchingGame ? 'Loading...' :
                       !user ? 'Login to Play' : 
                       (minBet > 0 && !canPlayRoom(minBet)) ? 'Insufficient Balance' : 
                       '🚀 Play Now'}
                    </button>
                  </div>
                </div>

                {/* Game Name Button Below Card */}
                <button
                  className="mt-2 sm:mt-3 w-full bg-yellow-400 hover:bg-yellow-300 active:bg-yellow-500 text-black font-semibold py-2 sm:py-2.5 px-3 sm:px-4 rounded-lg transition-all duration-300 text-center truncate text-xs sm:text-sm md:text-base"
                  onClick={() => handleLaunchGame(game)}
                  disabled={!user || (minBet > 0 && !canPlayRoom(minBet)) || launchingGame}
                >
                  <span className="block truncate">
                    {game.name.length > 15 ? `${game.name.substring(0, 15)}...` : game.name}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default BuffaloGame;

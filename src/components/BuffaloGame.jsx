import React, { useContext, useState, useEffect } from "react";
import { AuthContext } from "../contexts/AuthContext";
import BASE_URL from "../hooks/baseUrl";

const BuffaloGame = () => {
  const { user } = useContext(AuthContext);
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
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        });

        if (!response.ok) {
          throw new Error("Failed to fetch games");
        }

        const data = await response.json();
        if (data.code === 1 && data.data?.games) {
          setGames(data.data.games);
        } else {
          setError(data.msg || "Failed to load games");
        }
      } catch (err) {
        console.error("Fetch games error:", err);
        setError("Failed to load games. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchGames();
  }, []);

  const handleLaunchGame = async (game) => {
    if (!user) {
      alert("Please login to play Buffalo game");
      return;
    }

    try {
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
          game_id: game.gameId,
          room_id: game.roomId,
        }),
      });

      if (!response.ok) {
        throw new Error("Launch Game failed");
      }

      const data = await response.json();
      
      if (data.code === 1) {
        // Direct navigation to game URL (no iframe)
        window.location.href = data.Url || data.game_url;
      } else {
        alert(data.msg || "Failed to launch game");
      }
    } catch (error) {
      console.error("Launch Game error:", error);
      alert("Failed to launch game. Please try again.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-yellow-400 mx-auto mb-4"></div>
          <p className="text-gray-300">Loading games...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-8">
          <div className="text-red-400 text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-red-400 mb-4">Error Loading Games</h2>
          <p className="text-gray-300 mb-4">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4">
      <div className="max-w-6xl mx-auto">
        {/* Game Grid - 3 columns exactly like screenshot */}
        <div className="grid grid-cols-3 gap-3 w-full">
          {games.map((game) => {
            return (
              <div 
                key={game.id}
                className="relative rounded-xl overflow-hidden bg-slate-800 border border-slate-700"
              >
                {/* Game Image */}
                <div className="relative w-full aspect-square overflow-hidden">
                  <img 
                    src={game.image || '/placeholder-game.png'} 
                    alt={game.name} 
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.src = '/placeholder-game.png';
                    }}
                  />
                </div>

                {/* Bottom Section with Button and Title */}
                <div className="bg-slate-800 p-2.5">
                  {/* Enter Game Button */}
                  <button
                    onClick={() => handleLaunchGame(game)}
                    className="w-full bg-yellow-400 hover:bg-yellow-500 text-black font-bold py-2 rounded-md transition-colors duration-200 mb-2 text-sm"
                  >
                    PlayNow
                  </button>
                  
                  {/* Game Title */}
                  <p className="text-white text-xs text-center truncate px-1">
                    {game.name}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default BuffaloGame;

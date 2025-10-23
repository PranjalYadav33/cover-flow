import React, { useState, useRef, useEffect, useCallback } from 'react';
import { SimpleBackgroundVideo } from './SimpleBackgroundVideo';

interface PlayerProps {
  youtubeId: string;
  onPlayingChange?: (isPlaying: boolean) => void;
}

export function Player({ youtubeId, onPlayingChange }: PlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const playerRef = useRef<any>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const isInitializingRef = useRef(false);
  const currentVideoIdRef = useRef<string>(youtubeId);
  const onPlayingChangeRef = useRef(onPlayingChange);

  // Keep refs updated
  useEffect(() => {
    onPlayingChangeRef.current = onPlayingChange;
  }, [onPlayingChange]);

  // Initialize player function with proper checks
  const initializePlayer = useCallback((videoId: string) => {
    // Prevent multiple simultaneous initializations
    if (isInitializingRef.current) {
      console.log('Already initializing, skipping...');
      return;
    }

    // Check if YouTube API is available
    if (!(window as any).YT || !(window as any).YT.Player) {
      console.log('YouTube API not ready yet');
      return;
    }

    console.log('Initializing YouTube player for:', videoId);
    isInitializingRef.current = true;
    setIsReady(false);

    // Destroy existing player
    if (playerRef.current && typeof playerRef.current.destroy === 'function') {
      try {
        playerRef.current.destroy();
      } catch (error) {
        console.error('Error destroying player:', error);
      }
      playerRef.current = null;
    }

    try {
      playerRef.current = new (window as any).YT.Player('youtube-audio-player', {
        height: '0',
        width: '0',
        videoId: videoId,
        playerVars: {
          autoplay: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          rel: 0,
          showinfo: 0,
          iv_load_policy: 3,
          cc_load_policy: 0,
          playsinline: 1
        },
        events: {
          onReady: (event: any) => {
            console.log('YouTube player ready for:', videoId);
            setIsReady(true);
            isInitializingRef.current = false;
            
            // Auto-start playing when YouTube player is ready
            setTimeout(() => {
              if (playerRef.current && typeof playerRef.current.playVideo === 'function') {
                try {
                  playerRef.current.playVideo();
                  setIsPlaying(true);
                  onPlayingChangeRef.current?.(true);
                } catch (error) {
                  console.error('Error auto-playing:', error);
                }
              }
            }, 500);
          },
          onStateChange: (event: any) => {
            const YT = (window as any).YT;
            const newIsPlaying = event.data === YT.PlayerState.PLAYING;
            console.log('Player state changed:', event.data, 'Playing:', newIsPlaying);
            setIsPlaying(newIsPlaying);
            onPlayingChangeRef.current?.(newIsPlaying);
          },
          onError: (event: any) => {
            console.error('YouTube player error:', event.data);
            isInitializingRef.current = false;
            setIsReady(false);
          }
        }
      });
    } catch (error) {
      console.error('Error creating YouTube player:', error);
      isInitializingRef.current = false;
      setIsReady(false);
    }
  }, []);

  // Initialize YouTube API when component mounts
  useEffect(() => {
    // Load YouTube IFrame API if not already loaded
    if (!(window as any).YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);
      
      (window as any).onYouTubeIframeAPIReady = () => {
        console.log('YouTube IFrame API ready');
        initializePlayer(youtubeId);
        currentVideoIdRef.current = youtubeId;
      };
    } else if ((window as any).YT.Player) {
      // API already loaded, initialize immediately
      initializePlayer(youtubeId);
      currentVideoIdRef.current = youtubeId;
    } else {
      // API script loaded but not ready yet, wait for it
      (window as any).onYouTubeIframeAPIReady = () => {
        console.log('YouTube IFrame API ready');
        initializePlayer(youtubeId);
        currentVideoIdRef.current = youtubeId;
      };
    }

    return () => {
      isInitializingRef.current = false;
      if (playerRef.current && typeof playerRef.current.destroy === 'function') {
        try {
          playerRef.current.destroy();
        } catch (error) {
          console.error('Error in cleanup:', error);
        }
        playerRef.current = null;
      }
    };
  }, []); // Only run once on mount

  // Handle video changes
  useEffect(() => {
    if (youtubeId !== currentVideoIdRef.current && playerRef.current && isReady) {
      console.log('Video changed from', currentVideoIdRef.current, 'to', youtubeId);
      currentVideoIdRef.current = youtubeId;
      
      // Load new video without destroying player
      try {
        if (typeof playerRef.current.loadVideoById === 'function') {
          playerRef.current.loadVideoById(youtubeId);
          setIsPlaying(true);
          onPlayingChangeRef.current?.(true);
        }
      } catch (error) {
        console.error('Error loading new video:', error);
        // Fallback: reinitialize player
        initializePlayer(youtubeId);
      }
    }
  }, [youtubeId, isReady, initializePlayer]);

  const handleTogglePlay = () => {
    if (!isReady || !playerRef.current) {
      console.log('Player not ready yet');
      return;
    }

    try {
      if (isPlaying) {
        if (typeof playerRef.current.pauseVideo === 'function') {
          playerRef.current.pauseVideo();
        }
      } else {
        if (typeof playerRef.current.playVideo === 'function') {
          playerRef.current.playVideo();
        }
      }
    } catch (error) {
      console.error('Error controlling YouTube player:', error);
    }
  };

  return (
    <>
      {/* Hidden YouTube Audio Player */}
      <div id="youtube-audio-player" style={{ display: 'none' }} />
      
      {/* Simple Background Video */}
      <SimpleBackgroundVideo youtubeId={youtubeId} isPlaying={isPlaying} />

      {/* iOS-style Music Controls */}
      <div className="flex flex-col items-center gap-6 relative" style={{ zIndex: 100 }}>
        {/* Main Controls Row */}
        <div className="flex items-center gap-8">
          {/* Previous Button */}
          <button
            className="group relative flex items-center justify-center w-12 h-12 
                       text-white/80 hover:text-white transition-all duration-200 
                       transform hover:scale-110 active:scale-95"
            disabled
          >
            <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/>
            </svg>
          </button>

          {/* Play/Pause Button */}
          <button
            onClick={handleTogglePlay}
            disabled={!isReady}
            className={`group relative flex items-center justify-center w-20 h-20 
                       bg-white rounded-full shadow-2xl hover:shadow-3xl 
                       transition-all duration-300 transform hover:scale-105 active:scale-95
                       ${!isReady ? 'opacity-50 cursor-not-allowed' : ''}`}
            style={{
              boxShadow: `
                0 12px 40px rgba(255,255,255,0.3),
                0 4px 16px rgba(0,0,0,0.1),
                inset 0 1px 3px rgba(255,255,255,0.2)
              `
            }}
          >
            {!isReady ? (
              <svg 
                className="w-8 h-8 text-black animate-spin" 
                fill="none" 
                viewBox="0 0 24 24"
              >
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="m4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : !isPlaying ? (
              <svg 
                className="w-8 h-8 text-black ml-1 group-hover:text-gray-800 transition-colors" 
                fill="currentColor" 
                viewBox="0 0 24 24"
              >
                <path d="M8 5v14l11-7z"/>
              </svg>
            ) : (
              <svg 
                className="w-8 h-8 text-black group-hover:text-gray-800 transition-colors" 
                fill="currentColor" 
                viewBox="0 0 24 24"
              >
                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>
              </svg>
            )}
            
            {/* iOS-style glow effect */}
            <div className="absolute inset-0 rounded-full bg-white opacity-0 group-hover:opacity-20 
                            transition-opacity duration-300"></div>
          </button>

          {/* Next Button */}
          <button
            className="group relative flex items-center justify-center w-12 h-12 
                       text-white/80 hover:text-white transition-all duration-200 
                       transform hover:scale-110 active:scale-95"
            disabled
          >
            <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/>
            </svg>
          </button>
        </div>

        {/* Status Text */}
        <p className="text-sm text-gray-400 font-light tracking-wide relative" style={{ zIndex: 100 }}>
          {!isReady ? 'Loading...' : isPlaying ? 'Now Playing' : 'Tap to play'}
        </p>
      </div>
    </>
  );
}
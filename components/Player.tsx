import React, { useState, useRef, useEffect, useCallback } from 'react';
import { SimpleBackgroundVideo } from './SimpleBackgroundVideo';

interface PlayerProps {
  youtubeId: string;
  onPlayingChange?: (isPlaying: boolean) => void;
  shouldAutoPlay?: boolean;
}

export function Player({ youtubeId, onPlayingChange, shouldAutoPlay = false }: PlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false); // Don't auto-play
  const [isReady, setIsReady] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const playerRef = useRef<any>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const isInitializingRef = useRef(false);
  const currentVideoIdRef = useRef<string>(youtubeId);
  const onPlayingChangeRef = useRef(onPlayingChange);
  const shouldAutoPlayRef = useRef(shouldAutoPlay);

  // Keep refs updated
  useEffect(() => {
    onPlayingChangeRef.current = onPlayingChange;
    shouldAutoPlayRef.current = shouldAutoPlay;
  }, [onPlayingChange, shouldAutoPlay]);

  // Initialize player function with proper checks
  const initializePlayer = useCallback(() => {
    // Prevent multiple simultaneous initializations
    if (isInitializingRef.current) {
      return;
    }

    // Check if YouTube API is available
    if (!(window as any).YT || !(window as any).YT.Player) {
      console.log('YouTube API not ready yet');
      return;
    }

    isInitializingRef.current = true;
    setIsReady(false);
    setHasError(false);    // Destroy existing player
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
        videoId: currentVideoIdRef.current,
        playerVars: {
          autoplay: 0, // Disable autoplay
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
            console.log('YouTube player ready for:', currentVideoIdRef.current);
            setIsReady(true);
            setIsInitialized(true);
            isInitializingRef.current = false;
            
            // Auto-play if shouldAutoPlay is true
            if (shouldAutoPlayRef.current) {
              try {
                event.target.playVideo();
              } catch (error) {
                console.error('Error auto-playing:', error);
              }
            }
          },
          onStateChange: (event: any) => {
            const YT = (window as any).YT;
            const newIsPlaying = event.data === YT.PlayerState.PLAYING;
            const isPaused = event.data === YT.PlayerState.PAUSED;
            console.log('Player state changed:', event.data, 'Playing:', newIsPlaying, 'Paused:', isPaused);
            
            if (newIsPlaying || isPaused) {
              setIsPlaying(newIsPlaying);
              onPlayingChangeRef.current?.(newIsPlaying);
            }
          },
          onError: (event: any) => {
            console.error('YouTube player error:', event.data);
            isInitializingRef.current = false;
            setHasError(true);
            // Still mark as ready so user can try to play
            setIsReady(true);
            setIsPlaying(false);
            onPlayingChangeRef.current?.(false);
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
    // Just load the API script, don't initialize player yet
    if (!(window as any).YT) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);
      
      (window as any).onYouTubeIframeAPIReady = () => {
        console.log('YouTube IFrame API ready');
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

  // Auto-initialize and play when component mounts with shouldAutoPlay=true
  useEffect(() => {
    if (shouldAutoPlay && !isInitialized && (window as any).YT && (window as any).YT.Player) {
      console.log('Auto-initializing player on mount');
      setTimeout(() => {
        initializePlayer();
      }, 200);
    }
  }, [shouldAutoPlay, isInitialized, initializePlayer]);

  // Handle video changes - reset player state
  useEffect(() => {
    if (youtubeId !== currentVideoIdRef.current) {
      console.log('Video changed from', currentVideoIdRef.current, 'to', youtubeId);
      currentVideoIdRef.current = youtubeId;
      
      // Reset states
      setIsPlaying(false);
      setIsReady(false);
      setHasError(false);
      setIsInitialized(false);
      onPlayingChangeRef.current?.(false);
      
      // Destroy existing player
      if (playerRef.current && typeof playerRef.current.destroy === 'function') {
        try {
          playerRef.current.destroy();
          playerRef.current = null;
        } catch (error) {
          console.error('Error destroying player:', error);
        }
      }
      
      // Auto-initialize player if shouldAutoPlay is true
      if (shouldAutoPlay && (window as any).YT && (window as any).YT.Player) {
        setTimeout(() => {
          initializePlayer();
        }, 100);
      }
    }
  }, [youtubeId, shouldAutoPlay, initializePlayer]);

  const handleTogglePlay = () => {
    // If player not initialized yet, initialize it now
    if (!isInitialized && (window as any).YT && (window as any).YT.Player) {
      currentVideoIdRef.current = youtubeId;
      initializePlayer();
      return;
    }

    // Wait for player to be ready before allowing control
    if (!playerRef.current) {
      console.log('Player not available yet');
      return;
    }

    // Allow play/pause even if isReady is false (might just be loading)
    try {
      if (isPlaying) {
        console.log('Pausing video');
        if (typeof playerRef.current.pauseVideo === 'function') {
          playerRef.current.pauseVideo();
          // Let onStateChange handle the state update
        }
      } else {
        console.log('Playing video');
        if (typeof playerRef.current.playVideo === 'function') {
          playerRef.current.playVideo();
          // Let onStateChange handle the state update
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
      <div className="flex flex-col items-center gap-2 relative" style={{ zIndex: 100 }}>
        {/* Main Controls Row */}
        <div className="flex items-center gap-6">
          {/* Previous Button */}
          <button
            className="group relative flex items-center justify-center w-10 h-10 
                       text-white/80 hover:text-white transition-all duration-200 
                       transform hover:scale-110 active:scale-95"
            disabled
          >
            <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/>
            </svg>
          </button>

          {/* Play/Pause Button */}
          <button
            onClick={handleTogglePlay}
            disabled={hasError}
            className={`group relative flex items-center justify-center w-16 h-16 
                       bg-white rounded-full shadow-2xl hover:shadow-3xl 
                       transition-all duration-300 transform hover:scale-105 active:scale-95
                       ${hasError ? 'opacity-50 cursor-not-allowed' : ''}`}
            style={{
              boxShadow: `
                0 10px 35px rgba(255,255,255,0.3),
                0 4px 16px rgba(0,0,0,0.1),
                inset 0 1px 3px rgba(255,255,255,0.2)
              `
            }}
          >
            {!isInitialized && !hasError ? (
              <svg 
                className="w-7 h-7 text-black ml-1 group-hover:text-gray-800 transition-colors" 
                fill="currentColor" 
                viewBox="0 0 24 24"
              >
                <path d="M8 5v14l11-7z"/>
              </svg>
            ) : !isReady && !hasError ? (
              <svg 
                className="w-7 h-7 text-black animate-spin" 
                fill="none" 
                viewBox="0 0 24 24"
              >
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="m4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : !isPlaying ? (
              <svg 
                className="w-7 h-7 text-black ml-1 group-hover:text-gray-800 transition-colors" 
                fill="currentColor" 
                viewBox="0 0 24 24"
              >
                <path d="M8 5v14l11-7z"/>
              </svg>
            ) : (
              <svg 
                className="w-7 h-7 text-black group-hover:text-gray-800 transition-colors" 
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
            className="group relative flex items-center justify-center w-10 h-10 
                       text-white/80 hover:text-white transition-all duration-200 
                       transform hover:scale-110 active:scale-95"
            disabled
          >
            <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/>
            </svg>
          </button>
        </div>

        {/* Status Text */}
        <p className="text-sm text-gray-300 font-light tracking-wide relative drop-shadow-lg" style={{ zIndex: 100 }}>
          {hasError ? 'Video unavailable - Try another song' : !isInitialized ? 'Ready to play' : !isReady ? 'Loading...' : isPlaying ? 'Now Playing' : 'Paused'}
        </p>
      </div>
    </>
  );
}
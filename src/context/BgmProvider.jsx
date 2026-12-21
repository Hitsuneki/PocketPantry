import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import playlist from 'virtual:pocket-pantry-bgm-tracks'
import { BgmContext } from './useBgm'

const PREFERENCES_KEY = 'pocket_pantry_bgm_preferences_v1'
const DEFAULT_PREFERENCES = { enabled: true, volume: 45, shuffle: false }
const FADE_IN_MS = 1000
const FADE_OUT_MS = 2200

function clampVolume(value) {
  const volume = Number(value)
  return Number.isFinite(volume) ? Math.min(100, Math.max(0, volume)) : DEFAULT_PREFERENCES.volume
}

function readPreferences() {
  if (typeof window === 'undefined') return { preferences: DEFAULT_PREFERENCES, stored: false }
  let raw
  try {
    raw = window.localStorage.getItem(PREFERENCES_KEY)
  } catch {
    if (import.meta.env.DEV) {
      console.warn('Could not read saved background music preferences.')
    }
    return { preferences: DEFAULT_PREFERENCES, stored: false }
  }
  if (!raw) return { preferences: DEFAULT_PREFERENCES, stored: false }

  let saved
  try {
    saved = JSON.parse(raw)
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error
    if (import.meta.env.DEV) {
      console.warn('Saved background music preferences are invalid.')
    }
    return { preferences: DEFAULT_PREFERENCES, stored: false }
  }
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) {
    if (import.meta.env.DEV) {
      console.warn('Saved background music preferences are invalid.')
    }
    return { preferences: DEFAULT_PREFERENCES, stored: false }
  }
  return {
    preferences: {
      enabled: typeof saved.bgmEnabled === 'boolean' ? saved.bgmEnabled : DEFAULT_PREFERENCES.enabled,
      volume: clampVolume(saved.bgmVolume ?? DEFAULT_PREFERENCES.volume),
      shuffle: typeof saved.bgmShuffle === 'boolean' ? saved.bgmShuffle : DEFAULT_PREFERENCES.shuffle,
    },
    stored: true,
  }
}

function formatTrackTitle(filename) {
  return filename
    .replace(/\.mp3$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b[a-z]/gi, (letter) => letter.toUpperCase())
}

export function BgmProvider({ children }) {
  const [initial] = useState(readPreferences)
  const [preferences, setPreferences] = useState(initial.preferences)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [playbackError, setPlaybackError] = useState('')
  const [isTransitioning, setIsTransitioning] = useState(false)

  const preferencesRef = useRef(preferences)
  const preferencesStoredRef = useRef(initial.stored)
  const audioRef = useRef(null)
  const indexRef = useRef(0)
  const playingRef = useRef(false)
  const interactedRef = useRef(false)
  const fadeRef = useRef(null)
  const operationRef = useRef(0)
  const transitionRef = useRef(false)
  const fadingOutAtEndRef = useRef(false)
  const historyRef = useRef([0])
  const historyPositionRef = useRef(0)
  const navigateRef = useRef(null)

  const savePreferences = useCallback((next) => {
    preferencesRef.current = next
    setPreferences(next)
    preferencesStoredRef.current = true
    try {
      window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify({
        bgmEnabled: next.enabled,
        bgmVolume: next.volume,
        bgmShuffle: next.shuffle,
      }))
    } catch {
      if (import.meta.env.DEV) {
        console.warn('Could not save background music preferences.')
      }
    }
  }, [])

  const cancelFade = useCallback(() => {
    if (!fadeRef.current) return
    window.cancelAnimationFrame(fadeRef.current.frame)
    const activeFade = fadeRef.current
    fadeRef.current = null
    activeFade.resolve(false)
  }, [])

  const fadeTo = useCallback((target, duration) => {
    const audio = audioRef.current
    if (!audio) return Promise.resolve(false)
    cancelFade()
    const safeTarget = Math.min(1, Math.max(0, target))
    if (duration <= 0) {
      audio.volume = safeTarget
      return Promise.resolve(true)
    }

    return new Promise((resolve) => {
      const startVolume = audio.volume
      const startTime = performance.now()
      const activeFade = { frame: 0, resolve }
      const step = (now) => {
        const progress = Math.min(1, (now - startTime) / duration)
        audio.volume = Math.min(1, Math.max(0, startVolume + (safeTarget - startVolume) * progress))
        if (progress === 1) {
          fadeRef.current = null
          resolve(true)
          return
        }
        activeFade.frame = window.requestAnimationFrame(step)
      }
      fadeRef.current = activeFade
      activeFade.frame = window.requestAnimationFrame(step)
    })
  }, [cancelFade])

  const updatePreference = useCallback((key, value) => {
    const next = { ...preferencesRef.current, [key]: value }
    savePreferences(next)
    return next
  }, [savePreferences])

  const playCurrentTrack = useCallback(async (fadeIn = true) => {
    const audio = audioRef.current
    const track = playlist[indexRef.current]
    if (!audio || !track || !preferencesRef.current.enabled) return false

    setPlaybackError('')
    try {
      await audio.play()
    } catch (error) {
      playingRef.current = false
      setIsPlaying(false)
      setPlaybackError(
        error.name === 'NotAllowedError'
          ? 'Press Play to allow background music.'
          : 'Background music could not be played.'
      )
      return false
    }
    if (!preferencesRef.current.enabled) {
      audio.pause()
      playingRef.current = false
      setIsPlaying(false)
      return false
    }
    playingRef.current = true
    setIsPlaying(true)
    if (fadeIn) await fadeTo(preferencesRef.current.volume / 100, FADE_IN_MS)
    else audio.volume = preferencesRef.current.volume / 100
    return true
  }, [fadeTo])

  const startPlayback = useCallback(() => {
    interactedRef.current = true
    if (!playlist.length) return
    operationRef.current += 1
    transitionRef.current = false
    setIsTransitioning(false)
    void playCurrentTrack(true)
  }, [playCurrentTrack])

  const pickNextIndex = useCallback((direction) => {
    const current = indexRef.current
    if (direction < 0 && historyPositionRef.current > 0) {
      historyPositionRef.current -= 1
      return historyRef.current[historyPositionRef.current]
    }

    let next
    if (preferencesRef.current.shuffle && playlist.length > 1 && direction > 0) {
      next = Math.floor(Math.random() * (playlist.length - 1))
      if (next >= current) next += 1
    } else {
      next = (current + direction + playlist.length) % playlist.length
    }
    historyRef.current = historyRef.current.slice(0, historyPositionRef.current + 1)
    historyRef.current.push(next)
    historyPositionRef.current = historyRef.current.length - 1
    return next
  }, [])

  const navigate = useCallback(async (direction, { fadeOutMs = FADE_OUT_MS, playAfter } = {}) => {
    if (!playlist.length || transitionRef.current) return
    const audio = audioRef.current
    const shouldResume = playAfter ?? playingRef.current
    const nextIndex = pickNextIndex(direction)
    const operation = ++operationRef.current
    transitionRef.current = true
    setIsTransitioning(true)
    fadingOutAtEndRef.current = false

    try {
      if (audio && playingRef.current && fadeOutMs > 0) {
        await fadeTo(0, fadeOutMs)
      }
      if (operation !== operationRef.current) return

      if (audio) {
        audio.pause()
        audio.currentTime = 0
        audio.volume = 0
        audio.src = playlist[nextIndex].url
        audio.load()
      }
      indexRef.current = nextIndex
      setCurrentIndex(nextIndex)
      setPlaybackError('')
      if (shouldResume && preferencesRef.current.enabled) {
        await playCurrentTrack(true)
      } else {
        playingRef.current = false
        setIsPlaying(false)
      }
    } finally {
      if (operation === operationRef.current) {
        transitionRef.current = false
        setIsTransitioning(false)
      }
    }
  }, [fadeTo, pickNextIndex, playCurrentTrack])

  const pausePlayback = useCallback((duration = 450) => {
    const audio = audioRef.current
    if (!audio || !playingRef.current) return
    const operation = ++operationRef.current
    transitionRef.current = true
    setIsTransitioning(true)
    void fadeTo(0, duration).then((completed) => {
      if (!completed || operation !== operationRef.current) return
      audio.pause()
      playingRef.current = false
      setIsPlaying(false)
      transitionRef.current = false
      setIsTransitioning(false)
    })
  }, [fadeTo])

  const setEnabled = useCallback((enabled) => {
    const nextEnabled = Boolean(enabled)
    updatePreference('enabled', nextEnabled)
    if (nextEnabled) {
      if (interactedRef.current) startPlayback()
      return
    }

    const audio = audioRef.current
    if (!audio || audio.paused || !playingRef.current) {
      audio?.pause()
      playingRef.current = false
      setIsPlaying(false)
      return
    }
    const operation = ++operationRef.current
    transitionRef.current = true
    setIsTransitioning(true)
    void fadeTo(0, FADE_OUT_MS).then((completed) => {
      if (!completed || operation !== operationRef.current) return
      audio.pause()
      playingRef.current = false
      setIsPlaying(false)
      transitionRef.current = false
      setIsTransitioning(false)
    })
  }, [fadeTo, startPlayback, updatePreference])

  const setVolume = useCallback((value) => {
    const volume = clampVolume(value)
    updatePreference('volume', volume)
    if (playingRef.current && !transitionRef.current) {
      void fadeTo(volume / 100, 160)
    }
  }, [fadeTo, updatePreference])

  const setShuffle = useCallback((shuffle) => {
    updatePreference('shuffle', Boolean(shuffle))
  }, [updatePreference])

  const togglePlayback = useCallback(() => {
    if (playingRef.current) pausePlayback()
    else startPlayback()
  }, [pausePlayback, startPlayback])

  const initializeFromLegacySettings = useCallback((settings) => {
    if (preferencesStoredRef.current || !settings) return
    savePreferences({
      enabled: typeof settings.bgmEnabled === 'boolean' ? settings.bgmEnabled : DEFAULT_PREFERENCES.enabled,
      volume: clampVolume(settings.bgmVolume ?? DEFAULT_PREFERENCES.volume),
      shuffle: typeof settings.bgmShuffle === 'boolean' ? settings.bgmShuffle : DEFAULT_PREFERENCES.shuffle,
    })
  }, [savePreferences])

  useEffect(() => {
    if (!playlist.length) return undefined
    const audio = new Audio(playlist[0].url)
    audio.preload = 'metadata'
    audio.volume = 0
    audioRef.current = audio

    const handleTimeUpdate = () => {
      if (!playingRef.current || !Number.isFinite(audio.duration) || fadingOutAtEndRef.current) return
      const remaining = audio.duration - audio.currentTime
      if (remaining <= 0 || remaining > FADE_OUT_MS / 1000) return
      fadingOutAtEndRef.current = true
      const operation = ++operationRef.current
      transitionRef.current = true
      setIsTransitioning(true)
      void fadeTo(0, Math.max(1, Math.min(FADE_OUT_MS, remaining * 1000))).then((completed) => {
        if (!completed || operation !== operationRef.current) return
        audio.pause()
        playingRef.current = false
        setIsPlaying(false)
        transitionRef.current = false
        setIsTransitioning(false)
        void navigateRef.current?.(1, { fadeOutMs: 0, playAfter: true })
      })
    }
    const handleEnded = () => {
      if (transitionRef.current) return
      void navigateRef.current?.(1, { fadeOutMs: 0, playAfter: true })
    }
    const handleError = () => setPlaybackError('A background music track could not be loaded.')

    audio.addEventListener('timeupdate', handleTimeUpdate)
    audio.addEventListener('ended', handleEnded)
    audio.addEventListener('error', handleError)
    return () => {
      cancelFade()
      audio.pause()
      audio.removeEventListener('timeupdate', handleTimeUpdate)
      audio.removeEventListener('ended', handleEnded)
      audio.removeEventListener('error', handleError)
      audioRef.current = null
      playingRef.current = false
    }
  }, [cancelFade, fadeTo])

  useEffect(() => {
    const unlockPlayback = () => {
      interactedRef.current = true
      if (preferencesRef.current.enabled && !playingRef.current) {
        startPlayback()
      }
    }
    window.addEventListener('pointerdown', unlockPlayback, { once: true })
    window.addEventListener('keydown', unlockPlayback, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlockPlayback)
      window.removeEventListener('keydown', unlockPlayback)
    }
  }, [startPlayback])

  const currentTrack = playlist[currentIndex]
  useEffect(() => {
    navigateRef.current = navigate
  }, [navigate])

  const value = useMemo(() => ({
    enabled: preferences.enabled,
    volume: preferences.volume,
    shuffle: preferences.shuffle,
    currentTitle: currentTrack ? formatTrackTitle(currentTrack.filename) : 'No BGM tracks found',
    currentIndex,
    trackCount: playlist.length,
    isPlaying,
    isTransitioning,
    playbackError,
    setEnabled,
    setVolume,
    setShuffle,
    togglePlayback,
    nextTrack: () => void navigate(1),
    previousTrack: () => void navigate(-1),
    initializeFromLegacySettings,
  }), [
    currentIndex,
    currentTrack,
    initializeFromLegacySettings,
    isPlaying,
    isTransitioning,
    navigate,
    playbackError,
    preferences.enabled,
    preferences.shuffle,
    preferences.volume,
    setEnabled,
    setShuffle,
    setVolume,
    togglePlayback,
  ])

  return <BgmContext.Provider value={value}>{children}</BgmContext.Provider>
}

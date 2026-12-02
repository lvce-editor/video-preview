import type { ViewContext, VirtualDomViewInstance } from '@lvce-editor/api'
import type { VirtualDomNode } from '@lvce-editor/virtual-dom-worker'
import { getMediaType } from '../GetMediaType/GetMediaType.ts'
import { getVideoErrorMessage } from '../GetVideoErrorMessage/GetVideoErrorMessage.ts'
import { getVideoUrl } from '../GetVideoUrl/GetVideoUrl.ts'
import { MediaFileNotFoundError } from '../MediaFileNotFoundError/MediaFileNotFoundError.ts'
import { render } from '../RenderVideoPreview/RenderVideoPreview.ts'
import { defaultAudioFileExtensions, type VideoPreviewRenderState } from '../VideoPreviewRenderState/VideoPreviewRenderState.ts'

export interface VideoPreviewComponentState extends VideoPreviewRenderState {
  readonly videoErrorMessage: string
}

interface VideoPreviewViewContext extends ViewContext {
  readonly uri?: string
}

interface SavedState {
  readonly currentTime?: unknown
  readonly uri?: unknown
}

export interface VideoPreviewViewInstance extends VirtualDomViewInstance {
  readonly getComponentState: () => VideoPreviewComponentState
  readonly handleAudioError: (code: unknown, message: unknown) => void
  readonly handleMediaReady: () => void
  readonly handleVideoError: (code: unknown, message: unknown) => void
  readonly handleVideoTimeUpdate: (time: unknown) => void
  readonly render: () => readonly VirtualDomNode[]
  readonly saveState: () => unknown
  readonly setComponentState: (state: VideoPreviewComponentState) => void
}

const getSavedState = (context: ViewContext | undefined): SavedState | undefined => {
  if (!context?.state || typeof context.state !== 'object') {
    return undefined
  }
  return context.state
}

const isPlaybackTime = (time: unknown): time is number => {
  return typeof time === 'number' && Number.isFinite(time) && time >= 0
}

type GetVideoUrl = (uri: string) => Promise<string>

const getInitialState = async (uri: string, getUrl: GetVideoUrl): Promise<VideoPreviewRenderState> => {
  const audioFileExtensions = defaultAudioFileExtensions
  const mediaType = getMediaType(uri, audioFileExtensions)
  if (!uri) {
    return {
      audioFileExtensions,
      errorMessage: 'Failed to load video',
      mediaType,
      ready: false,
      url: '',
    }
  }
  try {
    return {
      audioFileExtensions,
      errorMessage: '',
      mediaType,
      ready: false,
      url: await getUrl(uri),
    }
  } catch (error) {
    if (!(error instanceof MediaFileNotFoundError)) {
      throw error
    }
    return {
      audioFileExtensions,
      errorMessage: error.message,
      mediaType,
      ready: false,
      url: '',
    }
  }
}

export const createInstanceWithGetVideoUrl = async (
  context: VideoPreviewViewContext | undefined,
  getUrl: GetVideoUrl,
): Promise<VideoPreviewViewInstance> => {
  const savedState = getSavedState(context)
  const contextUri = context?.uri
  const savedUri = typeof savedState?.uri === 'string' ? savedState.uri : ''
  const uri = typeof contextUri === 'string' ? contextUri : savedUri
  const savedTime = savedState?.currentTime
  const initialTime = uri === savedUri && isPlaybackTime(savedTime) ? savedTime : 0
  let currentTime = initialTime
  let state: VideoPreviewComponentState = { ...(await getInitialState(uri, getUrl)), videoErrorMessage: '' }

  return {
    getComponentState(): VideoPreviewComponentState {
      return state
    },
    handleAudioError(code: unknown, message: unknown): void {
      const { videoErrorMessage } = state
      state = {
        ...state,
        errorMessage: videoErrorMessage || getVideoErrorMessage(code, message),
        ready: false,
      }
    },
    handleMediaReady(): void {
      state = {
        ...state,
        ready: true,
      }
    },
    handleVideoError(code: unknown, message: unknown): void {
      const errorMessage = getVideoErrorMessage(code, message)
      if (uri.toLowerCase().endsWith('.webm')) {
        state = {
          ...state,
          mediaType: 'audio',
          ready: false,
          videoErrorMessage: errorMessage,
        }
        return
      }
      state = {
        ...state,
        errorMessage,
        ready: false,
      }
    },
    handleVideoTimeUpdate(time: unknown): void {
      if (isPlaybackTime(time)) {
        currentTime = time
      }
    },
    render(): readonly VirtualDomNode[] {
      return render(state, initialTime)
    },
    saveState(): unknown {
      return {
        ...(currentTime > 0 && { currentTime }),
        uri,
      }
    },
    setComponentState(newState: VideoPreviewComponentState): void {
      state = newState
    },
  }
}

export const createInstance = (context?: ViewContext): Promise<VideoPreviewViewInstance> => {
  return createInstanceWithGetVideoUrl(context, getVideoUrl)
}

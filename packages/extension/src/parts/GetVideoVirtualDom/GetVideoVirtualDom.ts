import { VirtualDomElements, type VirtualDomNode } from '@lvce-editor/virtual-dom-worker'
import * as ClassNames from '../ClassNames/ClassNames.ts'
import * as DomEventListenerFunctions from '../DomEventListenerFunctions/DomEventListenerFunctions.ts'

const videoParentNode: VirtualDomNode = {
  childCount: 1,
  className: ClassNames.VideoContent,
  type: VirtualDomElements.Div,
}

export const getVideoVirtualDom = (url: string, initialTime: number): readonly VirtualDomNode[] => {
  return [
    videoParentNode,
    {
      childCount: 0,
      className: ClassNames.VideoElement,
      controls: true,
      onError: DomEventListenerFunctions.HandleVideoError,
      onLoadedData: DomEventListenerFunctions.HandleMediaReady,
      // eslint-disable-next-line virtual-dom/valid-event-properties -- The renderer supports this event.
      onTimeUpdate: DomEventListenerFunctions.HandleVideoTimeUpdate,
      src: url,
      // Set the playback position after assigning the media source.
      ...(initialTime > 0 && { currentTime: initialTime }),
      type: VirtualDomElements.Video,
    },
  ]
}

declare namespace kakao.maps {
  class LatLng {
    constructor(lat: number, lng: number)
    getLat(): number
    getLng(): number
  }
  class LatLngBounds {
    getSouthWest(): LatLng
    getNorthEast(): LatLng
  }
  class Map {
    constructor(container: HTMLElement, options: { center: LatLng; level: number })
    setCenter(latlng: LatLng): void
    panTo(latlng: LatLng): void
    getLevel(): number
    setLevel(level: number, options?: { animate?: boolean }): void
    setMaxLevel(level: number): void
    getBounds(): LatLngBounds
    relayout(): void
  }
  class CustomOverlay {
    constructor(options: {
      map: Map
      position: LatLng
      content: HTMLElement
      xAnchor?: number
      yAnchor?: number
      clickable?: boolean
    })
    setMap(map: Map | null): void
  }
  namespace event {
    function addListener(target: Map, type: string, handler: () => void): void
    function removeListener(target: Map, type: string, handler: () => void): void
  }
}

interface Window {
  kakao?: typeof kakao
}

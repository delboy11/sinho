declare namespace kakao.maps {
  class LatLng {
    constructor(lat: number, lng: number)
  }
  class Map {
    constructor(container: HTMLElement, options: { center: LatLng; level: number })
    setCenter(latlng: LatLng): void
    panTo(latlng: LatLng): void
    getLevel(): number
    setLevel(level: number, options?: { animate?: boolean }): void
    setMaxLevel(level: number): void
    relayout(): void
  }
  class CustomOverlay {
    constructor(options: {
      map: Map
      position: LatLng
      content: HTMLElement
      yAnchor?: number
      clickable?: boolean
    })
    setMap(map: Map | null): void
  }
}

interface Window {
  kakao?: typeof kakao
}

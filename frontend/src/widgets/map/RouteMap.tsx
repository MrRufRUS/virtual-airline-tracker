import { useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Polyline, useMap } from 'react-leaflet'
import L from 'leaflet'
import type { Airport } from '@/entities/types'

// Fix default marker icon
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

const depIcon = L.divIcon({
  html: `<div style="
    width:14px;height:14px;border-radius:50%;
    background:#3B82F6;border:2px solid #fff;
    box-shadow:0 0 0 3px rgba(59,130,246,0.3);
  "></div>`,
  className: '',
  iconSize: [14, 14],
  iconAnchor: [7, 7],
})

const arrIcon = L.divIcon({
  html: `<div style="
    width:14px;height:14px;border-radius:50%;
    background:#10B981;border:2px solid #fff;
    box-shadow:0 0 0 3px rgba(16,185,129,0.3);
  "></div>`,
  className: '',
  iconSize: [14, 14],
  iconAnchor: [7, 7],
})

function FitBounds({ departure, arrival }: { departure: Airport; arrival: Airport }) {
  const map = useMap()
  useEffect(() => {
    const bounds = L.latLngBounds(
      [departure.latitude, departure.longitude],
      [arrival.latitude, arrival.longitude]
    )
    map.fitBounds(bounds, { padding: [40, 40] })
  }, [departure, arrival, map])
  return null
}

interface Props {
  departure: Airport | null
  arrival: Airport | null
}

export function RouteMap({ departure, arrival }: Props) {
  const center: [number, number] = departure
    ? [departure.latitude, departure.longitude]
    : [51.505, -0.09]

  return (
    <MapContainer
      center={center}
      zoom={4}
      style={{ height: '100%', width: '100%', borderRadius: 10 }}
      zoomControl={true}
    >
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        attribution='© <a href="https://carto.com">CARTO</a>'
      />

      {departure && (
        <Marker position={[departure.latitude, departure.longitude]} icon={depIcon} />
      )}

      {arrival && (
        <Marker position={[arrival.latitude, arrival.longitude]} icon={arrIcon} />
      )}

      {departure && arrival && (
        <>
          <Polyline
            positions={[
              [departure.latitude, departure.longitude],
              [arrival.latitude, arrival.longitude],
            ]}
            pathOptions={{
              color: '#3B82F6',
              weight: 2,
              dashArray: '8 6',
              opacity: 0.8,
            }}
          />
          <FitBounds departure={departure} arrival={arrival} />
        </>
      )}
    </MapContainer>
  )
}

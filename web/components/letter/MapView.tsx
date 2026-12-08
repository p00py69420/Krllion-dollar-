'use client';
import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';

/** OpenStreetMap tiles via Leaflet. Tiles get only our origin as referrer, never the letter's path. */
export function MapView({ lat, lng, height = 200, onPick, zoom = 13 }: { lat: number | null; lng: number | null; height?: number; onPick?: (lat: number, lng: number) => void; zoom?: number }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<import('leaflet').Map | null>(null);
  const marker = useRef<import('leaflet').Marker | null>(null);
  const pickRef = useRef(onPick);
  useEffect(() => { pickRef.current = onPick; }, [onPick]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import('leaflet')).default;
      if (cancelled || !el.current || map.current) return;
      const center: [number, number] = lat != null && lng != null ? [lat, lng] : [47.9186, 106.9176]; // Ulaanbaatar
      const m = L.map(el.current, { scrollWheelZoom: false, attributionControl: true }).setView(center, lat != null ? zoom : 11);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap',
        referrerPolicy: 'strict-origin'
      } as import('leaflet').TileLayerOptions).addTo(m);
      const icon = L.divIcon({ className: 'hl-pin', html: '<span></span>', iconSize: [28, 36], iconAnchor: [14, 34] });
      if (lat != null && lng != null) marker.current = L.marker([lat, lng], { icon, keyboard: false }).addTo(m);
      m.on('click', (e: import('leaflet').LeafletMouseEvent) => {
        if (!pickRef.current) return;
        const { lat: a, lng: b } = e.latlng;
        if (marker.current) marker.current.setLatLng([a, b]);
        else marker.current = L.marker([a, b], { icon, keyboard: false }).addTo(m);
        pickRef.current(+a.toFixed(6), +b.toFixed(6));
      });
      map.current = m;
    })();
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
      marker.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!map.current) return;
    if (lat == null || lng == null) {
      marker.current?.remove();
      marker.current = null;
    }
  }, [lat, lng]);

  return <div ref={el} className="hl-map" style={{ height }} />;
}

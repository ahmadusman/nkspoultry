import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

// Fix default marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

function ClickHandler({ onPick }) {
  useMapEvents({ click: (e) => onPick(e.latlng) });
  return null;
}

export default function MapPicker({ lat, lng, onChange }) {
  const defaultCenter = [30.3753, 69.3451]; // Pakistan center
  const center = lat && lng ? [parseFloat(lat), parseFloat(lng)] : defaultCenter;

  return (
    <div className="rounded-xl overflow-hidden border border-border" style={{ height: 280 }}>
      <MapContainer center={center} zoom={lat && lng ? 13 : 6} style={{ height: "100%", width: "100%" }}>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        <ClickHandler onPick={({ lat, lng }) => onChange(lat, lng)} />
        {lat && lng && <Marker position={[parseFloat(lat), parseFloat(lng)]} />}
      </MapContainer>
      {lat && lng ? (
        <p className="text-xs text-muted-foreground mt-1 px-1">
          📍 {parseFloat(lat).toFixed(5)}, {parseFloat(lng).toFixed(5)} — click map to change
        </p>
      ) : (
        <p className="text-xs text-muted-foreground mt-1 px-1">Click on the map to pin the farm location</p>
      )}
    </div>
  );
}
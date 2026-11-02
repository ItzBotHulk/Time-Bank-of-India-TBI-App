import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { LiveVisitAdminSummary, LiveMapAccessLog } from '../types';
import { adminApi } from '../services/api';
import { Drawer } from '../components/Drawer';
import { Modal } from '../components/Modal';

export interface LiveVisitsPageProps {
  isAdminTrustView?: boolean;
  onNavigateToVisits?: () => void;
}

// Coordinate mapping helper for offline SVG map
function projectJaipurCoordsToSvg(lat: number, lng: number, width = 600, height = 450) {
  // Jaipur bounding box: Lat 26.83 to 26.93, Lng 75.76 to 75.84
  const minLat = 26.83;
  const maxLat = 26.93;
  const minLng = 75.76;
  const maxLng = 75.84;

  const x = ((lng - minLng) / (maxLng - minLng)) * width;
  const y = height - ((lat - minLat) / (maxLat - minLat)) * height;
  return {
    x: Math.max(20, Math.min(width - 20, x)),
    y: Math.max(20, Math.min(height - 20, y)),
  };
}

// Masks phone numbers for beneficiary & volunteer privacy (e.g. +91 98••• ••210)
function formatMaskedPhone(phone?: string): string {
  if (!phone) return '+91 ••••• •••••';
  const digits = phone.replace(/\D/g, '');
  if (digits.length >= 10) {
    const last10 = digits.slice(-10);
    const country = digits.length > 10 ? `+${digits.slice(0, digits.length - 10)} ` : '+91 ';
    return `${country}${last10.slice(0, 2)}••• ••${last10.slice(-3)}`;
  }
  return '+91 98••• ••210';
}

export const LiveVisitsPage: React.FC<LiveVisitsPageProps> = ({
  isAdminTrustView = false,
  onNavigateToVisits,
}) => {
  const [visits, setVisits] = useState<LiveVisitAdminSummary[]>([]);
  const [selectedVisit, setSelectedVisit] = useState<LiveVisitAdminSummary | null>(null);
  const [filter, setFilter] = useState<'all' | 'in_progress' | 'on_the_way' | 'sos' | 'attention'>('all');
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [secondsAgo, setSecondsAgo] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [showLogModal, setShowLogModal] = useState(false);
  const [accessLogs, setAccessLogs] = useState<LiveMapAccessLog[]>([]);
  const [nudgeFeedback, setNudgeFeedback] = useState<string | null>(null);
  const [isNudging, setIsNudging] = useState(false);
  const [forceSvgFallback, setForceSvgFallback] = useState(false);
  const [tileErrorCount, setTileErrorCount] = useState(0);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  // 1. Fetch Live Visits Data
  const fetchVisits = async (isManual = false) => {
    if (isManual) setIsLoading(true);
    try {
      const data = await adminApi.getLiveVisits(isAdminTrustView);
      setVisits(data.visits);
      setLastUpdated(new Date());
      setSecondsAgo(0);

      // If a visit was selected, refresh its data reference
      if (selectedVisit) {
        const updated = data.visits.find((v) => v.visitId === selectedVisit.visitId);
        if (updated) setSelectedVisit(updated);
      }
    } catch {
      // Fallback handles gracefully
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Initial load and 5-second polling (with document.hidden pause)
  useEffect(() => {
    fetchVisits(true);

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setIsPaused(true);
      } else {
        setIsPaused(false);
        fetchVisits(false);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    const interval = setInterval(() => {
      if (!document.hidden) {
        fetchVisits(false);
      }
    }, 5000);

    const secondTick = setInterval(() => {
      setSecondsAgo((prev) => prev + 1);
    }, 1000);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      clearInterval(interval);
      clearInterval(secondTick);
    };
  }, [isAdminTrustView]);

  // 3. Initialize Leaflet Map
  useEffect(() => {
    if (forceSvgFallback || !mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      // Center on Jaipur Central coordinates by default
      const map = L.map(mapContainerRef.current, {
        center: [26.892, 75.815],
        zoom: 13,
        zoomControl: true,
      });

      const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 18,
      });

      tileLayer.on('tileerror', () => {
        setTileErrorCount((c) => c + 1);
      });

      tileLayer.addTo(map);

      const markersGroup = L.layerGroup().addTo(map);
      markersLayerRef.current = markersGroup;
      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markersLayerRef.current = null;
      }
    };
  }, [forceSvgFallback]);

  // 4. Update Leaflet Markers when visits or selection change
  useEffect(() => {
    if (forceSvgFallback || !mapInstanceRef.current || !markersLayerRef.current) return;

    const layer = markersLayerRef.current;
    layer.clearLayers();

    visits.forEach((v) => {
      if (!v.currentLocation) return;
      const { lat, lng } = v.currentLocation;

      const isSelected = selectedVisit?.visitId === v.visitId;
      const isSos = v.sos;
      const isLost = v.signalLost;

      let markerClass = 'live-marker-normal';
      let pinColor = '#1D7373'; // Calm Teal
      let tagText = v.volunteerName;

      if (isSos) {
        markerClass = 'live-marker-sos';
        pinColor = '#D32F2F'; // Alert Red
        tagText = `${v.volunteerName} (SOS)`;
      } else if (isLost) {
        markerClass = 'live-marker-lost';
        pinColor = '#E65100'; // Amber
        tagText = `${v.volunteerName} (Lost)`;
      } else if (v.status === 'on_the_way') {
        markerClass = 'live-marker-onway';
        pinColor = '#0288D1'; // Blue
      }

      const htmlContent = `
        <div class="custom-live-marker ${markerClass} ${isSelected ? 'selected' : ''}" style="--pin-color: ${pinColor}">
          <div class="marker-pulse"></div>
          <div class="marker-pin">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              ${
                isSos
                  ? '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>'
                  : '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>'
              }
            </svg>
          </div>
          <div class="marker-label">${tagText}</div>
        </div>
      `;

      const customIcon = L.divIcon({
        className: 'marker-container-div',
        html: htmlContent,
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      });

      const marker = L.marker([lat, lng], { icon: customIcon });
      marker.on('click', () => {
        setSelectedVisit(v);
        mapInstanceRef.current?.panTo([lat, lng], { animate: true });
      });

      marker.addTo(layer);

      // If destination coordinates exist, draw straight-line route and destination pin
      if (v.destinationLat && v.destinationLng) {
        const destIcon = L.divIcon({
          className: 'dest-marker-container',
          html: `
            <div class="dest-pin">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="#1D7373" stroke="#FFFFFF" stroke-width="2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                <circle cx="12" cy="10" r="3" fill="#FFFFFF"/>
              </svg>
              <div class="dest-label">${v.approximateArea.split(',')[0]}</div>
            </div>
          `,
          iconSize: [24, 24],
          iconAnchor: [12, 24],
        });

        const destMarker = L.marker([v.destinationLat, v.destinationLng], { icon: destIcon });
        destMarker.addTo(layer);

        // Dashed connection line
        const routeLine = L.polyline(
          [
            [lat, lng],
            [v.destinationLat, v.destinationLng],
          ],
          {
            color: pinColor,
            weight: isSelected ? 3 : 2,
            dashArray: '6, 6',
            opacity: 0.7,
          }
        );
        routeLine.addTo(layer);
      }
    });
  }, [visits, selectedVisit, forceSvgFallback]);

  // Center on selected visit
  const handleSelectVisit = (v: LiveVisitAdminSummary) => {
    setSelectedVisit(v);
    if (!forceSvgFallback && mapInstanceRef.current && v.currentLocation) {
      mapInstanceRef.current.setView([v.currentLocation.lat, v.currentLocation.lng], 14, {
        animate: true,
      });
    }
  };

  // Nudge action
  const handleSendNudge = async (visitId: string) => {
    setIsNudging(true);
    try {
      const res = await adminApi.sendCheckinNudge(visitId, isAdminTrustView);
      setNudgeFeedback(res.message || 'Check-in nudge sent successfully.');
      setTimeout(() => setNudgeFeedback(null), 3500);
    } catch {
      setNudgeFeedback('Failed to send nudge. Please check connection.');
      setTimeout(() => setNudgeFeedback(null), 3500);
    } finally {
      setIsNudging(false);
    }
  };

  // Open Access Log
  const handleOpenAccessLog = async () => {
    try {
      const res = await adminApi.getLiveVisitsAccessLog(isAdminTrustView);
      setAccessLogs(res.logs);
      setShowLogModal(true);
    } catch {
      setShowLogModal(true);
    }
  };

  // Filtered visits
  const filteredVisits = visits.filter((v) => {
    if (filter === 'in_progress' && v.status !== 'in_progress') return false;
    if (filter === 'on_the_way' && v.status !== 'on_the_way') return false;
    if (filter === 'sos' && !v.sos) return false;
    if (filter === 'attention' && !v.sos && !v.signalLost && !v.overdue) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchVol = v.volunteerName.toLowerCase().includes(q);
      const matchSen = v.seniorDisplayName.toLowerCase().includes(q);
      const matchArea = v.approximateArea.toLowerCase().includes(q);
      return matchVol || matchSen || matchArea;
    }
    return true;
  });

  const activeSosVisits = visits.filter((v) => v.sos);

  return (
    <div className="live-visits-page" style={{ padding: '0 0 40px 0' }}>
      {/* 1. Header Toolbar */}
      <div className="page-header" style={{ marginBottom: '16px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h1 className="page-title" style={{ margin: 0 }}>
              Live Visits & Volunteer Safety
            </h1>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '3px 8px',
                borderRadius: '12px',
                fontSize: '12px',
                fontWeight: 700,
                backgroundColor: isPaused ? '#ECEFF1' : 'rgba(29, 115, 115, 0.12)',
                color: isPaused ? '#546E7A' : '#1D7373',
              }}
            >
              <span
                style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  backgroundColor: isPaused ? '#90A4AE' : '#1D7373',
                }}
              />
              {isPaused ? 'Paused (Tab Hidden)' : `Live (${visits.length} active)`}
            </span>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 600,
                padding: '2px 6px',
                backgroundColor: '#F5F5F5',
                color: '#616161',
                borderRadius: '4px',
                border: '1px solid #E0E0E0',
              }}
            >
              Simulated Route
            </span>
          </div>
          <p className="page-description" style={{ marginTop: '4px' }}>
            {isAdminTrustView
              ? 'Nationwide volunteer location monitor · Held in memory per active visit only'
              : 'Jaipur Unit · Ephemeral volunteer tracking during active service visits'}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '12px', color: '#666' }}>
            Updated {secondsAgo === 0 ? 'just now' : `${secondsAgo}s ago`} ({lastUpdated.toLocaleTimeString()})
          </span>

          <button
            className="btn btn-secondary btn-sm"
            onClick={() => fetchVisits(true)}
            disabled={isLoading}
            style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className={isLoading ? 'spin-icon' : ''}
            >
              <polyline points="23 4 23 10 17 10" />
              <polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
            </svg>
            Refresh
          </button>

          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setForceSvgFallback(!forceSvgFallback)}
            title="Toggle between OpenStreetMap and offline vector SVG"
          >
            {forceSvgFallback ? 'Use Tile Map' : 'Offline SVG Mode'}
          </button>

          <button
            className="btn btn-secondary btn-sm"
            onClick={handleOpenAccessLog}
            style={{ display: 'flex', alignItems: 'center', gap: '4px' }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
            Audit Log
          </button>
        </div>
      </div>

      {/* 2. Privacy Banner */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '10px 14px',
          backgroundColor: '#F4FBF7',
          border: '1px solid #C8E6C9',
          borderRadius: '8px',
          marginBottom: '16px',
          fontSize: '13px',
          color: '#2E7D32',
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2E7D32" strokeWidth="2">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
        <div style={{ flex: 1 }}>
          <strong>DPDP & TBI Privacy Protection:</strong> Volunteer locations are active only during
          in-progress service and are never stored as location trails. Senior addresses and exact coordinates
          are withheld on this map to safeguard beneficiary privacy.
        </div>
      </div>

      {/* 3. SOS Critical Banner (if triggered) */}
      {activeSosVisits.length > 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 16px',
            backgroundColor: '#FFEBEE',
            border: '1px solid #FFCDD2',
            borderRadius: '8px',
            marginBottom: '16px',
            color: '#C62828',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '20px' }}>🚨</span>
            <div>
              <strong>Emergency SOS Alert Active:</strong> Volunteer{' '}
              <strong>{activeSosVisits[0].volunteerName}</strong> reported an emergency during{' '}
              {activeSosVisits[0].service} in {activeSosVisits[0].approximateArea}.
            </div>
          </div>
          <button
            className="btn btn-sm"
            style={{
              backgroundColor: '#D32F2F',
              color: '#FFFFFF',
              fontWeight: 700,
              border: 'none',
              padding: '6px 14px',
            }}
            onClick={() => handleSelectVisit(activeSosVisits[0])}
          >
            Focus SOS Visit
          </button>
        </div>
      )}

      {/* Nudge Feedback Toast */}
      {nudgeFeedback && (
        <div
          style={{
            padding: '10px 16px',
            backgroundColor: '#E0F2F1',
            border: '1px solid #80CBC4',
            borderRadius: '6px',
            marginBottom: '16px',
            fontSize: '13px',
            color: '#004D40',
            fontWeight: 600,
          }}
        >
          ✓ {nudgeFeedback}
        </div>
      )}

      {/* 4. Split Layout: Map on Left (65%), Active Visits List on Right (35%) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(400px, 1.8fr) minmax(320px, 1.2fr)',
          gap: '16px',
          alignItems: 'start',
        }}
        className="live-visits-split"
      >
        {/* Left Column: Leaflet Map or Offline SVG Fallback */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E0E0E0',
            borderRadius: '12px',
            overflow: 'hidden',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div
            style={{
              padding: '10px 16px',
              borderBottom: '1px solid #E0E0E0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#FAFAFA',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', fontWeight: 600 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1D7373" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <polygon points="12 8 8 12 12 16 16 12 12 8" />
              </svg>
              {forceSvgFallback ? 'Jaipur Unit Vector Map (Offline Fallback)' : 'OpenStreetMap Live Radar'}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '12px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#1D7373' }} /> In
                Progress
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#0288D1' }} /> On
                Way
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#E65100' }} /> Signal
                Lost
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#D32F2F' }} /> SOS
              </span>
            </div>
          </div>

          {/* Map Canvas */}
          <div style={{ position: 'relative', height: '560px', width: '100%', backgroundColor: '#E8F5E9' }}>
            {!forceSvgFallback ? (
              <div
                ref={mapContainerRef}
                style={{ width: '100%', height: '100%', zIndex: 1 }}
              />
            ) : (
              /* Offline Drawn SVG Map Fallback */
              <svg
                width="100%"
                height="100%"
                viewBox="0 0 600 450"
                style={{ backgroundColor: '#F1F8E9' }}
              >
                {/* Sector Grid & Bounds */}
                <rect x="0" y="0" width="600" height="450" fill="#E8F5E9" />
                {/* Arterial Roads */}
                <path
                  d="M 50 180 Q 200 170 550 190 M 120 40 L 480 400 M 300 20 L 300 420 M 80 320 Q 320 280 540 310"
                  stroke="#C8E6C9"
                  strokeWidth="16"
                  fill="none"
                />
                <path
                  d="M 50 180 Q 200 170 550 190 M 120 40 L 480 400 M 300 20 L 300 420"
                  stroke="#FFFFFF"
                  strokeWidth="8"
                  fill="none"
                />

                {/* Major Area Labels */}
                <text x="180" y="110" fill="#2E7D32" fontSize="13" fontWeight="bold">
                  Bapu Nagar
                </text>
                <text x="360" y="270" fill="#2E7D32" fontSize="13" fontWeight="bold">
                  Malviya Nagar
                </text>
                <text x="160" y="360" fill="#2E7D32" fontSize="13" fontWeight="bold">
                  Tonk Road
                </text>
                <text x="350" y="90" fill="#2E7D32" fontSize="13" fontWeight="bold">
                  SMS Hospital Area
                </text>

                {/* Synchronized Visit Pins on SVG Canvas */}
                {visits.map((v) => {
                  if (!v.currentLocation) return null;
                  const { x, y } = projectJaipurCoordsToSvg(v.currentLocation.lat, v.currentLocation.lng);
                  const isSelected = selectedVisit?.visitId === v.visitId;
                  const pinColor = v.sos ? '#D32F2F' : v.signalLost ? '#E65100' : '#1D7373';

                  return (
                    <g
                      key={v.visitId}
                      style={{ cursor: 'pointer' }}
                      onClick={() => handleSelectVisit(v)}
                    >
                      {/* Pulse circle */}
                      <circle cx={x} cy={y} r={isSelected ? 18 : 12} fill={pinColor} opacity="0.3" />
                      <circle cx={x} cy={y} r="8" fill={pinColor} stroke="#FFFFFF" strokeWidth="2" />
                      <rect
                        x={x - 40}
                        y={y - 28}
                        width="80"
                        height="20"
                        rx="4"
                        fill={isSelected ? '#111827' : '#FFFFFF'}
                        stroke={pinColor}
                        strokeWidth="1"
                      />
                      <text
                        x={x}
                        y={y - 14}
                        fill={isSelected ? '#FFFFFF' : '#111827'}
                        fontSize="10"
                        fontWeight="bold"
                        textAnchor="middle"
                      >
                        {v.volunteerName}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}

            {/* Offline notification if tile errors happened */}
            {tileErrorCount > 3 && !forceSvgFallback && (
              <div
                style={{
                  position: 'absolute',
                  bottom: '12px',
                  left: '12px',
                  zIndex: 1000,
                  backgroundColor: 'rgba(255,255,255,0.95)',
                  padding: '8px 12px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  border: '1px solid #FFCC80',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
                }}
              >
                Tile network sluggish?{' '}
                <button
                  style={{
                    color: '#E65100',
                    fontWeight: 700,
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    textDecoration: 'underline',
                  }}
                  onClick={() => setForceSvgFallback(true)}
                >
                  Switch to Offline Vector Map
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Active Visits List */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #E0E0E0',
            borderRadius: '12px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
            display: 'flex',
            flexDirection: 'column',
            maxHeight: '615px',
          }}
        >
          {/* Filter Bar */}
          <div style={{ padding: '12px 16px', borderBottom: '1px solid #E0E0E0', backgroundColor: '#FAFAFA' }}>
            <input
              type="text"
              placeholder="Search by volunteer, senior, or area..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="table-filter-select"
              style={{ width: '100%', marginBottom: '8px', padding: '6px 10px', fontSize: '13px' }}
            />

            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {(['all', 'in_progress', 'on_the_way', 'sos', 'attention'] as const).map((tab) => (
                <button
                  key={tab}
                  className={`btn btn-sm ${filter === tab ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '11px', padding: '3px 8px' }}
                  onClick={() => setFilter(tab)}
                >
                  {tab === 'all'
                    ? `All (${visits.length})`
                    : tab === 'in_progress'
                    ? 'In Progress'
                    : tab === 'on_the_way'
                    ? 'On the Way'
                    : tab === 'sos'
                    ? `SOS (${activeSosVisits.length})`
                    : 'Needs Attention'}
                </button>
              ))}
            </div>
          </div>

          {/* Visits Cards Scroll Container */}
          <div style={{ overflowY: 'auto', padding: '12px', flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {filteredVisits.length === 0 ? (
              <div style={{ padding: '32px 16px', textAlign: 'center', color: '#888', fontSize: '13px' }}>
                No active visits match this filter.
              </div>
            ) : (
              filteredVisits.map((v) => {
                const isSelected = selectedVisit?.visitId === v.visitId;
                return (
                  <div
                    key={v.visitId}
                    onClick={() => handleSelectVisit(v)}
                    style={{
                      padding: '12px',
                      borderRadius: '8px',
                      border: isSelected
                        ? '2px solid #1D7373'
                        : v.sos
                        ? '1px solid #FFCDD2'
                        : v.signalLost
                        ? '1px solid #FFE0B2'
                        : '1px solid #E5E7EB',
                      backgroundColor: isSelected
                        ? '#F0F9F9'
                        : v.sos
                        ? '#FFF5F5'
                        : v.signalLost
                        ? '#FFF8E1'
                        : '#FFFFFF',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease-in-out',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '6px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontWeight: 700, fontSize: '14px', color: '#111827' }}>
                          {v.volunteerName}
                        </span>
                        {v.isVolunteerVerified && (
                          <span
                            title="Verified Community Volunteer"
                            style={{
                              fontSize: '11px',
                              color: '#1D7373',
                              backgroundColor: 'rgba(29, 115, 115, 0.1)',
                              padding: '1px 5px',
                              borderRadius: '4px',
                              fontWeight: 600,
                            }}
                          >
                            ✓ Verified
                          </span>
                        )}
                      </div>

                      {/* Status Badges */}
                      <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                        {v.sos && (
                          <span
                            style={{
                              backgroundColor: '#D32F2F',
                              color: '#FFFFFF',
                              padding: '2px 6px',
                              borderRadius: '4px',
                              fontSize: '11px',
                              fontWeight: 800,
                            }}
                          >
                            SOS
                          </span>
                        )}
                        {v.signalLost && (
                          <span
                            style={{
                              backgroundColor: '#FFE082',
                              color: '#E65100',
                              padding: '2px 6px',
                              borderRadius: '4px',
                              fontSize: '11px',
                              fontWeight: 700,
                            }}
                          >
                            Signal Lost
                          </span>
                        )}
                        <span
                          className={`badge-status ${v.status}`}
                          style={{ fontSize: '11px', textTransform: 'capitalize' }}
                        >
                          {v.status.replace(/_/g, ' ')}
                        </span>
                      </div>
                    </div>

                    <div style={{ fontSize: '12px', color: '#4B5563', marginBottom: '4px' }}>
                      <strong>Service:</strong> {v.service.replace(/_/g, ' ')} ·{' '}
                      <strong>Senior:</strong> {v.seniorDisplayName}
                    </div>

                    <div style={{ fontSize: '12px', color: '#6B7280', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                        <circle cx="12" cy="10" r="3" />
                      </svg>
                      {v.approximateArea}
                    </div>

                    <div
                      style={{
                        marginTop: '8px',
                        paddingTop: '6px',
                        borderTop: '1px dashed #E5E7EB',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '11px',
                        color: '#6B7280',
                      }}
                    >
                      <span>
                        {v.checkInAt
                          ? `In progress since ${new Date(v.checkInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                          : v.startedRouteAt
                          ? `En route since ${new Date(v.startedRouteAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                          : 'Active Visit'}
                      </span>
                      <span style={{ color: '#1D7373', fontWeight: 600 }}>Inspect & Actions →</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* 5. Detail Drawer for Selected Visit */}
      <Drawer
        isOpen={!!selectedVisit}
        onClose={() => setSelectedVisit(null)}
        title={selectedVisit ? `${selectedVisit.volunteerName} — Visit Details` : 'Visit Details'}
        badge={
          selectedVisit ? (
            <span
              className={`badge-status ${selectedVisit.status}`}
              style={{ textTransform: 'capitalize' }}
            >
              {selectedVisit.status.replace(/_/g, ' ')}
            </span>
          ) : undefined
        }
        unitName={isAdminTrustView ? 'All Units' : 'Jaipur Unit'}
        footer={
          selectedVisit && (
            <div style={{ display: 'flex', gap: '8px', width: '100%' }}>
              <a
                href={`tel:${selectedVisit.volunteerPhone.replace(/\s+/g, '')}`}
                className="btn btn-primary"
                style={{ flex: 1, textAlign: 'center', textDecoration: 'none' }}
              >
                Call Volunteer
              </a>
              <a
                href={`tel:${selectedVisit.seniorPhone.replace(/\s+/g, '')}`}
                className="btn btn-secondary"
                style={{ flex: 1, textAlign: 'center', textDecoration: 'none' }}
              >
                Call Senior
              </a>
              <button
                className="btn btn-secondary"
                disabled={isNudging}
                onClick={() => handleSendNudge(selectedVisit.visitId)}
                title="Sends in-app push check-in nudge to volunteer"
              >
                {isNudging ? 'Sending...' : 'Check-in Nudge'}
              </button>
              {onNavigateToVisits && (
                <button
                  className="btn btn-secondary"
                  onClick={() => {
                    setSelectedVisit(null);
                    onNavigateToVisits();
                  }}
                  title="Open visit logs table"
                >
                  Visit Logs
                </button>
              )}
            </div>
          )
        }
      >
        {selectedVisit && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* SOS / Signal Lost Callouts */}
            {selectedVisit.sos && (
              <div
                style={{
                  padding: '12px',
                  backgroundColor: '#FFEBEE',
                  border: '1px solid #FFCDD2',
                  borderRadius: '8px',
                  color: '#C62828',
                }}
              >
                <div style={{ fontWeight: 800, marginBottom: '4px' }}>🚨 Emergency Alert Active</div>
                <div style={{ fontSize: '13px' }}>
                  The volunteer triggered an SOS alarm. Please verify safety immediately using the Call button
                  below or contact emergency contacts.
                </div>
              </div>
            )}

            {selectedVisit.signalLost && (
              <div
                style={{
                  padding: '12px',
                  backgroundColor: '#FFF8E1',
                  border: '1px solid #FFE082',
                  borderRadius: '8px',
                  color: '#E65100',
                }}
              >
                <div style={{ fontWeight: 700, marginBottom: '4px' }}>⚠️ Location Signal Lost (&gt; 120s)</div>
                <div style={{ fontSize: '13px' }}>
                  No location packet received in the last 2 minutes. The volunteer device may be in a weak signal
                  zone or indoors.
                </div>
              </div>
            )}

            {/* Volunteer Profile */}
            <div className="detail-section">
              <div className="drawer-section-title">Volunteer Information</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '13px' }}>
                <div>
                  <span style={{ color: '#6B7280', display: 'block' }}>Name</span>
                  <span style={{ fontWeight: 700 }}>{selectedVisit.volunteerName}</span>
                </div>
                <div>
                  <span style={{ color: '#6B7280', display: 'block' }}>Identity Status</span>
                  <span style={{ color: '#1D7373', fontWeight: 600 }}>
                    {selectedVisit.isVolunteerVerified ? '✓ Verified Volunteer' : 'Pending Verification'}
                  </span>
                </div>
                <div>
                  <span style={{ color: '#6B7280', display: 'block' }}>Phone</span>
                  <a
                    href={`tel:${selectedVisit.volunteerPhone.replace(/\s+/g, '')}`}
                    style={{ color: '#1D7373', fontWeight: 600 }}
                  >
                    {formatMaskedPhone(selectedVisit.volunteerPhone)}
                  </a>
                </div>
                <div>
                  <span style={{ color: '#6B7280', display: 'block' }}>Unit</span>
                  <span>{selectedVisit.unitId === 'unit-delhi-1' ? 'Delhi South Unit' : 'Jaipur Unit'}</span>
                </div>
              </div>
            </div>

            {/* Senior Profile */}
            <div className="detail-section">
              <div className="drawer-section-title">Senior Beneficiary (Privacy Protected)</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '13px' }}>
                <div>
                  <span style={{ color: '#6B7280', display: 'block' }}>Senior Name</span>
                  <span style={{ fontWeight: 700 }}>{selectedVisit.seniorDisplayName}</span>
                </div>
                <div>
                  <span style={{ color: '#6B7280', display: 'block' }}>Phone</span>
                  <a
                    href={`tel:${selectedVisit.seniorPhone.replace(/\s+/g, '')}`}
                    style={{ color: '#1D7373', fontWeight: 600 }}
                  >
                    {formatMaskedPhone(selectedVisit.seniorPhone)}
                  </a>
                </div>
                <div style={{ gridColumn: 'span 2' }}>
                  <span style={{ color: '#6B7280', display: 'block' }}>Approximate Destination Area</span>
                  <span style={{ fontWeight: 600 }}>{selectedVisit.approximateArea}</span>
                  <span style={{ display: 'block', fontSize: '11px', color: '#9CA3AF', marginTop: '2px' }}>
                    Exact house/apartment address is concealed from map view for safety.
                  </span>
                </div>
              </div>
            </div>

            {/* Visit Telemetry & Status */}
            <div className="detail-section">
              <div className="drawer-section-title">Visit Telemetry</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '13px' }}>
                <div>
                  <span style={{ color: '#6B7280', display: 'block' }}>Service Type</span>
                  <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>
                    {selectedVisit.service.replace(/_/g, ' ')}
                  </span>
                </div>
                <div>
                  <span style={{ color: '#6B7280', display: 'block' }}>Visit Status</span>
                  <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>
                    {selectedVisit.status.replace(/_/g, ' ')}
                  </span>
                </div>
                {selectedVisit.checkInAt && (
                  <div>
                    <span style={{ color: '#6B7280', display: 'block' }}>Checked In At</span>
                    <span>{new Date(selectedVisit.checkInAt).toLocaleTimeString()}</span>
                  </div>
                )}
                {selectedVisit.currentLocation && (
                  <div>
                    <span style={{ color: '#6B7280', display: 'block' }}>Location Status</span>
                    <span style={{ color: selectedVisit.signalLost ? '#E65100' : '#1D7373', fontWeight: 600 }}>
                      {selectedVisit.signalLost ? 'Signal Lost (> 120s)' : 'Active (Signal OK)'}
                    </span>
                  </div>
                )}
                {selectedVisit.currentLocation && (
                  <div>
                    <span style={{ color: '#6B7280', display: 'block' }}>Location Source</span>
                    <span style={{ textTransform: 'capitalize' }}>
                      {selectedVisit.currentLocation.source} (In-memory)
                    </span>
                  </div>
                )}
              </div>

              {selectedVisit.notes && (
                <div style={{ marginTop: '10px', fontSize: '13px' }}>
                  <span style={{ color: '#6B7280', display: 'block' }}>Volunteer Note</span>
                  <span style={{ fontStyle: 'italic' }}>"{selectedVisit.notes}"</span>
                </div>
              )}
            </div>
          </div>
        )}
      </Drawer>

      {/* 6. Access Audit Log Modal */}
      <Modal
        isOpen={showLogModal}
        onClose={() => setShowLogModal(false)}
        title="Live Map Access Audit Log"
        maxWidth="680px"
      >
        <div style={{ fontSize: '13px', color: '#4B5563', marginBottom: '12px' }}>
          Per DPDP Act and TBI Trust security policy, every access to the live location map or volunteer nudge
          action is recorded in an immutable audit log.
        </div>

        <div style={{ maxHeight: '360px', overflowY: 'auto' }}>
          <table className="data-table" style={{ width: '100%', fontSize: '12px' }}>
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Administrator</th>
                <th>Action</th>
                <th>Unit</th>
              </tr>
            </thead>
            <tbody>
              {accessLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: 'center', padding: '16px' }}>
                    No audit records logged yet.
                  </td>
                </tr>
              ) : (
                accessLogs.map((log) => (
                  <tr key={log.id}>
                    <td>{new Date(log.timestamp).toLocaleTimeString()}</td>
                    <td style={{ fontWeight: 600 }}>{log.adminName}</td>
                    <td>
                      <span
                        style={{
                          backgroundColor:
                            log.action === 'send_checkin_nudge'
                              ? 'rgba(230, 81, 0, 0.1)'
                              : 'rgba(29, 115, 115, 0.1)',
                          color: log.action === 'send_checkin_nudge' ? '#E65100' : '#1D7373',
                          padding: '2px 6px',
                          borderRadius: '4px',
                          fontWeight: 600,
                        }}
                      >
                        {log.action.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td>{log.adminUnitId || 'National Trust'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Modal>
    </div>
  );
};

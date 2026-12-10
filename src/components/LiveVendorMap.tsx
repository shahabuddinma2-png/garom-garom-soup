import React, { useCallback, useEffect, useState } from 'react';
import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  MapMouseEvent,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin, Navigation } from 'lucide-react';
import { TranslationSet } from '../i18n/translations';
import { Lang, ShopConfig } from '../types';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

interface LiveVendorMapProps {
  shop: ShopConfig;
  lang: Lang;
  t: TranslationSet;
  interactiveAdmin?: boolean;
  onPickLocation?: (lat: number, lng: number) => void;
}

function getDistanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function MapCanvas({
  shop,
  lang,
  t,
  interactiveAdmin,
  onPickLocation,
}: LiveVendorMapProps) {
  const loadingStatus = useApiLoadingStatus();
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(true);
  const [cameraCenter, setCameraCenter] = useState<{ lat: number; lng: number }>({
    lat: shop.lat,
    lng: shop.lng,
  });

  useEffect(() => {
    setCameraCenter({ lat: shop.lat, lng: shop.lng });
  }, [shop.lat, shop.lng]);

  const handleMapClick = useCallback(
    (ev: MapMouseEvent) => {
      if (!interactiveAdmin || !onPickLocation || !ev.detail.latLng) return;
      onPickLocation(ev.detail.latLng.lat, ev.detail.latLng.lng);
    },
    [interactiveAdmin, onPickLocation]
  );

  const localizedLandmark =
    lang === 'bn' ? shop.landmarkBn : lang === 'ur' ? shop.landmarkUr : shop.landmark;

  if (
    loadingStatus === APILoadingStatus.FAILED ||
    loadingStatus === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div className="h-full w-full bg-[#F3F1EC] flex flex-col items-center justify-center p-6 text-center gap-3">
        <MapPin className="w-6 h-6 text-amber-700" />
        <p className="text-sm font-medium text-zinc-900">{localizedLandmark}</p>
        <p className="text-xs font-mono-nums text-zinc-500">
          {shop.lat.toFixed(5)}, {shop.lng.toFixed(5)}
        </p>
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${shop.lat},${shop.lng}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 transition-colors"
        >
          <span>{t.openInGoogleMaps}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    );
  }

  return (
    <GoogleMap
      mapId="DEMO_MAP_ID"
      center={cameraCenter}
      defaultZoom={15}
      onCameraChanged={(ev) => setCameraCenter(ev.detail.center)}
      onClick={handleMapClick}
      gestureHandling="greedy"
      disableDefaultUI={false}
      streetViewControl={false}
      mapTypeControl={false}
      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      style={{ width: '100%', height: '100%' }}
    >
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: shop.lat, lng: shop.lng }}
        onClick={() => setInfoOpen((prev) => !prev)}
        title={t.brandName}
      >
        <div className="flex flex-col items-center -translate-y-1 cursor-pointer">
          <div className="px-2.5 py-1.5 rounded-lg bg-zinc-900 text-white border border-amber-500/70 shadow-md flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
            <span className="text-xs font-semibold tracking-tight">{t.brandName}</span>
          </div>
          <div className="w-2.5 h-2.5 bg-zinc-900 rotate-45 -mt-1.5 border-r border-b border-amber-500/70" />
        </div>
      </AdvancedMarker>

      {infoOpen && marker && !interactiveAdmin && (
        <InfoWindow anchor={marker} onCloseClick={() => setInfoOpen(false)} maxWidth={240}>
          <div className="p-1 text-zinc-900 space-y-1" dir={lang === 'ur' ? 'rtl' : 'ltr'}>
            <p className="text-xs font-semibold">{t.brandName}</p>
            <p className="text-xs text-zinc-600 leading-snug">{localizedLandmark}</p>
            <p className="text-[11px] font-medium text-amber-800">
              {shop.isOpen ? t.stallOpen : t.stallClosed}
            </p>
          </div>
        </InfoWindow>
      )}
    </GoogleMap>
  );
}

export const LiveVendorMap: React.FC<LiveVendorMapProps> = ({
  shop,
  lang,
  t,
  interactiveAdmin = false,
  onPickLocation,
}) => {
  const [distanceMeters, setDistanceMeters] = useState<number | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const localizedLandmark =
    lang === 'bn' ? shop.landmarkBn : lang === 'ur' ? shop.landmarkUr : shop.landmark;

  const handleCheckDistance = () => {
    if (!navigator.geolocation) {
      setGeoError(t.locationDenied);
      return;
    }
    setGeoLoading(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const dist = getDistanceMeters(
          pos.coords.latitude,
          pos.coords.longitude,
          shop.lat,
          shop.lng
        );
        setDistanceMeters(dist);
        setGeoLoading(false);
      },
      () => {
        setGeoError(t.locationDenied);
        setGeoLoading(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const formattedDistance =
    distanceMeters === null
      ? null
      : distanceMeters >= 1000
      ? `${(distanceMeters / 1000).toFixed(1)} km`
      : `${Math.round(distanceMeters)} m`;

  const estimatedWalkMin =
    distanceMeters === null ? null : Math.max(1, Math.round(distanceMeters / 75));

  const mapNode = MAPS_API_KEY ? (
    <APIProvider
      apiKey={MAPS_API_KEY}
      libraries={['marker']}
      language={lang === 'bn' ? 'bn' : lang === 'ur' ? 'ur' : 'en'}
      region="PK"
    >
      <MapCanvas
        shop={shop}
        lang={lang}
        t={t}
        interactiveAdmin={interactiveAdmin}
        onPickLocation={onPickLocation}
      />
    </APIProvider>
  ) : (
    <div className="h-full w-full bg-[#F3F1EC] flex flex-col items-center justify-center p-6 text-center gap-3">
      <MapPin className="w-6 h-6 text-amber-700" />
      <p className="text-sm font-medium text-zinc-900">{localizedLandmark}</p>
      <p className="text-xs font-mono-nums text-zinc-500">
        {shop.lat.toFixed(5)}, {shop.lng.toFixed(5)}
      </p>
    </div>
  );

  if (interactiveAdmin) {
    return (
      <div className="h-[340px] w-full rounded-xl overflow-hidden border border-stone-200 bg-[#F3F1EC]">
        {mapNode}
      </div>
    );
  }

  return (
    <section id="live-map" className="py-16 border-t border-stone-200/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div className="space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
              {t.mapSectionTitle}
            </h2>
            <p className="text-sm sm:text-base text-zinc-600 max-w-xl">
              {t.mapSectionSubtitle}
            </p>
          </div>
          <div className="text-xs text-zinc-500 flex items-center gap-2">
            <span>{shop.city}</span>
            <span aria-hidden="true">·</span>
            <span>{shop.isOpen ? t.stallOpen : t.stallClosed}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 h-[380px] lg:h-[440px] rounded-xl overflow-hidden border border-stone-200 bg-[#F3F1EC]">
            {mapNode}
          </div>

          <div className="lg:col-span-4 bg-white border border-stone-200 rounded-xl p-6 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <div>
                <p className="text-xs text-zinc-500 mb-1">{t.currentSpotLabel}</p>
                <p className="text-lg font-semibold text-zinc-900 leading-snug">
                  {localizedLandmark}
                </p>
              </div>

              <div className="pt-4 border-t border-stone-100">
                <p className="text-xs text-zinc-500 mb-1">{t.coordinatesLabel}</p>
                <p className="text-sm font-mono-nums text-zinc-800" dir="ltr">
                  {shop.lat.toFixed(5)}, {shop.lng.toFixed(5)}
                </p>
              </div>

              {formattedDistance && (
                <div className="pt-4 border-t border-stone-100 space-y-1">
                  <p className="text-sm font-semibold text-amber-800 tabular-nums">
                    {formattedDistance} {t.awayFromYou}
                  </p>
                  <p className="text-xs text-zinc-600 tabular-nums">
                    {t.walkEstimate} {estimatedWalkMin} min
                  </p>
                </div>
              )}

              {geoError && (
                <p className="text-xs text-red-700 pt-2">{geoError}</p>
              )}
            </div>

            <div className="space-y-3 pt-4 border-t border-stone-100">
              <button
                type="button"
                onClick={handleCheckDistance}
                disabled={geoLoading}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-[#F3F1EC] text-zinc-900 rounded-lg hover:bg-stone-200/70 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Navigation className="w-4 h-4 text-amber-700 shrink-0" />
                <span>{geoLoading ? t.checkingLocation : t.checkMyDistance}</span>
              </button>

              <a
                href={`https://www.google.com/maps/search/?api=1&query=${shop.lat},${shop.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-zinc-900 text-white rounded-lg hover:bg-zinc-800 transition-colors whitespace-nowrap"
              >
                <span>{t.openInGoogleMaps}</span>
                <ExternalLink className="w-4 h-4 shrink-0" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

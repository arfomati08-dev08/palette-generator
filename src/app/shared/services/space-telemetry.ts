import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, catchError, of } from 'rxjs';

export interface Asteroid {
  id: string;
  name: string;
  diameterMinM: number;
  diameterMaxM: number;
  velocityKmh: number;
  missDistanceKm: number;
  isHazardous: boolean;
  closeApproachTime: string;
}

export interface SpaceLaunch {
  id: string;
  name: string;
  provider: string;
  rocket: string;
  netDate: string; // Fecha ISO exacta (UTC)
  status: string;
  padLocation: string;
  image: string;
}

export interface IssTelemetry {
  latitude: number;
  longitude: number;
  altitudeKm: number;
  velocityKmh: number;
  visibility: string;
  timestamp: number;
}

@Injectable({
  providedIn: 'root'
})
export class SpaceTelemetryService {
  private nasaApiKey = 'DEMO_KEY'; // Puedes cambiarla luego por una gratis en api.nasa.gov

  constructor(private http: HttpClient) {}

  // 1. ASTEROIDES CERCANOS A LA TIERRA HOY (NASA NeoWs)
  getTodayAsteroids(): Observable<Asteroid[]> {
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD en UTC
    const url = `https://api.nasa.gov/neo/rest/v1/feed?start_date=${today}&end_date=${today}&api_key=${this.nasaApiKey}`;

    return this.http.get<any>(url).pipe(
      map(res => {
        const list = res?.near_earth_objects?.[today] || [];
        return list.map((neo: any) => {
          const approach = neo.close_approach_data?.[0] || {};
          return {
            id: neo.id,
            name: neo.name.replace(/[()]/g, ''),
            diameterMinM: Math.round(neo.estimated_diameter?.meters?.estimated_diameter_min || 0),
            diameterMaxM: Math.round(neo.estimated_diameter?.meters?.estimated_diameter_max || 0),
            velocityKmh: Math.round(parseFloat(approach.relative_velocity?.kilometers_per_hour || '0')),
            missDistanceKm: Math.round(parseFloat(approach.miss_distance?.kilometers || '0')),
            isHazardous: !!neo.is_potentially_hazardous_asteroid,
            closeApproachTime: approach.close_approach_date_full || today
          };
        }).sort((a: Asteroid, b: Asteroid) => a.missDistanceKm - b.missDistanceKm);
      }),
      catchError(err => {
        console.error('Error NASA NeoWs:', err);
        return of([]);
      })
    );
  }

  // 2. PRÓXIMOS LANZAMIENTOS ORBITALES (SpaceX, NASA, Rocket Lab, etc.)
  getUpcomingLaunches(): Observable<SpaceLaunch[]> {
    const url = 'https://ll.thespacedevs.com/2.2.0/launch/upcoming/?limit=6&mode=normal';

    return this.http.get<any>(url).pipe(
      map(res => (res.results || []).map((launch: any) => ({
        id: launch.id,
        name: launch.name,
        provider: launch.launch_service_provider?.name || 'Agencia Espacial',
        rocket: launch.rocket?.configuration?.full_name || 'Cohete Orbital',
        netDate: launch.net,
        status: launch.status?.abbrev || 'TBD',
        padLocation: launch.pad?.location?.name || 'Plataforma desconocida',
        image: launch.image || ''
      }))),
      catchError(err => {
        console.error('Error Launch Library:', err);
        return of([]);
      })
    );
  }

  // 3. TELEMETRÍA EN VIVO DE LA ESTACIÓN ESPACIAL INTERNACIONAL (ISS)
  getIssPosition(): Observable<IssTelemetry | null> {
    const url = 'https://api.wheretheiss.at/v1/satellites/25544';

    return this.http.get<any>(url).pipe(
      map(data => ({
        latitude: Number(data.latitude.toFixed(4)),
        longitude: Number(data.longitude.toFixed(4)),
        altitudeKm: Number(data.altitude.toFixed(2)),
        velocityKmh: Math.round(data.velocity),
        visibility: data.visibility === 'daylight' ? 'LUZ SOLAR' : 'ECLIPSE / NOCHE',
        timestamp: data.timestamp
      })),
      catchError(err => {
        console.error('Error ISS API:', err);
        return of(null);
      })
    );
  }
}

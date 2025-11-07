import React, { useEffect, useRef, useState } from 'react';
import { View, Image } from 'react-native';
import MapView, { Marker, AnimatedRegion, Polyline } from 'react-native-maps';
import firestore from '@react-native-firebase/firestore';
import appColors from '../../theme/appColors';
import darkMapStyle from './darkMap';
import { useValues } from '../../utils/context';
import { useSelector } from 'react-redux';

export function Map({ Destinationlocation, driverId, rideDetails }) {
  const [driverLocation, setDriverLocation] = useState(null);
  const [routeCoordinates, setRouteCoordinates] = useState([]);
  const [rotation, setRotation] = useState(0);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const lastPosition = useRef(null);
  const lastStoredPosition = useRef(null);
  const { isDark, Google_Map_Key } = useValues();
  const { selfDriver } = useSelector((state: any) => state.account)




  const animatedCoordinate = useRef(
    new AnimatedRegion({
      latitude: 0,
      longitude: 0,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    })
  ).current;

  const parseCoordinate = (coordinate) => ({
    latitude: parseFloat(coordinate.lat),
    longitude: parseFloat(coordinate.lng),
  });


  const storeRidePathIfNeeded = async (newLocation) => {
    if (rideDetails?.service_category?.service_category_type?.toLowerCase() !== 'package') return;

    const shouldStore =
      !lastStoredPosition.current ||
      getDistance(lastStoredPosition.current, newLocation) >= 250;

    if (shouldStore) {
      try {
        await firestore()
          .collection('rides')
          .doc(rideDetails?.id.toString())
          .update({
            ride_path: firestore.FieldValue.arrayUnion({
              latitude: newLocation.latitude.toString(),
              longitude: newLocation.longitude.toString(),
            }),
          });

        lastStoredPosition.current = newLocation;
      } catch (err) {
      }
    }
  };


  useEffect(() => {
    if (!driverId) return;
    const unsubscribe = firestore()
      .collection('driverTrack')
      .doc(driverId.toString())
      .onSnapshot((doc) => {
        if (doc.exists) {
          const { lat, lng } = doc.data();
          const newLocation = { latitude: parseFloat(lat), longitude: parseFloat(lng) };
          storeRidePathIfNeeded(newLocation);

          if (lastPosition.current) {
            const distance = getDistance(lastPosition.current, newLocation);

            if (distance < 3) return;

            const angle = getBearing(lastPosition.current, newLocation);
            if (!isNaN(angle)) {
              setRotation(angle);
            }
          }

          lastPosition.current = newLocation;
          setDriverLocation(newLocation);

          animatedCoordinate.timing({
            latitude: newLocation.latitude,
            longitude: newLocation.longitude,
            duration: 1000,
            useNativeDriver: false,
          }).start();
          if (mapRef.current) {
            mapRef.current.animateCamera({
              center: {
                latitude: newLocation.latitude,
                longitude: newLocation.longitude,
              },
              pitch: 0,
              heading: 0,
              zoom: 16,
            }, { duration: 1000 });
          }
        }
      });

    return () => unsubscribe();
  }, [driverId]);







  const lastRouteUpdate = useRef(Date.now());

  useEffect(() => {
    if (!driverLocation || !Destinationlocation) return;

    const now = Date.now();
    if (now - lastRouteUpdate.current < 10000) return;
    lastRouteUpdate.current = now;

    const origin = driverLocation;
    const destination = parseCoordinate(Destinationlocation);
    const directionsUrl = `https://maps.googleapis.com/maps/api/directions/json?origin=${origin.latitude},${origin.longitude}&destination=${destination.latitude},${destination.longitude}&key=${Google_Map_Key}`;

    fetch(directionsUrl)
      .then(res => res.json())
      .then(json => {
        if (json.routes.length) {
          const points = decodePolyline(json.routes[0].overview_polyline.points);
          setRouteCoordinates(points);
        }
      });
  }, [driverLocation]);



  const decodePolyline = (t) => {
    let points = [];
    let index = 0, lat = 0, lng = 0;

    while (index < t.length) {
      let b, shift = 0, result = 0;
      do {
        b = t.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const dlat = (result & 1) ? ~(result >> 1) : (result >> 1);
      lat += dlat;

      shift = 0;
      result = 0;
      do {
        b = t.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      const dlng = (result & 1) ? ~(result >> 1) : (result >> 1);
      lng += dlng;

      points.push({
        latitude: lat / 1e5,
        longitude: lng / 1e5,
      });
    }
    return points;
  };

  const getBearing = (start, end) => {
    const toRad = deg => deg * Math.PI / 180;
    const toDeg = rad => rad * 180 / Math.PI;

    const lat1 = toRad(start.latitude);
    const lon1 = toRad(start.longitude);
    const lat2 = toRad(end.latitude);
    const lon2 = toRad(end.longitude);

    const dLon = lon2 - lon1;
    const y = Math.sin(dLon) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) -
      Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);
    return (toDeg(Math.atan2(y, x)) + 360) % 360;
  };

  const getDistance = (from, to) => {
    const R = 6371000;
    const dLat = (to.latitude - from.latitude) * Math.PI / 180;
    const dLon = (to.longitude - from.longitude) * Math.PI / 180;
    const lat1 = from.latitude * Math.PI / 180;
    const lat2 = to.latitude * Math.PI / 180;

    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const initialRegion = {
    latitude: driverLocation?.latitude || 37.78825,
    longitude: driverLocation?.longitude || -122.4324,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  };

  return (
    <View style={{ flex: 1 }}>
      <MapView
        ref={mapRef}
        style={{ flex: 1 }}
        customMapStyle={isDark ? darkMapStyle : []}
        initialRegion={initialRegion}
        showsUserLocation={false}
        followsUserLocation={false}
        loadingEnabled
      >
        {routeCoordinates.length > 2 && (
          <Polyline
            coordinates={routeCoordinates}
            strokeWidth={4}
            strokeColor={appColors.primary}
          />
        )}

        {driverLocation && (
          <Marker.Animated
            ref={markerRef}
            coordinate={animatedCoordinate}
            anchor={{ x: 0.5, y: 0.5 }}
            flat={true}
            rotation={rotation}
          >
            <Image
              source={{ uri: selfDriver?.vehicle_info?.vehicle_type_map_icon_url }}
              style={{ width: 40, height: 40 }}
              resizeMode="contain"
            />
          </Marker.Animated>
        )}

        {Destinationlocation && (
          <Marker
            coordinate={parseCoordinate(Destinationlocation)}
            title="Pickup"
            description="Pickup Location"
          />
        )}
      </MapView>
    </View>
  );
}

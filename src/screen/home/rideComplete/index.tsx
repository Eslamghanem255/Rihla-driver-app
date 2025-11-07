import { View, Image, Text, Platform, PermissionsAndroid, TouchableWithoutFeedback } from 'react-native'
import React, { useState, useEffect, useRef } from 'react'
import { useNavigation, useTheme, useRoute } from '@react-navigation/native'
import { useDispatch, useSelector } from 'react-redux'
import MapView, { Marker, Polyline } from 'react-native-maps'
import GetLocation from 'react-native-get-location'
import { rideDataGets, rideDataPut, selfDriverData } from '../../../api/store/action'
import styles from './styles'
import commanStyles from '../../../style/commanStyles'
import { BackButton, Button, notificationHelper } from '../../../commonComponents'
import appColors from '../../../theme/appColors'
import { DriverProfile } from '../../../commonComponents'
import { Map } from '../../mapView'
import Images from '../../../utils/images/images'
import { useValues } from '../../../utils/context'
import Geolocation from 'react-native-geolocation-service'
import firestore from '@react-native-firebase/firestore'
import { CommonModal } from '../../../commonComponents/commonModal'
import OTPTextView from 'react-native-otp-textinput'
import { fontSizes, windowHeight, windowWidth } from '../../../theme/appConstant'
import appFonts from '../../../theme/appFonts'


export function RideComplete() {
  const { viewRtlStyle } = useValues()
  const navigation = useNavigation()
  const { colors } = useTheme()
  const route = useRoute()
  const dispatch = useDispatch()
  const { rideData } = route.params
  const [elapsedTime, setElapsedTime] = useState('00:00:00')
  const [location, setLocation] = useState(null)
  const [heading, setHeading] = useState(0)
  const [routeCoordinates, setRouteCoordinates] = useState([])
  const [totalDistance, setTotalDistance] = useState(0)
  const markerRef = useRef(null)
  const intervalRef = useRef(null)
  const previousLocation = useRef(null)
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0)
  const [isRunning, setIsRunning] = useState<boolean>(true)
  const [endTime, setEndTime] = useState<string | null>(null)
  const [locations, setLocations] = useState(null)
  const { translateData } = useSelector(state => state.setting)
  const [completeLoading, setCompleteLoading] = useState(false);
  const [parcelOtp, setParcelOtp] = useState(false);
  const [otp, setOtp] = useState('');
  const [correctOtp, setCorrectOtp] = useState('');


  const requestLocationPermission = async () => {
    if (Platform.OS === 'android') {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      )
      return granted === PermissionsAndroid.RESULTS.GRANTED
    }
    return true
  }

  useEffect(() => {
    const startLocationTracking = async () => {
      const hasPermission = await requestLocationPermission()
      if (!hasPermission) {
        return
      }

      const watchId = Geolocation.watchPosition(
        position => {
          const { latitude, longitude } = position.coords
          setLocations({ latitude, longitude })
        },
        error => { },
        {
          enableHighAccuracy: true,
          distanceFilter: 100,
          interval: 5000,
        },
      )

      return () => Geolocation.clearWatch(watchId)
    }

    startLocationTracking()

    return () => {
      Geolocation.stopObserving()
    }
      ;[]
  })

  const getCurrentTime = () => {
    const date = new Date()
    return date.toTimeString().slice(0, 8)
  }

  useEffect(() => {
    if (isRunning && rideData?.start_time) {
      const timerInterval = setInterval(() => {
        const now = new Date()
        const [hours, minutes, seconds] = rideData?.start_time
          .split(':')
          ?.map(Number)
        const startTime = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate(),
          hours,
          minutes,
          seconds,
        )

        if (!isNaN(startTime.getTime())) {
          const secondsGap = Math.floor(
            (now.getTime() - startTime.getTime()) / 1000,
          )
          setElapsedSeconds(secondsGap)

          const hrs = Math.floor(secondsGap / 3600)
            .toString()
            .padStart(2, '0')
          const mins = Math.floor((secondsGap % 3600) / 60)
            .toString()
            .padStart(2, '0')
          const secs = (secondsGap % 60).toString().padStart(2, '0')

          setElapsedTime(`${hrs}:${mins}:${secs}`)
        } else {
        }
      }, 1000)
      return () => clearInterval(timerInterval)
    }
  }, [isRunning, rideData?.start_time])

  useEffect(() => {
    const startLocationTracking = () => {
      intervalRef.current = setInterval(() => {
        GetLocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 15000,
        })
          .then(loc => {
            const newLocation = {
              latitude: loc.latitude,
              longitude: loc.longitude,
            }
            if (previousLocation.current) {
              const distance = calculateDistance(
                previousLocation.current.latitude,
                previousLocation.current.longitude,
                newLocation.latitude,
                newLocation.longitude,
              )
              setTotalDistance(prev => prev + distance)
              const newHeading = calculateBearing(
                previousLocation.current.latitude,
                previousLocation.current.longitude,
                newLocation.latitude,
                newLocation.longitude,
              )
              setHeading(newHeading)
            }
            animateMarker(newLocation)
            setLocation(newLocation)
            setRouteCoordinates(prev => [...prev, newLocation])
            previousLocation.current = newLocation
          })
          .catch(error => { })
      }, 1000)
    }
    startLocationTracking()
    return () => clearInterval(intervalRef.current)
  }, [])

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371
    const dLat = (lat2 - lat1) * (Math.PI / 180)
    const dLon = (lon2 - lon1) * (Math.PI / 180)
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }

  const calculateBearing = (startLat, startLng, endLat, endLng) => {
    const toRadians = degree => degree * (Math.PI / 180)
    const toDegrees = radian => radian * (180 / Math.PI)
    const lat1 = toRadians(startLat)
    const lat2 = toRadians(endLat)
    const dLng = toRadians(endLng - startLng)
    const y = Math.sin(dLng) * Math.cos(lat2)
    const x =
      Math.cos(lat1) * Math.sin(lat2) -
      Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng)
    return (toDegrees(Math.atan2(y, x)) + 360) % 360
  }

  const animateMarker = newLocation => {
    if (markerRef.current) {
      markerRef.current.animateMarkerToCoordinate(newLocation, 500)
    }
  }

  const gotoComplete = async () => {
    if (rideData?.service?.service_type === 'parcel') {
      setParcelOtp(true);
      try {
        const rideDoc = await firestore()
          .collection('rides')
          .doc(rideData.id.toString())
          .get();

        if (rideDoc.exists) {
          const data = rideDoc.data();
          const deliveredOtp = data?.parcel_delivered_otp;
          if (deliveredOtp) {
            setCorrectOtp(deliveredOtp);
          } else {
            console.warn('parcel_delivered_otp not found in ride data');
          }
        } else {
          console.warn('Ride document does not exist');
        }
      } catch (error) {
        console.error('Error fetching ride OTP:', error);
      }

    } else {
      handleConfirm();
    }
  };

  const closelanModel = () => {
    setParcelOtp(false);
    setOtp('');
  }

  const handleConfirm = () => {
    setCompleteLoading(true);
    const end = getCurrentTime();
    setEndTime(end);
    if (end) {
      dispatch(
        rideDataPut({
          data: {
            status: 'completed',
            end_time: end,
            distance: totalDistance.toFixed(2),
            distance_unit: 'km',
          },
          ride_id: rideData?.id,
        }),
      ).then(async (res: any) => {

        if (rideData?.id) {
          try {
            await firestore()
              .collection('rides')
              .doc(rideData?.id.toString())
              .update({
                'ride_status.slug': res?.payload?.ride_status?.slug,
                'ride_status.name': res?.payload?.ride_status?.name,
              });

            setCompleteLoading(false); // Stop loading
            dispatch(selfDriverData());
            dispatch(rideDataGets());
            navigation.navigate('RideDetails', { ride_Id: rideData?.id });


          } catch (error) {
            console.error('❌ Error updating ride status:', error);
            setCompleteLoading(false);
          }
        } else {
          setCompleteLoading(false);
        }
      }).catch((error) => {
        console.error('❌ rideDataPut error:', error);
        setCompleteLoading(false);
      });
    } else {
      setCompleteLoading(false);
    }
  }

  const otpVerify = () => {
    if (otp == correctOtp) {
      setParcelOtp(false);
      handleConfirm();
    } else {
      setParcelOtp(false);
      notificationHelper('', 'Please enter the correct OTP', 'error');
    }
  }


  return (
    <View style={commanStyles.main}>
      {rideData?.service_category?.service_category_type !== 'rental' ? (
        <View style={styles.mapSection}>
          <Map Destinationlocation={rideData?.location_coordinates[1]} driverId={rideData?.driver?.id} rideDetails={rideData} />
        </View>
      ) : (
        <MapView
          style={styles.map}
          initialRegion={{
            latitude: rideData?.driver?.location[0]?.lat,
            longitude: rideData?.driver?.location[0]?.lng,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }}
          showsUserLocation={false}
        >
          <Polyline
            coordinates={routeCoordinates}
            strokeColor="green"
            strokeWidth={5}
          />
          <Marker.Animated
            ref={markerRef}
            coordinate={{
              latitude: rideData?.driver?.location[0]?.lat,
              longitude: rideData?.driver?.location[0]?.lng,
            }}
            rotation={heading}
          >
            <Image source={Images.texiImage} style={styles.vehicle_map_icon} />
          </Marker.Animated>
        </MapView>
      )}

      <View style={styles.extraSection}></View>
      <View style={styles.backButton}>
        <BackButton />
      </View>
      {rideData?.service_category?.service_category_type === 'rental' ? (
        <View
          style={[
            styles.rideDataMainView,
            {
              flexDirection: viewRtlStyle,
            },
          ]}
        >
          <View
            style={[
              styles.rideDataView,
              {
                backgroundColor:
                  elapsedTime > `${rideData?.hourly_package?.hour}:00:00`
                    ? appColors.alertRed
                    : appColors.primary,

                flexDirection: viewRtlStyle,
              },
            ]}
          >
            <View style={styles.hourly_package_view}>
              <Text style={{ color: appColors.categoryTitle }}>
                {translateData.used}
              </Text>
              <Text style={{ color: appColors.white }}>{elapsedTime}</Text>
            </View>
            <View style={styles.totalView} />
            <View style={styles.hourly_package_view}>
              <Text style={{ color: appColors.categoryTitle }}>
                {translateData.total}
              </Text>
              <Text style={{ color: appColors.white }}>
                {rideData?.hourly_package?.hour}:00:00
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.usedTextView,
              {
                backgroundColor:
                  1 / 1000 > rideData?.hourly_package?.distance
                    ? appColors.alertRed
                    : appColors.primary,
                flexDirection: viewRtlStyle,
              },
            ]}
          >
            <View style={styles.hourly_package_view}>
              <Text style={{ color: appColors.categoryTitle }}>
                {translateData.used}
              </Text>
              <Text style={{ color: appColors.white }}>
                {totalDistance.toFixed(2)}KM
              </Text>
            </View>
            <View style={styles.hourly_package_main_view} />
            <View style={styles.hourly_package_view}>
              <Text style={{ color: appColors.categoryTitle }}>
                {translateData.total}
              </Text>
              <Text style={{ color: appColors.white }}>
                {rideData?.hourly_package?.distance}
                {rideData?.hourly_package?.distance_type}
              </Text>
            </View>
          </View>
        </View>
      ) : null}
      <View style={styles.greenSection}>
        <View
          style={[
            styles.additionalSection,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <DriverProfile
            userDetails={rideData?.rider}
            borderRadius={25}
            showInfoIcon={true}
            iconColor={appColors.primary}
            backgroundColor={appColors.white}
            rideDetails={rideData}
          />
        </View>
        <Button
          onPress={gotoComplete}
          title={translateData.completeRides}
          backgroundColor={appColors.primary}
          color={appColors.white}
          loading={completeLoading}
        />
      </View>
      <CommonModal
        isVisible={parcelOtp}
        closeModal={closelanModel}
        onPress={closelanModel}
        value={
          <TouchableWithoutFeedback onPress={closelanModel}>
            <TouchableWithoutFeedback>
              <View>
                <Text style={{ color: appColors.primaryFont, fontFamily: appFonts.medium, marginBottom: windowHeight(2), fontSize: fontSizes.FONT4 }}>Enter OTP Hear</Text>
                <OTPTextView
                  handleTextChange={(text) => setOtp(text)}
                  inputCount={4}
                  keyboardType="numeric"
                  tintColor="#007AFF"
                  offTintColor="#CCCCCC"
                  textInputStyle={{
                    width: 40,
                    height: 45,
                    borderWidth: 1,
                    borderRadius: 8,
                    borderColor: '#ccc',
                  }}
                />
                <View style={{ marginTop: windowHeight(4) }}>
                  <Button title='Verify OTP' backgroundColor={appColors.primary} color={appColors.white} margin={windowWidth(-0)} onPress={otpVerify} />
                </View>
              </View>
            </TouchableWithoutFeedback>
          </TouchableWithoutFeedback>
        }
      />
    </View>
  )
}

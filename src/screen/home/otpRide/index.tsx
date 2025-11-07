import { View, Text, Modal, TouchableOpacity, Image, Platform, PermissionsAndroid, Keyboard } from 'react-native'
import React, { useState, useEffect, useRef } from 'react'
import appColors from '../../../theme/appColors'
import { useNavigation, useTheme, useRoute } from '@react-navigation/native'
import styles from './styles'
import { BackButton, Button, DriverProfile, notificationHelper } from '../../../commonComponents'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { RootStackParamList } from '../../../navigation/main/types'
import { useValues } from '../../../utils/context'
import Icons from '../../../utils/icons/icons'
import images from '../../../utils/images/images'
import OTPTextView from 'react-native-otp-textinput'
import { useDispatch, useSelector } from 'react-redux'
import { rideDataGets, rideStartData } from '../../../api/store/action/index'
import { RidePostInterface } from '../../../api/interface/rideInterface'
import GetLocation from 'react-native-get-location'
import firestore from '@react-native-firebase/firestore'
import { ArrivedMap } from '../../../commonComponents/maps/arrivedMap'

type navigation = NativeStackNavigationProp<RootStackParamList>

export function OtpRide() {
  const navigation = useNavigation<navigation>()
  const { colors } = useTheme()
  const { viewRtlStyle, isDark } = useValues()
  const [modalVisible, setModalVisible] = useState(false)
  const route = useRoute()
  const { rideData, ride_Id } = route.params
  const [enteredOtp, setEnteredOtp] = useState('')
  const dispatch = useDispatch()
  const [startTime, setStartTime] = useState<Date | null>(null)
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0)
  const [isRunning, setIsRunning] = useState<boolean>(false)
  const [otpHide, setOTPhide] = useState(false)
  const markerRef = useRef(null)
  const previousLocation = useRef(null)
  const { selfDriver } = useSelector((state: any) => state.account);
  const Driver_Id = selfDriver?.id;
  const [driverTrack, setDriverTrack] = useState();
  const updatedLocation = rideData?.location_coordinates.map(coord => ({
    latitude: parseFloat(coord.lat),
    longitude: parseFloat(coord.lng),
  }))
  const [destination] = useState(updatedLocation[0])
  const { translateData } = useSelector(state => state.setting)
  const [verifyLoader, setVerifyLoader] = useState(false)

  let otpInput = useRef(null);
  const clearText = () => {
    otpInput.current.clear();
  }

  useEffect(() => {
    if (!ride_Id) return;

    const unsubscribe = firestore()
      .collection('rides')
      .doc(ride_Id.toString())
      .onSnapshot(docSnap => {
        if (docSnap.exists) {
          const data = docSnap.data();

          if (data?.ride_status?.slug === 'cancelled') {
            navigation.navigate('TabNav');
            notificationHelper("", 'Ride Cancelled', "error")
          }
        }
      });

    return () => unsubscribe(); // clean up on unmount
  }, [ride_Id]);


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

    const bearing = toDegrees(Math.atan2(y, x))
    return (bearing + 360) % 360
  }

  const requestLocationPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message: 'This app needs access to your location',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          },
        )
        if (granted === PermissionsAndroid.RESULTS.GRANTED) {
          startTrackingLocation()
        } else {
        }
      } catch (err) {
        console.warn(err)
      }
    } else {
      startTrackingLocation()
    }
  }

  const startTrackingLocation = () => {
    getCurrentLocation()
    const locationInterval = setInterval(() => {
      getCurrentLocation()
    }, 1000)
    return () => clearInterval(locationInterval)
  }

  const getCurrentLocation = () => {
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
          const newHeading = calculateBearing(
            previousLocation.current.latitude,
            previousLocation.current.longitude,
            newLocation.latitude,
            newLocation.longitude,
          )
        }
        animateMarker(newLocation)
        previousLocation.current = newLocation
      })
      .catch(error => {
        const { code, message } = error
        console.warn(code, message)
      })
  }

  const animateMarker = newLocation => {
    if (markerRef.current) {
      markerRef.current.animateMarkerToCoordinate(newLocation, 500)
    }
  }

  useEffect(() => {
    requestLocationPermission()
    return () => clearInterval(startTrackingLocation)
  }, [])

  const openOtp = () => {
    setOTPhide(true)
  }

  const gotocomplete = () => {
    setModalVisible(false)
    navigation.navigate('RideComplete', { rideData })
    dispatch(rideDataGets())

  }

  const handleChange = (otp: string) => {
    setEnteredOtp(otp)
    if (otp.length == 4) {
      Keyboard.dismiss();
      verifyOTP();
    }
  }

  useEffect(() => {
    if (isRunning && startTime) {
      const timerInterval = setInterval(() => {
        const now = new Date()
        const secondsGap = Math.floor(
          (now.getTime() - startTime.getTime()) / 1000,
        )
        setElapsedSeconds(secondsGap)
      }, 1000)

      return () => clearInterval(timerInterval)
    }
  }, [isRunning, startTime])

  const formatTime = (date: Date) => {
    return date.toTimeString().slice(0, 8)
  }

  const startTimer = () => {
    const now = new Date()

    setStartTime(now)
    setElapsedSeconds(0)
    setIsRunning(true)
    return now
  }

  useEffect(() => {
    if (!Driver_Id) return;

    const unsubscribe = firestore()
      .collection('driverTrack')
      .doc(Driver_Id.toString())
      .onSnapshot((doc) => {
        if (doc.exists) {
          const data = doc.data();
          setDriverTrack(data);
        } else {
        }
      });

    return () => unsubscribe();
  }, [Driver_Id]);

  const verifyOTP = () => {
    setVerifyLoader(true);
    const now = startTimer();
    if (startTime) {
      let payload: RidePostInterface = {
        ride_id: ride_Id,
        otp: enteredOtp,
        start_time: formatTime(now),
      };
      dispatch(rideStartData(payload))
        .unwrap()
        .then(async (res: any) => {

          if (res.id) {
            try {
              await firestore()
                .collection('rides')
                .doc(ride_Id.toString())
                .update({
                  'ride_status.slug': res?.ride_status?.slug,
                  'ride_status.name': res?.ride_status?.name,
                  ride_path: firestore.FieldValue.arrayUnion({
                    latitude: driverTrack?.lat,
                    longitude: driverTrack?.lng,
                  }),
                });
              setModalVisible(true);
              setVerifyLoader(false);
            } catch (error) {
              console.error('Firestore update error:', error);
              setVerifyLoader(false);
            }
          } else {
            setVerifyLoader(false);
            notificationHelper('', "Entered OTP is incorrect", 'error')
            setEnteredOtp('')
            clearText();

          }
        })
        .catch(error => {
          console.error('Ride start failed:', error);
          setVerifyLoader(false);
        });
    } else {
      setVerifyLoader(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.mapSection}>
        <ArrivedMap Pickuplocation={rideData?.location_coordinates[0]} driverId={Driver_Id} />
      </View>
      <View style={styles.extraSection}></View>
      <View style={styles.backButton}>
        <BackButton />
      </View>
      <View style={styles.greenSection}>
        {otpHide && (
          <View
            style={[
              styles.additionalSection,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <DriverProfile
              iconColor={appColors.primary}
              backgroundColor={appColors.white}
              borderRadius={25}
              showInfoIcon={true}
              rideDetails={rideData}
              userDetails={rideData?.rider}

            />
            <View
              style={[
                styles.date,
                { backgroundColor: colors.card, flexDirection: viewRtlStyle },
              ]}
            >
              <Text style={[styles.timing, { color: colors.text }]}>
                {translateData.otpVerification}
              </Text>
            </View>
            <View style={[styles.address, { flexDirection: viewRtlStyle }]}>
              <OTPTextView
                ref={ref => (otpInput.current = ref)}
                containerStyle={[
                  styles.otpContainer,
                  { flexDirection: viewRtlStyle },
                ]}
                textInputStyle={[
                  styles.otpInputs,
                  {
                    backgroundColor: isDark
                      ? appColors.darkThemeSub
                      : appColors.graybackground,
                    color: colors.text,
                  },
                ]}
                handleTextChange={handleChange}
                inputCount={4}
                keyboardType="numeric"
                tintColor="transparent"
                offTintColor="transparent"
                defaultValue={enteredOtp}
              />
            </View>
          </View>
        )}
        <View style={styles.buttonView}>
          <Button
            backgroundColor={appColors.primary}
            color={appColors.white}
            onPress={otpHide ? verifyOTP : openOtp}
            title={otpHide ? translateData.verifyOTP : translateData.startRide}
            loading={verifyLoader}
          />
        </View>

        <Modal
          transparent={true}
          visible={modalVisible}
          onRequestClose={() => setModalVisible(false)}
        >
          <TouchableOpacity
            activeOpacity={0.7}
            style={styles.modelbackground}
            onPress={() => setModalVisible(false)}
          >
            <View style={[styles.model, { backgroundColor: colors.card }]}>
              <View style={styles.space}>
                <TouchableOpacity
                  activeOpacity={0.7}
                  style={[styles.closeIcon]}
                  onPress={() => setModalVisible(false)}
                >
                  <Icons.Close />
                </TouchableOpacity>
              </View>
              <View>
                <Text style={[styles.title, { color: colors.text }]}>
                  {translateData.otpSuccessfully}
                </Text>
              </View>
              <View style={styles.imageView}>
                <Image
                  source={images.otp}
                  style={styles.image}
                  resizeMode={'contain'}
                />
              </View>
              <Button
                title={translateData.done}
                color={appColors.white}
                backgroundColor={appColors.primary}
                onPress={gotocomplete}
              />
            </View>
          </TouchableOpacity>
        </Modal>
      </View>
    </View>
  )
}

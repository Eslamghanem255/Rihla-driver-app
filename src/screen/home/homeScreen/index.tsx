import React, { useState, useEffect, useCallback, useRef } from 'react'
import { View, Text, ScrollView, FlatList, BackHandler, TouchableOpacity, Image, TouchableWithoutFeedback, Vibration } from 'react-native'
import styles from './styles'
import { Header, UpcomingRide, RenderRideItem } from '../component'
import { useNavigation, useTheme, useIsFocused } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { RootStackParamList } from '../../../navigation/main/types'
import { useValues } from '../../../utils/context'
import appColors from '../../../theme/appColors'
import { rideDataGets, taxidosettingDataGet, vehicleData, selfDriverData, walletData } from '../../../api/store/action/index'
import { useDispatch, useSelector } from 'react-redux'
import { rideRequestDataGet, } from '../../../api/store/action/rideRequestAction'
import Images from '../../../utils/images/images'
import Icons from '../../../utils/icons/icons'
import { Menu, MenuOptions, MenuTrigger, renderers } from 'react-native-popup-menu'
import { useFocusEffect } from '@react-navigation/native'
import SwipeButton from '../../../commonComponents/sliderButton'
import Geolocation from '@react-native-community/geolocation';
import { CommonModal } from '../../../commonComponents/commonModal'
import firestore from '@react-native-firebase/firestore'
import Sound from 'react-native-sound';
import { Button, CustomRadioButton, Input, notificationHelper } from '../../../commonComponents'
import { fontSizes, windowHeight, windowWidth } from '../../../theme/appConstant'
import appFonts from '../../../theme/appFonts'
import { startLiveLocation, stopLiveLocation } from '../../../commonComponents/helper/liveLocationHelper'
import useSmartLocation from '../../../commonComponents/helper/locationHelper'

type navigation = NativeStackNavigationProp<RootStackParamList>;

export function Home() {
  const navigation = useNavigation<navigation>();
  const { colors } = useTheme();
  const { textRtlStyle, viewRtlStyle, isDark, viewSelfRtlStyle, Google_Map_Key } = useValues();
  const [isModalVisible, setIsModalVisible] = useState(false);
  const isFocused = useIsFocused();
  const { navigate } = useNavigation<navigation>();
  const dispatch = useDispatch();
  const { statusCode } = useSelector((state) => state.rideRequest);
  const [watchId, setWatchId] = useState(null);
  const { selfDriver } = useSelector((state: any) => state.account);
  const { translateData, taxidoSettingData } = useSelector((state) => state.setting);
  const { zoneValue } = useSelector((state) => state.zoneUpdate)
  const [driverModal, setDriverModal] = useState(false);
  const [rides, setRides] = useState();
  const lastDriverId = useRef(null);
  const rideIdsRef = useRef(new Set());
  const [isOnline, setIsOnline] = useState(false);
  let isSoundPlaying = false;
  const [selectDriverVisible, setSelectDriverVisible] = useState(false);
  const [selectDriverContect, setSelectDriverContect] = useState(false);
  const upcomingRideRef = useRef(null);
  const [selectedRide, setSelectedRide] = useState(null);
  const { currentLatitude, currentLongitude } = useSmartLocation();

  useEffect(() => {
    if (!taxidoSettingData || Object.keys(taxidoSettingData).length === 0) {
      dispatch(taxidosettingDataGet());
      dispatch(selfDriverData())
    }
  }, [taxidoSettingData]);



  const playNotificationSound = () => {
    if (isSoundPlaying) {
      return;
    }
    isSoundPlaying = true;
    const sound = new Sound(
      'https://res.cloudinary.com/dwsbvqylx/video/upload/v1748766805/mixkit-urgent-simple-tone-loop-2976_ip7rwc.wav',
      null,
      (error) => {
        if (error) {
          isSoundPlaying = false;
          return;
        }
        sound.play((success) => {
          if (success) {
          } else {
          }
          sound.release();
          isSoundPlaying = false;
        });
        setTimeout(() => {
          sound.stop(() => {
            sound.release();
            isSoundPlaying = false;
          });
        }, 5000);
      }
    );
  };


  useEffect(() => {
    if (!selfDriver?.id || lastDriverId.current === selfDriver.id) return;
    lastDriverId.current = selfDriver.id;
    let rideUnsubs: (() => void)[] = [];
    const driverDocUnsub = firestore()
      .collection('driver_ride_requests')
      .doc(selfDriver.id.toString())
      .onSnapshot(async (doc) => {
        if (!doc.exists) {
          setRides([]);
          rideUnsubs.forEach(unsub => unsub());
          rideUnsubs = [];
          return;
        }

        const rideRequestIds = doc.data()?.ride_requests || [];

        rideUnsubs.forEach(unsub => unsub());
        rideUnsubs = [];
        setRides([]);
        rideRequestIds.forEach((ride) => {
          const unsub = firestore()
            .collection('ride_requests')
            .doc(ride.id.toString())
            .onSnapshot((rideDoc) => {
              if (rideDoc.exists) {
                setRides((prev) => {
                  const updated = prev.filter(r => r.id !== rideDoc.id);
                  const newRide = { id: rideDoc.id, ...rideDoc.data() };
                  const alreadyExists = rideIdsRef.current.has(rideDoc.id);
                  if (!alreadyExists) {
                    rideIdsRef.current.add(rideDoc.id);
                    playNotificationSound();
                  }
                  return [...updated, newRide];
                });
              }
            });
          rideUnsubs.push(unsub);
        });
      });

    return () => {
      driverDocUnsub();
      rideUnsubs.forEach(unsub => unsub());
    };
  }, [selfDriver?.id]);

  useFocusEffect(
    useCallback(() => {
      dispatch(rideDataGets())
      dispatch(vehicleData())
      dispatch(walletData());
    }, []),
  )

  const rideData = [
    {
      id: "1",
      dashBoardData: `${zoneValue?.currency_symbol || ''}${selfDriver?.total_driver_commission * zoneValue?.exchange_rate || 0}`,
      title: `${translateData?.totalEarning}`,
      screen: "MyWallet",
    },
    {
      id: "2",
      dashBoardData: selfDriver?.total_pending_rides,
      title: `${translateData?.pendingRides}`,
      screen: "MyRide",
    },
    {
      id: "3",
      dashBoardData: selfDriver?.total_complete_rides,
      title: `${translateData?.completedRides}`,
      screen: "MyRide",
    },
    {
      id: "4",
      dashBoardData: selfDriver?.total_cancel_rides,
      title: `${translateData?.cancelledRides}`,
      screen: "MyRide",
    },
  ];


  const gotoRide = (ride) => {
    if (ride?.service_category?.service_category_type === "rental") {
      navigate("RentalDetails", { ride });
    } else {
      navigation.navigate("Ride", { ride });
    }
  };

  const gotoInfo = (ride) => {
    if (ride?.service_category?.service_category_type === "schedule" || ride?.service?.service_type === "freight" || ride?.service?.service_type === "parcel" || ride?.service_category?.service_category_type === "package") {
      navigate("RideInfo", { ride });
    } else if (ride?.service_category?.service_category_type === "rental") {
      navigate("RentalDetails", { ride });
    }
  }

  useEffect(() => {
    const zone_id = zoneValue?.id
    dispatch(rideRequestDataGet(zone_id))

    const intervalId = setInterval(() => {
      dispatch(rideRequestDataGet(zone_id));
    }, 5000);

    return () => clearInterval(intervalId);
  }, [dispatch]);


  useFocusEffect(
    useCallback(() => {
      const fetchOnlineStatus = async () => {
        if (selfDriver?.wallet_balance < 0) {
          notificationHelper("", "Low Wallet Balance", "error")
          setIsOnline(false);
          return
        }
        const driverId = selfDriver?.id;
        if (!driverId) {
          setIsOnline(false);
          return;
        }
        try {
          const doc = await firestore().collection('driverTrack').doc(driverId.toString()).get();
          if (doc.exists) {
            const data = doc.data();
            const online = data?.is_online === "1";
            setIsOnline(online);
            online ? startLiveLocation(driverId) : stopLiveLocation();
          } else {
            setIsOnline(false);
            stopLiveLocation();
          }
        } catch (error) {
          console.error('Error fetching driver status:', error);
          setIsOnline(false);
          stopLiveLocation();
        }
      };
      fetchOnlineStatus();
    }, [selfDriver?.id])
  );

  const toggleSwitch = async () => {
    Vibration.vibrate(42);
    const driverId = selfDriver?.id;



    if (!driverId) {
      console.warn("❌ Driver ID not found");
      return;
    }
    const driverRef = firestore().collection('driverTrack').doc(driverId.toString());
    if (!isOnline) {
      try {
        if (selfDriver?.wallet_balance < 0) {
          notificationHelper("", "Low Wallet Balance", "error")
          return
        }
        setIsOnline(true);
        const success = await startLiveLocation(driverId, selfDriver);
        if (success) {
          await driverRef.set({
            is_online: '1',
            lat: currentLatitude?.toString(),
            lng: currentLongitude?.toString(),
            service_id: selfDriver?.service_id,
            service_category_id: selfDriver?.service_category_id,
            vehicle_type_id: selfDriver?.vehicle_info?.vehicle_type_id,
            vehicle_map_icon_url: selfDriver?.vehicle_info?.vehicle_type_map_icon_url,
            driver_name: selfDriver?.name,
            review_count: selfDriver?.review_count,
            rating_count: selfDriver?.rating_count,
            model: selfDriver?.vehicle_info?.model,
            plate_number: selfDriver?.vehicle_info?.plate_number
          }, { merge: true });
        } else {
          console.warn('⚠️ Failed to enable live location');

        }
      } catch (error) {
        console.error('❌ Error going online:', error);
        setIsOnline(false);
      }
    } else {
      try {
        stopLiveLocation();
        await driverRef.set({
          is_online: '0',
          lat: currentLatitude?.toString(),
          lng: currentLongitude?.toString(),
          service_id: selfDriver?.service_id,
          service_category_id: selfDriver?.service_category_id,
          vehicle_type_id: selfDriver?.vehicle_info?.vehicle_type_id,
          vehicle_map_icon_url: selfDriver?.vehicle_info?.vehicle_type_map_icon_url
        }, { merge: true });
        setIsOnline(false);
      } catch (error) {
        console.error('❌ Error going offline:', error);
      }
    }
  };


  useEffect(() => {
    const backAction = () => {
      setIsModalVisible(true);
      return true;
    };
    if (isFocused) {
      const backHandler = BackHandler.addEventListener(
        "hardwareBackPress",
        backAction
      );
      return () => backHandler.remove();
    }
  }, [isFocused]);

  const handleExit = () => {
    BackHandler.exitApp();
    setIsModalVisible(false);
  };

  const handleCancel = () => {
    setIsModalVisible(false);
  };

  useEffect(() => {
    return () => {
      if (watchId?.current) {
        Geolocation.clearWatch(watchId.current);
      }
    };
  }, []);

  const { Popover } = renderers;

  const drivermodelClose = () => {
    setDriverModal(false);
  }

  const selectDriver = (ride) => {
    setSelectDriverVisible(true)
    setSelectedRide(ride);
  }

  const closelanModel = () => {
    setSelectDriverVisible(false)
    setSelectDriverContect(true)
  }

  const closeDriverModel = () => {
    setSelectDriverContect(false);
    upcomingRideRef.current?.acceptRide(selectedRide.id);
  }

  return (
    <>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.spaceBelow}>
          <Header isOn={isOnline} toggleSwitch={toggleSwitch} driverModal={driverModal} setDriverModal={setDriverModal} />
          <View style={{ paddingBottom: windowHeight(3) }}>
            <FlatList
              data={rideData}
              numColumns={2}
              renderItem={({ item }) => (
                <RenderRideItem item={item} colors={colors} />
              )}
              keyExtractor={(item) => item.id}
              style={[styles.listStyle, { backgroundColor: colors.background }]}
            />
          </View>
          <View
            style={[styles.rideContainer, { backgroundColor: colors.card }]}
          >
            <Text
              style={[
                styles.rideTitle,
                { color: colors.text, textAlign: textRtlStyle },
              ]}
            >
              {translateData.newUpcomingRide}
            </Text>
            {rides?.length > 0 ? (
              <FlatList
                data={[...rides]
                  .filter(ride => ride?.rider_id && ride?.location_coordinates)
                  .sort((a, b) => {
                    const timeA = a.created_at?._seconds
                    const timeB = b.created_at?._seconds
                    return timeB - timeA
                  })}
                keyExtractor={(item, index) => item?.id?.toString() || index.toString()}
                renderItem={({ item }) => (
                  <UpcomingRide
                    ride={item}
                    ref={upcomingRideRef}
                    gotoRide={gotoRide}
                    gotoInfo={gotoInfo}
                    selectDriver={selectDriver}
                  />
                )}
                ListEmptyComponent={<Text>No upcoming rides</Text>}
              />
            ) : (
              <View style={styles.noRideContainer}>
                <Image
                  source={Images.noRide}
                  style={styles.noRideImg}
                  resizeMode="contain"
                />
                <Text style={styles.noRideText}>
                  You're all set. Awaiting new ride requests.
                </Text>
              </View>
            )}
          </View>
        </View>

        <CommonModal
          isVisible={isModalVisible}
          closeModal={handleCancel}
          onPress={handleCancel}
          value={
            <TouchableOpacity
              style={[styles.modalContainer, { backgroundColor: colors.card }]}
              activeOpacity={1}
            >
              <Text
                style={[
                  styles.modalTitle,
                  { color: isDark ? appColors.white : appColors.primaryFont },
                ]}
              >
                {translateData.exitMsg}
              </Text>
              <View
                style={[
                  styles.buttonContainer,
                  { flexDirection: viewRtlStyle },
                ]}
              >
                <TouchableOpacity
                  style={[
                    styles.button,
                    {
                      backgroundColor: isDark
                        ? colors.background
                        : appColors.graybackground,
                    },
                  ]}
                  onPress={handleExit}
                >
                  <Text
                    style={[
                      styles.buttonText,
                      {
                        color: isDark ? appColors.white : appColors.primaryFont,
                      },
                    ]}
                  >
                    {translateData.exit}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.button} onPress={handleCancel}>
                  <Text style={styles.buttonText}>{translateData.cancel}</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          }
        />
        <CommonModal
          isVisible={driverModal}
          closeModal={drivermodelClose}
          onPress={drivermodelClose}
          value={
            <View>
              <TouchableOpacity onPress={drivermodelClose} style={styles.closeIcon}>
                <Icons.Close />
              </TouchableOpacity>
              <Text style={styles.driverDetailsText}>{translateData.driverDetailsText}</Text>
              <View style={{ flexDirection: viewRtlStyle }}>
                <Image
                  source={selfDriver?.fleet_manager?.profile_image ? { uri: selfDriver?.fleet_manager?.profile_image } : Images.ProfileDefault}
                  style={styles.userimage}
                />
                <View style={styles.rideContainer}>
                  <Text style={[styles.userName, { color: colors.text }]}>
                    {selfDriver?.fleet_manager?.name}
                  </Text>
                </View>

              </View>
              <View style={[styles.locationMarker, { flexDirection: viewRtlStyle }]}>
                <Icons.Mail />
                <Text style={styles.number}>{selfDriver?.fleet_manager?.email}</Text>
              </View>
              <View style={[styles.locationMarker, { flexDirection: viewRtlStyle }]}>
                <Icons.Number />
                <Text style={styles.number}>{selfDriver?.fleet_manager?.phone}</Text>
              </View>
            </View>
          } />
      </ScrollView>
      {selfDriver?.total_active_rides > 0 && (
        <View style={styles.selfDriver}>
          <SwipeButton buttonText={translateData.backTOActive} />
        </View>
      )}
      <CommonModal
        isVisible={selectDriverVisible}
        closeModal={closelanModel}
        onPress={closelanModel}
        value={
          <TouchableWithoutFeedback onPress={closelanModel}>
            <TouchableWithoutFeedback>
              <View
                style={{ backgroundColor: colors.card }}
              >
                <TouchableOpacity
                  onPress={closelanModel}
                  style={{ alignSelf: viewSelfRtlStyle, width: '100%' }}
                  activeOpacity={0.7}

                >
                  <Text style={{ color: appColors.primaryFont, textAlign: 'center', fontFamily: appFonts.bold, fontSize: fontSizes.FONT4 }}>Select Driver</Text>
                  <Text style={{ color: appColors.secondaryFont, marginVertical: 1, fontFamily: appFonts.medium }}>Choose one of below</Text>
                  <TouchableOpacity style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text>Assign to me</Text>
                    <CustomRadioButton />
                  </TouchableOpacity>
                  <View style={{ borderBottomColor: appColors.border, borderBottomWidth: 1, borderStyle: 'dashed', marginVertical: windowHeight(1) }} />
                  <TouchableOpacity style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text>Assign to other Driver</Text>
                    <CustomRadioButton />
                  </TouchableOpacity>
                  <View style={{ marginTop: windowHeight(2), marginHorizontal: windowWidth(-4) }}>
                    <Button title='Continue' backgroundColor={appColors.primary} color={appColors.white} onPress={closelanModel} />
                  </View>
                  {/* <Text style={{ color: appColors.primaryFont, textAlign: 'center', fontFamily: appFonts.bold, fontSize: fontSizes.FONT4 }}>Fill Driver Details</Text>
                  <Text>Driver Name</Text>
                  <Input placeholder='Enter driver name' title='Driver Name' icon={<Icons.UserName color={appColors.secondaryFont} />} />
                  <Input placeholder='Enter driver contact number' title='Driver Mobile Number' icon={<Icons.Call color={appColors.secondaryFont} />} />
                  <View style={{ marginHorizontal: windowWidth(-4) }}>
                    <Button title='Confirm' backgroundColor={appColors.primary} color={appColors.white} />
                  </View> */}
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </TouchableWithoutFeedback>
        }
      />
      <CommonModal
        isVisible={selectDriverContect}
        closeModal={closeDriverModel}
        onPress={closeDriverModel}
        value={
          <TouchableWithoutFeedback onPress={closeDriverModel}>
            <TouchableWithoutFeedback>
              <View
                style={{ backgroundColor: colors.card }}
              >
                <TouchableOpacity
                  onPress={closeDriverModel}
                  style={{ alignSelf: viewSelfRtlStyle, width: '100%' }}
                  activeOpacity={0.7}

                >
                  <Text style={{ color: appColors.primaryFont, textAlign: 'center', fontFamily: appFonts.bold, fontSize: fontSizes.FONT4 }}>Fill Driver Details</Text>
                  <Text>Driver Name</Text>
                  <Input placeholder='Enter driver name' title='Driver Name' icon={<Icons.UserName color={appColors.secondaryFont} />} />
                  <Input placeholder='Enter driver contact number' title='Driver Mobile Number' icon={<Icons.Call color={appColors.secondaryFont} />} />
                  <View style={{ marginHorizontal: windowWidth(-4) }}>
                    <Button title='Confirm' backgroundColor={appColors.primary} color={appColors.white} onPress={closeDriverModel} />
                  </View>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </TouchableWithoutFeedback>
        }
      />
    </>
  );
}

import { View, Text, Image, TouchableOpacity } from 'react-native'
import React, { useState, useImperativeHandle, forwardRef, useEffect } from 'react'
import images from '../../../../utils/images/images'
import Icons from '../../../../utils/icons/icons'
import styles from './styles'
import { useValues } from '../../../../utils/context'
import { useNavigation, useTheme } from '@react-navigation/native'
import appColors from '../../../../theme/appColors'
import { fontSizes, windowHeight, windowWidth } from '../../../../theme/appConstant'
import CalanderSmall from '../../../../assets/icons/caladerSmall'
import Clock from '../../../../assets/icons/clock'
import { useDispatch, useSelector } from 'react-redux'
import { acceptRequestValue, rideDataGet, rideDataGets } from '../../../../api/store/action'
import { notificationHelper } from '../../../../commonComponents'
import appFonts from '../../../../theme/appFonts'
import firestore from '@react-native-firebase/firestore'
import { ProgressBar } from '../../../../commonComponents/helper/progressBarHelper'
import { formatDates } from '../../../../utils/functions'
import NotificationHelper from '../../../../commonComponents/helper/localNotificationhelper'
import useSmartLocation from '../../../../commonComponents/helper/locationHelper'

interface UpcomingRideProps {
  ride: any
  gotoRide: () => void
  gotoInfo: () => void
  selectDriver: () => void
}
export const UpcomingRide = forwardRef(function UpcomingRide(
  { ride, gotoRide, gotoInfo, selectDriver },
  ref
) {
  const { textRtlStyle, viewRtlStyle, isDark, rtl, Google_Map_Key } = useValues();
  const { colors } = useTheme()
  const { translateData, taxidoSettingData } = useSelector(state => state.setting)
  const dispatch = useDispatch()
  const { zoneValue } = useSelector(state => state.zoneUpdate)
  const { navigate } = useNavigation()
  const { selfDriver } = useSelector((state: any) => state.account)
  const [declined, setDeclined] = useState(false);
  const formattedDate = formatDates(ride.created_at)
  const { currentLatitude, currentLongitude } = useSmartLocation();
  const [distance, setDistance] = useState('');

  const acceptRide = rideId => {
    const payload = {
      ride_request_id: rideId,
    }


    dispatch(acceptRequestValue(payload))
      .unwrap()
      .then(res => {
        if (res?.id) {
          dispatch(rideDataGet(res?.id))
          if (ride?.service_category?.service_category_type == 'rental') {
            navigate('RideDetails', { res })
            handleCreateRental(rideId, res)
            dispatch(rideDataGets())
          } else {
            if (ride?.service_category?.service_category_type == 'schedule') {
              handleCreateRide(rideId, res) // Pass res
              notificationHelper('', 'Ride Scheduled', 'success');
              dispatch(rideDataGets())
              NotificationHelper.showNotification({
                title: '🚖 Ride Scheduled',
                message: 'A ride has been scheduled. Please review the Myride details and prepare for pickup',
              });
            } else {
              navigate('AcceptFare', { ride_Id: res?.id, ride_Details: res })
              handleCreateRide(rideId, res)
              dispatch(rideDataGets())
            }
          }
        } else {
          notificationHelper('', res?.message, 'error')
        }
      })
      .catch(err => {
        notificationHelper('', err, 'error')
      })
  }
  useImperativeHandle(ref, () => ({
    acceptRide,
  }));


  const handleCreateRental = async (rideId, res) => {
    try {
      await firestore()
        .collection('ride_requests')
        .doc(rideId.toString())
        .collection('rental_request')
        .doc(rideId.toString())
        .update({
          status: 'accepted',
          ride_id: res?.id,
        });
      NotificationHelper.showNotification({
        title: '🚖 Rental Request Approved',
        message: 'You have been assigned a rental. Please check the MyRides details and proceed',
      });
      try {
        const driverId = res?.driver_id || selfDriver.id;

        const driverDocRef = firestore()
          .collection('driver_ride_requests')
          .doc(driverId.toString());

        const docSnapshot = await driverDocRef.get();

        if (!docSnapshot.exists) {
          console.warn('Driver document does not exist.');
          return;
        }

        const rideRequests = docSnapshot.data().ride_requests || [];

        const updatedRequests = rideRequests.filter(
          (request) => request.id !== rideId.toString()
        );

        await driverDocRef.update({
          ride_requests: updatedRequests,
        });

        await firestore()
          .collection('rides')
          .doc(res.id.toString())
          .set(res);

      } catch (error) {
        console.error('Error removing ride request:', error);
      }
    } catch (error) {
      console.error('Error handling rental creation:', error);
    }

  }

  const acceptAmbulance = rideId => {
    const payload = {
      ride_request_id: rideId,
    }

    dispatch(acceptRequestValue(payload))
      .unwrap()
      .then(async res => {
        if (res?.id) {
          dispatch(rideDataGet(res?.id))


          await firestore()
            .collection('ride_requests')
            .doc(rideId.toString())
            .collection('ambulance_request')
            .doc(rideId.toString())
            .update({
              status: 'accepted',
              ride_id: res?.id,
            });


          firestore()
            .collection('rides')
            .doc(res.id.toString())
            .set(res)
            .then(() => {
              navigate('AmbulanceTrack', { rideData: res })
              dispatch(rideDataGets())

            })
            .catch(error => {
              console.error('Error saving ride data to Firestore:', error);
            });
        } else {
          notificationHelper('', res?.message, 'error')
        }
      })
      .catch(err => {
        notificationHelper('', err, 'error')
      })
  }


  const handleCreateRide = async (rideId, res) => {
    const rideDocRef = firestore()
      .collection('ride_requests')
      .doc(rideId.toString())
      .collection('instantRide')
      .doc(rideId.toString())
    NotificationHelper.showNotification({
      title: '🚖 Ride Booked',
      message: 'A new ride has been booked. Please check the MyRides section for details and get ready for pickup.',
    });

    const ridesRef = firestore().collection('rides').doc(res.id.toString())

    const driverRideRequestRef = firestore()
      .collection('driver_ride_requests')
      .doc(selfDriver?.id.toString())

    try {
      const doc = await rideDocRef.get()

      if (!doc.exists) {
        console.warn('🚫 Ride not found:', rideId)
        return
      }

      const data = doc.data()

      const allRejected = new Set([
        ...(data.eligible_driver_ids || []),
        ...(data.queue_driver_id || []),
        data.current_driver_id,
        ...(data.rejected_driver_ids || []),
      ])

      await rideDocRef.update({
        status: 'accepted',
        current_driver_id: null,
        eligible_driver_ids: [],
        queue_driver_id: [],
        rejected_driver_ids: Array.from(allRejected),
        ride_id: res?.id,
      })

      await ridesRef.set(res)
      await driverRideRequestRef.delete()

    } catch (error) {
      console.error('❌ Error in handleCreateRide:', error)
    }
  }

  const declineRide = async rideId => {
    const driverId = selfDriver?.id
    if (!rideId || !driverId) return
    setDeclined(true);
    try {
      await firestore()
        .collection('driver_ride_requests')
        .doc(driverId.toString())
        .update({
          ride_requests: firestore.FieldValue.arrayRemove({
            id: rideId.toString(),
            driver_id: Number(driverId),
          }),
        })
      handleDriverRejection(rideId, driverId)
    } catch (error) {
      console.error('Failed to remove ride request:', error)
    }
  }


  const declineRental = async (rideId) => {
    const driverId = selfDriver?.id;
    if (!rideId || !driverId) return;
    try {
      const driverId = selfDriver?.id?.toString();
      if (!rideId || !driverId) return;

      const docRef = firestore().collection('driver_ride_requests').doc(driverId);
      const docSnap = await docRef.get();
      const currentData = docSnap.data();

      const updatedRideRequests = (currentData?.ride_requests || []).filter(
        (r) => r.id !== rideId.toString()
      );

      await docRef.update({ ride_requests: updatedRideRequests });

      await firestore()
        .collection('ride_requests')
        .doc(rideId.toString())
        .collection('rental_request')
        .doc(rideId.toString())
        .update({
          status: 'canceled',
        });
    } catch (error) {
      console.error('Failed to decline ride request:', error);
    }
  };

  const declineAmbulance = async (rideId) => {
    const driverId = selfDriver?.id;
    try {
      await firestore()
        .collection('driver_ride_requests')
        .doc(driverId.toString())
        .update({
          ride_requests: firestore.FieldValue.arrayRemove({
            id: Number(rideId),
            driver_id: Number(driverId),
          }),
        });

      await firestore()
        .collection('ride_requests')
        .doc(rideId.toString())
        .collection('ambulance_request')
        .doc(rideId.toString())
        .update({
          status: 'canceled',
        });


    } catch (error) {
      console.error('Failed to decline ride request:', error);
    }
  }


  const handleDriverRejection = async (rideId, driverId) => {
    const rideDocRef = firestore()
      .collection('ride_requests')
      .doc(rideId.toString())
      .collection('instantRide')
      .doc(rideId.toString())

    try {
      const doc = await rideDocRef.get()

      if (!doc.exists) {
        console.warn('🚫 Ride not found:', rideId)
        return
      }

      const data = doc.data()

      let {
        current_driver_id: currentDriver,
        eligible_driver_ids = [],
        rejected_driver_ids = [],
        queue_driver_id = [],
      } = data

      let newCurrentDriver = currentDriver

      if (currentDriver === driverId) {
        rejected_driver_ids = [...new Set([...rejected_driver_ids, driverId])]

        if (eligible_driver_ids.length > 0) {
          const randomIndex = Math.floor(
            Math.random() * eligible_driver_ids.length,
          )
          newCurrentDriver = eligible_driver_ids[randomIndex]
          eligible_driver_ids = eligible_driver_ids.filter(
            id => id !== newCurrentDriver,
          )
        } else if (queue_driver_id.length > 0) {
          let assigned = false

          for (let i = 0; i < queue_driver_id.length; i++) {
            const queueDriver = queue_driver_id[i]

            const driverDocRef = firestore()
              .collection('driver_ride_requests')
              .doc(queueDriver.toString())

            const driverDoc = await driverDocRef.get()
            const rideRequests = Array.isArray(driverDoc.data()?.ride_requests)
              ? driverDoc.data().ride_requests
              : []

            if (rideRequests.length === 0) {
              newCurrentDriver = queueDriver
              queue_driver_id = queue_driver_id.filter(id => id !== queueDriver)
              assigned = true
              break
            } else if (queue_driver_id.length === 1) {
              rejected_driver_ids = [
                ...new Set([...rejected_driver_ids, queueDriver]),
              ]
              queue_driver_id = []
              newCurrentDriver = null
              assigned = true
              break
            }
          }

          if (!assigned) {
            newCurrentDriver = null
          }
        } else {
          newCurrentDriver = null
        }

        await rideDocRef.update({
          current_driver_id: newCurrentDriver,
          eligible_driver_ids,
          rejected_driver_ids,
          queue_driver_id,
        })

        if (newCurrentDriver) {
          const driverRequestRef = firestore()
            .collection('driver_ride_requests')
            .doc(newCurrentDriver.toString())

          const driverDoc = await driverRequestRef.get()
          const existingRequests = Array.isArray(
            driverDoc.data()?.ride_requests,
          )
            ? driverDoc.data().ride_requests
            : []

          const updatedRequests = [
            ...existingRequests,
            {
              id: rideId.toString(),
              driver_id: newCurrentDriver,
            },
          ]

          await driverRequestRef.set(
            { ride_requests: updatedRequests },
            { merge: true },
          )
        }
      } else {
        rejected_driver_ids = [...new Set([...rejected_driver_ids, driverId])]
        eligible_driver_ids = eligible_driver_ids.filter(id => id !== driverId)
        queue_driver_id = queue_driver_id.filter(id => id !== driverId)

        await rideDocRef.update({
          eligible_driver_ids,
          rejected_driver_ids,
          queue_driver_id,
        })
      }
    } catch (error) {
      console.error('❌ Failed to update rejection:', error)
    }
  }

  const calculateDrivingDistance = () => {
    const url = `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${currentLatitude},${currentLongitude}&destinations=${ride?.location_coordinates[0]?.lat},${ride?.location_coordinates[0]?.lng}&mode=driving&units=metric&key=${Google_Map_Key}`;

    fetch(url)
      .then(response => response.json())
      .then(data => {
        if (data.status === 'OK' && data.rows[0].elements[0].status === 'OK') {
          const distance = data.rows[0].elements[0].distance.text; // e.g., "5.6 km"
          setDistance(distance);
        } else {
          console.error('Error:', data.status, data.rows[0].elements[0].status);
          console.error('Details:', data.error_message || 'No additional details');
          setDistance('Error');
        }
      })
      .catch(error => {
        console.error('Fetch error:', error);
        setDistance('Error');
      });
  };

  // Fetch distance when component mounts or coordinates change
  useEffect(() => {
    if (currentLatitude && currentLongitude && ride?.location_coordinates[0]?.lat && ride?.location_coordinates[0]?.lng) {
      calculateDrivingDistance();
    }
  }, [currentLatitude, currentLongitude, ride?.location_coordinates[0]?.lat, ride?.location_coordinates[0]?.lng]);

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => {
        if (
          ride?.service?.service_type !== 'ambulance' &&
          taxidoSettingData?.taxido_values?.activation?.bidding != 0
        ) {
          gotoRide(ride)
        }
      }}
      disabled={
        ride?.service?.service_type === 'ambulance' ||
        taxidoSettingData?.taxido_values?.activation?.bidding == 0
      }
      style={[
        styles.main,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <View
        style={[
          styles.top,
          {
            backgroundColor: colors.background,
          },
        ]}
      >
        {taxidoSettingData?.taxido_values?.activation?.bidding == 0 && !declined && (
          <ProgressBar
            onComplete={() => {
              declineRide(ride?.id);
            }}
          />
        )}

        {ride?.service_category?.service_category_type === 'rental' && (
          <ProgressBar
            onComplete={() => {
              declineRental(ride?.id);
            }}
          />
        )}
        {ride?.service?.service_type === 'ambulance' && (
          <ProgressBar
            onComplete={() => {
              declineAmbulance(ride?.id);
            }}
          />
        )}
        <View style={{ paddingHorizontal: windowWidth(3) }} >
          <View style={[styles.alignment, { flexDirection: viewRtlStyle }]}>
            <View style={[styles.profile, { flexDirection: viewRtlStyle }]}>
              {ride?.rider?.profile_image?.original_url ? (
                <Image
                  source={{ uri: ride?.rider?.profile_image.original_url }}
                  style={styles.userimage}
                />
              ) : (
                <View style={[styles.userimage, styles.initialsCircle]}>
                  <Text
                    style={{
                      fontSize: fontSizes.FONT4HALF,
                      color: appColors.white,
                      fontFamily: appFonts.bold,
                    }}
                  >
                    {ride?.rider?.name?.charAt(0)?.toUpperCase()}
                  </Text>
                </View>
              )}
              <View style={styles.rideContainer}>
                <Text style={[styles.userName, { color: colors.text }]}>
                  {ride?.rider?.name}
                </Text>
                <View
                  style={[
                    styles.starContainer,
                    {
                      flexDirection: viewRtlStyle,
                      left: rtl ? windowHeight(4) : windowHeight(0.5),
                    },
                  ]}
                >
                  {Array.from({ length: 5 }).map((_, index) => {
                    const fullStarThreshold = index + 1
                    const halfStarThreshold = index + 0.5
                    if (ride?.rider?.rating_count >= fullStarThreshold) {
                      return <Icons.RatingStar key={index} />
                    } else if (ride?.rider?.rating_count >= halfStarThreshold) {
                      return <Icons.RatingHalfStar key={index} />
                    } else {
                      return <Icons.RatingEmptyStar key={index} />
                    }
                  })}
                  <Text
                    style={[
                      styles.text1,
                      {
                        color: isDark ? appColors.white : appColors.primaryFont,
                        left: windowWidth(1),
                      },
                    ]}
                  >
                    {ride?.rider?.rating_count}
                  </Text>
                  <Text
                    style={[
                      styles.text1,
                      {
                        color: isDark ? appColors.white : appColors.secondaryFont,
                        left: windowWidth(2),
                      },
                    ]}
                  >
                    ({ride?.rider?.reviews_count})
                  </Text>
                  {ride?.rider?.reviews_count > 0 && (
                    <>
                      <Text
                        style={[
                          styles.text1,
                          {
                            color: isDark
                              ? appColors.white
                              : appColors.secondaryFont,
                            left: windowWidth(2),
                          },
                        ]}
                      >
                        (
                      </Text>
                      <Text
                        style={[
                          styles.text1,
                          {
                            color: isDark
                              ? appColors.white
                              : appColors.secondaryFont,
                            left: windowWidth(2),
                          },
                        ]}
                      >
                        {ride?.rider?.reviews_count})
                      </Text>
                    </>
                  )}
                </View>
              </View>
            </View>
            <View style={styles.rate}>
              <Text style={styles.price}>
                {zoneValue.currency_symbol}
                {ride?.ride_fare ? Number(ride.ride_fare).toFixed(2) : '0.00'}
              </Text>
              <Text style={{ color: appColors.primaryFont, fontFamily: appFonts.medium }}>{distance}</Text>
            </View>
          </View>
          <View style={[styles.border, { borderColor: colors.border }]} />
          <View
            style={{
              flexDirection: viewRtlStyle,
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flexDirection: viewRtlStyle }}>
              <View style={styles.tagBg}>
                <Text style={[styles.userName]}>{ride?.service?.name}</Text>
              </View>
              {ride?.service_category?.service_category_type ? (
                <View style={[styles.tagBg]}>
                  <Text
                    style={[styles.userName, { color: appColors.primaryFont }]}
                  >
                    {ride?.service_category?.name}
                  </Text>
                </View>
              ) : null}
            </View>
            {ride?.service_category?.service_category_type === 'rental' ? (
              <View
                style={[styles.distanceValue, { flexDirection: viewRtlStyle }]}
              >
                <Icons.DayCalander color={colors.text} />
                <Text style={[styles.distance, { color: colors.text }]}>
                  {' '}
                  {ride?.no_of_days} {translateData.days}
                </Text>
              </View>
            ) : (
              <View
                style={[styles.distanceValue, { flexDirection: viewRtlStyle }]}
              >
                <Icons.location color={colors.text} />
                <Text style={[styles.distance, { color: colors.text }]}>
                  {' '}
                  {parseFloat(ride?.distance).toFixed(1)}
                </Text>
                <Text style={[styles.distance, { color: colors.text }]}>
                  {' '}
                  {ride?.distance_unit}
                </Text>
              </View>
            )}
          </View>
          <View style={[styles.border, { borderColor: colors.border }]} />
          {ride?.service_category?.service_category_type === 'schedule' && (
            <View
              style={[
                styles.scheduleContainer,
                {
                  flexDirection: viewRtlStyle,
                },
              ]}
            >
              <View style={styles.containerSchedule}>
                <Text style={styles.startDateText}>
                  {translateData.startDate}
                </Text>
                <View
                  style={[styles.calanderSmall, { flexDirection: viewRtlStyle }]}
                >
                  <CalanderSmall />
                  <Text style={styles.formattedDateText}>
                    {' '}
                    {formattedDate.date}
                  </Text>
                </View>
              </View>
              <View
                style={[styles.startContainer, { borderColor: colors.border }]}
              />
              <View style={styles.containerSchedule}>
                <Text style={styles.startTime}>{translateData.startTime}</Text>
                <View
                  style={[styles.scheduleClock, { flexDirection: viewRtlStyle }]}
                >
                  <Clock />
                  <Text style={styles.formattedDateText}>
                    {' '}
                    {formattedDate.time}
                  </Text>
                </View>
              </View>
            </View>
          )}
          {ride?.service_category?.service_category_type === 'rental' && (
            <>

              <View
                style={[styles.rentalContainer, { flexDirection: viewRtlStyle }]}
              >

                <View style={styles.containerSchedule}>
                  <Text style={styles.startTime}>{translateData.startDate}</Text>
                  <View
                    style={[
                      styles.scheduleClock,
                      { flexDirection: viewRtlStyle },
                    ]}
                  >
                    <CalanderSmall />
                    <Text style={styles.formattedDateText}>
                      {' '}
                      {formattedDate.date}
                    </Text>
                  </View>
                </View>
                <View
                  style={[styles.rentalBorder, { borderColor: colors.border }]}
                />
                <View style={styles.containerSchedule}>
                  <Text style={styles.startTime}>{translateData.startTime}</Text>
                  <View
                    style={[
                      styles.scheduleClock,
                      { flexDirection: viewRtlStyle },
                    ]}
                  >
                    <Clock />
                    <Text style={styles.formattedDateText}>
                      {' '}
                      {formattedDate.time}
                    </Text>
                  </View>
                </View>
              </View>
              <View
                style={[
                  styles.rentalDateContainer,
                  {
                    flexDirection: viewRtlStyle,
                  },
                ]}
              >
                <View style={styles.containerSchedule}>
                  <Text style={styles.startTime}>{translateData.endDate}</Text>
                  <View
                    style={[
                      styles.scheduleClock,
                      { flexDirection: viewRtlStyle },
                    ]}
                  >
                    <CalanderSmall />
                    <Text style={styles.formattedDateText}>
                      {' '}
                      {formattedDate.date}
                    </Text>
                  </View>
                </View>
                <View
                  style={[styles.rentalBorder, { borderColor: colors.border }]}
                />
                <View style={styles.containerSchedule}>
                  <Text style={styles.startTime}>{translateData.endTime}</Text>
                  <View
                    style={[
                      styles.scheduleClock,
                      { flexDirection: viewRtlStyle },
                    ]}
                  >
                    <Clock />
                    <Text style={styles.formattedDateText}>
                      {' '}
                      {formattedDate.time}
                    </Text>
                  </View>
                </View>
              </View>
            </>
          )}
          <View style={[styles.smallCalander, { flexDirection: viewRtlStyle }]}>
            <CalanderSmall />
            <Text style={styles.timing}> {formattedDate.date}</Text>
            <View style={[styles.borderLine, { borderColor: colors.border }]} />
            <View style={{ flexDirection: viewRtlStyle }}>
              <Clock />
              <Text style={styles.timing}> {formattedDate.time}</Text>
            </View>
          </View>
        </View>

      </View>
      <View style={[styles.direction, { flexDirection: viewRtlStyle }]}>
        <Image source={images.line} style={styles.lineImage} />
        <Image source={images.line} style={styles.lineImage} />
      </View>
      <View
        style={[
          styles.bottom,
          styles.alignment,
          { backgroundColor: colors.background },
        ]}
      >
        {ride?.service?.service_type !== 'ambulance' && (
          <>
            <View
              style={[styles.mainContainer, { flexDirection: viewRtlStyle }]}
            >
              <View>
                <Icons.location color={colors.text} />
                <View
                  style={[
                    styles.verticaldot,
                    { borderColor: appColors.darkBorderBlack },
                  ]}
                />
                <View style={styles.gps}>
                  <Icons.gps color={colors.text} />
                </View>
              </View>
              <View>
                <Text
                  style={[
                    styles.pickup,
                    { color: colors.text, textAlign: textRtlStyle },
                  ]}
                >
                  {ride?.locations[0]}
                </Text>
                <View style={styles.borderContainer}>
                  <View
                    style={[styles.border, { borderColor: colors.border }]}
                  />
                </View>
                <Text
                  style={[
                    styles.drop,
                    { color: colors.text, textAlign: textRtlStyle },
                  ]}
                >
                  {ride?.locations[ride?.locations.length - 1]}
                </Text>
              </View>
            </View>
            {ride?.service?.service_type === 'cab' &&
              (ride?.service_category?.service_category_type === 'ride' ||
                ride?.service_category?.service_category_type ===
                'intervirt') &&
              taxidoSettingData?.taxido_values?.activation?.bidding == 0 && (
                <>
                  <TouchableOpacity
                    style={[
                      styles.acceptContainer,
                      { width: '100%', marginBottom: windowHeight(1.5) },
                    ]}
                    activeOpacity={0.7}
                    onPress={() => {
                      acceptRide(ride?.id)
                    }}
                  >
                    <Text style={styles.acceptText}>
                      {translateData.accept}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.acceptContainer,
                      { width: '100%', marginBottom: windowHeight(1.5) },
                    ]}
                    activeOpacity={0.7}
                    onPress={() => {
                      declineRide(ride?.id)
                    }}
                  >
                    <Text style={styles.acceptText}>Decline</Text>
                  </TouchableOpacity>
                </>
              )}
          </>
        )}

        {ride?.service?.service_type === 'ambulance' && (
          <View style={[styles.mainContainer, { flexDirection: viewRtlStyle }]}>
            <View>
              <Icons.location color={colors.text} />
            </View>
            <View>
              <Text
                style={[
                  styles.pickup,
                  {
                    color: colors.text,
                    textAlign: textRtlStyle,
                    top: windowHeight(0),
                  },
                ]}
              >
                {ride?.locations[0]}
              </Text>
            </View>
          </View>
        )}
      </View>

      {
        (ride?.service?.service_type === 'freight' ||
          ride?.service?.service_type === 'parcel' ||
          ride?.service_category?.service_category_type === 'schedule' ||
          ride?.service_category?.service_category_type === 'package') && (
          <>
            {taxidoSettingData?.taxido_values?.activation?.bidding == 1 ? (
              <TouchableOpacity
                activeOpacity={0.7}
                style={[
                  styles.rentalInfoContainer,
                  {
                    backgroundColor: isDark
                      ? colors.background
                      : appColors.graybackground,
                  },
                ]}
                onPress={() => gotoInfo(ride)}
              >
                <Text style={styles.moreInfo}>{translateData.moreInfo}</Text>
              </TouchableOpacity>
            ) : taxidoSettingData?.taxido_values?.activation?.bidding == 0 ? (
              <View
                style={[styles.InfoContainer, { flexDirection: viewRtlStyle }]}
              >
                <TouchableOpacity
                  style={styles.moreInfoContainer}
                  activeOpacity={0.7}
                  onPress={() => gotoInfo(ride)}
                >
                  <Text style={styles.moreInfo}>{translateData.moreInfo}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.acceptContainer}
                  activeOpacity={0.7}
                  onPress={() => {
                    acceptRide(ride.id)
                  }}
                >
                  <Text style={styles.acceptText}>{translateData.accept}</Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </>
        )
      }

      {
        ride?.service_category?.service_category_type === 'rental' && (
          <View style={[styles.InfoContainer, { flexDirection: viewRtlStyle }]}>
            <TouchableOpacity
              style={styles.moreInfoContainer}
              activeOpacity={0.7}
              onPress={() => gotoInfo(ride)}
            >
              <Text style={styles.moreInfo}>{translateData.moreInfo}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.acceptContainer}
              activeOpacity={0.7}
              onPress={() => {
                if (ride.is_with_driver == 1) {
                  selectDriver(ride);
                } else {
                  acceptRide(ride?.id)
                }
              }}

            >
              <Text style={styles.acceptText}>{translateData.accept}</Text>
            </TouchableOpacity>
          </View>
        )
      }

      {
        ride?.service?.service_type === 'ambulance' && (
          <TouchableOpacity
            style={[
              styles.acceptContainer,
              { width: '100%', marginTop: windowHeight(1) },
            ]}
            activeOpacity={0.7}
            onPress={() => acceptAmbulance(ride?.id)}
          >
            <Text style={styles.acceptText}>{translateData.accept}</Text>
          </TouchableOpacity>
        )
      }
    </TouchableOpacity >
  )
});

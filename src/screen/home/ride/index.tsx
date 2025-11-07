import { View, Text, TouchableOpacity, TextInput } from 'react-native'
import React, { useState, useEffect } from 'react'
import appColors from '../../../theme/appColors'
import { useTheme, useRoute } from '@react-navigation/native'
import styles from './styles'
import { Map } from '../../mapView'
import commanStyles from '../../../style/commanStyles'
import { Button, BackButton, notificationHelper } from '../../../commonComponents'
import { UserDetails } from './component/userDetails'
import { useValues } from '../../../utils/context'
import { DriverRideRequest } from '../../../api/interface/rideRequestInterface'
import { bidDataPost, rideDataGets } from '../../../api/store/action/index'
import { useDispatch, useSelector } from 'react-redux'
import { windowHeight, windowWidth } from '../../../theme/appConstant'
import firestore from '@react-native-firebase/firestore'
import { useAppNavigation } from '../../../utils/navigation'
import NotificationHelper from '../../../commonComponents/helper/localNotificationhelper'

export function Ride() {
  const navigation = useAppNavigation()
  const { textRtlStyle, viewRtlStyle, isDark } = useValues()
  const { colors } = useTheme()
  const [bidId, setBidID] = useState<number | null>(null)
  const route = useRoute()
  const { ride } = route.params
  const [value, setValue] = useState(ride?.ride_fare)
  const dispatch = useDispatch()
  const { translateData } = useSelector(state => state.setting)
  const { zoneValue } = useSelector(state => state.zoneUpdate)
  const [bidload, setbidloading] = useState(false)
  const { selfDriver } = useSelector(state => state.account)


  useListenToBidStatus(
    ride?.id?.toString() ?? null,
    bidId?.toString() ?? null,
    navigation,
  )

  const gotoAcceptFare = async () => {
    setbidloading(true)
    let driver = {
      name: selfDriver?.name,
      profile_image_url: selfDriver?.profile_image_url,
    }
    let payload: DriverRideRequest = {
      amount: value,
      ride_request_id: ride?.id,
      currency_code: zoneValue?.currency_code,
    }
    dispatch(bidDataPost(payload))
      .unwrap()
      .then(async (res: any) => {
        if (res?.id) {
          notificationHelper('', 'Bid Place', 'success')
          setbidloading(false)
          const bidData = {
            id: String(res.id),
            amount: String(res.amount ?? ''),
            ride_id: ride?.ride_id ? String(ride.ride_id) : '', 
            ride_request_id: String(res.ride_request_id ?? ''),
            status: '',
            created_at: firestore.Timestamp.now(),
            driver: driver,
            vehicle_info: selfDriver?.vehicle_info,
          }
          try {
            await firestore()
              .collection('ride_requests')
              .doc(bidData.ride_request_id)
              .collection('bids')
              .doc(bidData.id)
              .set(bidData)
          } catch (error) {
            console.error('Failed to add bid:', error)
            notificationHelper('', error, 'error')
          }

          setBidID(res.id)
        } else {
          notificationHelper('', res?.message, 'error')
          setbidloading(false)
        }
        setBidID(res.id)
      })
  }

  function useListenToBidStatus(
    rideRequestId: string | null,
    bidId: string | null,
    navigation: navigation,
  ) {
    useEffect(() => {
      if (!rideRequestId || !bidId) return

      const unsubscribe = firestore()
        .collection('ride_requests')
        .doc(rideRequestId)
        .collection('bids')
        .doc(bidId)
        .onSnapshot(doc => {
          if (!doc.exists) {
            navigation.goBack()
            return
          }

          const data = doc.data()
          const status = data?.status
          const ride_ID = data?.ride_id


          if (status === 'accepted') {
            if (data?.service_category?.service_category_type === 'schedule') {
              navigation.navigate('TabNav')
              dispatch(rideDataGets())
              NotificationHelper.showNotification({
                title: '🚖 Ride Scheduled',
                message: 'A ride has been scheduled. Please review the Myride details and prepare for pickup',
              });
            } else {
              navigation.navigate('AcceptFare', { ride_Id: ride_ID })
              dispatch(rideDataGets())
              NotificationHelper.showNotification({
                title: '🎉 Bid Approved',
                message: 'Your bid has been approved. Let’s hit the road! 🚗 Check MyRides for details.',
              });
            }
          } else if (status === 'rejected') {
            navigation.goBack()
            notificationHelper(
              '',
              'Your bid has been rejected by the rider.',
              'error',
            )
            NotificationHelper.showNotification({
              title: '😕 Bid Not Accepted',
              message: 'Your bid wasn’t selected this time. Keep bidding — more rides are waiting! 🚗',
            });
          }
        })

      return () => unsubscribe()
    }, [rideRequestId, bidId, navigation])
  }

  const handleIncrement = () => {
    setValue(prev => Number(prev) + 10)
  }

  const handleDecrement = () => {
    setValue(prev => {
      const numericPrev = Number(prev)
      if (numericPrev > ride?.ride_fare) {
        return numericPrev - 10
      }
      return numericPrev
    })
  }

  const formatCurrency = (amount: number) => {
    return `${zoneValue?.currency_symbol}${Number(amount).toLocaleString(
      undefined,

    )}`
  }
  const handleChange = (text: string) => {
    const numericText = text
      .replace(zoneValue?.currency_symbol, '')
      .replace(/,/g, '')
    const num = parseFloat(numericText)
    if (!isNaN(num)) {
      setValue(num)
    } else {
      setValue(0)
    }
  }


  const buttonColor =
    value >= ride?.ride_fare ? appColors.primary : appColors.disabled

  return (
    <View style={commanStyles.main}>
      <View style={styles.mapSection}>
        <Map Destinationlocation={ride?.location_coordinates[1]} driverId={ride?.drivers?.id} />
      </View>
      <View style={styles.extraSection}></View>
      <View style={[styles.backButton]}>
        <BackButton />
      </View>
      <View style={styles.greenSection}>
        <UserDetails RideData={ride} />
        <View style={[styles.bottomView, { backgroundColor: colors.card }]}>
          <Text
            style={[
              styles.text,
              { color: colors.text, textAlign: textRtlStyle },
            ]}
          >
            {translateData.offerYourFare}
          </Text>
          <View
            style={[
              styles.boxContainer,
              {
                backgroundColor: colors.background,
                flexDirection: viewRtlStyle,
              },
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={handleDecrement}
              style={[
                styles.boxLeft,
                {
                  backgroundColor:
                    value <= ride?.ride_fare ? colors.card : colors.card,
                },
              ]}
              disabled={value <= ride?.ride_fare}
            >
              <Text
                style={[
                  styles.value,
                  { color: isDark ? appColors.white : appColors.primaryFont },
                ]}
              >
                -10
              </Text>
            </TouchableOpacity>

            <View style={{ width: windowWidth(20), top: windowHeight(0.4) }}>
              <TextInput
                backgroundColor={colors.background}
                borderColor={colors.background}
                value={formatCurrency(value)}
                onChangeText={handleChange}
                keyboardType="numeric"
                style={styles.textInput}
              />
            </View>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={handleIncrement}
              style={[styles.boxRight, { backgroundColor: colors.card }]}
            >
              <Text
                style={[
                  styles.value,
                  { color: isDark ? appColors.white : appColors.primaryFont },
                ]}
              >
                +10
              </Text>
            </TouchableOpacity>
          </View>
          <View style={styles.button}>
            <Button
              onPress={gotoAcceptFare}
              title={`${translateData.acceptFareon} ${zoneValue.currency_symbol}${value}`}
              backgroundColor={buttonColor}
              color={appColors.white}
              loading={bidload}
            />
          </View>
        </View>
      </View>
    </View>
  )
}

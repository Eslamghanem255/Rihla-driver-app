import { View } from 'react-native'
import React, { useEffect, useState } from 'react'
import { useTheme, useRoute } from '@react-navigation/native'
import styles from './styles'
import { BackButton, notificationHelper } from '../../../commonComponents'
import { TotalFair } from './component'
import appColors from '../../../theme/appColors'
import { DriverProfile } from '../../../commonComponents'
import { Button } from '../../../commonComponents'
import { useDispatch, useSelector } from 'react-redux'
import firestore from '@react-native-firebase/firestore'
import { ArrivedMap } from '../../../commonComponents/maps/arrivedMap'
import { useAppNavigation } from '../../../utils/navigation'
import { rideDataGets } from '../../../api/store/action'

export function AcceptFare() {
  const navigation = useAppNavigation()
  const { colors } = useTheme()
  const route = useRoute()
  const { ride_Id, ride_Details } = route.params
  const { selfDriver } = useSelector((state: any) => state.account);
  const Driver_Id = selfDriver?.id;
  const [rideData, setRideData] = useState(null);
  const dispatch = useDispatch()




  useEffect(() => {
    if (!ride_Id) return;
    const unsubscribe = firestore()
      .collection('rides')
      .doc(ride_Id.toString())
      .onSnapshot(docSnap => {
        if (docSnap.exists) {
          const data = docSnap.data();

          setRideData(data);
          if (data?.ride_status?.slug === 'cancelled') {
            navigation.goBack();
            notificationHelper("", "Ride Canceled", "error")
          }
        } else {
          console.warn('❗ Ride not found');
          setRideData(null);
        }
      }, error => {
        console.error('🔥 Firestore real-time error:', error);
      });

    return () => unsubscribe();
  }, [ride_Id]);


  const gotoPickup = async () => {
    try {
      await firestore()
        .collection('rides')
        .doc(ride_Id.toString())
        .update({
          'ride_status.slug': 'arrived',
          'ride_status.name': 'Arrived',
        });
      navigation.navigate('OtpRide', { rideData: rideData, ride_Id: ride_Id })
      dispatch(rideDataGets())

    } catch (error) {
      console.error('❌ Failed to update ride status:', error);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.mapSection}>
        <ArrivedMap Pickuplocation={ride_Details?.location_coordinates[0]} driverId={Driver_Id} />
      </View>
      <View style={styles.backButton}>
        <BackButton />
      </View>
      <View style={styles.greenSection}>
        <View
          style={[
            styles.additionalSection,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <DriverProfile
            iconColor={appColors.primary}
            backgroundColor={appColors.graybackground}
            borderRadius={25}
            showInfoIcon={true}
            userDetails={rideData?.rider}
            rideDetails={rideData}
          />
        </View>
        <TotalFair
          onPress={gotoPickup}
          totalAmount={rideData?.ride_fare}
          paymentMethod={rideData?.payment_method}
        />
        <Button
          title={'Arrived'}
          backgroundColor={appColors.primary}
          color={appColors.white}
          onPress={gotoPickup}
        />
      </View>
    </View>
  )
}

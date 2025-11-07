import React, { useCallback, useEffect } from "react";
import { Image, Text, View } from "react-native";
import Icons from "../../utils/icons/icons";
import appColors from "../../theme/appColors";
import Images from "../../utils/images/images";
import { useValues } from "../../utils/context";
import { useDispatch, useSelector } from "react-redux";
import styles from "./styles";
import { Button } from "../../commonComponents";
import { fontSizes, windowHeight } from "../../theme/appConstant";
import appFonts from "../../theme/appFonts";
import { selfDriverData } from "../../api/store/action";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import firestore from '@react-native-firebase/firestore'


export function Verification() {
    const { translateData } = useSelector(state => state.setting)
    const { selfDriver } = useSelector((state: any) => state.account)
    const { documentData } = useSelector((state) => state.documents);
    const dispatch = useDispatch();
    const navigation = useNavigation();

    useFocusEffect(
        useCallback(() => {
            dispatch(selfDriverData())
        }, [dispatch]),
    )

    useEffect(() => {

        if (!selfDriver?.id) return;

        const unsubscribe = firestore()
            .collection('driverTrack')
            .doc(selfDriver.id.toString())
            .onSnapshot(doc => {
                const data = doc.data();

                if (data?.is_verified == 1) {
                    navigation.reset({
                        index: 0,
                        routes: [{ name: 'TabNav' }],
                    });
                }
            });
        return () => unsubscribe();
    }, [selfDriver?.id]);


    const gotoDocUpdate = () => {
        navigation.navigate('DocumentDetail', { NavValue: 1 });
    }


    const { viewRtlStyle, isDark } = useValues()

    const hasRejectedDocument = Array.isArray(selfDriver?.documents)
        ? selfDriver.documents.some(doc => doc?.status === 'rejected')
        : false;

    return (
        <View style={{ height: '100%' }}>
            <View style={{ height: '10%', backgroundColor: appColors.white, width: '100%' }}>
                <Text style={{ top: windowHeight(3.8), justifyContent: 'center', textAlign: 'center', fontSize: fontSizes.FONT5, fontFamily: appFonts.medium, color: appColors.black }}>Verification</Text>
            </View>
            <View style={[styles.main, { backgroundColor: isDark ? appColors.black : appColors.graybackground }]}>
                <Image source={Images.verification} resizeMode="contain" style={styles.image} />
                <View style={[styles.container, { flexDirection: viewRtlStyle }]}>
                    <Text style={[styles.title, { color: isDark ? appColors.white : appColors.primaryFont }]}>Verification is Under Process</Text>
                    <Icons.Info />
                </View>
                <Text style={styles.text}>Verification in progress and being reviewed. You'll be notified shortly.</Text>
                {hasRejectedDocument && (
                    <View style={styles.btn}>
                        <Button
                            title={'Update Document'}
                            backgroundColor={appColors.primary}
                            color={appColors.white}
                            onPress={gotoDocUpdate}
                        />
                    </View>
                )}

            </View >
        </View>

    )
}
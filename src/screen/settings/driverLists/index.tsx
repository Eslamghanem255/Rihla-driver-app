import { View, Text, TouchableOpacity } from 'react-native'
import React from 'react'
import { BackButton } from '../../../commonComponents'
import appColors from '../../../theme/appColors'
import styles from './styles'
import { windowHeight } from '../../../theme/appConstant'
import Icons from '../../../utils/icons/icons'

const DriverList = () => {
    return (
        <View>
            <View
                style={[
                    styles.header,
                    {
                        backgroundColor: appColors.white,
                        flexDirection: 'row',
                    },
                ]}
            >
                <BackButton />
                <View style={styles.headerTitle}>
                    <Text style={[styles.activeRide, { color: appColors.primaryFont }]}>{"Driver List"}</Text>
                </View>
                <TouchableOpacity style={{ height: windowHeight(4.7), width: windowHeight(4.7), borderWidth: 1, borderRadius: windowHeight(0.9), borderColor: appColors.border, alignItems: 'center', justifyContent: 'center' }}>
                    <Icons.plus />
                </TouchableOpacity>

            </View>

        </View>
    )
}

export default DriverList
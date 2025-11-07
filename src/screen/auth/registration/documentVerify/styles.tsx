import { StyleSheet } from 'react-native'
import appColors from '../../../../theme/appColors'
import { fontSizes, windowHeight, windowWidth } from '../../../../theme/appConstant'

const styles = StyleSheet.create({
  main: {
    flex: 1,
    backgroundColor: appColors.white,
  },
  sub: {
    minHeight: '100%',
  },
  spaceHorizantal: {
    marginHorizontal: windowWidth(4),
  },
  buttonView: {
    marginVertical: windowHeight(2),
    marginBottom: windowHeight(2),
  },
  titleText: {
    color: appColors.red,
    marginTop: windowHeight(0.5),
    fontSize: fontSizes.FONT3,

  },
  dateContainer: {
    marginBottom: windowHeight(3),
  },
  inputBox: {
    borderWidth: 1,
    borderRadius: 6,
    padding: 10,
    borderColor: '#ccc',
    backgroundColor: '#fff',
  },

})
export default styles

const {
  AndroidConfig,
  withAndroidColors,
  withAndroidColorsNight,
  withAndroidStyles,
} = require('expo/config-plugins');

const name = 'appAccent';

/** The color of the buttons in Android's own dialogs, which would be green without it. */
module.exports = function withAndroidAccent(config, { light, dark }) {
  const setColor = (value) => (mod) => {
    mod.modResults = AndroidConfig.Colors.assignColorValue(mod.modResults, { name, value });
    return mod;
  };
  config = withAndroidColors(config, setColor(light));
  config = withAndroidColorsNight(config, setColor(dark));
  return withAndroidStyles(config, (mod) => {
    mod.modResults = AndroidConfig.Styles.assignStylesValue(mod.modResults, {
      add: true,
      parent: AndroidConfig.Styles.getAppThemeGroup(),
      name: 'colorAccent',
      value: `@color/${name}`,
    });
    return mod;
  });
};

const {
  withAppDelegate,
  withPodfile,
  withPodfileProperties,
} = require("expo/config-plugins");

// ios/ is generated and git-ignored, so the native settings that
// @react-native-firebase needs live here and survive `expo prebuild --clean`.

const PODFILE_FLAGS = [
  "$RNFirebaseDisableSPM = true",
  "$RNFirebaseAsStaticFramework = true",
];

const withStaticFrameworks = (config) =>
  withPodfileProperties(config, (cfg) => {
    cfg.modResults["ios.useFrameworks"] = "static";
    return cfg;
  });

const withFirebasePodfileFlags = (config) =>
  withPodfile(config, (cfg) => {
    const { contents } = cfg.modResults;
    const missing = PODFILE_FLAGS.filter((flag) => !contents.includes(flag));
    if (missing.length === 0) return cfg;
    if (!/^target '/m.test(contents)) {
      throw new Error("withFirebaseIos: no target found in Podfile");
    }
    cfg.modResults.contents = contents.replace(
      /^target '/m,
      () => `${missing.join("\n")}\n\ntarget '`,
    );
    return cfg;
  });

const withFirebaseConfigure = (config) =>
  withAppDelegate(config, (cfg) => {
    let { contents } = cfg.modResults;
    if (!/^import FirebaseCore$/m.test(contents)) {
      contents = `import FirebaseCore\n${contents}`;
    }
    if (!contents.includes("FirebaseApp.configure()")) {
      const anchor = /^([ \t]*)let delegate = ReactNativeDelegate\(\)/m;
      if (!anchor.test(contents)) {
        throw new Error(
          "withFirebaseIos: could not find where to add FirebaseApp.configure() in AppDelegate.swift",
        );
      }
      contents = contents.replace(
        anchor,
        (line, indent) => `${indent}FirebaseApp.configure()\n${line}`,
      );
    }
    cfg.modResults.contents = contents;
    return cfg;
  });

module.exports = (config) =>
  withFirebaseConfigure(withFirebasePodfileFlags(withStaticFrameworks(config)));

const { withAppBuildGradle } = require("expo/config-plugins");

const KEY = "REWIND_RELEASE_STORE_FILE";

const release = `        release {
            if (project.hasProperty("${KEY}")) {
                storeFile file(${KEY})
                storePassword REWIND_RELEASE_STORE_PASSWORD
                keyAlias REWIND_RELEASE_KEY_ALIAS
                keyPassword REWIND_RELEASE_KEY_PASSWORD
            }
        }
`;

const pick = `signingConfig project.hasProperty("${KEY}") ? signingConfigs.release : signingConfigs.debug`;

module.exports = function withReleaseSigning(config) {
	return withAppBuildGradle(config, (config) => {
		const before = config.modResults.contents;

		if (before.includes(KEY)) {
			return config;
		}

		const after = before
			.replace(/signingConfigs \{\n/, (found) => found + release)
			.replace(
				/(release \{[^}]*?)signingConfig signingConfigs\.debug/,
				(_, head) => head + pick,
			);

		if (!after.includes(release) || !after.includes(pick)) {
			throw new Error(
				"withReleaseSigning: build.gradle has changed shape",
			);
		}

		config.modResults.contents = after;

		return config;
	});
};

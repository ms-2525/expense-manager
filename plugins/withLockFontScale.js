/**
 * Hard-lock Android system font scale to 1.0 for the whole app.
 *
 * OEM "Standard" (Samsung One UI vs Vivo) often still reports different
 * fontScale values, which makes RN Text look oversized on some phones.
 * attachBaseContext forces scale 1 so design tokens stay stable.
 *
 * Survives `expo prebuild` via withMainActivity.
 */
const {
  withMainActivity,
  createRunOncePlugin,
} = require('expo/config-plugins');

const IMPORT_CONTEXT = 'import android.content.Context';
const IMPORT_CONFIGURATION = 'import android.content.res.Configuration';

const ATTACH_BASE_CONTEXT = `
  /**
   * Lock system font scale to 1.0 so Samsung/Vivo "Standard" (and user
   * accessibility text size) cannot enlarge app type. Design sizes live in
   * ui/theme/tokens.ts.
   */
  override fun attachBaseContext(newBase: Context) {
    val configuration = Configuration(newBase.resources.configuration)
    configuration.fontScale = 1.0f
    val context = newBase.createConfigurationContext(configuration)
    super.attachBaseContext(context)
  }
`;

function ensureImport(contents, importLine) {
  if (contents.includes(importLine)) {
    return contents;
  }
  // After package line — first import block.
  return contents.replace(
    /(package [^\n]+\n)/,
    `$1${importLine}\n`,
  );
}

function withLockFontScaleMainActivity(config) {
  return withMainActivity(config, (config) => {
    let contents = config.modResults.contents;

    if (
      contents.includes('fontScale = 1.0f') ||
      contents.includes('fontScale = 1f')
    ) {
      return config;
    }

    contents = ensureImport(contents, IMPORT_CONTEXT);
    contents = ensureImport(contents, IMPORT_CONFIGURATION);

    // Insert attachBaseContext after class opening / first method is fine —
    // place before getMainComponentName when present, else before final `}`.
    if (contents.includes('override fun getMainComponentName()')) {
      contents = contents.replace(
        /(\n\s*override fun getMainComponentName\(\))/,
        `\n${ATTACH_BASE_CONTEXT}$1`,
      );
    } else {
      const lastBrace = contents.lastIndexOf('}');
      if (lastBrace === -1) {
        throw new Error(
          'withLockFontScale: could not find end of MainActivity class',
        );
      }
      contents =
        contents.slice(0, lastBrace) +
        ATTACH_BASE_CONTEXT +
        '\n' +
        contents.slice(lastBrace);
    }

    config.modResults.contents = contents;
    return config;
  });
}

module.exports = createRunOncePlugin(
  withLockFontScaleMainActivity,
  'withLockFontScale',
  '1.0.0',
);

// Health Connect has its own "privacy policy" link on its permission screen. Android opens it by
// starting this app with one of the actions below; without this the app would just show Today.
// Here those starts are turned into the in-app link mohitly://privacy, which opens the policy.
const { withMainActivity } = require('expo/config-plugins');

const HELPER = `
  /** Health Connect's "privacy policy" link opens the policy screen (see plugins/withPrivacyIntents.js). */
  private fun openPolicyIfAsked(intent: android.content.Intent?): android.content.Intent? {
    val asked = intent?.action == "androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE" ||
      intent?.action == "android.intent.action.VIEW_PERMISSION_USAGE"
    if (!asked) return intent
    return android.content.Intent(android.content.Intent.ACTION_VIEW, android.net.Uri.parse("SCHEME://privacy"))
      .setClass(this, MainActivity::class.java)
  }

  override fun onNewIntent(intent: android.content.Intent) {
    super.onNewIntent(openPolicyIfAsked(intent)!!)
  }
`;

module.exports = function withPrivacyIntents(config) {
  return withMainActivity(config, (c) => {
    let src = c.modResults.contents;
    if (src.includes('openPolicyIfAsked')) return c;
    const create = /override fun onCreate\(savedInstanceState: Bundle\?\) \{\n/;
    const open = /class MainActivity : ReactActivity\(\) \{\n/;
    if (c.modResults.language !== 'kt' || !create.test(src) || !open.test(src)) {
      throw new Error('withPrivacyIntents: MainActivity does not look as expected; update the plugin.');
    }
    src = src.replace(create, (m) => `${m}    setIntent(openPolicyIfAsked(intent))\n`);
    src = src.replace(open, (m) => m + HELPER.replace('SCHEME', c.scheme));
    c.modResults.contents = src;
    return c;
  });
};

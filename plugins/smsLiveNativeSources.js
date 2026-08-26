/**
 * Native Kotlin sources + ProGuard keep for background live SMS
 * (SmsLiveReceiver + TaskService). Written into gitignored android/ on every
 * prebuild — keep templates here so the Expo config plugin and verify/tests
 * share one source of truth.
 */

const fs = require('fs');
const path = require('path');

function writeSmsLiveNativeSources(projectRoot, androidPackage) {
  const packagePath = androidPackage.replace(/\./g, '/');
  const dir = path.join(
    projectRoot,
    'android/app/src/main/java',
    packagePath,
    'sms',
  );
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'SmsLiveReceiver.kt'),
    smsLiveReceiverSource(androidPackage),
    'utf8',
  );
  fs.writeFileSync(
    path.join(dir, 'SmsLiveTaskService.kt'),
    smsLiveTaskServiceSource(androidPackage),
    'utf8',
  );
  writeSmsLiveProguard(projectRoot, androidPackage);
}

/**
 * Keep rules for gitignored android/app/proguard-rules.pro.
 * Hand-edits there do not survive prebuild.
 */
function applySmsLiveProguard(contents, androidPackage) {
  const keepSms = `-keep class ${androidPackage}.sms.** { *; }`;
  if (contents.includes(keepSms)) return contents;
  const block = [
    '',
    '# Live SMS receiver + headless service (withAndroidSmsPermissions).',
    keepSms,
    '-keep class com.facebook.react.HeadlessJsTaskService { *; }',
    '',
  ].join('\n');
  if (contents === '') return block.trimStart();
  return contents.endsWith('\n') ? `${contents}${block.trimStart()}\n` : `${contents}\n${block.trimStart()}\n`;
}

function writeSmsLiveProguard(projectRoot, androidPackage) {
  const proguardPath = path.join(
    projectRoot,
    'android/app/proguard-rules.pro',
  );
  if (!fs.existsSync(proguardPath)) return;
  const next = applySmsLiveProguard(
    fs.readFileSync(proguardPath, 'utf8'),
    androidPackage,
  );
  fs.writeFileSync(proguardPath, next);
}

function smsLiveReceiverSource(androidPackage) {
  return `package ${androidPackage}.sms

import android.app.ActivityManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.provider.Telephony
import com.facebook.react.HeadlessJsTaskService

/**
 * Catches SMS_RECEIVED while the UI is backgrounded and starts the headless
 * JS task (see index.js -> SmsLiveTask). Foreground traffic stays on the
 * JS sms-listener path so we do not double-run parse/notify.
 */
class SmsLiveReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    if (intent?.action != Telephony.Sms.Intents.SMS_RECEIVED_ACTION) return
    if (isAppOnForeground(context)) return

    val messages = Telephony.Sms.Intents.getMessagesFromIntent(intent)
    if (messages.isNullOrEmpty()) return

    val body = StringBuilder()
    var originatingAddress: String? = null
    var timestamp = 0L
    for (message in messages) {
      body.append(message.messageBody.orEmpty())
      if (originatingAddress == null) {
        originatingAddress = message.originatingAddress
      }
      timestamp = maxOf(timestamp, message.timestampMillis)
    }
    val text = body.toString()
    if (text.isBlank()) return

    val serviceIntent = Intent(context, SmsLiveTaskService::class.java).apply {
      putExtra(SmsLiveTaskService.EXTRA_BODY, text)
      putExtra(SmsLiveTaskService.EXTRA_ORIGINATING_ADDRESS, originatingAddress)
      putExtra(SmsLiveTaskService.EXTRA_TIMESTAMP, timestamp)
    }
    try {
      context.startService(serviceIntent)
      HeadlessJsTaskService.acquireWakeLockNow(context)
    } catch (_error: Exception) {
      // SMS_RECEIVED is briefly exempt from background-start limits; if the
      // OEM still blocks us, fail soft — catch-up will pick up on next open.
    }
  }

  private fun isAppOnForeground(context: Context): Boolean {
    val activityManager =
      context.getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager
        ?: return false
    val appProcesses = activityManager.runningAppProcesses ?: return false
    val packageName = context.packageName
    for (appProcess in appProcesses) {
      if (
        appProcess.importance == ActivityManager.RunningAppProcessInfo.IMPORTANCE_FOREGROUND &&
        appProcess.processName == packageName
      ) {
        return true
      }
    }
    return false
  }
}
`;
}

function smsLiveTaskServiceSource(androidPackage) {
  return `package ${androidPackage}.sms

import android.content.Intent
import com.facebook.react.HeadlessJsTaskService
import com.facebook.react.bridge.Arguments
import com.facebook.react.jstasks.HeadlessJsTaskConfig

/**
 * Bridges SMS_RECEIVED to JS headless task SmsLiveTask
 * (capture/android/smsLiveHeadless.ts).
 */
class SmsLiveTaskService : HeadlessJsTaskService() {
  override fun getTaskConfig(intent: Intent?): HeadlessJsTaskConfig? {
    if (intent == null) return null
    val body = intent.getStringExtra(EXTRA_BODY)?.trim().orEmpty()
    if (body.isEmpty()) return null

    val data = Arguments.createMap().apply {
      putString("body", body)
      val address = intent.getStringExtra(EXTRA_ORIGINATING_ADDRESS)
      if (address != null) {
        putString("originatingAddress", address)
      } else {
        putNull("originatingAddress")
      }
      putDouble(
        "timestamp",
        intent.getLongExtra(EXTRA_TIMESTAMP, System.currentTimeMillis()).toDouble(),
      )
    }

    return HeadlessJsTaskConfig(
      TASK_NAME,
      data,
      TASK_TIMEOUT_MS,
      // Allow when a host is still attached but not "foreground" importance
      // (multi-window / OEM quirks). Foreground SMS still prefer the JS listener.
      true,
    )
  }

  companion object {
    const val TASK_NAME = "SmsLiveTask"
    const val EXTRA_BODY = "body"
    const val EXTRA_ORIGINATING_ADDRESS = "originatingAddress"
    const val EXTRA_TIMESTAMP = "timestamp"
    private const val TASK_TIMEOUT_MS = 60_000L
  }
}
`;
}

module.exports = {
  writeSmsLiveNativeSources,
  smsLiveReceiverSource,
  smsLiveTaskServiceSource,
  applySmsLiveProguard,
};

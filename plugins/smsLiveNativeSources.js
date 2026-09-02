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
import android.os.Build
import android.provider.Telephony
import com.facebook.react.HeadlessJsTaskService

/**
 * Catches SMS_RECEIVED while the UI is not on screen and starts the headless
 * JS task (see index.js -> SmsLiveTask). Visible UI stays on the JS
 * sms-listener path so we do not double-run parse/notify.
 *
 * Do not use process IMPORTANCE_FOREGROUND as "JS will handle this": Vivo /
 * OriginOS still reports that after Home while the JS thread is frozen, so
 * the native path was skipped and the tray only appeared on the next open.
 */
class SmsLiveReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    if (intent?.action != Telephony.Sms.Intents.SMS_RECEIVED_ACTION) return
    if (isUiInteractive(context)) return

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
      // Wake lock first so the device cannot sleep between start and FGS.
      HeadlessJsTaskService.acquireWakeLockNow(context)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        context.startForegroundService(serviceIntent)
      } else {
        context.startService(serviceIntent)
      }
    } catch (_error: Exception) {
      // SMS_RECEIVED is briefly exempt from background-start limits; if the
      // OEM still blocks us, fail soft — catch-up will pick up on next open.
    }
  }

  /**
   * True only when a task for this app is actually on screen.
   * Home / recents / freeze: run the native path even if importance is still
   * FOREGROUND. Empty appTasks is not proof of a visible UI (OEM) — prefer
   * native; JS tray dedupe drops a double parse.
   */
  private fun isUiInteractive(context: Context): Boolean {
    val activityManager =
      context.getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager
        ?: return false
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      val tasks = activityManager.appTasks
      if (!tasks.isNullOrEmpty()) {
        return tasks.any { task ->
          try {
            task.taskInfo.isVisible
          } catch (_error: Exception) {
            false
          }
        }
      }
      return false
    }
    val state = ActivityManager.RunningAppProcessInfo()
    ActivityManager.getMyMemoryState(state)
    return state.importance ==
      ActivityManager.RunningAppProcessInfo.IMPORTANCE_FOREGROUND
  }
}
`;
}

function smsLiveTaskServiceSource(androidPackage) {
  return `package ${androidPackage}.sms

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import androidx.core.app.NotificationCompat
import com.facebook.react.HeadlessJsTaskService
import com.facebook.react.bridge.Arguments
import com.facebook.react.jstasks.HeadlessJsTaskConfig

/**
 * Bridges SMS_RECEIVED to JS headless task SmsLiveTask
 * (capture/android/smsLiveHeadless.ts).
 *
 * Must call startForeground within ~5s of startForegroundService or Android
 * (and Vivo freeze) kills the work — JS never posts the Bank SMS tray item
 * until the next open.
 */
class SmsLiveTaskService : HeadlessJsTaskService() {
  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    startProcessingForeground()
    val result = super.onStartCommand(intent, flags, startId)
    if (result == START_NOT_STICKY) {
      stopSelf(startId)
    }
    return result
  }

  override fun onDestroy() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
      stopForeground(STOP_FOREGROUND_REMOVE)
    } else {
      @Suppress("DEPRECATION")
      stopForeground(true)
    }
    super.onDestroy()
  }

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
      // Allow when a host is still attached but not on screen (Home / OEM
      // freeze). Visible UI still prefers the JS listener.
      true,
    )
  }

  private fun startProcessingForeground() {
    ensureProcessingChannel()
    val notification = NotificationCompat.Builder(this, PROCESSING_CHANNEL_ID)
      .setContentTitle("Bank SMS")
      .setContentText("Reading message...")
      .setSmallIcon(${androidPackage}.R.drawable.notification_icon)
      .setPriority(NotificationCompat.PRIORITY_LOW)
      .setSilent(true)
      .setOngoing(true)
      .setCategory(NotificationCompat.CATEGORY_SERVICE)
      .build()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
      startForeground(
        PROCESSING_NOTIFICATION_ID,
        notification,
        ServiceInfo.FOREGROUND_SERVICE_TYPE_SHORT_SERVICE,
      )
    } else {
      startForeground(PROCESSING_NOTIFICATION_ID, notification)
    }
  }

  private fun ensureProcessingChannel() {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val manager = getSystemService(NotificationManager::class.java) ?: return
    val existing = manager.getNotificationChannel(PROCESSING_CHANNEL_ID)
    if (existing != null) return
    val channel = NotificationChannel(
      PROCESSING_CHANNEL_ID,
      "SMS processing",
      NotificationManager.IMPORTANCE_LOW,
    )
    channel.setShowBadge(false)
    channel.setSound(null, null)
    manager.createNotificationChannel(channel)
  }

  companion object {
    const val TASK_NAME = "SmsLiveTask"
    const val EXTRA_BODY = "body"
    const val EXTRA_ORIGINATING_ADDRESS = "originatingAddress"
    const val EXTRA_TIMESTAMP = "timestamp"
    private const val TASK_TIMEOUT_MS = 60_000L
    private const val PROCESSING_CHANNEL_ID = "sms-live-processing"
    private const val PROCESSING_NOTIFICATION_ID = 0x534D53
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

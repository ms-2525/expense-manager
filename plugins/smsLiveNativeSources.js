/**
 * Native Kotlin for background live SMS (SmsLiveReceiver).
 * Written into gitignored android/ on every prebuild — keep templates here so
 * the Expo config plugin and verify/tests share one source of truth.
 *
 * The receiver posts the Bank SMS tray item itself. Do not start JS / FGS /
 * HeadlessJsTaskService — those freeze until the UI is opened.
 */

/** Must match `capture/android/smsJsLiveness.ts`. */
const SMS_JS_LIVENESS_FILENAME = 'sms_js_liveness';
const SMS_JS_LIVENESS_MAX_AGE_MS = 4000;

/** Must match `capture/android/smsLiveNativeConfig.ts`. */
const SMS_LIVE_NATIVE_CONFIG_FILENAME = 'sms_live_native.json';

/** Must match `ui/sms/notifications.ts` SMS_CHANNEL_ID. */
const SMS_LIVE_CHANNEL_ID = 'sms-candidates';

/** Expo Router path for native tray tap (`app/sms-live-tap.tsx`). */
const SMS_LIVE_TAP_PATH = 'sms-live-tap';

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
  const staleService = path.join(dir, 'SmsLiveTaskService.kt');
  if (fs.existsSync(staleService)) {
    fs.unlinkSync(staleService);
  }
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
    '# Live SMS receiver (withAndroidSmsPermissions).',
    keepSms,
    '',
  ].join('\n');
  if (contents === '') return block.trimStart();
  return contents.endsWith('\n')
    ? `${contents}${block.trimStart()}\n`
    : `${contents}\n${block.trimStart()}\n`;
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

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Build
import android.provider.Telephony
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import org.json.JSONArray
import org.json.JSONObject
import java.io.File
import java.util.Locale

/**
 * Catches SMS_RECEIVED and posts the Bank SMS tray item in-process.
 *
 * Do not boot JS here. Headless JS shares the UI thread and only runs after
 * the app is opened on OEMs that freeze JS in the background.
 *
 * A fresh JS liveness file means the foreground listener is pumping — skip
 * so that path can post the richer parsed tray item. Tray id is a body hash
 * so a later JS post replaces this one instead of stacking.
 */
class SmsLiveReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    if (intent?.action != Telephony.Sms.Intents.SMS_RECEIVED_ACTION) return
    if (isJsListenerAlive(context)) return

    val config = readLiveConfig(context) ?: return
    if (!config.enabled) return

    val messages = Telephony.Sms.Intents.getMessagesFromIntent(intent)
    if (messages.isNullOrEmpty()) return

    val body = StringBuilder()
    var originatingAddress: String? = null
    for (message in messages) {
      body.append(message.messageBody.orEmpty())
      if (originatingAddress == null) {
        originatingAddress = message.originatingAddress
      }
    }
    val text = body.toString()
    if (text.isBlank()) return
    if (matchesAnyKeyword(text, config.skip)) return
    if (!matchesAnyKeyword(text, config.currency)) return
    if (
      !matchesAnyKeyword(text, config.expense) &&
      !matchesAnyKeyword(text, config.income)
    ) {
      return
    }

    val amountTitle = extractAmountTitle(text, config.currency) ?: return
    val fingerprint = hashFingerprint(originatingAddress, text)
    try {
      postBankSmsNotification(context, text, fingerprint, amountTitle)
    } catch (_error: Exception) {
      // Missing POST_NOTIFICATIONS or OEM block — JS catch-up still lists the SMS.
    }
  }

  private fun postBankSmsNotification(
    context: Context,
    text: String,
    fingerprint: String,
    title: String,
  ) {
    ensureBankSmsChannel(context)
    val trayId = "sms-candidate:bodyhash:" + djb2Hex(text.trim())
    val tapUri = Uri.parse("expensemanager:///${SMS_LIVE_TAP_PATH}")
      .buildUpon()
      .appendQueryParameter("fp", fingerprint)
      .build()
    val tapIntent = Intent(Intent.ACTION_VIEW, tapUri).apply {
      setPackage(context.packageName)
      addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    }
    val immutable =
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
        PendingIntent.FLAG_IMMUTABLE
      } else {
        0
      }
    val contentIntent = PendingIntent.getActivity(
      context,
      trayId.hashCode(),
      tapIntent,
      PendingIntent.FLAG_UPDATE_CURRENT or immutable,
    )
    val notification = NotificationCompat.Builder(context, CHANNEL_ID)
      .setSmallIcon(${androidPackage}.R.drawable.notification_icon)
      .setColor(Color.parseColor("#00B4FF"))
      .setContentTitle(title)
      .setContentText(text)
      .setStyle(NotificationCompat.BigTextStyle().bigText(text))
      .setContentIntent(contentIntent)
      .setAutoCancel(true)
      .setPriority(NotificationCompat.PRIORITY_MAX)
      .setCategory(NotificationCompat.CATEGORY_MESSAGE)
      .setDefaults(NotificationCompat.DEFAULT_ALL)
      .build()
    NotificationManagerCompat.from(context).notify(trayId, 0, notification)
  }

  private fun ensureBankSmsChannel(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val manager = context.getSystemService(NotificationManager::class.java) ?: return
    if (manager.getNotificationChannel(CHANNEL_ID) != null) return
    val channel = NotificationChannel(
      CHANNEL_ID,
      "Bank SMS",
      NotificationManager.IMPORTANCE_HIGH,
    )
    channel.enableVibration(true)
    channel.vibrationPattern = longArrayOf(0, 250, 250, 250)
    manager.createNotificationChannel(channel)
  }

  private fun isJsListenerAlive(context: Context): Boolean {
    return try {
      val file = File(context.filesDir, JS_LIVENESS_FILENAME)
      if (!file.isFile) return false
      val written = file.readText().trim().toLongOrNull() ?: return false
      val age = System.currentTimeMillis() - written
      age in 0L..JS_LIVENESS_MAX_AGE_MS
    } catch (_error: Exception) {
      false
    }
  }

  private fun readLiveConfig(context: Context): LiveConfig? {
    return try {
      val file = File(context.filesDir, CONFIG_FILENAME)
      if (!file.isFile) return null
      val json = JSONObject(file.readText())
      LiveConfig(
        enabled = json.optBoolean("enabled", false),
        skip = stringList(json.optJSONArray("skip")),
        currency = stringList(json.optJSONArray("currency")),
        expense = stringList(json.optJSONArray("expense")),
        income = stringList(json.optJSONArray("income")),
      )
    } catch (_error: Exception) {
      null
    }
  }

  private data class LiveConfig(
    val enabled: Boolean,
    val skip: List<String>,
    val currency: List<String>,
    val expense: List<String>,
    val income: List<String>,
  )

  companion object {
    private const val JS_LIVENESS_FILENAME = "${SMS_JS_LIVENESS_FILENAME}"
    private const val JS_LIVENESS_MAX_AGE_MS = ${SMS_JS_LIVENESS_MAX_AGE_MS}L
    private const val CONFIG_FILENAME = "${SMS_LIVE_NATIVE_CONFIG_FILENAME}"
    private const val CHANNEL_ID = "${SMS_LIVE_CHANNEL_ID}"
    private const val AMOUNT_WINDOW = 24

    private fun stringList(array: JSONArray?): List<String> {
      if (array == null) return emptyList()
      val out = ArrayList<String>(array.length())
      for (i in 0 until array.length()) {
        val value = array.optString(i, "").trim()
        if (value.isNotEmpty()) out.add(value)
      }
      return out
    }

    private fun matchesAnyKeyword(body: String, keywords: List<String>): Boolean {
      return keywords.any { matchesKeyword(body, it) }
    }

    private fun matchesKeyword(body: String, keyword: String): Boolean {
      val needle = keyword.trim()
      if (needle.isEmpty()) return false
      val lowerBody = body.lowercase(Locale.ROOT)
      val lowerNeedle = needle.lowercase(Locale.ROOT)
      if (lowerNeedle.contains(' ')) {
        val parts = lowerNeedle.split(Regex("\\\\s+")).filter { it.isNotEmpty() }
        if (parts.isEmpty()) return false
        var searchFrom = 0
        while (searchFrom < lowerBody.length) {
          val firstIdx = lowerBody.indexOf(parts[0], searchFrom)
          if (firstIdx < 0) return false
          if (!isBoundaryBefore(body, firstIdx)) {
            searchFrom = firstIdx + 1
            continue
          }
          var pos = firstIdx + parts[0].length
          var matched = true
          for (i in 1 until parts.size) {
            while (pos < body.length && Character.isWhitespace(body[pos])) pos += 1
            val part = parts[i]
            if (pos + part.length > lowerBody.length ||
              lowerBody.substring(pos, pos + part.length) != part
            ) {
              matched = false
              break
            }
            pos += part.length
          }
          if (matched && isBoundaryAfter(body, firstIdx, pos - firstIdx)) {
            return true
          }
          searchFrom = firstIdx + 1
        }
        return false
      }
      var searchFrom = 0
      while (searchFrom < lowerBody.length) {
        val idx = lowerBody.indexOf(lowerNeedle, searchFrom)
        if (idx < 0) return false
        if (isBoundaryBefore(body, idx) && isBoundaryAfter(body, idx, needle.length)) {
          return true
        }
        searchFrom = idx + 1
      }
      return false
    }

    /** Must mirror domain/sms/keywordGate.ts WORD_CHAR ([a-z0-9_], ASCII). */
    private fun isWordChar(ch: Char?): Boolean {
      if (ch == null) return false
      return (ch in 'a'..'z') || (ch in 'A'..'Z') || (ch in '0'..'9') || ch == '_'
    }

    private fun isBoundaryBefore(body: String, index: Int): Boolean {
      if (index <= 0) return true
      return !isWordChar(body[index - 1])
    }

    private fun isBoundaryAfter(body: String, start: Int, length: Int): Boolean {
      val after = start + length
      if (after >= body.length) return true
      return !isWordChar(body[after])
    }

    private fun extractAmountTitle(body: String, currency: List<String>): String? {
      val marker = firstCurrencyMarker(body, currency) ?: return null
      val windowStart = maxOf(0, marker.start - AMOUNT_WINDOW)
      val windowEnd = minOf(body.length, marker.end + AMOUNT_WINDOW)
      val window = body.substring(windowStart, windowEnd)
      val regex = Regex("\\\\d{1,3}(?:,\\\\d{2,3})*(?:\\\\.\\\\d{1,2})?|\\\\d+(?:\\\\.\\\\d{1,2})?")
      var best: Triple<Int, Int, String>? = null
      for (match in regex.findAll(window)) {
        val absStart = windowStart + match.range.first
        val absEnd = windowStart + match.range.last + 1
        val gap = spanGap(marker.start, marker.end, absStart, absEnd)
        val after = absStart >= marker.end
        val current = Triple(gap, if (after) 0 else 1, match.value)
        val prev = best
        if (
          prev == null ||
          current.first < prev.first ||
          (current.first == prev.first && current.second < prev.second)
        ) {
          best = current
        }
      }
      val amount = best?.third ?: return null
      val chip = marker.chip
      return if (chip == "₹") "₹$amount" else "$chip $amount"
    }

    private data class Marker(val chip: String, val start: Int, val end: Int)

    private fun firstCurrencyMarker(body: String, currency: List<String>): Marker? {
      val lower = body.lowercase(Locale.ROOT)
      var best: Marker? = null
      for (raw in currency) {
        val chip = raw.trim()
        if (chip.isEmpty()) continue
        val idx = lower.indexOf(chip.lowercase(Locale.ROOT))
        if (idx < 0) continue
        val candidate = Marker(chip, idx, idx + chip.length)
        val prev = best
        if (
          prev == null ||
          candidate.start < prev.start ||
          (candidate.start == prev.start && chip.length > prev.chip.length)
        ) {
          best = candidate
        }
      }
      return best
    }

    private fun spanGap(startA: Int, endA: Int, startB: Int, endB: Int): Int {
      if (endA <= startB) return startB - endA
      if (endB <= startA) return startA - endB
      return 0
    }

    private fun hashFingerprint(address: String?, body: String): String {
      val normalized = (address?.trim() ?: "") + "|" + body.trim()
      return "hash:" + djb2Hex(normalized)
    }

    /** Same djb2 as domain/sms/fingerprint.ts djb2Hex. */
    fun djb2Hex(input: String): String {
      var hash = 5381
      for (ch in input) {
        hash = (hash * 33) xor ch.code
      }
      return (hash.toLong() and 0xFFFFFFFFL).toString(16).padStart(8, '0')
    }
  }
}
`;
}

module.exports = {
  writeSmsLiveNativeSources,
  smsLiveReceiverSource,
  applySmsLiveProguard,
  SMS_JS_LIVENESS_FILENAME,
  SMS_JS_LIVENESS_MAX_AGE_MS,
  SMS_LIVE_NATIVE_CONFIG_FILENAME,
  SMS_LIVE_CHANNEL_ID,
  SMS_LIVE_TAP_PATH,
};

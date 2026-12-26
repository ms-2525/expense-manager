/**
 * Native Kotlin for live SMS in every app state (SmsLiveReceiver).
 * Written into gitignored android/ on every prebuild — keep templates here so
 * the Expo config plugin and verify/tests share one source of truth.
 *
 * The receiver posts the Bank SMS tray item itself. Do not start JS / FGS /
 * HeadlessJsTaskService — those freeze until the UI is opened.
 */

/** Must match `capture/android/smsLiveNativeConfig.ts`. */
const SMS_LIVE_NATIVE_CONFIG_FILENAME = 'sms_live_native.json';

/** Must match `ui/sms/notifications.ts` SMS_CHANNEL_ID. */
const SMS_LIVE_CHANNEL_ID = 'sms-candidates';

/**
 * Amount token inside domain/sms/extractAmount.ts AMOUNT_PATTERN.
 * The non-digit on each side forces 1651.75 / 3000.00 to stay whole.
 * Without it, `\d{1,3}` wins and the tray shows Rs 165 / INR 300.
 */
const AMOUNT_TOKEN_PATTERN =
  '(?:^|[^\\d])(\\d{1,3}(?:,\\d{2,3})*(?:\\.\\d{1,2})?|\\d+(?:\\.\\d{1,2})?)(?:[^\\d]|$)';

function kotlinRegexLiteral(source) {
  return source.replace(/\\/g, '\\\\');
}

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
import java.util.Calendar
import java.util.Locale

/**
 * Catches SMS_RECEIVED and posts the Bank SMS tray item in-process.
 *
 * Do not boot JS here. Headless JS shares the UI thread and only runs after
 * the app is opened on OEMs that freeze JS in the background.
 *
 * This is the sole live-notification poster, including while the app is open.
 * JS only updates the inbox. A body-hash tray id replaces repeat broadcasts
 * rather than stacking multiple notifications for one SMS.
 */
class SmsLiveReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    if (intent?.action != Telephony.Sms.Intents.SMS_RECEIVED_ACTION) return
    val config = readLiveConfig(context) ?: return
    if (!config.enabled) return

    val messages = Telephony.Sms.Intents.getMessagesFromIntent(intent)
    if (messages.isNullOrEmpty()) return

    val body = StringBuilder()
    var originatingAddress: String? = null
    var receivedAt = 0L
    for (message in messages) {
      body.append(message.messageBody.orEmpty())
      if (originatingAddress == null) {
        originatingAddress = message.originatingAddress
      }
      if (receivedAt == 0L) receivedAt = message.timestampMillis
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
    val title = try {
      val whenHit = extractTrayWhen(
        text,
        if (receivedAt > 0L) receivedAt else System.currentTimeMillis(),
      )
      joinTrayLine(
        amountTitle,
        quietPayeeName(text, config),
        formatTrayDate(whenHit.iso, config.dateFormat),
        if (whenHit.time == null) "" else formatTrayTime(whenHit.time, config.timeFormat),
      )
    } catch (_preview: Exception) {
      amountTitle
    }
    val fingerprint = hashFingerprint(originatingAddress, text)
    try {
      postBankSmsNotification(context, text, fingerprint, title)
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
    val big = if (title.isBlank()) text else title + "\\n\\n" + text
    val notification = NotificationCompat.Builder(context, CHANNEL_ID)
      .setSmallIcon(${androidPackage}.R.drawable.notification_icon)
      .setColor(Color.parseColor("#00B4FF"))
      .setContentTitle(title)
      .setContentText(text)
      .setStyle(NotificationCompat.BigTextStyle().bigText(big))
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
        payeeScope = json.optString("payeeScope", "global").ifBlank { "global" },
        dateFormat = json.optString("dateFormat", "DD-MM-YYYY").ifBlank { "DD-MM-YYYY" },
        timeFormat = json.optString("timeFormat", "24h").ifBlank { "24h" },
        payees = payeeList(json.optJSONArray("payees")),
        accounts = accountList(json.optJSONArray("accounts")),
      )
    } catch (_error: Exception) {
      null
    }
  }

  private data class PayeeChip(
    val name: String,
    val accountId: String?,
    val aliases: List<String>,
  )

  private data class AccountChip(
    val id: String,
    val keywords: List<String>,
  )

  private data class LiveConfig(
    val enabled: Boolean,
    val skip: List<String>,
    val currency: List<String>,
    val expense: List<String>,
    val income: List<String>,
    val payeeScope: String,
    val dateFormat: String,
    val timeFormat: String,
    val payees: List<PayeeChip>,
    val accounts: List<AccountChip>,
  )

  private fun payeeList(array: JSONArray?): List<PayeeChip> {
    if (array == null) return emptyList()
    val out = ArrayList<PayeeChip>()
    for (i in 0 until array.length()) {
      val obj = array.optJSONObject(i) ?: continue
      val name = obj.optString("name", "").trim()
      if (name.isEmpty()) continue
      val accountId = if (obj.isNull("accountId")) {
        null
      } else {
        obj.optString("accountId", "").trim().ifBlank { null }
      }
      out.add(PayeeChip(name, accountId, stringList(obj.optJSONArray("aliases"))))
    }
    return out
  }

  private fun accountList(array: JSONArray?): List<AccountChip> {
    if (array == null) return emptyList()
    val out = ArrayList<AccountChip>()
    for (i in 0 until array.length()) {
      val obj = array.optJSONObject(i) ?: continue
      val id = obj.optString("id", "").trim()
      if (id.isEmpty()) continue
      out.add(AccountChip(id, stringList(obj.optJSONArray("keywords"))))
    }
    return out
  }

  companion object {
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
      val regex = Regex("${kotlinRegexLiteral(AMOUNT_TOKEN_PATTERN)}")
      var best: Triple<Int, Int, String>? = null
      for (match in regex.findAll(window)) {
        val token = match.groupValues.getOrNull(1) ?: continue
        if (token.isEmpty()) continue
        val lead = match.value.indexOf(token).coerceAtLeast(0)
        val absStart = windowStart + match.range.first + lead
        val absEnd = absStart + token.length
        val gap = spanGap(marker.start, marker.end, absStart, absEnd)
        val after = absStart >= marker.end
        val current = Triple(gap, if (after) 0 else 1, token)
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

    /** Same join as domain/sms/traySummary.ts formatSmsTraySummary. */
    private fun joinTrayLine(
      amount: String,
      payee: String,
      date: String,
      time: String,
    ): String {
      return listOf(amount, payee, date, time)
        .map { it.trim() }
        .filter { it.isNotEmpty() }
        .joinToString(" | ")
    }

    private fun quietPayeeName(body: String, config: LiveConfig): String {
      val owner = uniqueAccountId(body, config.accounts)
      val hits = ArrayList<String>()
      for (payee in config.payees) {
        val inScope = if (config.payeeScope == "account_wise") {
          owner != null && payee.accountId == owner
        } else {
          payee.accountId == null
        }
        if (!inScope) continue
        val nameHit = exactPhrase(body, payee.name)
        val aliasHit = payee.aliases.any { exactPhrase(body, it) }
        if (nameHit || aliasHit) hits.add(payee.name)
      }
      if (hits.size != 1) return ""
      return hits[0]
    }

    private fun uniqueAccountId(body: String, accounts: List<AccountChip>): String? {
      val hits = ArrayList<String>()
      for (account in accounts) {
        if (account.keywords.any { matchesKeyword(body, it) }) hits.add(account.id)
      }
      if (hits.size != 1) return null
      return hits[0]
    }

    private fun exactPhrase(body: String, phrase: String): Boolean {
      val needle = phrase.trim().lowercase(Locale.US)
      if (needle.isEmpty()) return false
      val hay = body.lowercase(Locale.US)
      var from = 0
      while (from < hay.length) {
        val idx = hay.indexOf(needle, from)
        if (idx < 0) return false
        val before = idx == 0 || !isWordChar(hay[idx - 1])
        val afterAt = idx + needle.length
        val after = afterAt >= hay.length || !isWordChar(hay[afterAt])
        if (before && after) return true
        from = idx + 1
      }
      return false
    }

    private data class TrayWhen(val iso: String, val time: String?)

    /** Date strategies mirror domain/sms/extractDate.ts. Two-digit years use PARSE_REF 2000. */
    private fun extractTrayWhen(body: String, receivedAtMillis: Long): TrayWhen {
      val hits = ArrayList<TrayWhenHit>()
      collectDates(body, hits)
      if (hits.isEmpty()) return receivedWhen(receivedAtMillis)
      hits.sortWith(compareBy({ it.index }, { it.priority }))
      val best = hits[0]
      return TrayWhen(best.iso, best.time)
    }

    private data class TrayWhenHit(
      val index: Int,
      val priority: Int,
      val iso: String,
      val time: String?,
    )

    private const val TIME_TAIL =
      "(?:(?:\\\\s+|\\\\s*[,;]\\\\s*)((?:\\\\d{1,2}:\\\\d{2}(?::\\\\d{2})?|\\\\d{6}|\\\\d{3,4})\\\\s*[AaPp]\\\\.?\\\\s*\\\\.?\\\\s*[Mm]\\\\.?|\\\\d{1,2}:\\\\d{2}(?::\\\\d{2})?|\\\\d{6}|\\\\d{3,4}))?"

    private fun collectDates(body: String, hits: MutableList<TrayWhenHit>) {
      scan(body, hits, 0, Regex("\\\\b(\\\\d{4})-(\\\\d{2})-(\\\\d{2})T(\\\\d{1,2}):(\\\\d{2})(?::\\\\d{2})?(?:[Zz]|[+-]\\\\d{2}:?\\\\d{2})?\\\\b")) { m ->
        val iso = civilIso(m.groupValues[3].toInt(), m.groupValues[2].toInt(), m.groupValues[1].toInt())
        val time = parseClock(m.groupValues[4] + ":" + m.groupValues[5])
        if (iso == null) null else TrayWhen(iso, time)
      }
      scan(body, hits, 1, Regex("\\\\b(\\\\d{4})[-/.](\\\\d{1,2})[-/.](\\\\d{1,2})" + TIME_TAIL + "\\\\b")) { m ->
        val iso = civilIso(m.groupValues[3].toInt(), m.groupValues[2].toInt(), m.groupValues[1].toInt())
        if (iso == null) null else TrayWhen(iso, parseClock(m.groupValues.getOrNull(4)))
      }
      scan(body, hits, 2, Regex("\\\\b(\\\\d{1,2})[-\\\\s./]([A-Za-z]{3})[-\\\\s./](\\\\d{2,4})" + TIME_TAIL + "\\\\b")) { m ->
        val month = monthNumber(m.groupValues[2])
        val iso = if (month == null) null else civilIso(m.groupValues[1].toInt(), month, m.groupValues[3].toInt())
        if (iso == null) null else TrayWhen(iso, parseClock(m.groupValues.getOrNull(4)))
      }
      scan(body, hits, 3, Regex("\\\\b(\\\\d{1,2})([A-Za-z]{3})(\\\\d{2,4})" + TIME_TAIL + "\\\\b")) { m ->
        val month = monthNumber(m.groupValues[2])
        val iso = if (month == null) null else civilIso(m.groupValues[1].toInt(), month, m.groupValues[3].toInt())
        if (iso == null) null else TrayWhen(iso, parseClock(m.groupValues.getOrNull(4)))
      }
      scan(body, hits, 4, Regex("\\\\b(\\\\d{1,2})[-.](\\\\d{1,2})[-.](\\\\d{2,4})" + TIME_TAIL + "\\\\b")) { m ->
        val iso = civilIso(m.groupValues[1].toInt(), m.groupValues[2].toInt(), m.groupValues[3].toInt())
        if (iso == null) null else TrayWhen(iso, parseClock(m.groupValues.getOrNull(4)))
      }
      scan(body, hits, 5, Regex("\\\\b(\\\\d{1,2})/(\\\\d{1,2})/(\\\\d{2,4})" + TIME_TAIL + "\\\\b")) { m ->
        val iso = civilIso(m.groupValues[1].toInt(), m.groupValues[2].toInt(), m.groupValues[3].toInt())
        if (iso == null) null else TrayWhen(iso, parseClock(m.groupValues.getOrNull(4)))
      }
    }

    private fun scan(
      body: String,
      hits: MutableList<TrayWhenHit>,
      priority: Int,
      regex: Regex,
      parse: (MatchResult) -> TrayWhen?,
    ) {
      for (match in regex.findAll(body)) {
        val parsed = parse(match) ?: continue
        hits.add(TrayWhenHit(match.range.first, priority, parsed.iso, parsed.time))
      }
    }

    private val MONTHS = arrayOf(
      "jan", "feb", "mar", "apr", "may", "jun",
      "jul", "aug", "sep", "oct", "nov", "dec",
    )

    private fun monthNumber(token: String): Int? {
      val key = token.trim().take(3).lowercase(Locale.US)
      val index = MONTHS.indexOf(key)
      return if (index < 0) null else index + 1
    }

    /** date-fns yy against 1 Jan 2000: 00–49 → 2000–2049, 50–99 → 1950–1999. */
    private fun expandYear(yearRaw: Int): Int {
      if (yearRaw >= 100) return yearRaw
      val rangeEnd = 2000 + 50
      val century = (rangeEnd / 100) * 100
      val previous = yearRaw >= rangeEnd % 100
      return yearRaw + century - (if (previous) 100 else 0)
    }

    private fun civilIso(day: Int, month: Int, yearRaw: Int): String? {
      if (month !in 1..12 || day !in 1..31) return null
      val year = expandYear(yearRaw)
      val calendar = Calendar.getInstance(Locale.US)
      calendar.isLenient = false
      calendar.clear()
      return try {
        calendar.set(Calendar.YEAR, year)
        calendar.set(Calendar.MONTH, month - 1)
        calendar.set(Calendar.DAY_OF_MONTH, day)
        calendar.set(Calendar.HOUR_OF_DAY, 0)
        calendar.set(Calendar.MINUTE, 0)
        calendar.set(Calendar.SECOND, 0)
        calendar.set(Calendar.MILLISECOND, 0)
        calendar.timeInMillis
        String.format(Locale.US, "%04d-%02d-%02d", year, month, day)
      } catch (_error: Exception) {
        null
      }
    }

    private fun parseClock(raw: String?): String? {
      if (raw.isNullOrBlank()) return null
      val text = raw.trim()
      val ampm = Regex("^(\\\\d{1,2}):(\\\\d{2})(?::\\\\d{2})?\\\\s*([AaPp])\\\\.?\\\\s*\\\\.?\\\\s*[Mm]\\\\.?$").find(text)
      if (ampm != null) {
        var hour = ampm.groupValues[1].toIntOrNull() ?: return null
        val minute = ampm.groupValues[2].toIntOrNull() ?: return null
        if (hour !in 1..12 || minute !in 0..59) return null
        val pm = ampm.groupValues[3].equals("p", ignoreCase = true)
        if (pm && hour < 12) hour += 12
        if (!pm && hour == 12) hour = 0
        return String.format(Locale.US, "%02d:%02d", hour, minute)
      }
      val compactAmpm = Regex("^(\\\\d{6}|\\\\d{3,4})\\\\s*([AaPp])\\\\.?\\\\s*\\\\.?\\\\s*[Mm]\\\\.?$").find(text)
      if (compactAmpm != null) {
        val rawDigits = compactAmpm.groupValues[1]
        val digits = if (rawDigits.length == 6) rawDigits else rawDigits.padStart(4, '0')
        var hour = digits.substring(0, 2).toIntOrNull() ?: return null
        val minute = digits.substring(2, 4).toIntOrNull() ?: return null
        if (hour !in 1..12 || minute !in 0..59) return null
        val pm = compactAmpm.groupValues[2].equals("p", ignoreCase = true)
        if (pm && hour < 12) hour += 12
        if (!pm && hour == 12) hour = 0
        return String.format(Locale.US, "%02d:%02d", hour, minute)
      }
      val hm = Regex("^(\\\\d{1,2}):(\\\\d{2})(?::\\\\d{2})?$").find(text)
      if (hm != null) {
        val hour = hm.groupValues[1].toIntOrNull() ?: return null
        val minute = hm.groupValues[2].toIntOrNull() ?: return null
        if (hour !in 0..23 || minute !in 0..59) return null
        return String.format(Locale.US, "%02d:%02d", hour, minute)
      }
      val compactHm = Regex("^(\\\\d{6}|\\\\d{3,4})$").find(text)
      if (compactHm != null) {
        val rawDigits = compactHm.groupValues[1]
        val digits = if (rawDigits.length == 6) rawDigits else rawDigits.padStart(4, '0')
        val hour = digits.substring(0, 2).toIntOrNull() ?: return null
        val minute = digits.substring(2, 4).toIntOrNull() ?: return null
        if (hour !in 0..23 || minute !in 0..59) return null
        return String.format(Locale.US, "%02d:%02d", hour, minute)
      }
      return null
    }

    private fun receivedWhen(millis: Long): TrayWhen {
      val calendar = Calendar.getInstance()
      calendar.timeInMillis = millis
      val iso = String.format(
        Locale.US,
        "%04d-%02d-%02d",
        calendar.get(Calendar.YEAR),
        calendar.get(Calendar.MONTH) + 1,
        calendar.get(Calendar.DAY_OF_MONTH),
      )
      val time = String.format(
        Locale.US,
        "%02d:%02d",
        calendar.get(Calendar.HOUR_OF_DAY),
        calendar.get(Calendar.MINUTE),
      )
      return TrayWhen(iso, time)
    }

    private fun formatTrayDate(iso: String, format: String): String {
      if (iso.length < 10) return iso
      val year = iso.substring(0, 4)
      val month = iso.substring(5, 7)
      val day = iso.substring(8, 10)
      val monthName = MONTHS.getOrNull(month.toInt() - 1)?.replaceFirstChar { it.titlecase(Locale.US) } ?: month
      return when (format) {
        "DD-MMM-YYYY" -> day + "-" + monthName + "-" + year
        "YYYY-MM-DD" -> iso.substring(0, 10)
        "MM-DD-YYYY" -> month + "-" + day + "-" + year
        else -> day + "-" + month + "-" + year
      }
    }

    private fun formatTrayTime(hm: String, format: String): String {
      val parts = hm.split(":")
      val hour = parts.getOrNull(0)?.toIntOrNull() ?: return hm
      val minute = parts.getOrNull(1)?.toIntOrNull() ?: return hm
      if (hour !in 0..23 || minute !in 0..59) return hm
      if (format != "12h") {
        return String.format(Locale.US, "%02d:%02d", hour, minute)
      }
      val period = if (hour < 12) "AM" else "PM"
      val hour12 = if (hour % 12 == 0) 12 else hour % 12
      return hour12.toString() + ":" + String.format(Locale.US, "%02d", minute) + " " + period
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
  SMS_LIVE_NATIVE_CONFIG_FILENAME,
  SMS_LIVE_CHANNEL_ID,
  SMS_LIVE_TAP_PATH,
  AMOUNT_TOKEN_PATTERN,
};

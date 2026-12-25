package com.petrturek.selfrise.sounds

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.SoundPool
import android.net.Uri
import android.os.SystemClock

/**
 * The short sounds of the app's moments, as the phone's own interface sounds are played:
 *
 * - silent and vibrate mode silence them, and their volume is the ringer's, not the media's;
 * - they mix with the user's music, take no audio focus and leave no media session behind
 *   (the headset's buttons stay with the music app).
 *
 * Plain Android, nothing of Expo: SelfriseSoundsModule is the bridge.
 */
class MomentSounds(private val context: Context) {
  private class Sound(val id: Int) {
    var ready = false
    var stream = 0
    /** A play asked for before the sound was read: when, and how loud. */
    var askedAt = 0L
    var askedVolume = 0f
  }

  private val audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
  private val sounds = HashMap<String, Sound>()
  private val pool = SoundPool.Builder()
    .setMaxStreams(MAX_STREAMS)
    .setAudioAttributes(
      AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION)
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
        .build()
    )
    .build()

  init {
    pool.setOnLoadCompleteListener { _, id, status -> loaded(id, status == 0) }
  }

  /** `uri`: a file, or a sound packed in the app (a release build: `file:///android_res/raw/…`). */
  @Synchronized
  fun load(name: String, uri: String) {
    if (sounds.containsKey(name)) return
    val resource = rawResource(uri)
    val id = if (resource != 0) {
      pool.load(context, resource, 1)
    } else {
      pool.load(Uri.parse(uri).path ?: uri, 1)
    }
    if (id != 0) sounds[name] = Sound(id)
  }

  @Synchronized
  fun play(name: String, volume: Float) {
    val sound = sounds[name] ?: return
    if (!sound.ready) {
      sound.askedAt = SystemClock.elapsedRealtime()
      sound.askedVolume = volume
      return
    }
    start(sound, volume)
  }

  @Synchronized
  fun stop(name: String) {
    val sound = sounds[name] ?: return
    sound.askedAt = 0
    if (sound.stream != 0) pool.stop(sound.stream)
    sound.stream = 0
  }

  @Synchronized
  fun release() {
    sounds.clear()
    pool.release()
  }

  @Synchronized
  private fun loaded(id: Int, ok: Boolean) {
    val sound = sounds.values.find { it.id == id } ?: return
    sound.ready = ok
    // Late is worse than silent: the moment it belongs to is over.
    val late = SystemClock.elapsedRealtime() - sound.askedAt > LATEST_START_MS
    if (ok && sound.askedAt != 0L && !late) start(sound, sound.askedVolume)
  }

  /** From the start every time: the same sound may come twice in a row. */
  private fun start(sound: Sound, volume: Float) {
    // The system mutes this kind of sound in silent mode itself; some makers' phones may not.
    if (audio.ringerMode != AudioManager.RINGER_MODE_NORMAL) return
    if (sound.stream != 0) pool.stop(sound.stream)
    sound.stream = pool.play(sound.id, volume, volume, 1, 0, 1f)
  }

  private fun rawResource(uri: String): Int {
    val parsed = Uri.parse(uri)
    val packed = parsed.scheme == null || parsed.path?.startsWith("/android_res/raw/") == true
    if (!packed) return 0
    val name = (parsed.lastPathSegment ?: uri).substringBeforeLast(".")
    return context.resources.getIdentifier(name, "raw", context.packageName)
  }

  private companion object {
    /** Two moments may ring together (a finished day + a new level), and a tick over them. */
    const val MAX_STREAMS = 3
    const val LATEST_START_MS = 400L
  }
}

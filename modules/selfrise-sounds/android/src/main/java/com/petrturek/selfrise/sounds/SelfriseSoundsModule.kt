package com.petrturek.selfrise.sounds

import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** MomentSounds for JavaScript (src/services/androidSounds.ts). No records, no reflection: R8 needs no rule. */
class SelfriseSoundsModule : Module() {
  private var sounds: MomentSounds? = null

  private fun ready(): MomentSounds {
    sounds?.let { return it }
    val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
    return MomentSounds(context.applicationContext).also { sounds = it }
  }

  override fun definition() = ModuleDefinition {
    Name("SelfriseSounds")

    Function("load") { name: String, uri: String -> ready().load(name, uri) }
    Function("play") { name: String, volume: Float -> ready().play(name, volume) }
    Function("stop") { name: String -> sounds?.stop(name) }

    OnDestroy {
      sounds?.release()
      sounds = null
    }
  }
}

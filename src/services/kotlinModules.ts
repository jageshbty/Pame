export interface KotlinModuleFile {
  id: string;
  fileName: string;
  packagePath: string;
  moduleNumber: number;
  category: "AI Core" | "Voice & Audio" | "Android Hardware" | "Storage & Privacy" | "UI & Build";
  summary: string;
  code: string;
}

export interface DevelopmentPhaseInfo {
  phase: number;
  title: string;
  modules: string[];
  requirements: string[];
}

export const ANDROID_PHASES: DevelopmentPhaseInfo[] = [
  {
    phase: 1,
    title: "Project Setup & Jetpack Compose Shell",
    modules: ["UserInterface", "PermissionManager"],
    requirements: ["Kotlin 2.x + Compose BOM", "Dark obsidian + violet theme", "Clean Architecture packages"],
  },
  {
    phase: 2,
    title: "Gemini AI Brain & Backend Mediation",
    modules: ["AIEngine", "ErrorRecoveryManager"],
    requirements: ["Modular AIProvider interface", "HTTPS backend proxy (no APK key)", "Graceful retries"],
  },
  {
    phase: 3,
    title: "Speech Recognition & Natural TTS",
    modules: ["VoiceRecognitionManager", "SpeechOutputManager"],
    requirements: ["Android SpeechRecognizer", "TextToSpeech speed & voice config", "Interruptible audio"],
  },
  {
    phase: 4,
    title: "Gemini Live Bidirectional Streaming",
    modules: ["LiveSessionManager"],
    requirements: ["16kHz PCM mic capture", "24kHz audio playback", "Barge-in interruption"],
  },
  {
    phase: 5,
    title: "Room Memory & Conversation Search",
    modules: ["MemoryManager"],
    requirements: ["Room DAOs + FTS search", "Short & long-term memory split", "Consent-gated saves"],
  },
  {
    phase: 6,
    title: "Smartphone Hardware & Diagnostics",
    modules: ["DeviceControlManager", "BatteryMonitor", "NetworkStatusManager"],
    requirements: ["CameraManager torch", "BatteryManager status", "ConnectivityManager internet validation"],
  },
  {
    phase: 7,
    title: "YouTube & Media Session Control",
    modules: ["YouTubeIntegration", "MusicControlManager"],
    requirements: ["MediaSessionManager controls", "YouTube search intent", "Graceful app-missing handling"],
  },
  {
    phase: 8,
    title: "Owner Voice Enrollment & Recognition",
    modules: ["VoiceRecognitionManager"],
    requirements: ["Explicit consent", "EncryptedSharedPreferences profile", "Android Biometric fallback"],
  },
  {
    phase: 9,
    title: "Personality Modes & Bodo Multilingual System",
    modules: ["PersonalityManager", "LanguageManager"],
    requirements: ["Tsundere/Funny/Romantic/Professional + 0-100 intensity", "Bodo Devanagari & Roman support", "Voice language switching"],
  },
  {
    phase: 10,
    title: "Contacts, Calls, WhatsApp, Alarms & Reminders",
    modules: ["ToolExecutionEngine", "ReminderManager"],
    requirements: ["ContactsContract lookup", "Confirmation before calling/messaging", "AlarmManager exact alarms"],
  },
  {
    phase: 11,
    title: "Background Wake-Word & Offline Mode",
    modules: ["BackgroundAudioService", "OfflineCommandManager"],
    requirements: ["ForegroundService with persistent mic notification", "Local wake word 'Hey PAME'", "Offline local command router"],
  },
  {
    phase: 12,
    title: "Notification Reader, Privacy, Backup & Emergency Stop",
    modules: ["NotificationManager", "PrivacyManager", "BackupRestoreManager"],
    requirements: ["NotificationListenerService", "Encrypted local backup JSON", "Immediate Emergency Stop controller"],
  },
  {
    phase: 13,
    title: "Expressive Orb & Holographic Architecture",
    modules: ["AvatarManager"],
    requirements: ["Compose Canvas 60fps orb", "Audio-reactive state machine", "Decoupled 3D/AR renderer interface"],
  },
  {
    phase: 14,
    title: "Multi-Provider AI & Smart Home Extensions",
    modules: ["AIEngine", "SmartHomeManager"],
    requirements: ["Pluggable LLM provider interface", "OAuth-secured smart home adapter", "Routine confirmation flow"],
  },
];

export const KOTLIN_MODULES: KotlinModuleFile[] = [
  {
    id: "gradle",
    fileName: "app/build.gradle.kts",
    packagePath: "app/build.gradle.kts",
    moduleNumber: 0,
    category: "UI & Build",
    summary: "Android Gradle configuration with Jetpack Compose, Room, Coroutines, Security Crypto, and OkHttp.",
    code: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
    id("com.google.devtools.ksp")
}

android {
    namespace = "com.jageshbasumatary.pame"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.jageshbasumatary.pame"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"

        // Backend proxy URL (API keys are NEVER bundled in the APK)
        buildConfigField("String", "PAME_BACKEND_URL", "\\"https://your-pame-backend.example.com\\"")
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2025.02.00")
    implementation(composeBom)
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("androidx.activity:activity-compose:1.10.1")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.7")
    implementation("androidx.navigation:navigation-compose:2.8.8")

    // Coroutines & Serialization
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")
    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.7.3")

    // Room Local Memory Database
    val roomVersion = "2.6.1"
    implementation("androidx.room:room-runtime:$roomVersion")
    implementation("androidx.room:room-ktx:$roomVersion")
    ksp("androidx.room:room-compiler:$roomVersion")

    // Networking & Encrypted Storage
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    implementation("androidx.security:security-crypto:1.1.0-alpha06")
    implementation("androidx.biometric:biometric:1.1.0")
}`,
  },
  {
    id: "manifest",
    fileName: "AndroidManifest.xml",
    packagePath: "app/src/main/AndroidManifest.xml",
    moduleNumber: 0,
    category: "UI & Build",
    summary: "Runtime permissions, ForegroundService microphone declaration, NotificationListenerService, and BootReceiver.",
    code: `<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.CAMERA" />
    <uses-permission android:name="android.permission.READ_CONTACTS" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MICROPHONE" />
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />

    <application
        android:name=".PameApplication"
        android:label="PAME"
        android:theme="@style/Theme.PAME"
        android:allowBackup="false">

        <activity
            android:name=".MainActivity"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <!-- Transparent Foreground Service for Optional Wake-Word Detection -->
        <service
            android:name=".service.BackgroundAudioService"
            android:enabled="true"
            android:exported="false"
            android:foregroundServiceType="microphone" />

        <!-- Explicit User-Authorized Notification Reader -->
        <service
            android:name=".service.PameNotificationListenerService"
            android:label="PAME Notification Reader"
            android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE"
            android:exported="true">
            <intent-filter>
                <action android:name="android.service.notification.NotificationListenerService" />
            </intent-filter>
        </service>
    </application>
</manifest>`,
  },
  {
    id: "aiengine",
    fileName: "AIEngine.kt",
    packagePath: "domain/ai/AIEngine.kt",
    moduleNumber: 1,
    category: "AI Core",
    summary: "Modular multi-provider AI brain routing through secure backend proxy with personality & Bodo context.",
    code: `package com.jageshbasumatary.pame.domain.ai

import com.jageshbasumatary.pame.domain.language.PameLanguage
import com.jageshbasumatary.pame.domain.personality.PersonalityConfig
import kotlinx.coroutines.flow.Flow

interface AIProvider {
    val providerId: String
    val displayName: String
    suspend fun generateReply(request: AIRequest): Result<AIResponse>
    fun streamReply(request: AIRequest): Flow<String>
}

data class AIRequest(
    val messages: List<ChatTurn>,
    val personality: PersonalityConfig,
    val language: PameLanguage,
    val approvedMemories: List<String>,
    val ownerVerified: Boolean,
    val modelId: String = "gemini-4-hydrogen"
)

data class ChatTurn(val role: String, val text: String)

data class ToolCallInstruction(
    val id: String,
    val name: String,
    val arguments: Map<String, String>
)

data class AIResponse(
    val text: String,
    val toolCalls: List<ToolCallInstruction> = emptyList(),
    val modelUsed: String
)

class AIEngine(
    private val providers: Map<String, AIProvider>,
    private val fallbackOfflineHandler: suspend (String) -> AIResponse
) {
    suspend fun processPrompt(
        providerId: String,
        isInternetAvailable: Boolean,
        request: AIRequest
    ): Result<AIResponse> {
        if (!isInternetAvailable) {
            val userText = request.messages.lastOrNull()?.text.orEmpty()
            return Result.success(fallbackOfflineHandler(userText))
        }
        val provider = providers[providerId]
            ?: return Result.failure(IllegalStateException("AI Provider '$providerId' unavailable"))
        return provider.generateReply(request)
    }
}`,
  },
  {
    id: "personality",
    fileName: "PersonalityManager.kt",
    packagePath: "domain/personality/PersonalityManager.kt",
    moduleNumber: 9,
    category: "AI Core",
    summary: "Tsundere, Funny, Romantic, Professional, custom presets, and 0-100 intensity persistence.",
    code: `package com.jageshbasumatary.pame.domain.personality

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

enum class BuiltinPersonality {
    TSUNDERE, FUNNY, ROMANTIC, PROFESSIONAL
}

data class PersonalityConfig(
    val id: String,
    val name: String,
    val intensity: Int, // 0..100
    val customDirective: String? = null
)

class PersonalityManager(
    private val prefs: PersonalityPreferencesStore
) {
    private val _activePersonality = MutableStateFlow(prefs.loadSaved())
    val activePersonality: StateFlow<PersonalityConfig> = _activePersonality.asStateFlow()

    fun selectPersonality(id: String, name: String, customDirective: String? = null) {
        val currentIntensity = _activePersonality.value.intensity
        val updated = PersonalityConfig(id, name, currentIntensity, customDirective)
        _activePersonality.value = updated
        prefs.save(updated)
    }

    fun setIntensity(value: Int) {
        val clamped = value.coerceIn(0, 100)
        val updated = _activePersonality.value.copy(intensity = clamped)
        _activePersonality.value = updated
        prefs.save(updated)
    }

    fun buildSystemPromptDirective(config: PersonalityConfig): String =
        "Permanent Assistant Name: PAME (Developed by Jagesh Basumatary). " +
            "Active Mode: \${config.name} at intensity \${config.intensity}/100. " +
            (config.customDirective ?: "")
}

interface PersonalityPreferencesStore {
    fun loadSaved(): PersonalityConfig
    fun save(config: PersonalityConfig)
}`,
  },
  {
    id: "language",
    fileName: "LanguageManager.kt",
    packagePath: "domain/language/LanguageManager.kt",
    moduleNumber: 14,
    category: "AI Core",
    summary: "Multilingual engine treating Bodo (बड़ो / Boro) as a first-class language with Devanagari & Roman support.",
    code: `package com.jageshbasumatary.pame.domain.language

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import java.util.Locale

enum class PameLanguage(
    val code: String,
    val displayName: String,
    val nativeLabel: String,
    val locale: Locale,
    val requiresCloudTranscriptionForVoice: Boolean
) {
    ENGLISH("en", "English", "English", Locale("en", "IN"), false),
    HINGLISH("hinglish", "Hinglish", "Hinglish", Locale("en", "IN"), false),
    HINDI("hi", "Hindi", "हिन्दी", Locale("hi", "IN"), false),
    BODO("brx", "Bodo", "बड़ो / Boro", Locale("hi", "IN"), true),
    ASSAMESE("as", "Assamese", "অসমীয়া", Locale("as", "IN"), true),
    JAPANESE("ja", "Japanese", "日本語", Locale.JAPANESE, false)
}

class LanguageManager(private val consentProvider: () -> Boolean) {
    private val _currentLanguage = MutableStateFlow(PameLanguage.ENGLISH)
    val currentLanguage: StateFlow<PameLanguage> = _currentLanguage.asStateFlow()

    fun switchLanguage(language: PameLanguage) {
        _currentLanguage.value = language
    }

    fun getBodoSystemInstruction(): String = """
        Understand and reply naturally in Bodo (Devanagari बड़ो or Roman Boro matching user script).
        Never silently translate Bodo to Hindi or English when Bodo is selected.
        If uncertain about an expression, ask the user for clarification honestly.
    """.trimIndent()
}`,
  },
  {
    id: "device",
    fileName: "DeviceControlManager.kt",
    packagePath: "platform/device/DeviceControlManager.kt",
    moduleNumber: 10,
    category: "Android Hardware",
    summary: "CameraManager flashlight, intent app launcher, and safe hardware availability checks.",
    code: `package com.jageshbasumatary.pame.platform.device

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.hardware.camera2.CameraCharacteristics
import android.hardware.camera2.CameraManager
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

class DeviceControlManager(private val context: Context) {
    private val cameraManager = context.getSystemService(Context.CAMERA_SERVICE) as CameraManager
    private val _flashlightOn = MutableStateFlow(false)
    val flashlightOn: StateFlow<Boolean> = _flashlightOn

    fun setFlashlight(enabled: Boolean): Result<Boolean> = runCatching {
        val hasFlash = context.packageManager.hasSystemFeature(PackageManager.FEATURE_CAMERA_FLASH)
        require(hasFlash) { "Device hardware does not support a camera flash." }
        val cameraId = cameraManager.cameraIdList.firstOrNull { id ->
            cameraManager.getCameraCharacteristics(id)
                .get(CameraCharacteristics.FLASH_INFO_AVAILABLE) == true
        } ?: error("No camera with flash unit found.")

        cameraManager.setTorchMode(cameraId, enabled)
        _flashlightOn.value = enabled
        enabled
    }

    fun openApp(packageName: String): Result<Unit> = runCatching {
        val intent = context.packageManager.getLaunchIntentForPackage(packageName)
            ?: error("Application ($packageName) is not installed on this device.")
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
    }

    fun openYouTube() = openApp("com.google.android.youtube")
    fun openInstagram() = openApp("com.instagram.android")
    fun openCalculator() = openApp("com.google.android.calculator")
}`,
  },
  {
    id: "memory",
    fileName: "MemoryManager.kt",
    packagePath: "data/memory/MemoryManager.kt",
    moduleNumber: 5,
    category: "Storage & Privacy",
    summary: "Room Database entities and DAOs separating long-term memories from conversation search history.",
    code: `package com.jageshbasumatary.pame.data.memory

import androidx.room.*
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "memories")
data class MemoryEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val fact: String,
    val category: String,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "conversations")
data class ConversationEntity(
    @PrimaryKey val id: String,
    val title: String,
    val summary: String,
    val transcriptJson: String,
    val updatedAt: Long = System.currentTimeMillis()
)

@Dao
interface PameMemoryDao {
    @Query("SELECT * FROM memories ORDER BY createdAt DESC")
    fun observeMemories(): Flow<List<MemoryEntity>>

    @Insert
    suspend fun insertMemory(memory: MemoryEntity)

    @Query("DELETE FROM memories WHERE id = :id")
    suspend fun deleteMemory(id: Long)

    @Query("SELECT * FROM conversations WHERE title LIKE '%' || :query || '%' OR transcriptJson LIKE '%' || :query || '%' ORDER BY updatedAt DESC")
    fun searchConversations(query: String): Flow<List<ConversationEntity>>

    @Query("DELETE FROM conversations")
    suspend fun clearAllConversations()
}`,
  },
  {
    id: "emergencystop",
    fileName: "EmergencyStopController.kt",
    packagePath: "domain/safety/EmergencyStopController.kt",
    moduleNumber: 17,
    category: "Voice & Audio",
    summary: "Immediate kill-switch releasing microphone, cancelling Gemini Live sessions, TTS, and wake-word service.",
    code: `package com.jageshbasumatary.pame.domain.safety

import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

class EmergencyStopController(
    private val stopTts: () -> Unit,
    private val closeLiveSession: () -> Unit,
    private val stopVoiceRecognizer: () -> Unit,
    private val stopBackgroundWakeWordService: () -> Unit
) {
    private val _isStopped = MutableStateFlow(false)
    val isStopped: StateFlow<Boolean> = _isStopped.asStateFlow()

    fun triggerEmergencyStop() {
        stopTts()
        closeLiveSession()
        stopVoiceRecognizer()
        stopBackgroundWakeWordService()
        _isStopped.value = true
    }

    fun resumeAssistantManually() {
        _isStopped.value = false
    }
}`,
  },
  {
    id: "ui",
    fileName: "PameMainScreen.kt",
    packagePath: "ui/screens/PameMainScreen.kt",
    moduleNumber: 13,
    category: "UI & Build",
    summary: "Jetpack Compose main assistant viewport with obsidian black canvas, violet neon orb, and Emergency Stop.",
    code: `package com.jageshbasumatary.pame.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

private val ObsidianBg = Color(0xFF06060A)
private val VioletAccent = Color(0xFF8B5CF6)

@Composable
fun PameMainScreen(
    isEmergencyStopped: Boolean,
    onToggleMic: () -> Unit,
    onEmergencyStop: () -> Unit,
    onResume: () -> Unit
) {
    Scaffold(
        containerColor = ObsidianBg,
        topBar = {
            Row(
                modifier = Modifier.fillMaxWidth().padding(16.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("PAME", style = MaterialTheme.typography.titleLarge, color = Color.White)
                Button(
                    onClick = if (isEmergencyStopped) onResume else onEmergencyStop,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = if (isEmergencyStopped) VioletAccent else Color(0xFFDC2626)
                    )
                ) {
                    Text(if (isEmergencyStopped) "Resume PAME" else "Emergency Stop")
                }
            }
        }
    ) { padding ->
        Column(
            modifier = Modifier.fillMaxSize().background(ObsidianBg).padding(padding),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            // Central Audio-Reactive Orb Canvas rendered here
            Text(
                text = "Made with dedication by Jagesh Basumatary 🪷",
                color = Color(0xFF9CA3AF),
                style = MaterialTheme.typography.bodySmall
            )
            Spacer(modifier = Modifier.height(24.dp))
            Button(
                onClick = onToggleMic,
                enabled = !isEmergencyStopped,
                colors = ButtonDefaults.buttonColors(containerColor = VioletAccent)
            ) {
                Text("Speak to PAME")
            }
        }
    }
}`,
  },
  {
    id: "github-workflow",
    fileName: ".github/workflows/android-debug-apk.yml",
    packagePath: ".github/workflows/android-debug-apk.yml",
    moduleNumber: 0,
    category: "UI & Build",
    summary: "GitHub Actions CI workflow building the debug APK, uploading the backup artifact first, and publishing a unique latest GitHub Release safely.",
    code: `name: Build Debug APK & Publish Release

on:
  push:
    branches:
      - main
      - master
  workflow_dispatch:

permissions:
  contents: write

jobs:
  build-debug-apk:
    name: Build & Publish Debug APK
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: "17"

      - name: Setup Gradle
        uses: gradle/actions/setup-gradle@v4

      - name: Make gradlew executable
        run: chmod +x ./gradlew

      - name: Build Debug APK
        run: ./gradlew assembleDebug --no-daemon

      - name: Verify prepared debug APK
        id: verify_apk
        shell: bash
        run: |
          set -euo pipefail
          APK_PATH="$(find app/build/outputs/apk/debug -maxdepth 2 -type f -name '*.apk' ! -name '*unsigned*' | head -n 1)"
          if [[ -z "\${APK_PATH}" || ! -f "\${APK_PATH}" ]]; then
            echo "::error::Verified app debug APK not found under app/build/outputs/apk/debug"
            exit 1
          fi
          APK_FILENAME="$(basename "\${APK_PATH}")"
          echo "apk_path=\${APK_PATH}" >> "\${GITHUB_OUTPUT}"
          echo "apk_filename=\${APK_FILENAME}" >> "\${GITHUB_OUTPUT}"

      - name: Upload Debug APK Actions Artifact
        id: upload_artifact
        uses: actions/upload-artifact@v4
        with:
          name: app-debug-apk
          path: \${{ steps.verify_apk.outputs.apk_path }}
          if-no-files-found: error

      - name: Publish GitHub Release with Debug APK
        id: publish_release
        continue-on-error: true
        env:
          GH_TOKEN: \${{ github.token }}
          APK_PATH: \${{ steps.verify_apk.outputs.apk_path }}
          RELEASE_TAG: debug-apk-build-\${{ github.run_number }}-\${{ github.run_attempt }}
          RELEASE_TITLE: Debug APK Build #\${{ github.run_number }}
          RUN_NUMBER: \${{ github.run_number }}
          RUN_ATTEMPT: \${{ github.run_attempt }}
          SOURCE_SHA: \${{ github.sha }}
        shell: bash
        run: |
          set -euo pipefail
          NOTES_FILE="$(mktemp)"
          trap 'rm -f "\${NOTES_FILE}"' EXIT

          printf '%s\\n' \\
            "- This is an automatically generated debug APK." \\
            "- The APK was built by GitHub Actions." \\
            "- GitHub Actions run number: \${RUN_NUMBER}" \\
            "- GitHub Actions run attempt: \${RUN_ATTEMPT}" \\
            "- Source commit SHA: \${SOURCE_SHA}" \\
            "- The APK is intended for testing." \\
            "- The APK is not a Play Store production release." \\
            "- The APK is signed only with a temporary debug keystore." \\
            > "\${NOTES_FILE}"

          gh release create "\${RELEASE_TAG}" \\
            "\${APK_PATH}" \\
            --title "\${RELEASE_TITLE}" \\
            --target "\${SOURCE_SHA}" \\
            --notes-file "\${NOTES_FILE}" \\
            --latest

      - name: Report APK download result
        if: always() && steps.upload_artifact.outcome == 'success'
        env:
          GH_TOKEN: \${{ github.token }}
          RELEASE_TAG: debug-apk-build-\${{ github.run_number }}-\${{ github.run_attempt }}
          RELEASE_TITLE: Debug APK Build #\${{ github.run_number }}
          APK_FILENAME: \${{ steps.verify_apk.outputs.apk_filename }}
          RELEASE_OUTCOME: \${{ steps.publish_release.outcome }}
        shell: bash
        run: |
          set -euo pipefail
          if [[ "\${RELEASE_OUTCOME}" == "success" ]]; then
            RELEASE_URL="$(gh release view "\${RELEASE_TAG}" --json url --jq '.url')"
            gh release view "\${RELEASE_TAG}"
            echo "Release Tag: \${RELEASE_TAG}"
            echo "Release Title: \${RELEASE_TITLE}"
            echo "Release URL: \${RELEASE_URL}"
            echo "APK Asset Filename: \${APK_FILENAME}"
            {
              echo "## Debug APK Release Published"
              echo "- **Release Tag:** \\\`\${RELEASE_TAG}\\\`"
              echo "- **Release Title:** \${RELEASE_TITLE}"
              echo "- **Release Page:** \${RELEASE_URL}"
              echo "- **APK Asset:** \\\`\${APK_FILENAME}\\\`"
              echo "Download the APK directly from the release Assets section."
              echo "The normal Actions artifact \\\`app-debug-apk\\\` is also available as a backup."
            } >> "\${GITHUB_STEP_SUMMARY}"
          else
            echo "::warning::GitHub Release publishing failed, but the APK build succeeded and Actions artifact app-debug-apk remains available."
            {
              echo "## Warning: Release Publishing Failed (APK Build Succeeded)"
              echo "Actions artifact **\\\`app-debug-apk\\\`** remains available as a backup."
            } >> "\${GITHUB_STEP_SUMMARY}"
          fi`,
  },
];

package com.example.data

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.example.ui.theme.ThemeMode
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "faap_session_store")

class SessionStore(private val context: Context) {

    private object Keys {
        val ROLE = stringPreferencesKey("role")
        val EMAIL = stringPreferencesKey("email")
        val FACULTY_ID = stringPreferencesKey("faculty_id")
        val FACULTY_NAME = stringPreferencesKey("faculty_name")
        val DESIGNATION = stringPreferencesKey("designation")
        val COLOR_HEX = longPreferencesKey("color_hex")
        val PHOTO_URL = stringPreferencesKey("photo_url")
        val LOGGED_IN_AT = longPreferencesKey("logged_in_at")
        val THEME_MODE = stringPreferencesKey("theme_mode")
    }

    val sessionFlow: Flow<UserSession?> = context.dataStore.data.map { prefs ->
        val facultyId = prefs[Keys.FACULTY_ID] ?: return@map null
        val role = UserRole.fromKey(prefs[Keys.ROLE])
        val email = prefs[Keys.EMAIL] ?: return@map null
        val facultyName = prefs[Keys.FACULTY_NAME] ?: return@map null
        val designation = prefs[Keys.DESIGNATION] ?: "Faculty"
        val colorHex = prefs[Keys.COLOR_HEX] ?: 0xFF0066CC
        val photoUrl = prefs[Keys.PHOTO_URL] ?: FacultyDirectory.findById(facultyId)?.photoUrl.orEmpty()
        val loggedInAt = prefs[Keys.LOGGED_IN_AT] ?: 0L
        UserSession(
            role = role,
            email = email,
            facultyId = facultyId,
            facultyName = facultyName,
            designation = designation,
            colorHex = colorHex,
            photoUrl = photoUrl,
            loggedInAtMillis = loggedInAt,
        )
    }

    val themeModeFlow: Flow<ThemeMode> = context.dataStore.data.map { prefs ->
        when (prefs[Keys.THEME_MODE]) {
            ThemeMode.DARK.name -> ThemeMode.DARK
            ThemeMode.SYSTEM.name -> ThemeMode.SYSTEM
            else -> ThemeMode.LIGHT
        }
    }

    suspend fun saveSession(session: UserSession) {
        context.dataStore.edit { prefs ->
            prefs[Keys.ROLE] = session.role.key
            prefs[Keys.EMAIL] = session.email
            prefs[Keys.FACULTY_ID] = session.facultyId
            prefs[Keys.FACULTY_NAME] = session.facultyName
            prefs[Keys.DESIGNATION] = session.designation
            prefs[Keys.COLOR_HEX] = session.colorHex
            prefs[Keys.PHOTO_URL] = session.photoUrl
            prefs[Keys.LOGGED_IN_AT] = session.loggedInAtMillis
        }
    }

    suspend fun clearSession() {
        context.dataStore.edit { prefs ->
            prefs.remove(Keys.ROLE)
            prefs.remove(Keys.EMAIL)
            prefs.remove(Keys.FACULTY_ID)
            prefs.remove(Keys.FACULTY_NAME)
            prefs.remove(Keys.DESIGNATION)
            prefs.remove(Keys.COLOR_HEX)
            prefs.remove(Keys.PHOTO_URL)
            prefs.remove(Keys.LOGGED_IN_AT)
        }
    }

    suspend fun setThemeMode(mode: ThemeMode) {
        context.dataStore.edit { prefs ->
            prefs[Keys.THEME_MODE] = mode.name
        }
    }
}
